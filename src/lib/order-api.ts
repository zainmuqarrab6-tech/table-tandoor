import { createServerFn } from "@tanstack/react-start";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { getPool, isMysqlConfigured } from "./db.server";
import type { Order, OrderItem, OrderStatus, State, WaiterCall } from "./order-store";

type OrderRow = RowDataPacket & {
  id: number;
  table_id: string;
  status: OrderStatus;
  paid: number;
};

type OrderItemRow = RowDataPacket & {
  order_id: number;
  menu_item_id: string;
  name: string;
  price: number;
  qty: number;
};

type WaiterCallRow = RowDataPacket & {
  id: number;
  table_id: string;
};

export type RestaurantStateResponse =
  | { mode: "local"; state: null }
  | { mode: "mysql"; state: State }
  | { mode: "error"; message: string; state: null };

export const fetchRestaurantState = createServerFn({ method: "GET" }).handler(
  async (): Promise<RestaurantStateResponse> => {
    if (!isMysqlConfigured()) {
      return { mode: "local", state: null };
    }

    try {
      const pool = getPool();
      const [orderRows] = await pool.query<OrderRow[]>(
        "SELECT id, table_id, status, paid FROM orders WHERE paid = 0 ORDER BY id ASC",
      );
      const [itemRows] = await pool.query<OrderItemRow[]>(
        `SELECT oi.order_id, oi.menu_item_id, oi.name, oi.price, oi.qty
         FROM order_items oi
         INNER JOIN orders o ON o.id = oi.order_id
         WHERE o.paid = 0
         ORDER BY oi.id ASC`,
      );
      const [callRows] = await pool.query<WaiterCallRow[]>(
        "SELECT id, table_id FROM waiter_calls WHERE resolved = 0 ORDER BY id ASC",
      );

      // Group line items under their parent order id.
      const itemsByOrder = new Map<number, OrderItem[]>();
      for (const row of itemRows) {
        const list = itemsByOrder.get(row.order_id) ?? [];
        list.push({
          id: row.menu_item_id,
          name: row.name,
          price: Number(row.price),
          qty: Number(row.qty),
        });
        itemsByOrder.set(row.order_id, list);
      }

      const orders: Order[] = orderRows.map((o) => ({
        id: o.id,
        tableId: o.table_id,
        status: o.status,
        paid: Boolean(o.paid),
        items: itemsByOrder.get(o.id) ?? [],
      }));

      const calls: WaiterCall[] = callRows.map((c) => ({
        id: c.id,
        tableId: c.table_id,
      }));

      return {
        mode: "mysql",
        state: { nextId: 1, orders, calls },
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to connect to MySQL";
      return { mode: "error", message, state: null };
    }
  },
);

export const createOrderInDb = createServerFn({ method: "POST" })
  .inputValidator((data: { tableId: string; items: OrderItem[] }) => data)
  .handler(async ({ data }): Promise<{ ok: true; orderId: number } | { ok: false; mode: "local" }> => {
    if (!isMysqlConfigured()) return { ok: false, mode: "local" };
    if (data.items.length === 0) throw new Error("Cannot place an empty order.");

    const pool = getPool();
    const conn = await pool.getConnection();
    try {
      // Transaction ensures either BOTH the order and all its items save, or neither does.
      await conn.beginTransaction();
      const [orderResult] = await conn.query<ResultSetHeader>(
        "INSERT INTO orders (table_id, status, paid) VALUES (?, 'placed', 0)",
        [data.tableId],
      );
      const orderId = orderResult.insertId;

      for (const item of data.items) {
        await conn.query(
          "INSERT INTO order_items (order_id, menu_item_id, name, price, qty) VALUES (?, ?, ?, ?, ?)",
          [orderId, item.id, item.name, item.price, item.qty],
        );
      }

      await conn.commit();
      return { ok: true, orderId };
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  });

export const updateOrderStatusInDb = createServerFn({ method: "POST" })
  .inputValidator((data: { orderId: number; status: OrderStatus }) => data)
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    if (!isMysqlConfigured()) return { ok: false };
    const pool = getPool();
    await pool.query("UPDATE orders SET status = ? WHERE id = ?", [data.status, data.orderId]);
    return { ok: true };
  });

export const createWaiterCallInDb = createServerFn({ method: "POST" })
  .inputValidator((data: { tableId: string }) => data)
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    if (!isMysqlConfigured()) return { ok: false };
    const pool = getPool();
    const [existing] = await pool.query<WaiterCallRow[]>(
      "SELECT id, table_id FROM waiter_calls WHERE table_id = ? AND resolved = 0 LIMIT 1",
      [data.tableId],
    );
    if (existing.length === 0) {
      await pool.query("INSERT INTO waiter_calls (table_id, resolved) VALUES (?, 0)", [data.tableId]);
    }
    return { ok: true };
  });

export const resolveWaiterCallInDb = createServerFn({ method: "POST" })
  .inputValidator((data: { callId: number }) => data)
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    if (!isMysqlConfigured()) return { ok: false };
    const pool = getPool();
    await pool.query("UPDATE waiter_calls SET resolved = 1 WHERE id = ?", [data.callId]);
    return { ok: true };
  });

export const markTablePaidInDb = createServerFn({ method: "POST" })
  .inputValidator((data: { tableId: string }) => data)
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    if (!isMysqlConfigured()) return { ok: false };
    const pool = getPool();
    await pool.query("UPDATE orders SET paid = 1 WHERE table_id = ? AND paid = 0", [data.tableId]);
    return { ok: true };
  });
