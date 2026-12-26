import { createServerFn } from "@tanstack/react-start";
import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { getPool, isMysqlConfigured } from "./db.server";
import type {
  MenuCategory,
  MenuItem,
  Order,
  OrderItem,
  OrderStatus,
  StaffMember,
  StaffRole,
  State,
  TableConfig,
  WaiterCall,
} from "./order-store";

type OrderRow = RowDataPacket & {
  id: number;
  table_id: string;
  status: OrderStatus;
  note: string;
  paid: number;
  created_at: Date | string;
};

type OrderItemRow = RowDataPacket & {
  order_id: number;
  menu_item_id: string;
  name: string;
  price: number;
  qty: number;
};

type MenuItemRow = RowDataPacket & {
  id: string;
  name: string;
  category: MenuCategory;
  description: string;
  price: number;
  is_available: number;
};

type TableRow = RowDataPacket & {
  id: string;
  label: string;
  is_active: number;
};

type StaffRow = RowDataPacket & {
  id: number;
  name: string;
  role: StaffRole;
  pin: string;
  is_active: number;
};

type WaiterCallRow = RowDataPacket & {
  id: number;
  table_id: string;
};

export type RestaurantStateResponse =
  | { mode: "local"; state: null }
  | { mode: "mysql"; state: State }
  | { mode: "error"; message: string; state: null };

const VALID_STATUSES: ReadonlySet<OrderStatus> = new Set([
  "placed",
  "kitchen",
  "ready",
  "cancelled",
]);
const VALID_ROLES: ReadonlySet<StaffRole> = new Set(["admin", "reception", "kitchen"]);

function assertTableId(tableId: string): string {
  const clean = tableId.trim();
  if (!clean || clean.length > 20) {
    throw new Error("Invalid table ID.");
  }
  return clean;
}

export const fetchRestaurantState = createServerFn({ method: "GET" }).handler(
  async (): Promise<RestaurantStateResponse> => {
    if (!isMysqlConfigured()) {
      return { mode: "local", state: null };
    }

    try {
      const pool = getPool();
      const [orderRows] = await pool.query<OrderRow[]>(
        "SELECT id, table_id, status, note, paid, created_at FROM orders ORDER BY id ASC",
      );
      const [itemRows] = await pool.query<OrderItemRow[]>(
        `SELECT order_id, menu_item_id, name, price, qty
         FROM order_items
         ORDER BY id ASC`,
      );
      const [callRows] = await pool.query<WaiterCallRow[]>(
        "SELECT id, table_id FROM waiter_calls WHERE resolved = 0 ORDER BY id ASC",
      );
      const [menuRows] = await pool.query<MenuItemRow[]>(
        "SELECT id, name, category, description, price, is_available FROM menu_items ORDER BY id ASC",
      );
      const [tableRows] = await pool.query<TableRow[]>(
        "SELECT id, label, is_active FROM restaurant_tables ORDER BY id ASC",
      );
      const [staffRows] = await pool.query<StaffRow[]>(
        "SELECT id, name, role, pin, is_active FROM staff_users ORDER BY id ASC",
      );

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
        note: o.note ?? "",
        createdAt: o.created_at instanceof Date ? o.created_at.toISOString() : String(o.created_at),
        items: itemsByOrder.get(o.id) ?? [],
      }));

      const calls: WaiterCall[] = callRows.map((c) => ({
        id: c.id,
        tableId: c.table_id,
      }));

      const menu: MenuItem[] = menuRows.map((m) => ({
        id: m.id,
        name: m.name,
        category: m.category,
        description: m.description ?? "",
        price: Number(m.price),
        available: Boolean(m.is_available),
      }));

      const tables: TableConfig[] = tableRows.map((t) => ({
        id: t.id,
        label: t.label,
        active: Boolean(t.is_active),
      }));

      const staff: StaffMember[] = staffRows.map((s) => ({
        id: s.id,
        name: s.name,
        role: s.role,
        pin: s.pin,
        active: Boolean(s.is_active),
      }));

      return {
        mode: "mysql",
        state: { nextId: 1, orders, calls, menu, tables, staff },
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to connect to MySQL";
      return { mode: "error", message, state: null };
    }
  },
);

