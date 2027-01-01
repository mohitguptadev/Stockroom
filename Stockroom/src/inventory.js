const $ = (id) => document.getElementById(id),
  esc = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;")
      .replaceAll(">", "&gt;");
const paths = {
  Batches: "M3 5h18v15H3z M3 10h18 M7 3v4 M17 3v4 M8 15h3",
  Invoices: "M5 3h14v18l-4-2-3 2-3-2-4 2z M8 8h8M8 12h8",
  Team: "M3 21v-3a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v3M14 6a4 4 0 1 1-8 0 4 4 0 1 1 8 0M18 5v6M15 8h6",
  Dashboard: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  Inventory: "M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5M12 12v10M7 5l9 5",
  Suppliers:
    "M2 5h12v12H7M3 17H2V5M14 9h5l3 5v3h-2M14 17h2M7 18a2 2 0 1 0-4 0 2 2 0 1 0 4 0M20 18a2 2 0 1 0-4 0 2 2 0 1 0 4 0",
  Activity: "M3 12h4l3-8 4 16 3-8h4",
  add: "M5 12h14M12 5v14",
  swap: "M3 7h17l-4-4M21 17H4l4 4",
  alert: "M12 3L2 21h20L12 3M12 10v4M12 17v.3",
  cash: "M5 4h14M5 9h14M6 4h4a5 5 0 0 1 0 10H6l8 7",
  sales: "M3 18l7-7 4 4 7-10M14 5h7v7",
  down: "M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5",
  edit: "M4 16l13-13 4 4-13 13-5 1zM14 6l4 4",
  bell: "M3 18h18l-2-4V9a7 7 0 0 0-14 0v5zM10 21h4",
};
const icon = (k) =>
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  paths[k] +
  '"/></svg>';
const money = (n) =>
    "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 }),
  day = (n) => {
    let d = new Date();
    d.setTime(d.getTime() - n * 86400000);
    return d;
  },
  date = (d) =>
    new Date(d).toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
function go(p, f = "") {
  resetActivity();
  page = p;
  filter = f;
  query = "";
  render();
  scrollTo(0, 0);
}
const low = () =>
  db.p
    .filter((a) => saleable(a) <= a.min)
    .sort((a, b) => saleable(a) - saleable(b));
function pack(a) {
  let color = [
      "#fa9123",
      "#783923",
      "#5394ce",
      "#de4637",
      "#628d40",
      "#efba26",
      "#199989",
      "#9c5148",
      "#674277",
    ][a.id % 9],
    bottle = [0, 2, 5, 6].includes(a.id % 9);
  return (
    '<svg class="thumb" width="43" height="43" viewBox="0 0 44 44"><ellipse cx="23" cy="39" rx="12" ry="2" fill="#0001"/><g transform="rotate(-9 22 22)" fill="' +
    color +
    '">' +
    (bottle
      ? '<rect x="17" y="4" width="10" height="5" rx="1" fill="#30363d"/><path d="M18 9h8v3q5 2 5 7v17q0 3-4 3H17q-4 0-4-3V19q0-5 5-7Z"/>'
      : '<rect x="10" y="6" width="24" height="32" rx="3"/><path d="M11 9h22M11 35h22" stroke="#0003"/>') +
    '<rect x="14" y="18" width="16" height="13" rx="1" fill="#fff7dd"/><circle cx="22" cy="23" r="3"/><path d="M17 28h10" stroke="#583222"/><path d="M16 16v19" stroke="#fff4" stroke-width="3"/></g></svg>'
  );
}
const product = (a) =>
  '<div class="product">' +
  pack(a) +
  "<div><b>" +
  esc(a.name) +
  "</b><small>" +
  esc(a.sku) +
  "</small></div></div>";
const btn = (title, fn, k = "", cl = "") =>
  '<button class="' +
  cl +
  '" onclick="' +
  fn +
  '" aria-label="' +
  (title || k) +
  '">' +
  (k ? icon(k) : "") +
  title +
  "</button>";
const sum = (xs, fn) => xs.reduce((v, a) => v + fn(a), 0);
function series(n) {
  let dates = Array.from({ length: n }, (_, i) => date(day(n - i - 1)));
  return dates.map((d) => ({
    d,
    y: sum(db.logs, (l) =>
      l.type == "Sale" && date(l.day ?? l.time) == d ? l.total : 0,
    ),
  }));
}
function dashboard() {
  let alerts = low(),
    sales = series(period);
  return (
    '<div class="grid">' +
    [
      [
        "Total products",
        "Inventory",
        "#e64d19",
        "#fff0e6",
        db.p.length,
        sum(db.p, (a) => a.q) + " units on hand",
      ],
      !admin
        ? [
            "My movements",
            "swap",
            "#6750c3",
            "#f0ebff",
            db.logs.length,
            "All time",
          ]
        : [
            "Inventory value",
            "cash",
            "#6750c3",
            "#f0ebff",
            money(sum(db.p, (a) => stockValue(a))),
            "At purchase cost",
          ],
      [
        admin ? "Sales today" : "My sales today",
        "sales",
        "#008c62",
        "#dcf8ef",
        money(sales.at(-1).y),
        sum(db.logs, (l) =>
          l.type == "Sale" && date(l.day ?? l.time) == date(Date.now())
            ? l.qty
            : 0,
        ) + " units sold",
      ],
      [
        "Low stock",
        "alert",
        "#ca7900",
        "#fff3d9",
        alerts.length,
        alerts.filter((a) => !saleable(a)).length + " out of stock",
      ],
    ]
      .map(
        ([title, k, c, b, v, h]) =>
          '<article><div class="flex"><span class="tile" style="color:' +
          c +
          ";background:" +
          b +
          '">' +
          icon(k) +
          "</span>" +
          title +
          '</div><b class="metric">' +
          v +
          "</b><small>" +
          h +
          "</small></article>",
      )
      .join("") +
    '</div><div class="middle"><article><div class="row"><h2>Sales overview</h2><select class="small" aria-label="Sales period" onchange="period=+this.value;render()">' +
    [7, 14, 30]
      .map(
        (n) =>
          '<option value="' +
          n +
          '" ' +
          (n == period ? "selected" : "") +
          ">Last " +
          n +
          " days</option>",
      )
      .join("") +
    '</select></div><div class="flex"><b class="metric">' +
    money(sum(sales, (a) => a.y)) +
    '</b><small>Revenue</small></div><div id="plot" class="chart"></div></article><article><div class="row"><h2>Low stock alerts</h2>' +
    btn("View all →", "go('Inventory','Low stock')", "", "bare orange small") +
    '</div><div style="margin-top:13px">' +
    (alerts
      .slice(0, 4)
      .map(
        (a) =>
          '<div class="row line">' +
          product(a) +
          '<span class="tag ' +
          (saleable(a) ? "warn" : "bad") +
          '">' +
          (saleable(a) ? saleable(a) + " left" : "Out of stock") +
          "</span>" +
          btn("", "move(" + a.id + ")", "add", "small") +
          "</div>",
      )
      .join("") || "<p>All stock levels are above their reorder points.</p>") +
    "</div></article></div>"
  );
}
function chart() {
  if (!$("plot")) return;
  let data = series(period),
    w = $("plot").clientWidth,
    h = w < 450 ? 175 : 210,
    m = Math.ceil(Math.max(1, ...data.map((a) => a.y)) / 400) * 400,
    dx = (w - 64) / (period - 1),
    pts = data.map((a, i) => [53 + i * dx, h - 29 - (a.y / m) * (h - 45)]),
    d = "M" + pts[0];
  for (let i = 1; i < period; i++) {
    let [x, y] = pts[i],
      [u, v] = pts[i - 1];
    d +=
      " C" +
      (x - dx * 0.55) +
      " " +
      v +
      " " +
      (u + dx * 0.55) +
      " " +
      y +
      " " +
      x +
      " " +
      y;
  }
  $("plot").innerHTML =
    '<svg viewBox="0 0 ' +
    w +
    " " +
    h +
    '"><defs><linearGradient id="fade" x2="0" y2="1"><stop stop-color="#ff712d" stop-opacity=".28"/><stop offset="1" stop-color="#ff712d" stop-opacity=".01"/></linearGradient></defs>' +
    [0, 1, 2, 3, 4]
      .map((i) => {
        let y = h - 29 - ((h - 45) * i) / 4;
        return (
          '<path d="M53 ' +
          y +
          "H" +
          w +
          '" stroke="#dedfe3" stroke-dasharray="4 4"/><text x="0" y="' +
          (y + 4) +
          '" fill="#757982" font-size="11">' +
          money((i * m) / 4) +
          "</text>"
        );
      })
      .join("") +
    '<path d="' +
    d +
    " V" +
    (h - 29) +
    'H53Z" fill="url(#fade)"/><path d="' +
    d +
    '" fill="none" stroke="#f65b20" stroke-width="3"/>' +
    pts
      .map(
        ([x, y], i) =>
          '<circle cx="' +
          x +
          '" cy="' +
          y +
          '" r="4" stroke="#f65b20" fill="white" stroke-width="2"/>' +
          (i % Math.ceil(period / (w < 450 ? 4 : 7)) == 0
            ? '<text x="' +
              Math.min(w - 20, x) +
              '" y="' +
              (h - 5) +
              '" font-size="11" fill="#71757d" text-anchor="middle">' +
              data[i].d.split(" ").slice(0, 2).join(" ") +
              "</text>"
            : ""),
      )
      .join("") +
    '</svg><div id="tip" hidden></div>';
  $("plot").onpointermove = (e) => {
    let i = Math.max(
      0,
      Math.min(
        period - 1,
        Math.round(
          (e.clientX - $("plot").getBoundingClientRect().left - 53) / dx,
        ),
      ),
    );
    tip.hidden = false;
    tip.textContent = data[i].d + " · " + money(data[i].y);
    tip.style.left =
      Math.max(0, Math.min(w - tip.offsetWidth, pts[i][0] - 70)) + "px";
    tip.style.top = Math.max(0, pts[i][1] - 39) + "px";
  };
  $("plot").onpointerleave = () => (tip.hidden = true);
}
window.onresize = chart;
const status = (a) =>
  !saleable(a)
    ? "Out of stock"
    : saleable(a) <= a.min
      ? "Low stock"
      : "In stock";
