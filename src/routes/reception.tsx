import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  BellRing,
  ChefHat,
  Clock,
  LogOut,
  Printer,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Volume2,
  VolumeX,
  XCircle,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PageHeader, SectionTitle, StatusBadge, cardClass } from "@/components/app-ui";
import { StaffGate } from "@/components/staff-gate";
import { Button } from "@/components/ui/button";
import { elapsedMinutes, formatElapsed } from "@/lib/format-time";
import { STATUS_LABEL, billTotal, money, orderTotal, type OrderStatus } from "@/lib/order-store";
import { playAlertChime } from "@/lib/sound";
import { useRestaurantSync } from "@/lib/use-restaurant-sync";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/reception")({
  head: () => ({
    meta: [
      { title: "Reception — Table Tandoor" },
      { name: "description", content: "See orders, waiter calls and table bills." },
      { property: "og:title", content: "Reception — Table Tandoor" },
      { property: "og:description", content: "See orders, waiter calls and table bills." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ReceptionPage,
});

const STATUS_PRIORITY = { placed: 0, kitchen: 1, ready: 2, cancelled: 3 } as const;

function ReceptionPage() {
  const sync = useRestaurantSync();
  return (
    <StaffGate allowedRoles={["reception"]} staff={sync.staff} title="Reception">
      {(session, logout) => (
        <ReceptionContent sync={sync} isAdmin={session.role === "admin"} logout={logout} />
      )}
    </StaffGate>
  );
}

function ReceptionContent({
  sync,
  isAdmin,
  logout,
}: {
  sync: ReturnType<typeof useRestaurantSync>;
  isAdmin: boolean;
  logout: () => void;
}) {
  const { state, mode, error, refresh, setOrderStatus, dismissCall, markTablePaid } = sync;
  const [soundOn, setSoundOn] = useState(true);
  const [printTableId, setPrintTableId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"all" | Exclude<OrderStatus, "cancelled">>(
    "all",
  );
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const openOrders = [...state.orders]
    .filter((o) => !o.paid && o.status !== "cancelled")
    .sort((a, b) => STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status] || a.id - b.id);
  const filteredOrders =
    statusFilter === "all" ? openOrders : openOrders.filter((o) => o.status === statusFilter);
  const tables = [...new Set(openOrders.map((o) => o.tableId))];
  const newCount = openOrders.filter((o) => o.status === "placed").length;
  const kitchenCount = openOrders.filter((o) => o.status === "kitchen").length;
  const readyCount = openOrders.filter((o) => o.status === "ready").length;

  // Play gentle chimes when new orders or waiter calls arrive.
  const prevNewCount = useRef<number | null>(null);
  const prevCallCount = useRef<number | null>(null);

  useEffect(() => {
    if (prevNewCount.current !== null && newCount > prevNewCount.current && soundOn) {
      playAlertChime("order");
    }
    prevNewCount.current = newCount;
  }, [newCount, soundOn]);

  useEffect(() => {
    if (prevCallCount.current !== null && state.calls.length > prevCallCount.current && soundOn) {
      playAlertChime("call");
    }
    prevCallCount.current = state.calls.length;
  }, [state.calls.length, soundOn]);

  const handlePrintBill = (tableId: string) => {
    setPrintTableId(tableId);
    window.setTimeout(() => {
      window.print();
    }, 100);
  };

  const printOrders = printTableId ? openOrders.filter((o) => o.tableId === printTableId) : [];

  return (
    <div className="min-h-screen bg-background">
      <div className="print:hidden">
        <PageHeader
          title="Reception"
          wide
          right={
            <div className="flex items-center gap-2">
              <span className="hidden rounded-full bg-primary-foreground/15 px-3 py-1 text-xs font-medium lg:inline-block">
                {mode === "mysql"
                  ? "MySQL Live"
                  : mode === "error"
                    ? "MySQL Error (Demo)"
                    : "Demo Mode"}
              </span>
              <button
                type="button"
                onClick={() => void refresh()}
                aria-label="Refresh orders"
                className="inline-flex cursor-pointer items-center rounded-full border border-primary-foreground/50 px-2.5 py-1 text-xs font-medium"
              >
                <RefreshCw className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setSoundOn((v) => !v)}
                aria-label={soundOn ? "Mute sound alerts" : "Unmute sound alerts"}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-primary-foreground/50 px-2.5 py-1 text-xs font-medium"
              >
                {soundOn ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
              </button>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="hidden items-center gap-1 rounded-full border border-primary-foreground/50 px-3 py-1 text-sm font-medium sm:inline-flex"
                >
                  <ShieldCheck className="size-4" />
                  Admin
                </Link>
              )}
              <Link
                to="/kitchen"
                className="hidden items-center gap-1 rounded-full border border-primary-foreground/50 px-3 py-1 text-sm font-medium sm:inline-flex"
              >
                <ChefHat className="size-4" />
                Kitchen
              </Link>
              <Link
                to="/qr"
                className="hidden items-center gap-1 rounded-full border border-primary-foreground/50 px-3 py-1 text-sm font-medium sm:inline-flex"
              >
                <QrCode className="size-4" />
                QR
              </Link>
              <button
                type="button"
                onClick={logout}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-primary-foreground/50 px-3 py-1 text-sm font-medium"
              >
                <LogOut className="size-4" />
                Lock
              </button>
            </div>
          }
        />

        <main className="mx-auto max-w-5xl space-y-8 p-4 pb-10">
          {mode === "error" && error && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm text-foreground"
            >
              <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" />
              <div>
                <p className="font-semibold">MySQL connection failed — running in Demo Mode</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{error}</p>
              </div>
            </div>
          )}

          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className={`${cardClass} p-4`}>
              <p className="text-xs font-medium text-muted-foreground">New orders</p>
              <p className="mt-1 text-3xl font-bold text-status-new">{newCount}</p>
            </div>
            <div className={`${cardClass} p-4`}>
              <p className="text-xs font-medium text-muted-foreground">In kitchen</p>
              <p className="mt-1 text-3xl font-bold text-status-kitchen">{kitchenCount}</p>
            </div>
            <div className={`${cardClass} p-4`}>
              <p className="text-xs font-medium text-muted-foreground">Ready to serve</p>
              <p className="mt-1 text-3xl font-bold text-status-ready">{readyCount}</p>
            </div>
            <div className={`${cardClass} p-4`}>
              <p className="text-xs font-medium text-muted-foreground">Waiter calls</p>
              <p className="mt-1 text-3xl font-bold text-destructive">{state.calls.length}</p>
            </div>
          </section>

          <section>
            <SectionTitle>Waiter calls</SectionTitle>
            {state.calls.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">No waiter calls.</p>
            ) : (
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {state.calls.map((c) => (
                  <li
                    key={c.id}
                    className="flex items-center gap-3 rounded-2xl border-2 border-destructive bg-destructive/10 p-4 shadow-card"
                  >
                    <BellRing className="size-7 shrink-0 text-destructive" />
                    <span className="min-w-0 flex-1 text-lg font-semibold text-foreground">
                      Table {c.tableId} is calling a waiter
                    </span>
                    <Button
                      variant="destructive"
                      className="shrink-0"
                      onClick={() => void dismissCall(c.id)}
                    >
                      Done
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SectionTitle>Orders</SectionTitle>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "all", label: `All (${openOrders.length})` },
                    { id: "placed", label: `New (${newCount})` },
                    { id: "kitchen", label: `Kitchen (${kitchenCount})` },
                    { id: "ready", label: `Ready (${readyCount})` },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStatusFilter(f.id)}
                    className={cn(
                      "cursor-pointer rounded-full px-3 py-1 text-xs font-medium",
                      statusFilter === f.id
                        ? "bg-primary text-primary-foreground"
                        : "bg-card text-foreground shadow-card hover:bg-accent",
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
            {filteredOrders.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">No orders in this view.</p>
            ) : (
              <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredOrders.map((o) => {
                  const mins = elapsedMinutes(o.createdAt, nowMs);
                  const isDelayed = o.status !== "ready" && mins >= 10;
                  return (
                    <li
                      key={o.id}
                      className={cn(
                        `${cardClass} flex flex-col p-4`,
                        isDelayed && "ring-2 ring-destructive/60",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-medium text-muted-foreground">Table</p>
                          <p className="text-4xl font-bold leading-none text-foreground">
                            {o.tableId}
                          </p>
                        </div>
                        <StatusBadge status={o.status}>
                          {o.status === "placed" ? "New" : STATUS_LABEL[o.status]}
                        </StatusBadge>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span className="text-sm font-medium">Order #{o.id}</span>
                        {o.createdAt && (
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium",
                              isDelayed
                                ? "bg-destructive/15 text-destructive"
                                : "bg-muted text-muted-foreground",
                            )}
                          >
                            <Clock className="size-3" />
                            {formatElapsed(o.createdAt, nowMs)}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 flex-1 text-sm text-foreground">
                        {o.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}
                      </p>
                      {o.note && (
                        <p className="mt-2 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-accent-foreground">
                          Note: {o.note}
                        </p>
                      )}
                      <p className="mt-3 text-lg font-semibold text-foreground">
                        {money(orderTotal(o))}
                      </p>
                      <div className="mt-3 flex gap-2">
                        {o.status === "placed" && (
                          <Button
                            className="h-11 flex-1"
                            onClick={() => void setOrderStatus(o.id, "kitchen")}
                          >
                            Send to Kitchen
                          </Button>
                        )}
                        {(o.status === "placed" || o.status === "kitchen") && (
                          <Button
                            variant="outline"
                            className="h-11 shrink-0 text-destructive hover:bg-destructive/10"
                            aria-label={`Cancel order ${o.id}`}
                            onClick={() => {
                              if (window.confirm(`Cancel Order #${o.id} for Table ${o.tableId}?`)) {
                                void setOrderStatus(o.id, "cancelled");
                              }
                            }}
                          >
                            <XCircle className="size-4" />
                            Cancel
                          </Button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section>
            <SectionTitle>Table bills</SectionTitle>
            {tables.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">No unpaid bills.</p>
            ) : (
              <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {tables.map((t) => (
                  <li key={t} className={`${cardClass} p-4`}>
                    <p className="text-xs font-medium text-muted-foreground">Bill</p>
                    <p className="text-2xl font-bold text-foreground">
                      Table {t}: {money(billTotal(state.orders, t))}
                    </p>
                    <div className="mt-3 flex gap-2">
                      <Button
                        variant="outline"
                        className="h-11 shrink-0"
                        onClick={() => handlePrintBill(t)}
                      >
                        <Printer className="size-4" />
                        Print
                      </Button>
                      <Button className="h-11 flex-1" onClick={() => void markTablePaid(t)}>
                        Mark Paid
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </main>
      </div>

      {/* Print-only receipt layout (shows cleanly on thermal 80mm / A4 printers). */}
      {printTableId && (
        <div className="hidden p-6 font-mono text-sm text-black print:block">
          <div className="mx-auto max-w-xs border-b border-dashed border-black pb-3 text-center">
            <h1 className="text-xl font-bold">Table Tandoor</h1>
            <p className="text-xs">Table {printTableId} — Customer Bill</p>
            <p className="text-xs">{new Date().toLocaleString()}</p>
          </div>
          <ul className="mx-auto max-w-xs space-y-1 border-b border-dashed border-black py-3">
            {printOrders.flatMap((o) =>
              o.items.map((i) => (
                <li key={`${o.id}-${i.id}`} className="flex justify-between gap-2">
                  <span>
                    {i.qty} x {i.name}
                  </span>
                  <span>{money(i.price * i.qty)}</span>
                </li>
              )),
            )}
          </ul>
          <p className="mx-auto flex max-w-xs justify-between pt-3 text-base font-bold">
            <span>TOTAL</span>
            <span>{money(billTotal(state.orders, printTableId))}</span>
          </p>
          <p className="mx-auto mt-4 max-w-xs text-center text-xs">Thank you for dining with us!</p>
        </div>
      )}
    </div>
  );
}
