import { describe, expect, it } from "vitest";
import { elapsedMinutes, formatElapsed, ordersToCsv } from "@/lib/format-time";
import type { Order } from "@/lib/order-store";

describe("format-time & CSV helpers", () => {
  const base = Date.parse("2026-12-26T18:00:00.000Z");

  it("formats elapsed minutes accurately", () => {
    expect(elapsedMinutes("2026-12-26T17:59:30.000Z", base)).toBe(0);
    expect(formatElapsed("2026-12-26T17:59:30.000Z", base)).toBe("Just now");
    expect(formatElapsed("2026-12-26T17:48:00.000Z", base)).toBe("12m ago");
    expect(formatElapsed("2026-12-26T16:45:00.000Z", base)).toBe("1h 15m ago");
    expect(formatElapsed("2026-12-26T16:00:00.000Z", base)).toBe("2h ago");
  });

  it("exports orders to properly escaped CSV", () => {
    const orders: Order[] = [
      {
        id: 1,
        tableId: "3",
        status: "ready",
        paid: true,
        note: 'less spicy, "extra" raita',
        createdAt: "2026-12-26T17:50:00.000Z",
        items: [{ id: "m1", name: "Chicken Biryani", price: 450, qty: 2 }],
      },
    ];
    const csv = ordersToCsv(orders);
    expect(csv).toContain("Order ID,Table,Status,Paid,Items,Note,Total (Rs),Created");
    expect(csv).toContain('"less spicy, ""extra"" raita"');
    expect(csv).toContain(",900,");
  });
});