const supplier = (a) => db.s.find((b) => b.id == a.sid)?.name || "Unassigned";
function records() {
  if (page == "Activity")
    return selectedLogs().map((l) => [
      esc(l.name) +
        (l.batch ? "<small>Batch " + esc(l.batch) + "</small>" : ""),
      esc(l.sku),
      esc(l.actor || "Legacy"),
      movementName(l.type),
      l.qty,
      l.total == null ? "—" : money(l.total),
      date(l.day ?? l.time) +
        (l.editedBy ? "<small>Edited by " + esc(l.editedBy) + "</small>" : ""),
      ...(admin
        ? [
            btn(
              "Edit date",
              "editDate(" + db.logs.indexOf(l) + ")",
              "",
              "small",
            ),
          ]
        : []),
      savedTime(l.time),
    ]);
  if (page == "Suppliers")
    return db.s.map((a) => [
      esc(a.name),
      esc(a.phone || "—"),
      db.p.filter((p) => p.sid == a.id).length,
      btn("Edit", "vendor(" + a.id + ")", "edit", "small"),
    ]);
  return db.p
    .filter(
      (a) =>
        !filter ||
        status(a) == filter ||
        (filter == "Low stock" && saleable(a) <= a.min),
    )
    .map((a) => [
      product(a),
      esc(a.cat),
      ...(admin ? [esc(supplier(a))] : []),
      a.q +
        (a.lots?.length ? "<small>" + saleable(a) + " sellable</small>" : ""),
      money(a.price),
      '<span class="tag ' +
        (!saleable(a) ? "bad" : saleable(a) <= a.min ? "warn" : "") +
        '">' +
        status(a) +
        "</span>",
      '<div class="flex">' +
        btn("", "move(" + a.id + ")", "swap", "small") +
        (admin ? btn("", "edit(" + a.id + ")", "edit", "small") : "") +
        "</div>",
    ]);
}
function rows() {
  let rs =
    page === "Activity"
      ? records()
      : records().filter((r) =>
          r.some((v) =>
            String(v)
              .replace(/<[^>]+>/g, "")
              .toLowerCase()
              .includes(esc(query.toLowerCase())),
          ),
        );
  if (page === "Activity") {
    const list = selectedLogs();
    $("actTotal").textContent =
      fromDay && toDay && fromDay > toDay
        ? "From date must be before or equal to To date."
        : list.length +
          " entries · " +
          sum(list, (l) => l.qty) +
          " units moved · Sales " +
          money(sum(list, (l) => (l.type === "Sale" ? l.total : 0)));
  }
  $("bodyRows").innerHTML =
    rs
      .map(
        (r) => "<tr>" + r.map((v) => "<td>" + v + "</td>").join("") + "</tr>",
      )
      .join("") || '<tr><td colspan="9">No matching records</td></tr>';
}
function render() {
  let home = page == "Dashboard",
    sup = page == "Suppliers",
    act = page == "Activity";
  head.innerHTML =
    '<div class="brand flex"><svg width="34" height="36" viewBox="0 0 34 36" fill="#f65a20"><path d="M1 9L17 0l16 9-16 9zM1 12l15 8v16L1 27zM33 12l-15 8v16l15-9z"/></svg>Stockroom</div><nav>' +
    [
      "Dashboard",
      "Inventory",
      "Batches",
      ...(admin ? ["Suppliers", "Team"] : []),
      "Activity",
      "Invoices",
    ]
      .map((k) => btn(k, "go('" + k + "')", k, k == page ? "active" : ""))
      .join("") +
    '</nav><div class="flex">' +
    themeButton() +
    btn("", "go('Inventory','Low stock')", "bell", "bare") +
    btn(esc(me.name.slice(0, 2).toUpperCase()), "settings()", "", "avatar") +
    "</div>";
  if (page === "Batches") return batchPage();
  if (page === "Invoices") return invoicePage();
  if (page == "Team" && admin) return teamPage();
  app.innerHTML =
    '<div class="hero row"><div><h1>' +
    (home ? "Inventory overview" : page) +
    "</h1><p>" +
    (home
      ? new Date().toLocaleDateString("en-IN", {
          weekday: "long",
          timeZone: "Asia/Kolkata",
          day: "numeric",
          month: "long",
          year: "numeric",
        }) +
        " &nbsp; · &nbsp; Ahmedabad warehouse · " +
        me.role
      : sup
        ? "Manage contacts and product assignments."
        : act
          ? "Stock movements and sales, newest first."
          : "Manage your catalog, pricing and stock levels.") +
    '</p></div><div class="flex">' +
    (sup
      ? btn("Add supplier", "vendor()", "add", "primary")
      : btn("Update stock", "move()", "swap") +
        (admin ? btn("Add product", "edit()", "add", "primary") : "")) +
    "</div></div>" +
    (home ? expiryNotice() + dashboard() : "<br>") +
    '<article><div class="row"><h2>' +
    (sup
      ? "Supplier directory"
      : act
        ? "Movement history"
        : "Product inventory") +
    '</h2><div class="flex tools"><input type="search" id="search" placeholder="Search ' +
    (act ? "history" : sup ? "suppliers" : "products or SKU") +
    '…" oninput="query=this.value;rows()">' +
    (act || sup
      ? ""
      : '<select aria-label="Stock status" onchange="filter=this.value;rows()">' +
        ["", "In stock", "Low stock", "Out of stock"]
          .map(
            (v) =>
              '<option value="' +
              v +
              '" ' +
              (filter == v ? "selected" : "") +
              ">" +
              (v || "All statuses") +
              "</option>",
          )
          .join("") +
        "</select>") +
    (admin ? btn("Export", "csv()", "down") : "") +
    "</div></div>" +
    (act ? activityTools() : "") +
    '<div class="scroll"><table><thead><tr>' +
    (sup
      ? ["Supplier", "Phone", "Products", "Actions"]
      : act
        ? [
            "Product",
            "SKU",
            "Employee",
            "Movement",
            "Units",
            "Value",
            "Transaction date",
            ...(admin ? ["Action"] : []),
            "Recorded (IST)",
          ]
        : [
            "Product",
            "Category",
            ...(admin ? ["Supplier"] : []),
            "Stock",
            "Unit price",
            "Status",
            "Actions",
          ]
    )
      .map((v) => "<th>" + v + "</th>")
      .join("") +
    '</tr></thead><tbody id="bodyRows"></tbody></table></div></article><footer class="row">' +
    "Stockroom" +
    " · Firestore · " +
    me.role +
    btn("My account", "settings()", "", "bare small") +
    "</footer>";
  $("search").value = query;
  rows();
  chart();
}

function modal(title, fields, fn, action = "Save changes") {
  dlg.innerHTML =
    '<div class="row"><h2>' +
    title +
    "</h2>" +
    btn("×", "dlg.close()", "", "bare") +
    "</div><form>" +
    fields +
    '<p id="err" class="orange"></p>' +
    (fn ? '<button class="primary">' + action + "</button>" : "") +
    "</form>";
  dlg.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    let o = Object.fromEntries(new FormData(e.target));
    for (let k in o) if (typeof o[k] === "string") o[k] = o[k].trim();
    if (fn) fn(o);
  };
  dlg.showModal();
}
const field = (label, k, v = "", type = "text") =>
  "<label>" +
  label +
  '<input name="' +
  k +
  '" value="' +
  esc(v) +
  '" type="' +
  type +
  '" ' +
  (type == "number"
    ? 'min="0" max="10000000" step="' +
      (["cost", "price"].includes(k) ? "0.01" : "1") +
      '"'
    : 'maxlength="60"') +
  (k == "phone" ? "" : " required") +
  "></label>";
