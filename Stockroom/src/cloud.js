import { batchStore } from "./batch-store.js";
import { assemble, allocate, state, today, checkLot } from "./lots.js";
window.batchLogic = { allocate, state, today, checkLot };
import { initializeApp } from "firebase/app";
import {
  getAuth,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  browserSessionPersistence,
  setPersistence,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  inMemoryPersistence,
} from "firebase/auth";
import {
  getFirestore,
  doc,
  onSnapshot,
  runTransaction,
  collection,
  query,
  where,
  serverTimestamp,
  getDocFromServer,
  setDoc,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";
import config from "./config.json";
const app = initializeApp(config),
  auth = getAuth(app),
  store = getFirestore(app);
const secondary = getAuth(initializeApp(config, "enrolment"));
const ref = (k, id) => doc(store, k, String(id)),
  catalog = ref("private", "catalog"),
  legacy = ref("workspaces", "main");
const visible = ({ id, name, sku, cat, price, q, min }) => ({
  id,
  name,
  sku,
  cat,
  price,
  q,
  min,
});
async function migrate() {
  if ((await getDocFromServer(catalog)).exists()) return;
  await runTransaction(store, async (tx) => {
    if ((await tx.get(catalog)).exists()) return;
    const prior = (await tx.get(legacy)).data();
    if (!prior) throw Error("No prior inventory");
    for (const item of prior.p) tx.set(ref("items", item.id), visible(item));
    tx.set(catalog, { ...prior, revision: 1 });
  });
}
function watch(user, roleChanged, receive, fail) {
  let stop = [],
    generation = 0,
    closed = false;
  const clear = () => {
    generation++;
    stop.splice(0).forEach((fn) => fn());
  };
  const bad = (e) => {
    if (!closed) fail(e);
  };
  const subscribe = (target, cb, err) =>
    onSnapshot(
      target,
      { includeMetadataChanges: true },
      (s) => {
        if (!closed && !s.metadata.fromCache && !s.metadata.hasPendingWrites)
          cb(s);
      },
      err,
    );
  const start = async (m) => {
    clear();
    const g = generation;
    roleChanged(m);
    if (!m?.active) return;
    const admin = m.role !== "Staff";
    if (m.role === "Owner") await migrate();
    if (closed || generation !== g) return;
    const data = {},
      sources = {
        business: ref("settings", "business"),
        products: collection(store, "items"),
        events: admin
          ? collection(store, "events")
          : query(collection(store, "events"), where("uid", "==", user.uid)),
      };
    if (admin)
      Object.assign(sources, {
        meta: catalog,
        people: collection(store, "team"),
        returns: collection(store, "staffReturns"),
      });
    for (const [key, target] of Object.entries(sources))
      stop.push(
        subscribe(
          target,
          (s) => {
            if (g !== generation) return;
            data[key] =
              key === "business"
                ? s.data() || {}
                : key === "meta"
                  ? s.data()
                  : s.docs.map((d) => ({ ...d.data(), key: d.id }));
            if (!Object.keys(sources).every((k) => data[k])) return;
            const meta = data.meta || { logs: [], s: [], p: [], revision: 0 };
            const products = assemble(data.products, meta);
            const allLots = new Map(
              data.products.filter((a) => a.code).map((a) => [a.key, a]),
            );
            const incoming = new Set(
              Object.values(meta.transfers || {})
                .map((t) => t.paired)
                .filter(Boolean),
            );
            function enrich(l) {
              const t = meta.transfers?.[l.key];
              if (t)
                return {
                  ...l,
                  type: "Reassigned",
                  batch: t.source + " → " + t.target,
                };
              const assignment = l.key?.startsWith("assign_");
              const lot = allLots.get(assignment ? l.key.slice(7) : l.item);
              if (!lot) return l;
              return {
                ...l,
                batch: lot.code,
                batchCost: meta.lotCosts?.[lot.key],
                type: assignment
                  ? "Assigned"
                  : l.key?.startsWith("dispose_")
                    ? "Disposal"
                    : l.type,
              };
            }
            const logs = data.events
              .filter((l) => !incoming.has(l.key))
              .map((l) => ({
                ...l,
                group: l.bill
                  ? [l.uid, l.time.seconds, l.time.nanoseconds].join("/")
                  : null,
                time: l.time.toMillis(),
                editedAt: l.editedAt?.toMillis() || null,
                total:
                  l.type === "Sale"
                    ? (Math.round(l.price * 100) * l.qty -
                        (l.bill?.discount || 0)) /
                      100
                    : null,
              }))
              .concat(meta.logs.map((l, i) => ({ ...l, legacyIndex: i })))
              .map(enrich)
              .sort(
                (a, b) =>
                  (b.day ?? b.time) - (a.day ?? a.time) || b.time - a.time,
              );
            receive({
              ...meta,
              business: data.business,
              p: products,
              logs,
              people: data.people || [],
              returns: (data.returns || []).map((r) => ({
                ...r,
                created: r.created.toMillis(),
              })),
              history: meta.logs,
            });
          },
          (e) => {
            if (g === generation) bad(e);
          },
        ),
      );
  };
  let off;
  getDocFromServer(ref("admins", user.uid))
    .then(async (s) => {
      if (closed) return;
      if (s.exists()) return start({ role: "Owner", name: "MG", active: true });
      const member = ref("team", user.uid),
        email = user.email?.toLowerCase();
      if (
        email &&
        !email.includes("/") &&
        !(await getDocFromServer(member)).exists()
      ) {
        const pending = ref("staffReturns", email);
        const request = (await getDocFromServer(pending)).data();
        if (closed) return;
        if (request && request.created.toMillis() + 604800000 > Date.now()) {
          if (!user.emailVerified)
            return roleChanged({ verification: true, active: false });
          await user.getIdToken(true);
          await runTransaction(store, async (tx) => {
            const existing = await tx.get(member),
              invite = (await tx.get(pending)).data();
            if (existing.exists() || !invite || closed) return;
            tx.set(member, {
              name: invite.name,
              email,
              active: true,
              role: "Staff",
            });
            tx.delete(pending);
          });
        }
      }
      if (closed) return;
      off = subscribe(
        ref("team", user.uid),
        (s) => start(s.data()).catch(bad),
        bad,
      );
    })
    .catch(bad);
  return () => {
    closed = true;
    off?.();
    clear();
  };
}
async function write(state, previous) {
  const { revision, p, s, next, demo, logs } = state;
  await runTransaction(store, async (tx) => {
    const old = (await tx.get(catalog)).data();
    if (old.revision !== revision) throw Error("conflict");
    const changed = p.filter(
      (a) =>
        !previous.p.some(
          (b) => a.id === b.id && JSON.stringify(a) === JSON.stringify(b),
        ),
    );
    const removed = previous.p.filter((a) => !p.some((b) => a.id === b.id));
    const updates = [];
    for (const a of changed) {
      const r = ref("items", a.id),
        live = (await tx.get(r)).data();
      updates.push([
        r,
        live ? { ...live, ...visible(a), q: live.q } : visible(a),
      ]);
    }
    for (const a of removed) {
      const index = (await tx.get(ref("items", "lots_" + a.id))).data();
      if (index) throw Error("conflict");
    }
    for (const a of removed) tx.delete(ref("items", a.id));
    for (const a of changed)
      for (const l of a.lots || [])
        tx.update(ref("items", l.key), {
          name: a.name,
          price: a.price,
          sku: a.sku,
          cat: a.cat,
        });
    for (const [r, v] of updates) tx.set(r, v);
    const openings = logs
      .slice(0, logs.length - previous.logs.length)
      .map((l) => ({
        ...l,
        uid: auth.currentUser.uid,
        actor: auth.currentUser.email,
      }));
    tx.set(catalog, {
      lotCosts: old.lotCosts || {},
      transfers: old.transfers || {},
      dateCorrections: old.dateCorrections || {},
      revision: revision + 1,
      s,
      next,
      demo: !!demo,
      p: p.map(({ key, last, lots, unassigned, ...a }) => a),
      logs: [...openings, ...old.logs],
    });
  });
}
async function movement(a, type, qty, day) {
  const user = auth.currentUser,
    r = ref("items", a.id),
    event = doc(collection(store, "events"));
  return runTransaction(store, async (tx) => {
    const item = (await tx.get(r)).data();
    if (!item || item.sku !== a.sku || item.price !== a.price)
      throw Error("conflict");
    if (
      type === "Sale" ||
      (type === "Stock in" &&
        (await tx.get(ref("items", "lots_" + a.id))).exists())
    )
      throw Error("conflict");
    const q = item.q + (type === "Stock in" ? qty : -qty);
    if (q < 0) throw Error("stock");
    tx.update(r, { q, last: event.id });
    tx.set(event, {
      uid: user.uid,
      actor: user.email,
      item: r.id,
      name: item.name,
      sku: item.sku,
      price: item.price,
      type,
      qty,
      day,
      time: serverTimestamp(),
    });
    return q;
  });
}
async function enrol({ email, name, role }) {
  await setPersistence(secondary, inMemoryPersistence);
  const { user } = await createUserWithEmailAndPassword(
    secondary,
    email,
    crypto.randomUUID() + "a9Z!",
  );
  try {
    await setDoc(ref("team", user.uid), {
      email: user.email,
      name,
      role,
      active: true,
    });
  } catch (e) {
    await user.delete();
    throw e;
  } finally {
    await signOut(secondary);
  }
}
async function changeDate(row, day, revision) {
  const editedBy = auth.currentUser.email;
  const old = row.legacyIndex != null;
  const target = old ? catalog : ref("events", row.key);
  return runTransaction(store, async (tx) => {
    const data = (await tx.get(target)).data();
    if (old) {
      if (
        data.revision !== revision ||
        data.logs[row.legacyIndex]?.time !== row.time
      )
        throw Error("conflict");
      const logs = data.logs.slice();
      logs[row.legacyIndex] = {
        ...logs[row.legacyIndex],
        day,
        editedBy,
        editedAt: Date.now(),
      };
      tx.update(target, { logs, revision: revision + 1 });
    } else {
      if (data.day !== row.day || data.time.toMillis() !== row.time)
        throw Error("conflict");
      tx.update(target, { day, editedBy, editedAt: serverTimestamp() });
    }
  });
}
window.cloud = {
  ...batchStore(store, () => auth.currentUser),
  business: (p) => setDoc(ref("settings", "business"), p),
  dateGroup: (rows, day) =>
    runTransaction(store, async (tx) => {
      const refs = rows.map((l) => ref("events", l.key));
      const snaps = await Promise.all(refs.map((r) => tx.get(r)));
      if (snaps.some((s, i) => s.data().day !== rows[i].day))
        throw Error("conflict");
      for (const r of refs)
        tx.update(r, {
          day,
          editedBy: auth.currentUser.email,
          editedAt: serverTimestamp(),
        });
    }),
  changeDate,
  observe: (fn) => onAuthStateChanged(auth, fn),
  login: async (email, pw) => {
    await setPersistence(auth, browserSessionPersistence);
    await signInWithEmailAndPassword(auth, email, pw);
  },
  logout: () => signOut(auth),
  reset: (email) => sendPasswordResetEmail(auth, email),
  watch,
  write,
  movement,
  enrol,
  change: (id, patch) => updateDoc(ref("team", id), patch),
  remove: (id) => updateDoc(ref("team", id), { active: false }),
  verify: () => sendEmailVerification(auth.currentUser),
  cancelReturn: (email) => deleteDoc(ref("staffReturns", email)),
  inviteReturn: ({ email, name }) =>
    setDoc(ref("staffReturns", email), { name, created: serverTimestamp() }),
  restore: (m, name, role) =>
    runTransaction(store, async (tx) => {
      const r = ref("team", m.key),
        live = (await tx.get(r)).data();
      if (
        !live ||
        live.active ||
        live.email !== m.email ||
        live.role !== m.role
      )
        throw Error("conflict");
      tx.update(r, { name, role, active: true });
    }),
};
window.boot();
