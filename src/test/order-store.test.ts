import { describe, expect, it } from "vitest";
import { billTotal, type Order } from "@/lib/order-store";

const order = (id: number, tableId: string, paid: boolean, price: number, qty: number): Order => ({
  id,
  tableId,
  paid,
  status: "placed",
  items: [{ id: "x", name: "X", price, qty }],
});

describe("billTotal", () => {
  it("adds price x quantity of the table's unpaid orders only", () => {
    const orders = [
      order(1, "1", false, 450, 2),
      order(2, "1", false, 100, 1),
      order(3, "1", true, 900, 1),
      order(4, "2", false, 550, 1),
    ];
    expect(billTotal(orders, "1")).toBe(1000);
    expect(billTotal(orders, "2")).toBe(550);
    expect(billTotal(orders, "3")).toBe(0);
  });
});