const select = (label, k, opts, id) =>
  "<label>" +
  label +
  '<select name="' +
  k +
  '">' +
  opts
    .map(
      ([v, s]) =>
        '<option value="' +
        v +
        '" ' +
        (v == id ? "selected" : "") +
        ">" +
        esc(s) +
        "</option>",
    )
    .join("") +
  "</select></label>";
function removeRow(k, id) {
  if (!confirm("Remove this entry? Past transactions will remain.")) return;
  db[k] = db[k].filter((a) => a.id !== id);
  save("Removed");
}
function edit(id) {
  let a = db.p.find((a) => a.id === id) || {};
  modal(
    id == null ? "Add product" : "Edit product",
    field("Product name", "name", a.name) +
      field("SKU", "sku", a.sku) +
      field("Category", "cat", a.cat) +
      select(
        "Supplier",
        "sid",
        [[-1, "Unassigned"], ...db.s.map((b) => [b.id, b.name])],
        a.sid,
      ) +
      field("Purchase cost (₹)", "cost", a.cost, "number") +
      field("Selling price (₹)", "price", a.price, "number") +
      (id == null
        ? field("Opening quantity (unassigned)", "q", 0, "number")
        : "") +
      field("Low stock threshold", "min", a.min ?? 5, "number") +
      (id != null && !a.q && !a.lots?.length
        ? '<button type="button" onclick="removeRow(\'p\',' +
          id +
          ')">Delete product</button>'
        : ""),
    (o) => {
      if (!o.name || !o.sku || !o.cat)
        return (err.textContent = "Complete all product details.");
      if (
        db.p.some(
          (b) => b.id !== id && b.sku.toUpperCase() == o.sku.toUpperCase(),
        )
      )
        return (err.textContent = "This SKU already exists.");
      for (let k of ["sid", "q", "cost", "price", "min"])
        if (k in o) o[k] = +o[k];
      if (id == null) {
        db.p.unshift({ ...o, id: db.next++ });
        if (o.q) log(o, "Opening", o.q);
      } else Object.assign(a, o);
      filter = query = "";
      save("Product saved");
    },
    id == null ? "Add product" : "Save changes",
  );
}
function vendor(id) {
  let a = db.s.find((a) => a.id === id) || {};
  modal(
    id == null ? "Add supplier" : "Edit supplier",
    field("Company name", "name", a.name) +
      field("Contact number", "phone", a.phone, "tel") +
      (id != null && !db.p.some((p) => p.sid === id)
        ? '<button type="button" onclick="removeRow(\'s\',' +
          id +
          ')">Remove supplier</button>'
        : ""),
    (o) => {
      if (!o.name) return (err.textContent = "Enter a company name.");
      if (id == null) db.s.unshift({ ...o, id: db.next++ });
      else Object.assign(a, o);
      query = "";
      save("Supplier saved");
    },
  );
}
function log(a, type, qty) {
  db.logs.unshift({
    name: a.name,
    sku: a.sku,
    time: Date.now(),
    type,
    qty,
    total: qty * (type == "Sale" ? a.price : a.cost),
  });
}
function move(id, newBatch = false) {
  if (!db.p.length)
    return admin ? edit() : notice("Ask an admin to add products first.");
  modal(
    "Update stock",
    select(
      "Product",
      "pid",
      db.p.map((a) => [a.id, a.name + " · " + a.sku + " (" + a.q + " left)"]),
      id,
    ) +
      select(
        "Movement",
        "type",
        ["Stock in", "Sale", "Stock out"].map((v) => [v, movementName(v)]),
      ) +
      field("Units", "qty", 1, "number") +
      dateField(Date.now()) +
      '<div id="movementLot"></div>' +
      "<p>Sales reduce stock and count towards revenue. Use stock out for damage or transfers.</p>",
    (o) => {
      let a = db.p.find((a) => a.id == o.pid),
        n = +o.qty;
      if (!n || (o.type != "Stock in" && n > a.q))
        return (err.textContent =
          "Enter a positive quantity within available stock.");
      if (!Number.isInteger(n) || n < 1) return;
      const dayValue = parseDay(o.date);
      if (dayValue == null)
        return (err.textContent = "Choose today or an earlier date.");
      if (o.type === "Sale" && n > saleable(a))
        return (err.textContent =
          "Only " +
          saleable(a) +
          " units can be sold. Check expired and unassigned stock.");
      if (o.type === "Sale") return saleForm(a.id, n, dayValue);
      if (o.lot === "new") return lotForm(a.id, false, n, dayValue);
      if (o.lot && o.lot !== "base") {
        const l = a.lots.find((l) => l.key === o.lot);
        if (
          !l ||
          l.mfg > o.date ||
          l.exp < dayKey(Date.now()) ||
          (o.type === "Stock out" && n > l.q)
        )
          return (err.textContent =
            "Check the batch, available units and movement date.");
        return perform(
          () => cloud.moveLot(a, l.key, o.type, n, dayValue),
          "Batch updated",
        );
      }
      if (a.lots?.length && (o.type === "Stock in" || n > a.unassigned))
        return (err.textContent = "Choose an eligible batch.");
      perform(
        () => cloud.movement(a, o.type, n, dayValue),
        "Stock movement recorded",
      );
    },
    "Confirm movement",
  );
  const f = dlg.querySelector("form");
  if (!f.elements.pid) return;
  function refresh() {
    const a = db.p.find((p) => p.id == f.elements.pid.value),
      type = f.elements.type.value;
    const opts = (a.lots || [])
      .filter(
        (l) => l.exp >= dayKey(Date.now()) && (type === "Stock in" || l.q),
      )
      .map((l) => [l.key, l.code + " · " + l.q + " units · " + l.exp]);
    if (type === "Stock in" && admin) opts.unshift(["new", "+ New batch"]);
    if (!a.lots?.length || (type === "Stock out" && a.unassigned))
      opts.unshift([
        "base",
        "Unassigned · " + (a.unassigned ?? a.q) + " units",
      ]);
    $("movementLot").innerHTML =
      type === "Sale"
        ? "<p>FEFO · The earliest valid batches are selected on the invoice.</p>"
        : opts.length
          ? select("Batch", "lot", opts, newBatch ? "new" : null)
          : "<p>No eligible batch. Ask an admin to receive a new batch.</p>";
    const button = f.querySelector(".primary");
    button.disabled = type !== "Sale" && !opts.length;
    const label = () =>
      (button.textContent =
        type === "Sale"
          ? "Continue to invoice"
          : f.elements.lot?.value === "new"
            ? "Enter batch details"
            : "Confirm movement");
    if (f.elements.lot) f.elements.lot.onchange = label;
    label();
  }
  f.elements.type.onchange = f.elements.pid.onchange = refresh;
  refresh();
}
function csv() {
  if (page === "Activity" && !selectedLogs().length)
    return notice("No matching entries to export");
  let data =
    page == "Suppliers"
      ? [["Supplier", "Phone"], ...db.s.map((a) => [a.name, a.phone])]
      : page == "Activity"
        ? [
            [
              "Transaction date",
              "Recorded (IST)",
              "Product",
              "SKU",
              "Employee",
              "Type",
              "Quantity",
              "INR",
              "Date edited by",
              "Batch",
            ],
            ...selectedLogs().map((l) => [
              dayKey(l.day ?? l.time),
              savedTime(l.time),
              l.name,
              l.sku,
              l.actor || "Legacy",
              movementName(l.type),
              l.qty,
              l.total?.toFixed(2) ?? "",
              l.editedBy || "",
              l.batch || "",
            ]),
          ]
        : [
            [
              "Product",
              "SKU",
              "Category",
              ...(admin ? ["Supplier"] : []),
              "Stock",
              "Cost",
              "Price",
              "Threshold",
              "Status",
            ],
            ...db.p.map((a) => [
              a.name,
              a.sku,
              a.cat,
              supplier(a),
              a.q,
              a.cost,
              a.price,
              a.min,
              status(a),
            ]),
          ];
  downloadRows(data);
}
function downloadRows(data) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      [
        "\uFEFF" +
          data
            .map((row) =>
              row
                .map(
                  (v) =>
                    '"' +
                    (/^[=+@-]/.test(v) ? "'" : "") +
                    String(v).replaceAll('"', '""') +
                    '"',
                )
                .join(","),
            )
            .join("\r\n"),
      ],
      { type: "text/csv" },
    ),
  );
  a.download = "Stockroom-" + page + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
let db = null,
  page = "Dashboard",
  filter = "",
  query = "",
  period = 7,
  timer,
  unsubscribe,
  busy = false,
  queued = null,
  session = 0;
