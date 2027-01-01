import {
  initializeTestEnvironment,
  assertFails as deny,
  assertSucceeds as ok,
} from "@firebase/rules-unit-testing";
import {
  doc,
  setDoc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  updateDoc,
  writeBatch,
  serverTimestamp,
} from "firebase/firestore";
import { readFileSync } from "node:fs";
const env = await initializeTestEnvironment({
  projectId: "demo-stockroom",
  firestore: {
    host: "127.0.0.1",
    port: 8190,
    rules: readFileSync("firestore.rules", "utf8"),
  },
});
try {
  await env.clearFirestore();
  const conn = (id) =>
    env.authenticatedContext(id, { email: id + "@example.com" }).firestore();
  const root = conn("root"),
    admin = conn("admin"),
    staff = conn("staff"),
    other = conn("other");
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "admins/root"), { label: "Owner" });
    await setDoc(doc(db, "workspaces/main"), { secret: true });
  });
  const person = (role) => ({
    role,
    email: "x@example.com",
    name: "A",
    active: true,
  });
  await ok(setDoc(doc(root, "team/admin"), person("Admin")));
  await ok(setDoc(doc(admin, "team/staff"), person("Staff")));
  await ok(setDoc(doc(root, "team/other"), person("Staff")));
  await deny(updateDoc(doc(staff, "team/staff"), { role: "Admin" }));
  await deny(updateDoc(doc(admin, "team/staff"), { role: "Admin" }));
  await deny(getDoc(doc(staff, "workspaces/main")));
  await deny(getDoc(doc(staff, "private/catalog")));
  await deny(getDocs(collection(staff, "team")));
  const returning = env
    .authenticatedContext("former", {
      email: "Former@example.com",
      email_verified: true,
    })
    .firestore();
  const unverified = env
    .authenticatedContext("former", {
      email: "former@example.com",
      email_verified: false,
    })
    .firestore();
  const email = "former@example.com",
    path = "staffReturns/" + email;
  const invite = { name: "Sam", created: serverTimestamp() };
  const claim = (client, role = "Staff", uid = "former") => {
    const b = writeBatch(client);
    b.set(doc(client, "team/" + uid), {
      name: "Sam",
      email,
      role,
      active: true,
    });
    b.delete(doc(client, path));
    return b.commit();
  };
  await deny(claim(returning));
  await deny(setDoc(doc(staff, path), invite));
  await ok(setDoc(doc(admin, path), invite));
  await ok(getDoc(doc(returning, path)));
  await deny(getDoc(doc(other, path)));
  await deny(claim(unverified));
  await deny(claim(returning, "Admin"));
  await deny(claim(returning, "Staff", "other"));
  await deny(
    setDoc(doc(returning, "team/former"), {
      name: "Sam",
      email,
      role: "Staff",
      active: true,
    }),
  );
  await ok(claim(returning));
  await ok(updateDoc(doc(admin, "team/former"), { active: false }));
  await deny(getDocs(collection(returning, "items")));
  await deny(claim(returning));
  await ok(updateDoc(doc(admin, "team/former"), { active: true }));
  await ok(getDocs(collection(returning, "items")));
  await ok(setDoc(doc(admin, path), invite));
  await ok(writeCancel());
  function writeCancel() {
    const b = writeBatch(admin);
    b.delete(doc(admin, path));
    return b.commit();
  }
  await (await import("./batches.test.mjs")).exercise(root, staff);
  const item = { name: "Tea", sku: "A", q: 5, price: 20 };
  await ok(setDoc(doc(admin, "items/1"), item));
  await deny(
    getDocs(collection(env.unauthenticatedContext().firestore(), "items")),
  );
  await ok(getDocs(collection(staff, "items")));
  await deny(updateDoc(doc(staff, "items/1"), { price: 1 }));
  await deny(updateDoc(doc(staff, "items/1"), { q: 4 }));
  const move = (id, q, opts = {}) => {
    let b = writeBatch(staff);
    b.update(doc(staff, "items/1"), { q, last: id });
    b.set(doc(staff, "events/" + id), {
      type: "Sale",
      item: "1",
      qty: 2,
      sku: "A",
      price: 20,
      name: "Tea",
      time: serverTimestamp(),
      uid: "staff",
      actor: "staff@example.com",
      ...opts,
    });
    return b.commit();
  };
  await deny(move("wrong", 4));
  await deny(move("impersonation", 3, { uid: "other" }));
  await deny(move("negative", -1, { qty: 6 }));
  const date = Date.parse("2025-01-01T00:00:00+05:30");
  await deny(move("future", 3, { day: date + 86400000 * 100000 }));
  await deny(move("invalid", 3, { day: date + 1 }));
  await ok(move("sale", 3, { day: date }));
  const change = {
    day: date - 86400000,
    editedAt: serverTimestamp(),
    editedBy: "admin@example.com",
  };
  await deny(
    updateDoc(doc(staff, "events/sale"), {
      ...change,
      editedBy: "staff@example.com",
    }),
  );
  await deny(updateDoc(doc(admin, "events/sale"), { ...change, qty: 4 }));
  await deny(
    updateDoc(doc(admin, "events/sale"), {
      ...change,
      day: date + 86400000 * 100000,
    }),
  );
  await ok(updateDoc(doc(admin, "events/sale"), change));
  await ok(
    getDocs(query(collection(staff, "events"), where("uid", "==", "staff"))),
  );
  await deny(getDocs(collection(staff, "events")));
  await deny(getDoc(doc(other, "events/sale")));
  await ok(getDocs(collection(admin, "events")));
  await deny(updateDoc(doc(staff, "events/sale"), { qty: 4 }));
  const seller = { brand: "Shop", address: "", gstin: "", logo: "" };
  const bill = { seller, gst: 1800, discount: 0, customer: "Test", phone: "" };
  await deny(setDoc(doc(staff, "settings/business"), seller));
  await ok(setDoc(doc(admin, "settings/business"), seller));
  await ok(getDoc(doc(staff, "settings/business")));
  await deny(move("discount", 1, { bill: { ...bill, discount: 50 } }));
  await deny(move("repriced", 1, { bill, price: 12 }));
  await ok(move("invoice", 1, { bill, day: date }));
  await deny(getDoc(doc(other, "events/invoice")));
  const batch = writeBatch(admin);
  for (let i = 2; i <= 5; i++) {
    await setDoc(doc(admin, "items/" + i), item);
    batch.update(doc(admin, "items/" + i), { q: 4, last: "line" + i });
    batch.set(doc(admin, "events/line" + i), {
      item: String(i),
      type: "Sale",
      qty: 1,
      price: 18.5,
      name: "Tea",
      sku: "A",
      time: serverTimestamp(),
      day: date,
      actor: "admin@example.com",
      uid: "admin",
      bill: { ...bill, discount: 100 },
    });
  }
  await ok(batch.commit());
  const stamps = await Promise.all(
    [2, 3, 4, 5].map(
      async (i) => (await getDoc(doc(admin, "events/line" + i))).data().time,
    ),
  );
  if (!stamps.every((t) => t.isEqual(stamps[0])))
    throw Error("Bad invoice grouping");
  await ok(updateDoc(doc(admin, "team/staff"), { active: false }));
  await deny(getDocs(collection(staff, "items")));
  await deny(move("blocked", 1));
  console.log("Role, ledger, access revocation and stock checks passed");
} finally {
  await env.cleanup();
}