export const createOrderInDb = createServerFn({ method: "POST" })
  .validator((data: { tableId: string; items: OrderItem[]; note?: string }) => data)
  .handler(
    async ({ data }): Promise<{ ok: true; orderId: number } | { ok: false; mode: "local" }> => {
      if (!isMysqlConfigured()) return { ok: false, mode: "local" };

      const tableId = assertTableId(data.tableId);
      const note = (data.note ?? "").trim().slice(0, 255);
      const validItems = data.items.filter(
        (i) => i.id.trim().length > 0 && Number.isInteger(i.qty) && i.qty > 0 && i.qty <= 99,
      );
      if (validItems.length === 0) {
        throw new Error("Cannot place an empty or invalid order.");
      }

      const pool = getPool();
      const conn = await pool.getConnection();
      try {
        const ids = validItems.map((i) => i.id);
        const [menuRows] = await conn.query<MenuItemRow[]>(
          `SELECT id, name, price FROM menu_items WHERE id IN (${ids.map(() => "?").join(",")})`,
          ids,
        );
        const menuMap = new Map(menuRows.map((m) => [m.id, m]));

        await conn.beginTransaction();
        const [orderResult] = await conn.query<ResultSetHeader>(
          "INSERT INTO orders (table_id, status, note, paid) VALUES (?, 'placed', ?, 0)",
          [tableId, note],
        );
        const orderId = orderResult.insertId;

        for (const item of validItems) {
          const dbItem = menuMap.get(item.id);
          const name = dbItem?.name ?? item.name;
          const price = dbItem ? Number(dbItem.price) : Math.max(0, Math.round(item.price));
          await conn.query(
            "INSERT INTO order_items (order_id, menu_item_id, name, price, qty) VALUES (?, ?, ?, ?, ?)",
            [orderId, item.id, name, price, item.qty],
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
    },
  );

export const updateOrderStatusInDb = createServerFn({ method: "POST" })
  .validator((data: { orderId: number; status: OrderStatus }) => data)
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    if (!isMysqlConfigured()) return { ok: false };
    if (!Number.isInteger(data.orderId) || data.orderId <= 0) {
      throw new Error("Invalid order ID.");
    }
    if (!VALID_STATUSES.has(data.status)) {
      throw new Error("Invalid order status.");
    }
    const pool = getPool();
    await pool.query("UPDATE orders SET status = ? WHERE id = ?", [data.status, data.orderId]);
    return { ok: true };
  });

export const createWaiterCallInDb = createServerFn({ method: "POST" })
  .validator((data: { tableId: string }) => data)
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    if (!isMysqlConfigured()) return { ok: false };
    const tableId = assertTableId(data.tableId);
    const pool = getPool();
    const [existing] = await pool.query<WaiterCallRow[]>(
      "SELECT id, table_id FROM waiter_calls WHERE table_id = ? AND resolved = 0 LIMIT 1",
      [tableId],
    );
    if (existing.length === 0) {
      await pool.query("INSERT INTO waiter_calls (table_id, resolved) VALUES (?, 0)", [tableId]);
    }
    return { ok: true };
  });

export const resolveWaiterCallInDb = createServerFn({ method: "POST" })
  .validator((data: { callId: number }) => data)
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    if (!isMysqlConfigured()) return { ok: false };
    if (!Number.isInteger(data.callId) || data.callId <= 0) {
      throw new Error("Invalid waiter call ID.");
    }
    const pool = getPool();
    await pool.query("UPDATE waiter_calls SET resolved = 1 WHERE id = ?", [data.callId]);
    return { ok: true };
  });

export const markTablePaidInDb = createServerFn({ method: "POST" })
  .validator((data: { tableId: string }) => data)
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    if (!isMysqlConfigured()) return { ok: false };
    const tableId = assertTableId(data.tableId);
    const pool = getPool();
    await pool.query(
      "UPDATE orders SET paid = 1 WHERE table_id = ? AND paid = 0 AND status != 'cancelled'",
      [tableId],
    );
    return { ok: true };
  });

export const upsertMenuItemInDb = createServerFn({ method: "POST" })
  .validator((item: MenuItem) => item)
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    if (!isMysqlConfigured()) return { ok: false };
    const pool = getPool();
    await pool.query(
      `INSERT INTO menu_items (id, name, category, description, price, is_available)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         name = VALUES(name),
         category = VALUES(category),
         description = VALUES(description),
         price = VALUES(price),
         is_available = VALUES(is_available)`,
      [
        data.id.trim(),
        data.name.trim(),
        data.category ?? "Mains",
        (data.description ?? "").trim(),
        Math.max(0, Math.round(data.price)),
        data.available === false ? 0 : 1,
      ],
    );
    return { ok: true };
  });

export const deleteMenuItemInDb = createServerFn({ method: "POST" })
  .validator((data: { id: string }) => data)
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    if (!isMysqlConfigured()) return { ok: false };
    const pool = getPool();
    await pool.query("DELETE FROM menu_items WHERE id = ?", [data.id.trim()]);
    return { ok: true };
  });

export const upsertTableInDb = createServerFn({ method: "POST" })
  .validator((table: TableConfig) => table)
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    if (!isMysqlConfigured()) return { ok: false };
    const id = assertTableId(data.id);
    const pool = getPool();
    await pool.query(
      `INSERT INTO restaurant_tables (id, label, is_active)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE label = VALUES(label), is_active = VALUES(is_active)`,
      [id, data.label.trim() || `Table ${id}`, data.active ? 1 : 0],
    );
    return { ok: true };
  });

export const deleteTableInDb = createServerFn({ method: "POST" })
  .validator((data: { id: string }) => data)
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    if (!isMysqlConfigured()) return { ok: false };
    const pool = getPool();
    await pool.query("DELETE FROM restaurant_tables WHERE id = ?", [data.id.trim()]);
    return { ok: true };
  });

export const upsertStaffInDb = createServerFn({ method: "POST" })
  .validator((member: Omit<StaffMember, "id"> & { id?: number }) => member)
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    if (!isMysqlConfigured()) return { ok: false };
    if (!VALID_ROLES.has(data.role)) throw new Error("Invalid role.");
    const pool = getPool();
    if (data.id !== undefined) {
      await pool.query(
        "UPDATE staff_users SET name = ?, role = ?, pin = ?, is_active = ? WHERE id = ?",
        [data.name.trim(), data.role, data.pin.trim(), data.active ? 1 : 0, data.id],
      );
    } else {
      await pool.query("INSERT INTO staff_users (name, role, pin, is_active) VALUES (?, ?, ?, ?)", [
        data.name.trim(),
        data.role,
        data.pin.trim(),
        data.active ? 1 : 0,
      ]);
    }
    return { ok: true };
  });

export const deleteStaffInDb = createServerFn({ method: "POST" })
  .validator((data: { id: number }) => data)
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    if (!isMysqlConfigured()) return { ok: false };
    const pool = getPool();
    await pool.query("DELETE FROM staff_users WHERE id = ?", [data.id]);
    return { ok: true };
  });
