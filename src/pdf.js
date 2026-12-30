import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
window.makePDF = (b) => {
  const doc = new jsPDF({ unit: "pt", format: "a4" }),
    p = b.seller,
    t = b.t;
  const ink = "#182338",
    accent = "#D04414",
    grey = "#526178";
  function text(s, x, y, size = 11, color = ink, bold = false, right = false) {
    doc
      .setFont("helvetica", bold ? "bold" : "normal")
      .setFontSize(size)
      .setTextColor(color)
      .text(String(s), x, y, { align: right ? "right" : "left" });
  }
  // Rasterize non-Latin labels via system fonts, preserving local scripts.
  function label(s, x, y, width, size, bold = false) {
    if (!s) return;
    doc.setFont("helvetica", bold ? "bold" : "normal").setFontSize(size);
    if (/^[ -~]+$/.test(s) && doc.getTextWidth(s) <= width)
      return text(s, x, y, size, ink, bold);
    const c = document.createElement("canvas");
    c.width = width * 3;
    c.height = size * 5;
    const ctx = c.getContext("2d");
    ctx.scale(3, 3);
    ctx.fillStyle = ink;
    ctx.font = (bold ? "bold " : "") + size + "px Arial";
    ctx.fillText(s, 0, size, width);
    doc.addImage(c.toDataURL(), "PNG", x, y - size, width, c.height / 3);
  }
  const amount = (v) =>
    (v / 100).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  doc.setFillColor(accent).rect(0, 0, 595, 7, "F");
  let x = 42;
  if (/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(p.logo)) {
    try {
      doc.addImage(p.logo, "JPEG", 42, 35, 48, 48);
      x += 56;
    } catch {}
  }
  label(p.brand, x, 65, 350 - x, 19, true);
  text("SALES INVOICE", 553, 52, 14, accent, true, true);
  text(b.number, 553, 73, 11, ink, true, true);
  text(
    new Date(b.day).toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
    553,
    91,
    10,
    grey,
    false,
    true,
  );
  (p.address.match(/.{1,62}/gu) || []).forEach((s, i) =>
    label(s, 42, 107 + i * 15, 400, 10),
  );
  if (p.gstin) text("GSTIN  " + p.gstin, 42, 156, 10, grey);
  doc.setDrawColor("#DFE4E9").line(42, 174, 553, 174);
  text("BILL TO", 42, 202, 10, grey, true);
  label(b.customer, 42, 226, 365, 14, true);
  text(b.phone, 553, 226, 11, ink, false, true);
  autoTable(doc, {
    startY: 252,
    margin: { left: 42, right: 42 },
    head: [["Product", "Qty", "Rate (INR)", "Amount (INR)"]],
    body: b.lines.map((a) => [
      "",
      a.qty,
      amount(Math.round(a.price * 100)),
      amount(Math.round(a.price * 100) * a.qty),
    ]),
    styles: { cellPadding: 11, fontSize: 10, halign: "right", textColor: ink },
    headStyles: { fillColor: ink, textColor: "#ffffff" },
    columnStyles: { 0: { cellWidth: 194 }, 1: { cellWidth: 74 } },
    didParseCell(d) {
      if (!d.column.index) d.cell.styles.halign = "left";
    },
    didDrawCell(d) {
      if (!d.column.index && d.section === "body")
        label(b.lines[d.row.index].name, d.cell.x + 11, d.cell.y + 20, 171, 10);
    },
  });
  const y = doc.lastAutoTable.finalY + 32;
  [
    ["Subtotal", t.subtotal],
    ["Discount", -t.discount],
    ["GST (" + t.gst / 100 + "%)", t.tax],
  ].forEach(([k, v], i) => {
    text(k, 295, y + i * 24, 11, grey);
    text(amount(v), 543, y + i * 24, 11, ink, false, true);
  });
  doc.setFillColor("#FFF0E9").roundedRect(284, y + 65, 269, 46, 5, 5, "F");
  text("Total (INR)", 295, y + 93, 12, ink, true);
  text(amount(t.grand), 543, y + 93, 14, accent, true, true);
  doc.line(42, 768, 553, 768);
  text("Thank you for your business.", 42, 793, 11, grey);
  text("1 / 1", 553, 793, 10, grey, false, true);
  return doc;
};
