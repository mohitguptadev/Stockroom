import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import fs from "node:fs";
const ctx = vm.createContext({
  window: {},
  err: {},
  head: {},
  dlg: { querySelector: () => ({ elements: { type: {} } }) },
  app: {},
  structuredClone,
  document: { getElementById: () => ({}) },
});
const run = (s) => vm.runInContext(s, ctx);
run(fs.readFileSync("src/inventory.js", "utf8"));
run(
  `let submit;modal=(title,fields,cb)=>submit=cb;me={name:"Sam",role:"Staff"};db={...empty(),people:[],p:[{name:'Tea',id:0,sku:'A',q:4,price:10,min:1,cat:'Drinks'}]};current={uid:'1',email:'a@example.com'};chart=()=>{};rows=()=>{};`,
);
test("staff view omits private controls", () => {
  run("render()");
  assert.doesNotMatch(
    ctx.head.innerHTML + ctx.app.innerHTML,
    /Team|Suppliers|Add product|Inventory value|Export/,
  );
  assert.doesNotMatch(run('records()[0].join("")'), /edit\(/);
});
test("admin controls and team report", () => {
  run("admin=true;me.role='Admin';render()");
  assert.match(ctx.head.innerHTML, /Team/);
  assert.match(ctx.app.innerHTML, /Add product/);
  run("teamPage()");
  assert.match(ctx.app.innerHTML, /Employee sales/);
});
test("only owner has admin assignment option", () => {
  assert.doesNotMatch(run('roles("Staff")'), /Admin/);
  assert.match(run('me.role="Owner";roles("Staff")'), /Admin/);
});
test("client oversell guard", () => {
  run("move(0);submit({pid:'0',qty:'5',type:'Sale'})");
  assert.match(ctx.err.textContent, /available/);
});
test("duplicate SKU rejected", () => {
  run("edit();submit({name:'A',sku:'a',cat:'Drinks'})");
  assert.match(ctx.err.textContent, /already/);
});
test("date range and purchases include original entries and use IST", () => {
  run(
    `db.logs=[{type:"Stock in",qty:7,time:Date.parse('2025-09-30T19:00:00Z')},{type:"Sale",qty:1,total:25,time:Date.now(),day:parseDay('2025-10-01')}];fromDay=toDay='2025-10-01';movementFilter="Stock in"`,
  );
  assert.equal(run("selectedLogs()[0].qty"), 7);
  assert.equal(run('movementFilter="Sale";selectedLogs()[0].total'), 25);
  assert.equal(run('fromDay="2025-10-02";selectedLogs().length'), 0);
  assert.equal(run('parseDay("2999-01-01")'), null);
  assert.equal(run('parseDay("2025-02-30")'), null);
  assert.equal(run("series(1)[0].y"), 0);
});
test("invoice uses paise, applying GST after discount", () => {
  assert.equal(
    run("totals([{price:500,qty:2},{price:300,qty:3}],10000,1800).grand"),
    212400,
  );
  assert.equal(run("totals([{price:1.25,qty:1}],0,1800).tax"), 23);
  assert.throws(() => run("totals([{price:2,qty:1}],201,0)"));
});
import { state, allocate, checkLot, assemble, today } from "./src/lots.js";
test("Expiry day inclusive, IST midnight and alert thresholds", () => {
  const now = "2027-01-01";
  assert.equal(today(Date.parse("2026-12-31T18:30Z")), now);
  for (const [exp, label] of Object.entries({
    "2026-12-31": "Expired",
    "2027-01-01": "Critical",
    "2027-01-08": "Critical",
    "2027-01-09": "Near expiry",
    "2027-01-31": "Near expiry",
    "2027-02-01": "Safe",
  }))
    assert.equal(state({ code: "B", exp }, now), label);
});
test("FEFO splits sales, preserves old quantities and blocks expired stock", () => {
  const base = { id: 2, key: "2", q: 8, name: "Tea" };
  const lots = [
    { key: "b", code: "B", parent: 2, q: 150, exp: "2027-04-20" },
    { key: "a", code: "A", parent: 2, q: 100, exp: "2027-01-15" },
    { key: "c", code: "C", parent: 2, q: 50, exp: "2026-12-31" },
  ].map((l) => ({ ...l, mfg: "2026-01-01" }));
  const [p] = assemble(
    [
      base,
      { key: "lots_2", kind: "lotIndex", lotKeys: ["a", "b", "c"] },
      ...lots,
    ],
    { p: [] },
  );
  assert.equal(p.q, 308);
  assert.equal(p.unassigned, 8);
  const plan = (n) => allocate(p, n, Date.parse("2027-01-01"), "2027-01-01");
  assert.deepEqual(
    plan(120).map((x) => [x.code, x.qty]),
    [
      ["A", 100],
      ["B", 20],
    ],
  );
  assert.throws(() => plan(251));
  assert.equal(allocate(base, 8)[0].qty, 8);
  assert.throws(() =>
    checkLot(
      { code: "B", mfg: "2025-02-30", exp: "2026-02-10", cost: 10 },
      Date.now(),
    ),
  );
});
