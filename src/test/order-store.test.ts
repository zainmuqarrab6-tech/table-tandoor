import { beforeEach, describe, expect, it } from "vitest";
import {
  billTotal,
  callWaiter,
  dismissCall,
  markTablePaid,
  orderTotal,
  placeOrder,
  setOrderStatus,
  type Order,
} from "@/lib/order-store";

const order = (id: number, tableId: string, paid: boolean, price: number, qty: number): Order => ({
  id,
  tableId,
  paid,
  status: "placed",
  items: [{ id: "x", name: "X", price, qty }],
});

describe("order-store helpers", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("adds price x quantity for a single order", () => {
    const o: Order = {
      id: 1,
      tableId: "1",
      paid: false,
      status: "placed",
      items: [
        { id: "m1", name: "Chicken Biryani", price: 450, qty: 2 },
        { id: "m8", name: "Chai", price: 100, qty: 3 },
      ],
    };
    expect(orderTotal(o)).toBe(1200);
  });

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

  it("returns null for an empty order and sequential ids for placed orders", () => {
    expect(placeOrder("1", [])).toBeNull();
    const first = placeOrder("1", [{ id: "m1", name: "Chicken Biryani", price: 450, qty: 1 }]);
    const second = placeOrder("2", [{ id: "m2", name: "Beef Burger", price: 550, qty: 1 }]);
    expect(first).not.toBeNull();
    expect(second).toBe((first ?? 0) + 1);
  });

  it("moves orders through placed -> kitchen -> ready and marks table paid", () => {
    const id = placeOrder("7", [{ id: "m4", name: "Chicken Karahi", price: 1200, qty: 1 }]);
    expect(id).not.toBeNull();

    setOrderStatus(id!, "kitchen");
    let raw = JSON.parse(window.localStorage.getItem("restaurant-state-v1") ?? "{}") as {
      orders: Order[];
    };
    expect(raw.orders.find((o) => o.id === id)?.status).toBe("kitchen");

    setOrderStatus(id!, "ready");
    raw = JSON.parse(window.localStorage.getItem("restaurant-state-v1") ?? "{}") as {
      orders: Order[];
    };
    expect(raw.orders.find((o) => o.id === id)?.status).toBe("ready");

    markTablePaid("7");
    raw = JSON.parse(window.localStorage.getItem("restaurant-state-v1") ?? "{}") as {
      orders: Order[];
    };
    expect(raw.orders.find((o) => o.id === id)?.paid).toBe(true);
  });

  it("deduplicates waiter calls per table and dismisses cleanly", () => {
    callWaiter("9");
    callWaiter("9");
    let raw = JSON.parse(window.localStorage.getItem("restaurant-state-v1") ?? "{}") as {
      calls: { id: number; tableId: string }[];
    };
    const tableCalls = raw.calls.filter((c) => c.tableId === "9");
    expect(tableCalls).toHaveLength(1);

    dismissCall(tableCalls[0]!.id);
    raw = JSON.parse(window.localStorage.getItem("restaurant-state-v1") ?? "{}") as {
      calls: { id: number; tableId: string }[];
    };
    expect(raw.calls.filter((c) => c.tableId === "9")).toHaveLength(0);
  });
});
