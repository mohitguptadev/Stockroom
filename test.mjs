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
