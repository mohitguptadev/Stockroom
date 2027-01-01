import {
  doc,
  collection,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";
import { checkLot, allocate, today } from "./lots.js";
export function batchStore(store, user) {
  const item = (id) => doc(store, "items", String(id)),
    catalog = doc(store, "private", "catalog");
  const event = (prefix) =>
    doc(store, "events", prefix + doc(collection(store, "events")).id);
  const record = (p, r, type, qty, day) => ({
    uid: user().uid,
    actor: user().email,
    item: r.id,
    name: p.name,
    sku: p.sku,
    price: p.price,
    type,
    qty,
    day,
    time: serverTimestamp(),
  });
  const check = (p, a) => {
    if (
      !p ||
      p.sku !== a.sku ||
      p.price !== (a.original ?? a.price) ||
      p.name !== a.name
    )
      throw Error("conflict");
  };
  async function createLot(a, x, qty, day, assign, sourceKey = null) {
    if (sourceKey && (!assign || x.exp < today())) throw Error("conflict");
    checkLot(x, day);
    if (!Number.isInteger(qty) || qty < 1 || qty > 10000000)
      throw Error("stock");
    const base = item(a.id),
      r = doc(collection(store, "items")),
      e = doc(store, "events", "assign_" + r.id);
    await runTransaction(store, async (tx) => {
      const p = (await tx.get(base)).data(),
        m = (await tx.get(catalog)).data();
      check(p, a);
      const index = item("lots_" + a.id),
        keys = (await tx.get(index)).data()?.lotKeys || [];
      if (
        keys.length !== (a.lots || []).length ||
        a.lots?.some((l) => l.code === x.code)
      )
        throw Error("conflict");
      const from = sourceKey ? item(sourceKey) : base;
      const source = sourceKey ? (await tx.get(from)).data() : p;
      if (
        sourceKey &&
        (!keys.includes(sourceKey) ||
          source?.parent !== a.id ||
          source.exp < today())
      )
        throw Error("conflict");
      if (assign && qty > source.q) throw Error("stock");
      const patch = {
        revision: m.revision + 1,
        lotCosts: { ...m.lotCosts, [r.id]: x.cost },
      };
      const { name, sku, price, cat } = p;
      tx.set(r, {
        id: r.id,
        parent: p.id,
        name,
        sku,
        price,
        cat,
        min: 0,
        q: qty,
        code: x.code,
        mfg: x.mfg,
        exp: x.exp,
      });
      if (assign) {
        // Assigning an existing balance moves units, never records another purchase.
        // Rules require a balance change to be paired to an event. Link the child via its ID.
        tx.set(e, record(source, from, "Stock out", qty, day));
        if (sourceKey)
          patch.transfers = {
            ...m.transfers,
            [e.id]: { source: source.code, target: x.code },
          };
      } else {
        patch.logs = [
          { ...record(p, r, "Stock in", qty, day), time: Date.now() },
          ...m.logs,
        ];
      }
      tx.update(catalog, patch);
      if (assign) tx.update(from, { q: source.q - qty, last: e.id });
      tx.set(index, { kind: "lotIndex", lotKeys: [...keys, r.id], q: 0 });
    });
  }
  async function moveLot(a, key, type, qty, day, dispose = false) {
    const r = item(key),
      e = event(dispose ? "dispose_" : "");
    await runTransaction(store, async (tx) => {
      const p = (await tx.get(r)).data();
      check(p, a);
      if (
        p.parent !== a.id ||
        !Number.isInteger(qty) ||
        qty <= 0 ||
        p.mfg > today(day)
      )
        throw Error("conflict");
      const expired = p.exp < today();
      if (
        (type === "Stock in" && expired) ||
        (dispose && (!expired || type !== "Stock out")) ||
        (!dispose && expired)
      )
        throw Error("conflict");
      const q = p.q + (type === "Stock in" ? qty : -qty);
      if (q < 0) throw Error("stock");
      tx.update(r, { q, last: e.id });
      tx.set(e, record(p, r, type, qty, day));
    });
  }
  async function checkout(lines, day, bill) {
    return runTransaction(store, async (tx) => {
      const sales = [];
      for (const a of lines) {
        const root = item(a.id),
          p = (await tx.get(root)).data();
        check(p, a);
        const keys = (await tx.get(item("lots_" + a.id))).data()?.lotKeys || [];
        const lots = await Promise.all(
          keys.map(async (key) => ({
            ...(await tx.get(item(key))).data(),
            key,
          })),
        );
        const parts = allocate({ ...p, lots }, a.qty, day);
        if (JSON.stringify(parts) !== JSON.stringify(a.parts))
          throw Error("conflict");
        let left = a.discount;
        for (const part of parts) {
          const target = lots.find((l) => l.key === part.key) || p;
          check(target, a);
          const discount = Math.min(left, Math.round(a.price * 100) * part.qty);
          left -= discount;
          sales.push({
            r: item(part.key),
            e: event(""),
            target,
            qty: part.qty,
            price: a.price,
            discount,
          });
        }
      }
      for (const { r, e, target, qty, price, discount } of sales) {
        tx.update(r, { q: target.q - qty, last: e.id });
        tx.set(e, {
          ...record(target, r, "Sale", qty, day),
          price,
          bill: { ...bill, discount },
        });
      }
      return sales.map((s) => s.e.id);
    });
  }
  async function reassign(a, sourceKey, targetKey, qty) {
    if (
      !Number.isSafeInteger(qty) ||
      qty < 1 ||
      qty > 10000000 ||
      targetKey === sourceKey
    )
      throw Error("stock");
    const from = item(sourceKey || a.id),
      to = item(targetKey),
      out = event("transfer_"),
      into = event("received_");
    await runTransaction(store, async (tx) => {
      const [meta, index, src, dst] = await Promise.all(
        [catalog, item("lots_" + a.id), from, to].map(async (r) =>
          (await tx.get(r)).data(),
        ),
      );
      const keys = index?.lotKeys || [];
      check(src, a);
      check(dst, a);
      if (
        !keys.includes(targetKey) ||
        dst.parent !== a.id ||
        dst.exp < today() ||
        (sourceKey &&
          (!keys.includes(sourceKey) ||
            src.parent !== a.id ||
            src.exp < today()))
      )
        throw Error("conflict");
      if (src.q < qty) throw Error("stock");
      const day = Date.parse(today() + "T00:00:00+05:30");
      tx.update(from, { q: src.q - qty, last: out.id });
      tx.update(to, { q: dst.q + qty, last: into.id });
      tx.set(out, record(src, from, "Stock out", qty, day));
      tx.set(into, record(dst, to, "Stock in", qty, day));
      tx.update(catalog, {
        revision: meta.revision + 1,
        transfers: {
          ...meta.transfers,
          [out.id]: {
            source: src.code || "Unassigned",
            target: dst.code,
            paired: into.id,
          },
        },
      });
    });
  }
  async function correctDates(lot, mfg, exp) {
    const r = item(lot.key);
    await runTransaction(store, async (tx) => {
      const live = (await tx.get(r)).data(),
        meta = (await tx.get(catalog)).data();
      if (
        !live ||
        !live.code ||
        live.parent !== lot.parent ||
        live.code !== lot.code ||
        live.exp !== lot.exp ||
        live.mfg !== lot.mfg ||
        !live.q
      )
        throw Error("conflict");
      const receipt = meta.logs.find(
        (l) => l.item === r.id && l.type === "Stock in",
      );
      checkLot(
        { code: live.code, mfg, exp, cost: meta.lotCosts[r.id] },
        receipt?.day ?? Date.now(),
      );
      if (live.mfg === mfg && live.exp === exp) return;
      const entry = {
        oldMfg: live.mfg,
        oldExp: live.exp,
        mfg,
        exp,
        by: user().email,
        at: Date.now(),
      };
      tx.update(r, { mfg, exp });
      tx.update(catalog, {
        revision: meta.revision + 1,
        ["dateCorrections." + r.id]: [
          entry,
          ...(meta.dateCorrections?.[r.id] || []),
        ],
      });
    });
  }
  return { createLot, moveLot, checkout, reassign, correctDates };
}
