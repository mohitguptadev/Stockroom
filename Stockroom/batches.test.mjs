import { batchStore } from "./src/batch-store.js";
import { assemble, allocate, state, today } from "./src/lots.js";
import {
  doc,
  setDoc,
  getDocs,
  collection,
  getDoc,
  runTransaction,
} from "firebase/firestore";
import assert from "node:assert/strict";
export async function exercise(admin, staff) {
  const a = batchStore(admin, () => ({
      uid: "root",
      email: "root@example.com",
    })),
    s = batchStore(staff, () => ({ uid: "staff", email: "staff@example.com" }));
  const day = Date.parse(today() + "T00:00:00+05:30"),
    date = (n) => today(day + 86400000 * n);
  await setDoc(doc(admin, "private/catalog"), { logs: [], p: [], revision: 1 });
  const load = async () =>
    assemble(
      (await getDocs(collection(staff, "items"))).docs.map((d) => ({
        ...d.data(),
        key: d.id,
      })),
      { p: [] },
    ).find((p) => p.id === 88);
  await setDoc(doc(admin, "items/88"), {
    id: 88,
    sku: "K",
    name: "Test",
    cat: "X",
    price: 30,
    q: 7,
  });
  const add = async (code, days, n, assign = false) =>
    a.createLot(
      await load(),
      { code, exp: date(days), mfg: date(-50), cost: 10 },
      n,
      day,
      assign,
    );
  await add("OLD", -1, 2, true);
  await add("MID", 15, 8);
  await add("FIRST", 3, 5, true);
  let p = await load();
  assert.equal(p.q, 15);
  assert.equal(p.unassigned, 0);
  const bill = {
    customer: "Test",
    gst: 0,
    phone: "",
    seller: { brand: "A", logo: "", gstin: "", address: "" },
  };
  const sell = (p, n) =>
    s.checkout(
      [
        {
          ...p,
          parts: allocate(p, n, day),
          qty: n,
          original: p.price,
          discount: 0,
        },
      ],
      day,
      bill,
    );
  assert.throws(() => allocate(p, 14, day));
  assert.deepEqual(
    allocate(p, 7, day).map((l) => l.qty),
    [5, 2],
  );
  await sell(p, 7);
  await assert.rejects(sell(p, 7));
  p = await load();
  assert.equal(p.q, 8);
  await a.moveLot(p, p.lots[0].key, "Stock out", 2, day, true);
  p = await load();
  assert.equal(p.q, 6);
  await s.moveLot(p, p.lots[1].key, "Stock in", 3, day);
  assert.equal((await load()).q, 9);
  for (const d of [1, 2, 3, 4]) await add("NEXT" + d, d, 1);
  await sell(await load(), 5);
  const last = await load();
  assert.equal(last.q, 8);
  const concurrent = await Promise.allSettled([sell(last, 8), sell(last, 8)]);
  assert.equal(concurrent.filter((t) => t.status === "fulfilled").length, 1);
  assert.equal((await load()).q, 0);
  await setDoc(doc(admin, "items/89"), {
    id: 89,
    sku: "OTHER",
    name: "Other",
    cat: "X",
    price: 35,
    q: 10,
  });
  const legacy = { id: 89, name: "Other", sku: "OTHER", q: 10, price: 35 };
  await sell(legacy, 2);
  assert.equal((await getDoc(doc(admin, "items/89"))).data().q, 8);
  await add("EXPIRED", -1, 3);
  await add("FROM", 15, 12);
  await add("TO", 45, 3);
  const before = await load(),
    key = (c) => before.lots.find((l) => l.code === c).key;
  const transfer = (src, dst, n) => a.reassign(before, key(src), key(dst), n);
  await assert.rejects(transfer("FROM", "FROM", 1));
  await assert.rejects(transfer("EXPIRED", "TO", 1));
  await assert.rejects(transfer("TO", "EXPIRED", 1));
  await assert.rejects(transfer("FROM", "TO", 13));
  await assert.rejects(s.reassign(before, key("FROM"), key("TO"), 1));
  await transfer("FROM", "TO", 5);
  const mid = await load();
  assert.equal(mid.q, before.q);
  assert.equal(mid.lots.find((l) => l.code === "TO").q, 8);
  await a.createLot(
    mid,
    { code: "NEW", exp: date(20), mfg: date(-5), cost: 10 },
    7,
    day,
    true,
    key("FROM"),
  );
  const final = await load();
  assert.equal(final.q, before.q);
  assert.equal(final.lots.find((l) => l.code === "FROM").q, 0);
  assert.equal(final.lots.find((l) => l.code === "NEW").q, 7);
  assert.equal(allocate(final, 2, day)[0].code, "NEW");
  assert.equal(
    Object.keys((await getDoc(doc(admin, "private/catalog"))).data().transfers)
      .length,
    2,
  );
  const expired = final.lots.find((l) => l.code === "EXPIRED");
  await assert.rejects(s.correctDates(expired, date(-4), date(2)));
  await assert.rejects(a.correctDates(expired, date(-4), date(-5)));
  await assert.rejects(a.correctDates(expired, date(2), date(10)));
  await a.correctDates(expired, date(-4), date(2));
  await assert.rejects(a.correctDates(expired, date(-4), date(6)));
  const updated = await load(),
    corrected = updated.lots.find((l) => l.key === expired.key);
  assert.equal(updated.q, final.q);
  assert.equal(corrected.q, expired.q);
  assert.equal(corrected.code, expired.code);
  assert.equal(corrected.mfg, date(-4));
  assert.equal(state(corrected), "Critical");
  assert.equal(allocate(updated, 1, day)[0].code, "EXPIRED");
  await a.correctDates(corrected, date(-4), date(-1));
  const restored = await load();
  assert.equal(allocate(restored, 1, day)[0].code, "NEW");
  const history = (await getDoc(doc(admin, "private/catalog"))).data()
    .dateCorrections[expired.key];
  assert.equal(history.length, 2);
  assert.equal(history[1].oldExp, expired.exp);
  console.log("Batch transactions, corrections, access and FEFO passed");
}
