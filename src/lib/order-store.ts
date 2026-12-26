import { useSyncExternalStore } from "react";

export type MenuItem = { id: string; name: string; price: number };
export type OrderItem = { id: string; name: string; price: number; qty: number };
export type OrderStatus = "placed" | "kitchen" | "ready";
export type Order = {
  id: number;
  tableId: string;
  items: OrderItem[];
  status: OrderStatus;
  paid: boolean;
};
export type WaiterCall = { id: number; tableId: string };
export type State = { nextId: number; orders: Order[]; calls: WaiterCall[] };

export const MENU: MenuItem[] = [
  { id: "m1", name: "Chicken Biryani", price: 450 },
  { id: "m2", name: "Beef Burger", price: 550 },
  { id: "m3", name: "Margherita Pizza", price: 900 },
  { id: "m4", name: "Chicken Karahi", price: 1200 },
  { id: "m5", name: "French Fries", price: 250 },
  { id: "m6", name: "Garlic Naan", price: 80 },
  { id: "m7", name: "Soft Drink", price: 120 },
  { id: "m8", name: "Chai", price: 100 },
];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  placed: "Waiting for reception",
  kitchen: "In kitchen",
  ready: "Ready",
};

export const money = (n: number) => `Rs ${n}`;

export const orderTotal = (order: Order) =>
  order.items.reduce((sum, i) => sum + i.price * i.qty, 0);

/** Bill for a table = total of its unpaid orders. */
export const billTotal = (orders: Order[], tableId: string) =>
  orders
    .filter((o) => o.tableId === tableId && !o.paid)
    .reduce((sum, o) => sum + orderTotal(o), 0);

const KEY = "restaurant-state-v1";
const EMPTY: State = { nextId: 1, orders: [], calls: [] };
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cached: State = EMPTY;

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
    cached = raw ? (JSON.parse(raw) as State) : EMPTY;
  } catch {
    cached = EMPTY;
  }
  return cached;
}

function update(fn: (s: State) => State) {
  const next = fn(read());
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

export function placeOrder(tableId: string, items: OrderItem[]): number | null {
  if (items.length === 0) return null;
  let createdId = 0;
  update((s) => {
    createdId = s.nextId;
    return {
      ...s,
      nextId: s.nextId + 1,
      orders: [...s.orders, { id: s.nextId, tableId, items, status: "placed", paid: false }],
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
    orders: s.orders.map((o) => (o.tableId === tableId ? { ...o, paid: true } : o)),
  }));
}
