// Dates are calendar days in India, including the complete expiry day.
export const today = (ms = Date.now()) =>
  new Date(ms + 19800000).toISOString().slice(0, 10);
export function state(l, now = today()) {
  if (!l.code) return "Unassigned";
  const days = (Date.parse(l.exp) - Date.parse(now)) / 86400000;
  return days < 0
    ? "Expired"
    : days <= 7
      ? "Critical"
      : days <= 30
        ? "Near expiry"
        : "Safe";
}
export function checkLot(x, day) {
  if (!/^[A-Z0-9][A-Z0-9 ._/-]{0,39}$/.test(x.code))
    throw Error("Check batch number (letters, digits, spaces, . / _ -).");
  for (const v of [x.mfg, x.exp])
    if (
      !/^\d{4}-\d\d-\d\d$/.test(v) ||
      !Number.isFinite(Date.parse(v)) ||
      new Date(v).toISOString().slice(0, 10) !== v
    )
      throw Error("Check both batch dates.");
  if (x.mfg > today(day) || x.exp < x.mfg)
    throw Error("Manufacturing must be on or before receipt and expiry.");
  if (!Number.isFinite(x.cost) || x.cost < 0 || x.cost > 10000000)
    throw Error("Invalid unit cost.");
}
export function allocate(p, n, day = Date.now(), now = today()) {
  if (!Number.isInteger(n) || n < 1) throw Error("Invalid quantity.");
  const lots = p.lots?.length ? p.lots : [{ key: String(p.id), q: p.q }];
  const eligible = lots
    .filter(
      (l) => l.q > 0 && (!l.code || (l.exp >= now && l.mfg <= today(day))),
    )
    .sort((a, b) => a.exp.localeCompare(b.exp) || a.code.localeCompare(b.code));
  const parts = [];
  for (const l of eligible) {
    const qty = Math.min(n, l.q);
    parts.push({ key: l.key, code: l.code || "", qty });
    n -= qty;
    if (!n) break;
  }
  if (n)
    throw Error(
      p.name +
        ": insufficient saleable stock. Check expiry, dates and unassigned units.",
    );
  return parts;
}
export function assemble(items, meta) {
  const map = new Map(items.map((a) => [a.key, a]));
  return items
    .filter((a) => a.parent == null && !a.kind)
    .map((a) => {
      const lots = (map.get("lots_" + a.id)?.lotKeys || [])
        .map((k) => map.get(k))
        .filter(Boolean)
        .map((l) => ({ ...l, cost: meta.lotCosts?.[l.key] }));
      const p = {
        ...meta.p.find((b) => b.id === a.id),
        ...a,
        unassigned: a.q,
        lots,
        q: a.q + lots.reduce((s, l) => s + l.q, 0),
      };
      return p;
    })
    .sort((a, b) => a.id - b.id);
}
