import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, BellRing, ChefHat, QrCode } from "lucide-react";
import { PageHeader, SectionTitle, StatusBadge, cardClass } from "@/components/app-ui";
import { Button } from "@/components/ui/button";
import { STATUS_LABEL, billTotal, money, orderTotal } from "@/lib/order-store";
import { useRestaurantSync } from "@/lib/use-restaurant-sync";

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

const STATUS_PRIORITY = { placed: 0, kitchen: 1, ready: 2 } as const;

function ReceptionPage() {
  const { state, mode, error, setOrderStatus, dismissCall, markTablePaid } = useRestaurantSync();
  const openOrders = [...state.orders]
    .filter((o) => !o.paid)
    .sort((a, b) => STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status] || a.id - b.id);
  const tables = [...new Set(openOrders.map((o) => o.tableId))];
  const newCount = openOrders.filter((o) => o.status === "placed").length;
  const kitchenCount = openOrders.filter((o) => o.status === "kitchen").length;
  const readyCount = openOrders.filter((o) => o.status === "ready").length;

  return (
    <div className="min-h-screen bg-background">
      <PageHeader
        title="Reception"
        wide
        right={
          <div className="flex items-center gap-2">
            <span className="hidden rounded-full bg-primary-foreground/15 px-3 py-1 text-xs font-medium sm:inline-block">
              {mode === "mysql"
                ? "MySQL Live"
                : mode === "error"
                  ? "MySQL Error (Demo)"
                  : "Demo Mode"}
            </span>
            <Link
              to="/kitchen"
              className="hidden items-center gap-1.5 rounded-full border border-primary-foreground/50 px-3 py-1 text-sm font-medium sm:inline-flex"
            >
              <ChefHat className="size-4" />
              Kitchen
            </Link>
            <Link
              to="/qr"
              className="inline-flex items-center gap-1.5 rounded-full border border-primary-foreground/50 px-3 py-1 text-sm font-medium"
            >
              <QrCode className="size-4" />
              QR Codes
            </Link>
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
          <SectionTitle>Orders</SectionTitle>
          {openOrders.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">No orders.</p>
          ) : (
            <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {openOrders.map((o) => (
                <li key={o.id} className={`${cardClass} flex flex-col p-4`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Table</p>
                      <p className="text-4xl font-bold leading-none text-foreground">{o.tableId}</p>
                    </div>
                    <StatusBadge status={o.status}>
                      {o.status === "placed" ? "New" : STATUS_LABEL[o.status]}
                    </StatusBadge>
                  </div>
                  <p className="mt-3 text-sm font-medium text-muted-foreground">Order #{o.id}</p>
                  <p className="mt-1 flex-1 text-sm text-foreground">
                    {o.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}
                  </p>
                  <p className="mt-3 text-lg font-semibold text-foreground">
                    {money(orderTotal(o))}
                  </p>
                  {o.status === "placed" && (
                    <Button
                      className="mt-3 h-11 w-full"
                      onClick={() => void setOrderStatus(o.id, "kitchen")}
                    >
                      Send to Kitchen
                    </Button>
                  )}
                </li>
              ))}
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
                  <Button className="mt-3 h-11 w-full" onClick={() => void markTablePaid(t)}>
                    Mark Paid
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
