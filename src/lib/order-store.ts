import { useSyncExternalStore } from "react";

export type MenuCategory = "Mains" | "Sides" | "Drinks";
export type MenuItem = {
  id: string;
  name: string;
  price: number;
  category?: MenuCategory;
  description?: string;
  available?: boolean;
};
export type OrderItem = { id: string; name: string; price: number; qty: number };
export type OrderStatus = "placed" | "kitchen" | "ready" | "cancelled";
export type Order = {
  id: number;
  tableId: string;
  items: OrderItem[];
  status: OrderStatus;
  paid: boolean;
  note?: string;
  createdAt?: string;
};
export type WaiterCall = { id: number; tableId: string };
export type StaffRole = "admin" | "reception" | "kitchen";
export type StaffMember = {
  id: number;
  name: string;
  role: StaffRole;
  pin: string;
  active: boolean;
};
export type TableConfig = {
  id: string;
  label: string;
  active: boolean;
};

export type State = {
  nextId: number;
  orders: Order[];
  calls: WaiterCall[];
  menu?: MenuItem[];
  tables?: TableConfig[];
  staff?: StaffMember[];
};

export const MENU: MenuItem[] = [
  {
    id: "m1",
    name: "Chicken Biryani",
    price: 450,
    category: "Mains",
    description: "Fragrant basmati rice with spiced chicken.",
    available: true,
  },
  {
    id: "m2",
    name: "Beef Burger",
    price: 550,
    category: "Mains",
    description: "Grilled beef patty, cheese, lettuce and tomato.",
    available: true,
  },
  {
    id: "m3",
    name: "Margherita Pizza",
    price: 900,
    category: "Mains",
    description: "Tomato, mozzarella and fresh basil.",
    available: true,
  },
  {
    id: "m4",
    name: "Chicken Karahi",
    price: 1200,
    category: "Mains",
    description: "Chicken cooked in tomato, ginger and chillies.",
    available: true,
  },
  {
    id: "m5",
    name: "French Fries",
    price: 250,
    category: "Sides",
    description: "Crispy golden fries, lightly salted.",
    available: true,
  },
  {
    id: "m6",
    name: "Garlic Naan",
    price: 80,
    category: "Sides",
    description: "Soft naan with garlic and herbs.",
    available: true,
  },
  {
    id: "m7",
    name: "Soft Drink",
    price: 120,
    category: "Drinks",
    description: "Chilled and served with ice.",
    available: true,
  },
  {
    id: "m8",
    name: "Chai",
    price: 100,
    category: "Drinks",
    description: "Hot milk tea, freshly brewed.",
    available: true,
  },
];

export const DEFAULT_TABLES: TableConfig[] = [
  { id: "1", label: "Table 1", active: true },
  { id: "2", label: "Table 2", active: true },
  { id: "3", label: "Table 3", active: true },
];

export const DEFAULT_STAFF: StaffMember[] = [
  { id: 1, name: "Owner / Admin", role: "admin", pin: "1234", active: true },
  { id: 2, name: "Reception Desk", role: "reception", pin: "1111", active: true },
  { id: 3, name: "Main Kitchen", role: "kitchen", pin: "2222", active: true },
];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  placed: "Waiting for reception",
  kitchen: "In kitchen",
  ready: "Ready",
  cancelled: "Cancelled",
};

export const money = (n: number) => `Rs ${n}`;

export const orderTotal = (order: Order) =>
  order.items.reduce((sum, i) => sum + i.price * i.qty, 0);

/** Bill for a table = total of its unpaid, non-cancelled orders. */
export const billTotal = (orders: Order[], tableId: string) =>
  orders
    .filter((o) => o.tableId === tableId && !o.paid && o.status !== "cancelled")
    .reduce((sum, o) => sum + orderTotal(o), 0);

const KEY = "restaurant-state-v1";
const EMPTY: State = {
  nextId: 10,
  orders: [],
  calls: [],
  menu: MENU,
  tables: DEFAULT_TABLES,
  staff: DEFAULT_STAFF,
};
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cached: State = EMPTY;

