import { useCallback, useEffect, useState } from "react";
import {
  createOrderInDb,
  createWaiterCallInDb,
  deleteMenuItemInDb,
  deleteStaffInDb,
  deleteTableInDb,
  fetchRestaurantState,
  markTablePaidInDb,
  resolveWaiterCallInDb,
  updateOrderStatusInDb,
  upsertMenuItemInDb,
  upsertStaffInDb,
  upsertTableInDb,
} from "./order-api";
import {
  DEFAULT_STAFF,
  DEFAULT_TABLES,
  MENU,
  callWaiter as callWaiterLocal,
  deleteMenuItemLocal,
  deleteStaffLocal,
  deleteTableLocal,
  dismissCall as dismissCallLocal,
  markTablePaid as markTablePaidLocal,
  placeOrder as placeOrderLocal,
  setOrderStatus as setOrderStatusLocal,
  upsertMenuItemLocal,
  upsertStaffLocal,
  upsertTableLocal,
  useRestaurant,
  type MenuItem,
  type OrderItem,
  type OrderStatus,
  type StaffMember,
  type State,
  type TableConfig,
} from "./order-store";

export type DataMode = "checking" | "local" | "mysql" | "error";

const POLL_MS = 3000;

/**
 * Unified data hook for Customer Menu, Reception, Kitchen, QR, and Admin Portal.
 * - If MySQL is configured in `.env`, syncs across all devices via server functions (polling every 3s).
 * - If `.env` is not configured yet, smoothly falls back to `localStorage` demo mode.
 */
export function useRestaurantSync() {
  const localState = useRestaurant();
  const [mode, setMode] = useState<DataMode>("checking");
  const [dbState, setDbState] = useState<State>({
    nextId: 1,
    orders: [],
    calls: [],
    menu: MENU,
    tables: DEFAULT_TABLES,
    staff: DEFAULT_STAFF,
  });
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetchRestaurantState();
      if (res.mode === "mysql" && res.state) {
        setDbState(res.state);
        setMode("mysql");
        setError(null);
      } else if (res.mode === "local") {
        setMode("local");
        setError(null);
      } else {
        setMode("error");
        setError(res.message);
      }
    } catch (err) {
      setMode("error");
      setError(err instanceof Error ? err.message : "Could not reach server");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (mode !== "mysql") return;
    const timer = window.setInterval(() => {
      void refresh();
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [mode, refresh]);

  const placeOrder = useCallback(
    async (tableId: string, items: OrderItem[], note = ""): Promise<number | null> => {
      if (mode === "mysql") {
        const res = await createOrderInDb({ data: { tableId, items, note } });
        if (res.ok) {
          await refresh();
          return res.orderId;
        }
      }
      return placeOrderLocal(tableId, items, note);
    },
    [mode, refresh],
  );

  const setOrderStatus = useCallback(
    async (orderId: number, status: OrderStatus) => {
      if (mode === "mysql") {
        await updateOrderStatusInDb({ data: { orderId, status } });
        await refresh();
        return;
      }
      setOrderStatusLocal(orderId, status);
    },
    [mode, refresh],
  );

  const callWaiter = useCallback(
    async (tableId: string) => {
      if (mode === "mysql") {
        await createWaiterCallInDb({ data: { tableId } });
        await refresh();
        return;
      }
      callWaiterLocal(tableId);
    },
    [mode, refresh],
  );

  const dismissCall = useCallback(
    async (callId: number) => {
      if (mode === "mysql") {
        await resolveWaiterCallInDb({ data: { callId } });
        await refresh();
        return;
      }
      dismissCallLocal(callId);
    },
    [mode, refresh],
  );

  const markTablePaid = useCallback(
    async (tableId: string) => {
      if (mode === "mysql") {
        await markTablePaidInDb({ data: { tableId } });
        await refresh();
        return;
      }
      markTablePaidLocal(tableId);
    },
    [mode, refresh],
  );

  const upsertMenuItem = useCallback(
    async (item: MenuItem) => {
      if (mode === "mysql") {
        await upsertMenuItemInDb({ data: item });
        await refresh();
        return;
      }
      upsertMenuItemLocal(item);
    },
    [mode, refresh],
  );

  const deleteMenuItem = useCallback(
    async (id: string) => {
      if (mode === "mysql") {
        await deleteMenuItemInDb({ data: { id } });
        await refresh();
        return;
      }
      deleteMenuItemLocal(id);
    },
    [mode, refresh],
  );

  const upsertTable = useCallback(
    async (table: TableConfig) => {
      if (mode === "mysql") {
        await upsertTableInDb({ data: table });
        await refresh();
        return;
      }
      upsertTableLocal(table);
    },
    [mode, refresh],
  );

  const deleteTable = useCallback(
    async (id: string) => {
      if (mode === "mysql") {
        await deleteTableInDb({ data: { id } });
        await refresh();
        return;
      }
      deleteTableLocal(id);
    },
    [mode, refresh],
  );

  const upsertStaff = useCallback(
    async (member: Omit<StaffMember, "id"> & { id?: number }) => {
      if (mode === "mysql") {
        await upsertStaffInDb({ data: member });
        await refresh();
        return;
      }
      upsertStaffLocal(member);
    },
    [mode, refresh],
  );

  const deleteStaff = useCallback(
    async (id: number) => {
      if (mode === "mysql") {
        await deleteStaffInDb({ data: { id } });
        await refresh();
        return;
      }
      deleteStaffLocal(id);
    },
    [mode, refresh],
  );

  const activeState = mode === "mysql" ? dbState : localState;

  return {
    state: activeState,
    menu: activeState.menu ?? MENU,
    tables: activeState.tables ?? DEFAULT_TABLES,
    staff: activeState.staff ?? DEFAULT_STAFF,
    mode,
    error,
    refresh,
    placeOrder,
    setOrderStatus,
    callWaiter,
    dismissCall,
    markTablePaid,
    upsertMenuItem,
    deleteMenuItem,
    upsertTable,
    deleteTable,
    upsertStaff,
    deleteStaff,
  };
}