const empty = () => ({
  p: [],
  s: [],
  logs: [],
  next: 1,
  demo: false,
  revision: 0,
});
function notice(msg) {
  toast.textContent = msg;
  toast.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => (toast.hidden = true), 4500);
}
function lock() {
  dlg.close();
  dlg.innerHTML = "";
  head.innerHTML = themeButton();
  head.inert = app.inert = false;
  app.innerHTML =
    '<article class="login"><strong>Stockroom</strong><p id="message" role="alert"></p></article>';
  db = null;
  queued = null;
  busy = false;
  query = filter = "";
  page = "Dashboard";
  resetActivity();
}
function loginScreen() {
  lock();
  app.firstElementChild.insertAdjacentHTML(
    "beforeend",
    '<h1>Team sign in</h1><p>Manage stock, suppliers and sales across devices.</p><form id="authForm"><label>Email<input type="email" autocomplete="username" name="email" required></label><label>Password<input type="password" autocomplete="current-password" name="password" required></label><button class="primary">Sign in →</button></form><button class="bare" onclick="resetLink()">Set or reset password</button><small>New employee? Enter your work email above and select Set or reset password.</small>',
  );
  $("authForm").onsubmit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    form.inert = true;
    $("message").textContent = "Signing in…";
    try {
      await cloud.login(data.get("email").trim(), data.get("password"));
    } catch {
      form.inert = false;
      form.reset();
      $("message").textContent =
        "Sign-in failed. Check your email, password and connection.";
    }
  };
}
function logout() {
  cloud.logout().catch(() => notice("Sign-out failed. Try again."));
}
function blocked(msg) {
  lock();
  $("message").textContent = msg;
  app.firstElementChild.insertAdjacentHTML(
    "beforeend",
    '<br><button onclick="location.reload()">Retry</button><br><button onclick="logout()">Sign out</button>',
  );
}
let me,
  admin = false,
  current,
  baseline;
function settings() {
  modal(
    "My account",
    "<h2>" +
      esc(me.name) +
      "</h2><p>" +
      esc(current.email) +
      " · " +
      me.role +
      "</p><br>" +
      (admin
        ? '<button type="button" onclick="businessSettings()">Business settings</button> '
        : "") +
      '<button type="button" onclick="logout()">Sign out</button>',
  );
}
async function resetLink() {
  const input = $("authForm").elements.email;
  if (!input.value || !input.reportValidity())
    return ($("message").textContent = "Enter the email your admin added.");
  try {
    await cloud.reset(input.value.trim());
    $("message").textContent =
      "If your account exists, check your inbox and spam folder for the password link.";
  } catch {
    $("message").textContent = "Could not request a link. Try again later.";
  }
}
function teamPage() {
  const report = new Map();
  for (const l of db.logs) {
    const k = l.actor || "Legacy / demo";
    if (!report.has(k))
      report.set(k, {
        units: 0,
        revenue: 0,
        profit: 0,
        missing: false,
        moves: 0,
      });
    const row = report.get(k);
    row.moves++;
    if (l.type === "Sale") {
      row.units += l.qty;
      row.revenue += l.total;
      const product = db.p.find((a) => a.sku === l.sku);
      if (product)
        row.profit += l.total - (l.batchCost ?? product.cost) * l.qty;
      else row.missing = true;
    }
  }
  app.innerHTML =
    '<div class="row"><div><h1>Team & access</h1><p>Manage who can use this inventory.</p></div>' +
    btn("Add employee", "addEmployee()", "add", "primary") +
    "</div><br><article><h2>Members</h2><p>New employees use Set or reset password on the sign-in page. Removed members stay disabled. Add the same email to restore access.</p><br>" +
    (me.role === "Owner"
      ? '<div class="line row"><b>' +
        esc(current.email) +
        '</b><span class="tag">Owner · You</span></div>'
      : "") +
    db.people
      .map(
        (m, i) =>
          '<div class="line row"><div><b>' +
          esc(m.name) +
          "</b><small>" +
          esc(m.email) +
          '</small></div><div class="flex tools"><span class="tag ' +
          (m.active ? "" : "bad") +
          '">' +
          m.role +
          " · " +
          (m.active ? "Active" : "Disabled") +
          "</span>" +
          (m.key === current.uid
            ? "You"
            : me.role === "Owner" || m.role === "Staff"
              ? btn("Manage", "manage(" + i + ")", "", "small")
              : "") +
          "</div></div>",
      )
      .join("") +
    pendingReturns() +
    '</article><br><article><h2>Employee sales · All time</h2><p>Gross profit is estimated using current purchase costs. A dash means a product is no longer available.</p><div class="scroll"><table><thead><tr><th>Account</th><th>Movements</th><th>Units sold</th><th>Revenue</th><th>Est. gross profit</th></tr></thead><tbody>' +
    [...report]
      .map(
        ([k, r]) =>
          "<tr><td>" +
          esc(k) +
          "</td><td>" +
          r.moves +
          "</td><td>" +
          r.units +
          "</td><td>" +
          money(r.revenue) +
          "</td><td>" +
          (r.missing ? "—" : money(r.profit)) +
          "</td></tr>",
      )
      .join("") +
    "</tbody></table></div></article>";
}
function roles(v) {
  return select(
    "Role",
    "role",
    (me.role === "Owner" ? ["Staff", "Admin"] : ["Staff"]).map((v) => [v, v]),
    v,
  );
}
function pendingReturns() {
  if (!db.returns?.length) return "";
  return (
    "<br><h2>Staff reinstatements</h2><p>Returning employees sign in with their existing account. No email is sent automatically.</p>" +
    db.returns
      .map(
        (r, i) =>
          `<div class="line row"><div><b>${esc(r.name)}</b><small>${esc(r.key)}</small></div><span>${r.created + 604800000 <= Date.now() ? "Expired" : "Pending until " + date(r.created + 604800000)}</span>${btn("Cancel", "cancelReturn(" + i + ")", "", "small")}</div>`,
      )
      .join("")
  );
}
function cancelReturn(i) {
  const email = db.returns[i].key;
  if (confirm("Cancel staff reinstatement for " + email + "?"))
    perform(() => cloud.cancelReturn(email), "Reinstatement cancelled");
}
function addEmployee() {
  modal(
    "Add employee",
    field("Full name", "name") +
      field("Work email", "email", "", "email") +
      roles("Staff") +
      "<p>Use the same email to restore a former employee. New employees set their password from the sign-in page.</p>",
    async (o) => {
      o.email = o.email.toLowerCase();
      if (!o.name || o.email.includes("/") || o.email.length > 254)
        return (err.textContent = "Check name and email.");
      const matches = db.people.filter(
          (m) => m.email.toLowerCase() === o.email,
        ),
        m = matches[0];
      if (
        o.email === current.email.toLowerCase() ||
        matches.length > 1 ||
        m?.active
      )
        return (err.textContent =
          "This account is already on the team. Check Members.");
      if (m) {
        if (me.role !== "Owner" && m.role !== "Staff")
          return (err.textContent = "Only the owner can restore this account.");
        if (
          confirm(
            "Restore " +
              m.email +
              " as " +
              o.role +
              "? Their password and history stay unchanged.",
          )
        )
          perform(
            () => cloud.restore(m, o.name, o.role),
            "Access restored. They can sign in now.",
          );
        return;
      }
      if (db.returns?.some((r) => r.key === o.email)) return returnDialog(o);
      if (!confirm("Add " + o.email + " as " + o.role + "?")) return;
      const status = await perform(async () => {
        try {
          await cloud.enrol(o);
        } catch (e) {
          if (e.code === "auth/email-already-in-use") return "registered";
          throw e;
        }
      }, "Added. Ask them to use Set or reset password.");
      if (status === "registered") {
        toast.hidden = true;
        returnDialog(o);
      }
    },
    "Continue",
  );
}
function returnDialog(o) {
  modal(
    "Restore staff access",
    "<p>" +
      esc(o.email) +
      " already has a login. Allow this verified account to rejoin as Staff within 7 days? They must sign in again. No password changes or automatic emails.</p><p>Only the owner can promote a restored member to Admin afterwards.</p>",
    () =>
      perform(
        () => cloud.inviteReturn(o),
        "Pending. Ask the employee to sign in again.",
      ),
    "Restore as Staff",
  );
}
async function verifyReturn(button) {
  button.disabled = true;
  try {
    await cloud.verify();
    button.textContent = "Check your inbox, verify and sign in again.";
  } catch {
    button.disabled = false;
    $("message").textContent = "Could not send verification. Try again later.";
  }
}
function manage(i) {
  const m = db.people[i];
  modal(
    "Manage access",
    "<p>" +
      esc(m.email) +
      "</p>" +
      field("Full name", "name", m.name) +
      roles(m.role) +
      select(
        "Status",
        "active",
        [
          ["yes", "Active"],
          ["no", "Disabled"],
        ],
        m.active ? "yes" : "no",
      ) +
      '<button type="button" class="orange" id="removeAccess">Remove access</button>',
    (o) => {
      if (!o.name) return (err.textContent = "Enter a name.");
      if (
        o.role !== m.role &&
        !confirm("Change " + m.email + " to " + o.role + "?")
      )
        return;
      perform(
        () => cloud.change(m.key, { ...o, active: o.active === "yes" }),
        "Access updated",
      );
    },
  );
  $("removeAccess").onclick = () => {
    if (
      confirm(
        "Remove " +
          m.email +
          " from active staff? They will be disabled. Add the same email to restore access.",
      )
    )
      perform(() => cloud.remove(m.key), "Access removed");
  };
}
function receive(next) {
  if (busy) {
    queued = next;
    return;
  }
  if (dlg.open && !dlg.querySelector("#invoiceActions")) {
    dlg.close();
    notice("Inventory changed. Review the new values.");
  }
  db = next;
  baseline = structuredClone(next);
  render();
}
window.boot = () =>
  cloud.observe((user) => {
    const id = ++session;
    unsubscribe?.();
    lock();
    current = user;
    baseline = null;
    admin = false;
    if (!user) return loginScreen();
    blocked("Checking team access…");
    unsubscribe = cloud.watch(
      user,
      (m) => {
        if (session !== id) return;
        lock();
        me = m;
        admin = m?.active && m.role !== "Staff";
        baseline = null;
        blocked(
          m?.active
            ? "Loading inventory…"
            : "Access inactive. Contact the workspace owner.",
        );
        if (m?.verification) {
          $("message").textContent =
            "Verify your email to restore staff access. After verification, sign out and sign in again.";
          app.firstElementChild.insertAdjacentHTML(
            "beforeend",
            '<button onclick="verifyReturn(this)">Send verification email</button>',
          );
        }
      },
      (data) => {
        if (session === id) receive(data);
      },
      () => {
        if (session === id) {
          baseline = null;
          blocked("Inventory unavailable. Check your access or reconnect.");
        }
      },
    );
  });
