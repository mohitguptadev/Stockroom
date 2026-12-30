import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import fs from "node:fs";
const ctx = vm.createContext({
  window: {},
  err: {},
  head: {},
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
