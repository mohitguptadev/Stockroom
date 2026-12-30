const $ = (id) => document.getElementById(id),
  esc = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;")
      .replaceAll(">", "&gt;");
const paths = {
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
const low = () => db.p.filter((a) => a.q <= a.min).sort((a, b) => a.q - b.q);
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
            money(sum(db.p, (a) => a.q * a.cost)),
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
        alerts.filter((a) => !a.q).length + " out of stock",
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
          (a.q ? "warn" : "bad") +
          '">' +
          (a.q ? a.q + " left" : "Out of stock") +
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
  !a.q ? "Out of stock" : a.q <= a.min ? "Low stock" : "In stock";
const supplier = (a) => db.s.find((b) => b.id == a.sid)?.name || "Unassigned";
function records() {
  if (page == "Activity")
    return selectedLogs().map((l) => [
      esc(l.name),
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
        (filter == "Low stock" && a.q <= a.min),
    )
    .map((a) => [
      product(a),
      esc(a.cat),
      ...(admin ? [esc(supplier(a))] : []),
      a.q,
      money(a.price),
      '<span class="tag ' +
        (!a.q ? "bad" : a.q <= a.min ? "warn" : "") +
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
      ...(admin ? ["Suppliers", "Team"] : []),
      "Activity",
    ]
      .map((k) => btn(k, "go('" + k + "')", k, k == page ? "active" : ""))
      .join("") +
    '</nav><div class="flex">' +
    themeButton() +
    btn("", "go('Inventory','Low stock')", "bell", "bare") +
    btn(esc(me.name.slice(0, 2).toUpperCase()), "settings()", "", "avatar") +
    "</div>";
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
    (home ? dashboard() : "<br>") +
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
    for (let k in o) o[k] = o[k].trim();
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
      (id == null ? field("Opening quantity", "q", 0, "number") : "") +
      field("Low stock threshold", "min", a.min ?? 5, "number") +
      (id != null && !a.q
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
function move(id) {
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
      perform(
        () => cloud.movement(a, o.type, n, dayValue),
        "Stock movement recorded",
      );
    },
    "Confirm movement",
  );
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
      '</p><br><button type="button" onclick="logout()">Sign out</button>',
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
      if (product) row.profit += l.total - product.cost * l.qty;
      else row.missing = true;
    }
  }
  app.innerHTML =
    '<div class="row"><div><h1>Team & access</h1><p>Manage who can use this inventory.</p></div>' +
    btn("Add employee", "addEmployee()", "add", "primary") +
    "</div><br><article><h2>Members</h2><p>New employees use Set or reset password on the sign-in page. Removing access keeps historical activity.</p><br>" +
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
function addEmployee() {
  modal(
    "Add employee",
    field("Full name", "name") +
      field("Work email", "email", "", "email") +
      roles("Staff") +
      "<p>Use a new email address. The employee sets their own password on the sign-in page. Admins can see costs, edit products and manage staff.</p>",
    (o) => {
      if (!o.name) return (err.textContent = "Enter a name.");
      if (!confirm("Create " + o.role + " access for " + o.email + "?")) return;
      perform(
        () => cloud.enrol(o),
        "Added. Ask them to use Set or reset password.",
      );
    },
    "Create account",
  );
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
          " from this team? Firebase sign-in remains. Use Disable for temporary suspension.",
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
  if (dlg.open) {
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
    await action();
    if (id === session) notice(msg);
  } catch (e) {
    if (id === session)
      notice(
        e.code === "auth/email-already-in-use"
          ? "Email already registered. Use an existing member or a new address."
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
      " IST. This changes reporting dates only. Stock stays the same.</p>",
    (o) => {
      const dayValue = parseDay(o.date);
      if (dayValue == null)
        return (err.textContent = "Choose today or an earlier date.");
      if (dayKey(row.day ?? row.time) === o.date) return dlg.close();
      perform(
        () => cloud.changeDate(row, dayValue, revision),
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
    ["", "Sale", "Stock in", "Stock out", "Opening"]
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