function save(msg) {
  const state = structuredClone(db),
    previous = baseline;
  perform(() => cloud.write(state, previous), msg);
}
async function perform(action, msg) {
  if (busy || !db) return;
  const id = session;
  busy = true;
  dlg.close();
  head.inert = app.inert = true;
  notice("Syncing…");
  try {
    const result = await action();
    if (id === session) {
      if (result !== "registered") notice(msg);
      return result;
    }
  } catch (e) {
    if (id === session)
      notice(
        e.message?.includes("insufficient saleable")
          ? e.message
          : e.code === "auth/email-already-in-use"
            ? "Email already registered. Check Team for restore options."
            : e.message === "stock"
              ? "Not enough stock."
              : e.message === "conflict"
                ? "Inventory changed. Review and retry."
                : "Could not save. Check the details and permissions.",
      );
  } finally {
    if (id === session) {
      busy = false;
      app.inert = head.inert = false;
      const next = queued || baseline;
      queued = null;
      if (next && db) receive(next);
    }
  }
}
let movementFilter = "",
  fromDay = "",
  toDay = "";
function resetActivity() {
  movementFilter = fromDay = toDay = "";
}
const dayKey = (ms) => new Date(ms + 19800000).toISOString().slice(0, 10);
const savedTime = (ms) =>
  new Date(ms).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });
function parseDay(value) {
  const ms = Date.parse(value + "T00:00:00+05:30");
  return Number.isFinite(ms) &&
    ms >= 0 &&
    ms <= Date.now() &&
    dayKey(ms) === value
    ? ms
    : null;
}
function dateField(ms) {
  return (
    '<label>Transaction date (IST)<input name="date" type="date" required min="1970-01-02" max="' +
    dayKey(Date.now()) +
    '" value="' +
    dayKey(ms) +
    '"></label>'
  );
}
function editDate(i) {
  if (!admin) return;
  const row = db.logs[i],
    revision = db.revision;
  modal(
    "Edit transaction date",
    "<p>" +
      esc(row.name) +
      " · " +
      movementName(row.type) +
      " · " +
      row.qty +
      " units</p>" +
      dateField(row.day ?? row.time) +
      "<p>Recorded " +
      savedTime(row.time) +
      " IST. " +
      (row.group ? "Applies to the entire invoice. " : "") +
      "This changes reporting dates only. Stock stays the same.</p>",
    (o) => {
      const dayValue = parseDay(o.date);
      if (dayValue == null)
        return (err.textContent = "Choose today or an earlier date.");
      if (dayKey(row.day ?? row.time) === o.date) return dlg.close();
      perform(
        () =>
          row.group
            ? cloud.dateGroup(
                db.logs.filter((l) => l.group === row.group),
                dayValue,
              )
            : cloud.changeDate(row, dayValue, revision),
        "Transaction date updated",
      );
    },
    "Save date",
  );
}
const movementName = (t) => (t === "Stock in" ? "Purchase (Stock in)" : t);
function selectedLogs() {
  const term = query.toLowerCase().trim();
  return db.logs.filter((l) => {
    const key = dayKey(l.day ?? l.time);
    return (
      (!movementFilter || movementFilter === l.type) &&
      (!fromDay || key >= fromDay) &&
      (!toDay || key <= toDay) &&
      [
        l.name,
        l.sku,
        l.actor || "Legacy",
        l.batch,
        movementName(l.type),
        date(l.day ?? l.time),
        l.qty,
        l.total,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term)
    );
  });
}
function activityTools() {
  return (
    '<div class="af"><div class="tabs">' +
    [
      "",
      "Sale",
      "Stock in",
      "Stock out",
      "Opening",
      "Assigned",
      "Reassigned",
      "Disposal",
    ]
      .map(
        (t) =>
          '<button type="button" aria-pressed="' +
          (movementFilter === t) +
          '" data-type="' +
          t +
          '" onclick="pickMovement(this)">' +
          (t === "Stock in"
            ? "Purchases"
            : t === "Sale"
              ? "Sales"
              : t || "All") +
          "</button>",
      )
      .join("") +
    '</div><div class="range"><label>From<input type="date" value="' +
    fromDay +
    '" onchange="fromDay=this.value;rows()"></label><label>To<input type="date" value="' +
    toDay +
    '" onchange="toDay=this.value;rows()"></label><button class="bare small" onclick="resetActivity();query=\'\';render()">Clear filters</button></div></div><p role="status" id="actTotal"></p>'
  );
}
function pickMovement(el) {
  movementFilter = el.dataset.type;
  for (const b of el.parentNode.children)
    b.setAttribute("aria-pressed", b === el);
  rows();
}
let dark = false;
try {
  dark = localStorage.getItem("stockroom-theme") === "dark";
} catch {}
function applyTheme() {
  document.documentElement?.classList.toggle("dark", dark);
}
applyTheme();
function themeButton() {
  const label = dark ? "Switch to light mode" : "Switch to dark mode";
  return (
    '<button class="themeBtn" title="' +
    label +
    '" aria-label="' +
    label +
    '" onclick="toggleTheme(this)"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
    (dark
      ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>'
      : '<path d="M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z"/>') +
    "</svg></button>"
  );
}
function toggleTheme(b) {
  dark = !dark;
  applyTheme();
  try {
    localStorage.setItem("stockroom-theme", dark ? "dark" : "light");
  } catch {}
  b.outerHTML = themeButton();
  document.querySelector(".themeBtn").focus();
}

const businessProfile = () => ({
  brand: "Stockroom",
  address: "",
  gstin: "",
  logo: "",
  ...db.business,
});
const validLogo = (s) =>
  typeof s === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s);
function businessSettings() {
  if (!admin) return;
  const p = businessProfile();
  modal(
    "Business settings",
    field("Business name", "brand", p.brand) +
      `<label>Address<input name="address" maxlength="180" value="${esc(p.address)}"></label>
 <label>GSTIN (optional)<input name="gstin" pattern="[A-Za-z0-9]{15}" maxlength="15" value="${esc(p.gstin)}"></label>
 <label>Logo · PNG or JPEG<input id="logoFile" type="file" accept="image/png,image/jpeg"></label>
 <img width="64" id="logoPreview" alt="Business logo" ${validLogo(p.logo) ? 'src="' + p.logo + '"' : "hidden"}>
 <button type="button" id="clearLogo">Remove logo</button><p>Changes apply to new invoices.</p>`,
    (o) => {
      if (!o.brand) return ($("err").textContent = "Enter a business name.");
      perform(
        () =>
          cloud.business({ ...o, gstin: o.gstin.toUpperCase(), logo: p.logo }),
        "Business settings saved",
      );
    },
  );
  const img = $("logoPreview"),
    file = $("logoFile"),
    button = dlg.querySelector("form .primary");
  $("clearLogo").onclick = () => {
    file.value = p.logo = "";
    img.hidden = true;
  };
  file.onchange = async () => {
    const f = file.files[0];
    if (!f) return;
    button.disabled = $("clearLogo").disabled = true;
    try {
      if (f.size > 5000000 || !["image/jpeg", "image/png"].includes(f.type))
        throw Error();
      const im = await createImageBitmap(f),
        c = document.createElement("canvas"),
        ctx = c.getContext("2d");
      c.width = c.height = 144;
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, 144, 144);
      const r = 144 / Math.max(im.width, im.height),
        w = r * im.width,
        h = r * im.height;
      ctx.drawImage(im, (144 - w) / 2, (144 - h) / 2, w, h);
      im.close();
      const logo = c.toDataURL("image/jpeg", 0.78);
      if (logo.length > 30000) throw Error();
      img.src = p.logo = logo;
      img.hidden = false;
      button.form.querySelector("#err").textContent = "";
    } catch {
      button.form.querySelector("#err").textContent =
        "Choose a smaller PNG or JPEG under 5 MB.";
      file.value = "";
    } finally {
      button.disabled = false;
      file.closest("form").querySelector("#clearLogo").disabled = false;
    }
  };
}
const inr = (n) =>
  "₹" +
  (n / 100).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
