import { orderTotal, type Order } from "./order-store";

/** Returns minutes elapsed since an ISO timestamp (or 0 if missing/invalid). */
export function elapsedMinutes(iso?: string, nowMs = Date.now()): number {
  if (!iso) return 0;
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return 0;
  return Math.max(0, Math.floor((nowMs - t) / 60_000));
}

/** Human-friendly elapsed label like "Just now", "3m ago", "1h 12m ago". */
export function formatElapsed(iso?: string, nowMs = Date.now()): string {
  if (!iso) return "";
  const mins = elapsedMinutes(iso, nowMs);
  if (mins <= 0) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs}h ${rem}m ago` : `${hrs}h ago`;
}

function csvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/** Builds a spreadsheet-ready CSV string from orders. */
export function ordersToCsv(orders: Order[]): string {
  const header = ["Order ID", "Table", "Status", "Paid", "Items", "Note", "Total (Rs)", "Created"];
  const rows = orders.map((o) => [
    csvCell(o.id),
    csvCell(o.tableId),
    csvCell(o.status),
    csvCell(o.paid ? "Yes" : "No"),
    csvCell(o.items.map((i) => `${i.qty} x ${i.name}`).join("; ")),
    csvCell(o.note ?? ""),
    csvCell(orderTotal(o)),
    csvCell(o.createdAt ?? ""),
  ]);
  return [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
}