function normalizeState(rawState: Partial<State>): State {
  return {
    nextId: typeof rawState.nextId === "number" ? rawState.nextId : 10,
    orders: Array.isArray(rawState.orders) ? rawState.orders : [],
    calls: Array.isArray(rawState.calls) ? rawState.calls : [],
    menu: Array.isArray(rawState.menu) ? rawState.menu : MENU,
    tables: Array.isArray(rawState.tables) ? rawState.tables : DEFAULT_TABLES,
    staff: Array.isArray(rawState.staff) ? rawState.staff : DEFAULT_STAFF,
  };
}

function read(): State {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    return cached;
  }
  if (raw === cachedRaw) return cached;
  cachedRaw = raw;
  try {
    cached = raw ? normalizeState(JSON.parse(raw) as Partial<State>) : EMPTY;
  } catch {
    cached = EMPTY;
  }
  return cached;
}

function update(fn: (s: State) => State) {
  const next = normalizeState(fn(read()));
  const raw = JSON.stringify(next);
  try {
    window.localStorage.setItem(KEY, raw);
  } catch {
    // storage unavailable: keep working in this tab only
  }
  cachedRaw = raw;
  cached = next;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useRestaurant(): State {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function placeOrder(tableId: string, items: OrderItem[], note = ""): number | null {
  if (items.length === 0) return null;
  let createdId = 0;
  const cleanNote = note.trim().slice(0, 255);
  update((s) => {
    createdId = s.nextId;
    return {
      ...s,
      nextId: s.nextId + 1,
      orders: [
        ...s.orders,
        {
          id: s.nextId,
          tableId,
          items,
          status: "placed",
          paid: false,
          note: cleanNote,
          createdAt: new Date().toISOString(),
        },
      ],
    };
  });
  return createdId;
}

export function setOrderStatus(orderId: number, status: OrderStatus) {
  update((s) => ({
    ...s,
    orders: s.orders.map((o) => (o.id === orderId ? { ...o, status } : o)),
  }));
}

export function callWaiter(tableId: string) {
  update((s) =>
    s.calls.some((c) => c.tableId === tableId)
      ? s
      : { ...s, nextId: s.nextId + 1, calls: [...s.calls, { id: s.nextId, tableId }] },
  );
}

export function dismissCall(callId: number) {
  update((s) => ({ ...s, calls: s.calls.filter((c) => c.id !== callId) }));
}

export function markTablePaid(tableId: string) {
  update((s) => ({
    ...s,
    orders: s.orders.map((o) =>
      o.tableId === tableId && o.status !== "cancelled" ? { ...o, paid: true } : o,
    ),
  }));
}

export function upsertMenuItemLocal(item: MenuItem) {
  update((s) => {
    const current = s.menu ?? MENU;
    const exists = current.some((m) => m.id === item.id);
    const menu = exists ? current.map((m) => (m.id === item.id ? item : m)) : [...current, item];
    return { ...s, menu };
  });
}

export function deleteMenuItemLocal(id: string) {
  update((s) => ({
    ...s,
    menu: (s.menu ?? MENU).filter((m) => m.id !== id),
  }));
}

export function upsertTableLocal(table: TableConfig) {
  update((s) => {
    const current = s.tables ?? DEFAULT_TABLES;
    const exists = current.some((t) => t.id === table.id);
    const tables = exists
      ? current.map((t) => (t.id === table.id ? table : t))
      : [...current, table];
    return { ...s, tables };
  });
}

export function deleteTableLocal(id: string) {
  update((s) => ({
    ...s,
    tables: (s.tables ?? DEFAULT_TABLES).filter((t) => t.id !== id),
  }));
}

export function upsertStaffLocal(member: Omit<StaffMember, "id"> & { id?: number }) {
  update((s) => {
    const current = s.staff ?? DEFAULT_STAFF;
    if (member.id !== undefined) {
      return {
        ...s,
        staff: current.map((st) => (st.id === member.id ? { ...member, id: member.id } : st)),
      };
    }
    const nextStaffId = Math.max(0, ...current.map((st) => st.id)) + 1;
    return {
      ...s,
      staff: [...current, { ...member, id: nextStaffId }],
    };
  });
}

export function deleteStaffLocal(id: number) {
  update((s) => ({
    ...s,
    staff: (s.staff ?? DEFAULT_STAFF).filter((st) => st.id !== id),
  }));
}