function totals(lines, discount, gst) {
  const subtotal = sum(lines, (a) => a.qty * Math.round(a.price * 100)),
    net = subtotal - discount;
  if (
    !Number.isSafeInteger(subtotal) ||
    subtotal > 1e12 ||
    discount < 0 ||
    net < 0 ||
    !Number.isInteger(discount) ||
    !Number.isInteger(gst) ||
    gst < 0 ||
    gst > 10000
  )
    throw Error("Check the discount, tax and invoice amount.");
  const tax = Number((BigInt(net) * BigInt(gst) + 5000n) / 10000n);
  return { subtotal, discount, gst, tax, grand: net + tax };
}
function saleForm(id, qty = 1, day = Date.now()) {
  if (!db.p.some((p) => saleable(p) > 0))
    return notice(
      "No saleable units. Check Batches for expired or unassigned stock.",
    );
  modal(
    "New sales invoice",
    `<p>Up to 4 products · Rates before GST</p><div id="cart"></div><button id="addLine" type="button">+ Add product</button>
 ${dateField(day)}<div class="pair"><label>Customer<input name="customer" maxlength="60" placeholder="Walk-in"></label>
 <label>Mobile<input type="tel" name="phone" pattern="[+]?[0-9]{10,15}" maxlength="16" placeholder="10 digits"></label></div>
 <div class="pair"><label>Discount (₹)<input name="discount" type="number" min="0" step=".01" value="0" ${admin ? "" : "readonly"}></label>
 <label>GST (%)<input name="gst" type="number" min="0" max="100" step=".01" value="0"></label></div>
 <section id="quote" aria-live="polite"></section>`,
    async (o) => {
      let data;
      try {
        data = calculate();
      } catch (e) {
        return ($("err").textContent = e.message);
      }
      const d = parseDay(o.date);
      if (d == null) return ($("err").textContent = "Choose today or earlier.");
      const { lines, t } = data,
        bill = {
          customer: o.customer || "Walk-in",
          phone: o.phone,
          gst: t.gst,
          seller: businessProfile(),
        };
      let left = t.discount;
      for (const a of lines) {
        a.discount = Math.min(left, a.qty * Math.round(a.price * 100));
        left -= a.discount;
      }
      const ids = await perform(
        () => cloud.checkout(lines, d, bill),
        "Sale recorded",
      );
      if (ids && db)
        showBill({
          ...bill,
          day: d,
          lines: lines.slice().sort((a, b) => a.sku.localeCompare(b.sku)),
          t,
          number: billNo(ids),
        });
    },
    "Save sale & create invoice",
  );
  const form = dlg.querySelector("form"),
    cart = $("cart");
  function calculate() {
    const used = new Set();
    const lines = Array.from(cart.children, (row) => {
      const a = db.p.find((p) => p.id == row.querySelector("select").value);
      const [count, rate] = row.querySelectorAll("input"),
        qty = +count.value,
        price = +rate.value;
      if (!a || qty < 1 || !Number.isInteger(qty) || qty > a.q)
        throw Error("Check available units.");
      if (used.has(a.id)) throw Error("Combine units of the same product.");
      used.add(a.id);
      return {
        id: a.id,
        sku: a.sku,
        name: a.name,
        parts: a.lots?.length
          ? window.batchLogic.allocate(
              a,
              qty,
              parseDay(form.elements.date.value) ?? Date.now(),
            )
          : [{ key: String(a.id), code: "", qty }],
        original: a.price,
        qty,
        price,
      };
    });
    return {
      lines,
      t: totals(
        lines,
        Math.round(+form.elements.discount.value * 100),
        Math.round(+form.elements.gst.value * 100),
      ),
    };
  }
  function refresh() {
    $("addLine").disabled =
      cart.children.length >=
      Math.min(4, db.p.filter((a) => saleable(a) > 0).length);
    try {
      const { lines, t } = calculate();
      const picks = lines.flatMap((a) =>
        a.parts
          .filter((l) => l.code)
          .map((l) => esc(a.name) + " · " + esc(l.code) + " × " + l.qty),
      );
      $("quote").innerHTML =
        (picks.length
          ? "<b>FEFO · Pick these batches</b><p>" + picks.join("<br>") + "</p>"
          : "") + summaryHTML(t);
      $("err").textContent = "";
    } catch (e) {
      $("quote").textContent = e.message;
    }
  }
  function add(pid, n) {
    const opts = db.p.filter((a) => saleable(a) > 0),
      row = document.createElement("section");
    row.innerHTML =
      select(
        "Product",
        "product",
        opts.map((a) => [
          a.id,
          a.name + " · " + a.sku + " (" + saleable(a) + " left)",
        ]),
        pid,
      ) +
      `<div class="pair"><label>Units<input type="number" required min="1" value="${n}"></label><label>Rate (₹)<input type="number" required min="0" step=".01" max="10000000" ${admin ? "" : "readonly"}></label></div>` +
      (cart.children.length ? '<button type="button">Remove</button>' : "");
    cart.append(row);
    const sel = row.querySelector("select");
    sel.onchange = () => {
      const a = opts.find((a) => a.id == sel.value),
        [q, r] = row.querySelectorAll("input");
      r.value = a.price;
      q.max = saleable(a);
      refresh();
    };
    if (row.querySelector("button"))
      row.querySelector("button").onclick = () => {
        row.remove();
        refresh();
      };
    sel.onchange();
  }
  $("addLine").onclick = () =>
    add(
      db.p.find(
        (a) =>
          saleable(a) > 0 &&
          ![...cart.querySelectorAll("select")].some((s) => s.value == a.id),
      )?.id,
      1,
    );
  form.oninput = refresh;
  add(id, qty);
}
function summaryHTML(t) {
  return [
    ["Subtotal", t.subtotal],
    ["Discount", -t.discount],
    ["GST " + t.gst / 100 + "%", t.tax],
    ["Grand total", t.grand],
  ]
    .map(([k, v]) => `<div class="row"><span>${k}</span><b>${inr(v)}</b></div>`)
    .join("");
}
const billNo = (ids) => "INV-" + ids.slice().sort()[0].slice(0, 12);
function historyBills() {
  const groups = new Map();
  for (const a of db.logs.filter((l) => l.bill && l.group)) {
    if (!groups.has(a.group)) groups.set(a.group, []);
    groups.get(a.group).push(a);
  }
  return [...groups.values()].map((lines) => {
    lines.sort((a, b) => a.sku.localeCompare(b.sku));
    const a = lines[0];
    return {
      ...a.bill,
      day: a.day,
      number: billNo(lines.map((l) => l.key)),
      lines: mergeLines(lines),
      t: totals(
        lines,
        sum(lines, (l) => l.bill.discount),
        a.bill.gst,
      ),
    };
  });
}
function invoicePage() {
  const bills = historyBills();
  app.innerHTML = `<div class="hero row"><div><h1>Invoices</h1><p>${admin ? "All team invoices" : "Your invoices"} · New sales only</p></div>
 <div class="flex">${admin ? btn("Business settings", "businessSettings()") : ""}${btn("New sale", "saleForm()", "add", "primary")}</div></div>
 <article><input id="billSearch" type="search" placeholder="Invoice, customer or mobile" aria-label="Find invoice"><div id="bills"></div></article>`;
  const search = $("billSearch");
  search.oninput = () => {
    const list = bills.filter((b) =>
      [b.customer, b.phone, b.number]
        .join(" ")
        .toLowerCase()
        .includes(search.value.trim().toLowerCase()),
    );
    $("bills").innerHTML =
      list
        .map(
          (b) =>
            `<button class="billRow"><span>${esc(b.customer)}<small>${esc(b.number)} · ${date(b.day)}</small></span><b>${inr(b.t.grand)} ›</b></button>`,
        )
        .join("") ||
      "<p>No matching invoices. Save a new sale to create one.</p>";
    [...$("bills").children].forEach((el, i) => {
      if (list[i]) el.onclick = () => showBill(list[i]);
    });
  };
  search.oninput();
}
function showBill(b) {
  const p = b.seller;
  modal(
    "Sales invoice",
    `<div class="paper">${validLogo(p.logo) ? '<img width="54" src="' + p.logo + '">' : ""}<h2>${esc(p.brand)}</h2><p>${esc(p.address)} ${p.gstin ? " · GSTIN " + esc(p.gstin) : ""}</p>
 <div class="row"><b>${esc(b.number)}</b>${date(b.day)}</div><p>Bill to · ${esc(b.customer)} ${esc(b.phone)}</p>
 ${b.lines.map((l) => `<div class="row"><span>${esc(l.name)}<small>${l.qty} × ${inr(Math.round(l.price * 100))}</small></span>${inr(l.qty * Math.round(l.price * 100))}</div>`).join("")}
 <section>${summaryHTML(b.t)}</section></div>
 <div id="invoiceActions"><button type="button" id="pdfSave">Download PDF</button><button type="button" onclick="window.print()">Print</button><button type="button" id="whats">Share on WhatsApp</button></div>`,
  );
  $("pdfSave").onclick = () => makePDF(b).save(b.number + ".pdf");
  $("whats").onclick = async () => {
    const pdf = makePDF(b),
      files = [
        new File([pdf.output("blob")], b.number + ".pdf", {
          type: "application/pdf",
        }),
      ];
    if (navigator.canShare?.({ files })) {
      try {
        await navigator.share({ files, title: b.number });
        return;
      } catch (e) {
        if (e.name === "AbortError") return;
      }
    }
    const digits = b.phone.replace(/\D/g, ""),
      msg = [
        p.brand,
        b.number,
        date(b.day),
        ...b.lines.map((a) => a.name + " × " + a.qty),
        "Total " + inr(b.t.grand),
      ].join("\n");
    $("err").textContent =
      "PDF downloaded. Attach it to the WhatsApp draft manually.";
    pdf.save(b.number + ".pdf");
    window.open(
      "https://wa.me/" +
        (digits.length === 10 ? "91" : "") +
        digits +
        "?text=" +
        encodeURIComponent(msg),
      "_blank",
      "noopener,noreferrer",
    );
  };
}

