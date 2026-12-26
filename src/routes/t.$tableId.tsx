import { createFileRoute } from "@tanstack/react-router";
import {
  BellRing,
  CheckCircle2,
  MessageSquareText,
  Search,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { PageHeader, SectionTitle, StatusBadge, cardClass } from "@/components/app-ui";
import { Button } from "@/components/ui/button";
import { formatElapsed } from "@/lib/format-time";
import { CATEGORIES, menuDisplay, type Category } from "@/lib/menu-display";
import {
  STATUS_LABEL,
  billTotal,
  money,
  orderTotal,
  type OrderItem,
  type OrderStatus,
} from "@/lib/order-store";
import { useRestaurantSync } from "@/lib/use-restaurant-sync";
import { cn } from "@/lib/utils";

const STEPS: { status: OrderStatus; label: string }[] = [
  { status: "placed", label: "Order placed" },
  { status: "kitchen", label: "Cooking" },
  { status: "ready", label: "Ready to serve" },
];

export const Route = createFileRoute("/t/$tableId")({
  head: ({ params }) => ({
    meta: [
      { title: `Table ${params.tableId} — Table Tandoor` },
      { name: "description", content: "Browse the menu, order from your table and see your bill." },
      { property: "og:title", content: `Table ${params.tableId} — Table Tandoor` },
      {
        property: "og:description",
        content: "Browse the menu, order from your table and see your bill.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TablePage,
});

function TablePage() {
  const { tableId } = Route.useParams();
  const { state, menu, placeOrder, callWaiter } = useRestaurantSync();
  const [cart, setCart] = useState<Record<string, number>>({});
  const [note, setNote] = useState("");
  const [tab, setTab] = useState<Category>("All");
  const [query, setQuery] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [lastPlacedId, setLastPlacedId] = useState<number | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  // Only show menu items that Admin has marked visible.
  const availableMenu = menu.filter((m) => m.available !== false);

  const cartItems: OrderItem[] = availableMenu.flatMap((m) => {
    const qty = cart[m.id] ?? 0;
    return qty > 0 ? [{ id: m.id, name: m.name, price: m.price, qty }] : [];
  });
  const cartTotal = cartItems.reduce((sum, i) => sum + i.price * i.qty, 0);
  const myOrders = state.orders.filter((o) => o.tableId === tableId && !o.paid);
  const billOrders = myOrders.filter((o) => o.status !== "cancelled");
  const waiterCalled = state.calls.some((c) => c.tableId === tableId);

  const change = (id: string, delta: number) =>
    setCart((c) => ({ ...c, [id]: Math.max(0, (c[id] ?? 0) + delta) }));

  const searchTerm = query.trim().toLowerCase();
  const visibleMenu = availableMenu.filter((m) => {
    const itemCategory = m.category ?? menuDisplay(m.id).category;
    const matchesTab = tab === "All" || itemCategory === tab;
    if (!matchesTab) return false;
    if (!searchTerm) return true;
    const desc = (m.description ?? menuDisplay(m.id).description).toLowerCase();
    return m.name.toLowerCase().includes(searchTerm) || desc.includes(searchTerm);
  });
  const cartCount = cartItems.reduce((sum, i) => sum + i.qty, 0);
  const hasCart = cartItems.length > 0;

  return (
    <div className="min-h-screen bg-background">
      {/* Customer view intentionally hides navigation links to Staff / Admin Portal. */}
      <PageHeader title={`Table ${tableId}`} hideHome />

      <div className="sticky top-0 z-10 border-b border-border bg-background">
        <div className="mx-auto max-w-md space-y-2.5 px-4 py-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search dishes..."
              aria-label="Search menu"
              className="h-10 w-full rounded-full border border-input bg-card pr-9 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          <div
            className="flex gap-2 overflow-x-auto pb-0.5"
            role="tablist"
            aria-label="Menu categories"
          >
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                role="tab"
                aria-selected={tab === c}
                onClick={() => setTab(c)}
                className={cn(
                  "shrink-0 cursor-pointer rounded-full px-4 py-2 text-sm font-medium",
                  tab === c
                    ? "bg-primary text-primary-foreground"
                    : "bg-card text-foreground shadow-card",
                )}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </div>

      <main className={cn("mx-auto max-w-md space-y-8 p-4", hasCart ? "pb-44" : "pb-24")}>
        {lastPlacedId !== null && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-2xl border border-status-ready/40 bg-status-ready/10 p-4 text-sm text-foreground"
          >
            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-status-ready" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">Order #{lastPlacedId} sent to reception!</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Staff at reception will review it and send it to the kitchen shortly.
              </p>
              <a
                href="#your-orders"
                className="mt-2 inline-block text-xs font-semibold text-primary underline underline-offset-2"
              >
                Track order status
              </a>
            </div>
            <button
              type="button"
              onClick={() => setLastPlacedId(null)}
              className="text-xs font-medium text-muted-foreground hover:text-foreground"
              aria-label="Dismiss confirmation"
            >
              Close
            </button>
          </div>
        )}

        <section>
          <SectionTitle>Menu</SectionTitle>
          {visibleMenu.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              No items available in this category right now.
            </p>
          ) : (
            <ul className="mt-3 space-y-3">
              {visibleMenu.map((m, index) => {
                const qty = cart[m.id] ?? 0;
                const d = menuDisplay(m.id);
                const desc = m.description ?? d.description;
                return (
                  <li key={m.id} className={`${cardClass} flex gap-3 p-3`}>
                    {brokenImages[m.id] ? (
                      <div
                        aria-label={m.name}
                        className="flex size-24 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground"
                      >
                        <UtensilsCrossed className="size-8 opacity-75" />
                      </div>
                    ) : (
                      <img
                        src={d.image}
                        alt={m.name}
                        width={96}
                        height={96}
                        {...(index > 2 ? { loading: "lazy" as const } : {})}
                        onError={() =>
                          setBrokenImages((prev) => ({
                            ...prev,
                            [m.id]: true,
                          }))
                        }
                        className="size-24 shrink-0 rounded-xl bg-muted object-cover"
                      />
                    )}
                    <div className="flex min-w-0 flex-1 flex-col">
                      <p className="truncate font-semibold text-foreground">{m.name}</p>
                      <p className="text-xs text-muted-foreground">{desc}</p>
                      <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                        <p className="font-semibold text-primary">{money(m.price)}</p>
                        {qty === 0 ? (
                          <Button
                            size="sm"
                            className="shrink-0 rounded-full px-5"
                            onClick={() => change(m.id, 1)}
                            aria-label={`Add ${m.name}`}
                          >
                            Add
                          </Button>
                        ) : (
                          <div className="flex shrink-0 items-center gap-2">
                            <Button
                              size="icon-sm"
                              variant="outline"
                              className="rounded-full"
                              onClick={() => change(m.id, -1)}
                              aria-label={`Remove one ${m.name}`}
                            >
                              −
                            </Button>
                            <span className="w-5 text-center font-semibold text-foreground">
                              {qty}
                            </span>
                            <Button
                              size="icon-sm"
                              className="rounded-full"
                              onClick={() => change(m.id, 1)}
                              aria-label={`Add one ${m.name}`}
                            >
                              +
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section>
          <SectionTitle>Cart</SectionTitle>
          {!hasCart ? (
            <p className="mt-2 text-sm text-muted-foreground">Your cart is empty.</p>
          ) : (
            <div className={`${cardClass} mt-3 space-y-4 p-4`}>
              <ul className="space-y-2 text-sm text-foreground">
                {cartItems.map((i) => (
                  <li key={i.id} className="flex justify-between gap-2">
                    <span>
                      {i.qty} × {i.name}
                    </span>
                    <span>{money(i.price * i.qty)}</span>
                  </li>
                ))}
              </ul>
              <div className="space-y-1.5 border-t border-border pt-3">
                <label
                  htmlFor="order-note"
                  className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"
                >
                  <MessageSquareText className="size-3.5" />
                  Special instructions (optional)
                </label>
                <input
                  id="order-note"
                  type="text"
                  maxLength={200}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. less spicy, no onions, extra raita"
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
          )}
        </section>

        <section id="your-orders">
          <SectionTitle>Your orders</SectionTitle>
          {myOrders.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">No orders yet.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {myOrders.map((o) => {
                const step = STEPS.findIndex((s) => s.status === o.status);
                return (
                  <li key={o.id} className={`${cardClass} p-4 text-sm`}>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-foreground">Order #{o.id}</span>
                        {o.createdAt && (
                          <span className="ml-2 text-xs text-muted-foreground">
                            {formatElapsed(o.createdAt, nowMs)}
                          </span>
                        )}
                      </div>
                      <StatusBadge status={o.status}>{STATUS_LABEL[o.status]}</StatusBadge>
                    </div>
                    {o.status !== "cancelled" && (
                      <ol className="mt-4 grid grid-cols-3">
                        {STEPS.map((s, i) => (
                          <li
                            key={s.status}
                            className="relative flex flex-col items-center text-center"
                          >
                            {i > 0 && (
                              <span
                                className={cn(
                                  "absolute top-4 right-[calc(50%_+_1rem)] h-0.5 w-[calc(100%_-_2rem)] -translate-y-1/2",
                                  i <= step ? "bg-primary" : "bg-border",
                                )}
                              />
                            )}
                            <span
                              className={cn(
                                "relative flex size-8 items-center justify-center rounded-full text-sm font-semibold",
                                i <= step
                                  ? "bg-primary text-primary-foreground"
                                  : "bg-muted text-muted-foreground",
                              )}
                            >
                              {i + 1}
                            </span>
                            <span
                              className={cn(
                                "mt-1 text-xs",
                                i <= step
                                  ? "font-semibold text-foreground"
                                  : "text-muted-foreground",
                              )}
                            >
                              {s.label}
                            </span>
                          </li>
                        ))}
                      </ol>
                    )}
                    <p className="mt-4 text-muted-foreground">
                      {o.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}
                    </p>
                    {o.note && (
                      <p className="mt-2 rounded-lg bg-muted px-3 py-1.5 text-xs text-foreground">
                        <strong>Note:</strong> {o.note}
                      </p>
                    )}
                    <p className="mt-2 font-semibold text-foreground">{money(orderTotal(o))}</p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section>
          <SectionTitle>Bill</SectionTitle>
          <div className={`${cardClass} mt-3 p-5`}>
            <p className="text-center text-lg font-bold text-foreground">Table Tandoor</p>
            <p className="text-center text-xs text-muted-foreground">Table {tableId}</p>
            <ul className="mt-4 space-y-2 border-y border-dashed border-input py-4 text-sm text-foreground">
              {billOrders.length === 0 && (
                <li className="text-center text-muted-foreground">Nothing to pay yet.</li>
              )}
              {billOrders.flatMap((o) =>
                o.items.map((i) => (
                  <li key={`${o.id}-${i.id}`} className="flex justify-between gap-2">
                    <span>
                      {i.qty} × {i.name}
                    </span>
                    <span>{money(i.price * i.qty)}</span>
                  </li>
                )),
              )}
            </ul>
            <p className="mt-4 flex justify-between text-lg font-bold text-foreground">
              <span>Total to pay</span>
              <span>{money(billTotal(state.orders, tableId))}</span>
            </p>
          </div>
        </section>
      </main>

      <div
        className={cn(
          "pointer-events-none fixed inset-x-0 z-20",
          hasCart ? "bottom-24" : "bottom-4",
        )}
      >
        <div className="mx-auto flex max-w-md justify-end px-4">
          <Button
            className="pointer-events-auto h-12 rounded-full px-5 shadow-card disabled:opacity-100"
            variant={waiterCalled ? "secondary" : "default"}
            disabled={waiterCalled}
            onClick={() => void callWaiter(tableId)}
          >
            <BellRing />
            {waiterCalled ? "Waiter is on the way" : "Call Waiter"}
          </Button>
        </div>
      </div>

      {hasCart && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card shadow-card">
          <div className="mx-auto flex max-w-md items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">
                {cartCount} {cartCount === 1 ? "item" : "items"} in cart
              </p>
              <p className="text-lg font-bold text-foreground">
                <span className="sr-only">Cart total </span>
                {money(cartTotal)}
              </p>
            </div>
            <Button
              className="h-12 shrink-0 rounded-full px-6 text-base font-semibold"
              onClick={async () => {
                const id = await placeOrder(tableId, cartItems, note);
                setCart({});
                setNote("");
                if (id !== null) {
                  setLastPlacedId(id);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
            >
              Place Order
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