function mergeLines(lines) {
  const rows = new Map();
  for (const l of lines) {
    const k = JSON.stringify([l.sku, l.price]);
    if (rows.has(k)) rows.get(k).qty += l.qty;
    else rows.set(k, { ...l });
  }
  return [...rows.values()];
}
function saleable(p) {
  if (!p.lots?.length) return p.q;
  const now = dayKey(Date.now());
  return sum(p.lots, (l) => (l.exp >= now && l.mfg <= now ? l.q : 0));
}
function stockValue(p) {
  return (
    (p.unassigned ?? p.q) * p.cost +
    sum(p.lots || [], (l) => l.q * (l.cost ?? p.cost))
  );
}
function batchRows() {
  return db.p
    .flatMap((p) => {
      const lots = (p.lots || [])
        .filter((l) => l.q > 0)
        .map((l) => ({ ...l, p, status: window.batchLogic.state(l) }));
      if (p.unassigned)
        lots.push({ p, status: "Unassigned", q: p.unassigned, cost: p.cost });
      return lots;
    })
    .sort((a, b) => (a.exp || "z").localeCompare(b.exp || "z"));
}
function expiryNotice() {
  const lots = batchRows().filter((l) =>
    ["Expired", "Critical", "Near expiry"].includes(l.status),
  );
  const expired = lots.filter((l) => l.status === "Expired").length;
  return `<button class="expiryNotice" onclick="go('Batches','Alerts')">${icon("Batches")}<b>Expiry alerts <span>${lots.length}</span></b> ${expired} expired · ${lots.length - expired} due within 30 days <strong>Review ›</strong></button>`;
}
function batchPage() {
  const rows = batchRows(),
    states = ["Expired", "Critical", "Near expiry", "Safe", "Unassigned"];
  const loss = sum(
    db.logs.filter((l) => l.type === "Disposal"),
    (l) => l.qty * (l.batchCost || 0),
  );
  app.innerHTML = `<div class="hero row"><div><h1>Batches</h1><p>Earliest expiry sells first · Dates in IST</p></div><div class="flex">${admin ? btn("Export CSV", "exportLots()", "down") + btn("Receive batch", "move(undefined,true)", "add", "primary") : btn("Update stock", "move()", "swap", "primary")}</div></div>
 <div class="lotStats">${states
   .map((s, i) => {
     const group = rows.filter((l) => l.status === s);
     return `<button class="lotMetric tone${i}" data-status="${s}" aria-pressed="${filter === s}"><b>${s}</b><strong>${sum(group, (l) => l.q)}</strong><small>${["Past expiry", "0–7 days", "8–30 days", "31+ days", "No dates"][i]} · units</small></button>`;
   })
   .join("")}</div>
 ${
   admin
     ? `<p>Expired stock on hand <b>${money(
         sum(
           rows.filter((l) => l.status === "Expired"),
           (l) => l.q * (l.cost ?? l.p.cost ?? 0),
         ),
       )}</b> · Disposed at cost <b>${money(loss)}</b></p>`
     : ""
 }
 <article><div class="row"><input type="search" id="lotSearch" aria-label="Search batches" placeholder="Product, SKU or batch" value="${esc(query)}">${select(
   "Show",
   "lotStatus",
   ["", "Alerts", ...states].map((s) => [s, s || "All stock"]),
   filter,
 )}</div>
 <p>Expiry day is included. Once tracking starts, assign any remaining undated units before selling them.</p>
 <div class="scroll"><table><thead><tr><th>Product</th><th>Batch</th><th>Manufactured</th><th>Expiry</th><th>Units</th>${admin ? "<th>Unit cost</th>" : ""}<th>Status</th><th></th></tr></thead><tbody id="lotBody"></tbody></table></div></article>`;
  const status = app.querySelector("[name=lotStatus]");
  function show() {
    const list = matchingLots(rows);
    $("lotBody").innerHTML =
      list
        .map(
          (l) =>
            `<tr><td>${product(l.p)}</td><td><b>${esc(l.code || "—")}</b></td><td>${l.mfg || "—"}</td><td>${l.exp || "—"}</td><td>${l.q}</td>${admin ? "<td>" + money(l.cost ?? l.p.cost ?? 0) + "</td>" : ""}<td><span class="lotTag tone${states.indexOf(l.status)}">${l.status}</span></td><td><div class="flex">${!admin ? "" : l.status === "Expired" ? btn("Dispose", "disposeLot(" + l.p.id + ",'" + l.key + "')", "", "small") : btn(l.code ? "Reassign" : "Assign", "chooseBatch(" + l.p.id + ",'" + (l.key || "") + "')", "", "small")}${admin && l.code ? btn("Edit dates", "editLotDates(" + l.p.id + ",'" + l.key + "')", "edit", "small") : ""}</div></td></tr>`,
        )
        .join("") || '<tr><td colspan="8">No matching batches</td></tr>';
  }
  $("lotSearch").oninput = (e) => {
    query = e.target.value;
    show();
  };
  status.onchange = () => {
    filter = status.value;
    for (const el of app.querySelectorAll(".lotMetric"))
      el.setAttribute("aria-pressed", el.dataset.status === filter);
    show();
  };
  for (const el of app.querySelectorAll(".lotMetric"))
    el.onclick = () => {
      status.value = filter === el.dataset.status ? "" : el.dataset.status;
      status.onchange();
    };
  show();
}
function matchingLots(rows) {
  return rows.filter(
    (l) =>
      (!filter ||
        filter === l.status ||
        (filter === "Alerts" &&
          ["Expired", "Critical", "Near expiry"].includes(l.status))) &&
      [l.p.name, l.p.sku, l.code]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
}
function exportLots() {
  if (!admin) return;
  const rows = matchingLots(batchRows());
  if (!rows.length) return notice("No matching stock");
  downloadRows([
    [
      "Product",
      "SKU",
      "Batch",
      "Manufactured",
      "Expiry",
      "Units",
      "Unit cost INR",
      "Value INR",
      "Status",
    ],
    ...rows.map((l) => [
      l.p.name,
      l.p.sku,
      l.code || "Unassigned",
      l.mfg || "",
      l.exp || "",
      l.q,
      l.cost,
      (l.q * (l.cost ?? l.p.cost ?? 0)).toFixed(2),
      l.status,
    ]),
  ]);
}
function chooseBatch(id, key) {
  if (!admin) return;
  const p = db.p.find((a) => a.id === id);
  const src = key ? p.lots.find((l) => l.key === key) : null;
  const now = dayKey(Date.now());
  if (key && (!src || src.exp < now))
    return notice("Expired units cannot be reassigned.");
  const amount = src ? src.q : p.unassigned;
  const targets = p.lots.filter((l) => l.key !== key && l.exp >= now);
  if (!targets.length)
    return lotForm(id, true, amount, parseDay(now), key || null);
  modal(
    key ? "Reassign batch" : "Assign existing stock",
    "<p>" +
      esc(p.name) +
      " · " +
      esc(src?.code || "Unassigned") +
      " · " +
      amount +
      " units</p>" +
      select("Move to", "destination", [
        ...targets.map((l) => [
          l.key,
          l.code + " · " + l.q + " units · " + l.exp,
        ]),
        ["new", "+ New batch"],
      ]) +
      field("Units", "qty", amount, "number") +
      '<p id="movePreview"></p><p>Only correct an allocation after checking the printed batch number and dates. Total stock stays unchanged.</p>',
    (o) => {
      const n = +o.qty;
      if (!Number.isInteger(n) || n < 1 || n > amount)
        return ($("err").textContent = "Choose 1 to " + amount + " units.");
      if (o.destination === "new")
        return lotForm(id, true, n, parseDay(dayKey(Date.now())), key || null);
      const dest = targets.find((l) => l.key === o.destination);
      if (
        !dest ||
        !confirm(
          "Move " +
            n +
            " units from " +
            (src?.code || "Unassigned") +
            " to " +
            dest.code +
            "? The destination expiry and unit cost will apply.",
        )
      )
        return;
      perform(
        () => cloud.reassign(p, key || null, dest.key, n),
        "Stock reassigned",
      );
    },
    "Review transfer",
  );
  const f = dlg.querySelector("form");
  f.elements.qty.max = amount;
  f.elements.qty.min = 1;
  f.oninput = () => {
    const n = +f.elements.qty.value,
      dest = targets.find((l) => l.key === f.elements.destination.value);
    $("movePreview").textContent =
      n <= 0 || n > amount
        ? "Check quantity."
        : !dest
          ? "Enter new batch details next."
          : (src?.code || "Unassigned") +
            " → " +
            dest.code +
            " · " +
            (amount - n) +
            " left in source · " +
            (dest.q + n) +
            " in destination · " +
            money(dest.cost ?? p.cost) +
            " per unit";
    f.querySelector(".primary").textContent = dest
      ? "Review transfer"
      : "Enter batch details";
  };
  f.oninput();
}
function lotForm(
  id,
  assign,
  qty,
  day = parseDay(dayKey(Date.now())),
  sourceKey = null,
) {
  if (!admin) return;
  const p = db.p.find((a) => a.id === id);
  const src = sourceKey ? p.lots.find((l) => l.key === sourceKey) : null;
  modal(
    src
      ? "Reassign to new batch"
      : assign
        ? "Assign existing stock"
        : "Receive new batch",
    `<p>${esc(p.name)} · ${src ? esc(src.code) + " · " + src.q + " available · Total stays unchanged" : assign ? p.unassigned + " unassigned · Total stays unchanged" : "Purchase on " + date(day)}</p>
 ${field("Batch number", "code")}${field("Units", "qty", qty ?? p.unassigned, "number")}
 <div class="pair"><label>Manufactured<input type="date" name="mfg" required max="${dayKey(day)}"></label><label>Expiry<input type="date" name="exp" required max="9999-12-31"></label></div>
 ${field("Purchase cost per unit (₹)", "cost", src?.cost ?? p.cost, "number")}
 <p>Check the printed dates. Expired batches cannot be sold.</p>`,
    (o) => {
      const x = {
        code: o.code.toUpperCase(),
        mfg: o.mfg,
        exp: o.exp,
        cost: +o.cost,
      };
      try {
        window.batchLogic.checkLot(x, day);
      } catch (e) {
        return ($("err").textContent = e.message);
      }
      if (+o.qty < 1 || (assign && +o.qty > (src?.q ?? p.unassigned)))
        return ($("err").textContent = "Check the number of units.");
      if (src) {
        if (x.exp < dayKey(Date.now()) || src.exp < dayKey(Date.now()))
          return ($("err").textContent = "Cannot transfer expired stock.");
        if (p.lots.some((l) => l.code === x.code))
          return ($("err").textContent =
            "Choose an existing batch in the previous step or enter a new batch number.");
        if (
          !confirm(
            "Reassign " +
              o.qty +
              " units from " +
              src.code +
              " to " +
              x.code +
              " with expiry " +
              x.exp +
              "? Check the printed label first.",
          )
        )
          return;
      }
      if (p.lots.some((l) => l.code === x.code))
        return ($("err").textContent =
          "Batch already exists. Use Update stock to receive more.");
      if (
        x.exp < dayKey(Date.now()) &&
        !confirm("This batch has expired. Record it as blocked stock?")
      )
        return;
      perform(
        () => cloud.createLot(p, x, +o.qty, day, assign, sourceKey),
        assign ? "Batch assigned" : "Batch received",
      );
    },
    src ? "Reassign units" : assign ? "Assign units" : "Receive batch",
  );
}
function disposeLot(id, key) {
  if (!admin) return;
  const p = db.p.find((a) => a.id === id),
    l = p.lots.find((b) => b.key === key);
  modal(
    "Dispose expired units",
    `<p>${esc(p.name)} · ${esc(l.code)} · ${l.q} available</p>` +
      field("Units to remove", "qty", l.q, "number"),
    (o) => {
      if (+o.qty < 1 || +o.qty > l.q)
        return ($("err").textContent = "Check available quantity.");
      if (
        confirm(
          "Remove " +
            o.qty +
            " expired units? Loss at cost: " +
            money((l.cost ?? p.cost) * o.qty),
        )
      )
        perform(
          () =>
            cloud.moveLot(
              p,
              key,
              "Stock out",
              +o.qty,
              parseDay(dayKey(Date.now())),
              true,
            ),
          "Disposal recorded",
        );
    },
    "Review disposal",
  );
}
if (
  typeof window.setInterval === "function" &&
  typeof document !== "undefined" &&
  document.documentElement
) {
  let checkedDay = dayKey(Date.now());
  window.setInterval(() => {
    const d = dayKey(Date.now());
    if (d !== checkedDay && db && !busy && !dlg.open) {
      checkedDay = d;
      render();
    }
  }, 30000);
}

function editLotDates(id, key) {
  if (!admin) return;
  const p = db.p.find((a) => a.id === id),
    l = p?.lots.find((x) => x.key === key);
  if (!l) return;
  const receipt = db.logs.find(
    (row) =>
      row.item === key && row.type === "Stock in" && row.legacyIndex != null,
  );
  const history = db.dateCorrections?.[key] || [];
  const max = dayKey(receipt?.day ?? Date.now());
  modal(
    "Edit batch dates",
    `<p><b>${esc(p.name)} · ${esc(l.code)}</b> · ${l.q} units</p>
 <div class="pair"><label>Manufactured<input type="date" required name="mfg" max="${max}" value="${esc(l.mfg)}"></label>
 <label>Expiry<input type="date" required name="exp" max="9999-12-31" value="${esc(l.exp)}"></label></div>
 <p id="lotChange" aria-live="polite"></p>
 <p>Check the dates printed on the package. This updates expiry alerts and sale eligibility for the entire batch. Quantity, cost and past invoices stay unchanged.</p>
 ${history.length ? `<details><summary>Date history (${history.length})</summary>${history.map((h) => `<p>${esc(h.by)} · ${savedTime(h.at)} IST<br>Manufactured  ${esc(h.oldMfg)} → ${esc(h.mfg)}<br>Expiry  ${esc(h.oldExp)} → ${esc(h.exp)}</p>`).join("")}</details>` : ""}`,
    ({ mfg, exp }) => {
      if (mfg === l.mfg && exp === l.exp) return dlg.close();
      try {
        window.batchLogic.checkLot(
          { ...l, mfg, exp },
          receipt?.day ?? Date.now(),
        );
      } catch (e) {
        return ($("err").textContent = e.message);
      }
      const now = dayKey(Date.now());
      if (
        l.exp < now &&
        exp >= now &&
        !confirm(
          "This will make " +
            l.q +
            " units of " +
            l.code +
            " available for sale. Have you verified the corrected expiry " +
            exp +
            " on the package?",
        )
      )
        return;
      perform(() => cloud.correctDates(l, mfg, exp), "Batch dates updated");
    },
    "Save dates",
  );
  const f = dlg.querySelector("form");
  f.oninput = () => {
    const { mfg, exp } = f.elements;
    exp.min = mfg.value;
    const changed = mfg.value !== l.mfg || exp.value !== l.exp;
    f.querySelector(".primary").disabled = !changed;
    $("err").textContent = "";
    $("lotChange").textContent =
      exp.value && mfg.value && mfg.value <= exp.value
        ? "Status · " +
          window.batchLogic.state(l) +
          (changed
            ? " → " + window.batchLogic.state({ ...l, exp: exp.value })
            : "")
        : "Expiry must be on or after manufacture.";
  };
  f.oninput();
}
