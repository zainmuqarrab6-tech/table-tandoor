import { createFileRoute, Link } from "@tanstack/react-router";
import { ClipboardList } from "lucide-react";
import { PageHeader, cardClass } from "@/components/app-ui";
import { Button } from "@/components/ui/button";
import { useRestaurantSync } from "@/lib/use-restaurant-sync";

export const Route = createFileRoute("/kitchen")({
  head: () => ({
    meta: [
      { title: "Kitchen — Table Tandoor" },
      { name: "description", content: "Orders sent by reception, ready to cook." },
      { property: "og:title", content: "Kitchen — Table Tandoor" },
      { property: "og:description", content: "Orders sent by reception, ready to cook." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: KitchenPage,
});

function KitchenPage() {
  const { state, setOrderStatus } = useRestaurantSync();
  const orders = state.orders.filter((o) => o.status === "kitchen");

  return (
    <div className="min-h-screen bg-background">
      <PageHeader
        title="Kitchen"
        wide
        right={
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-primary-foreground/15 px-3 py-1 text-xs font-medium">
              {orders.length} {orders.length === 1 ? "order" : "orders"}
            </span>
            <Link
              to="/reception"
              className="hidden items-center gap-1.5 rounded-full border border-primary-foreground/50 px-3 py-1 text-sm font-medium sm:inline-flex"
            >
              <ClipboardList className="size-4" />
              Reception
            </Link>
          </div>
        }
      />
      <main className="mx-auto max-w-5xl p-4 pb-10">
        {orders.length === 0 ? (
          <p className={`${cardClass} p-8 text-center text-lg text-muted-foreground`}>
            No orders to cook.
          </p>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {orders.map((o) => (
              <li key={o.id} className={`${cardClass} flex flex-col border-t-8 border-primary p-5`}>
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Table</p>
                    <p className="text-5xl font-bold leading-none text-foreground">{o.tableId}</p>
                  </div>
                  <p className="text-lg font-semibold text-muted-foreground">Order #{o.id}</p>
                </div>
                <ul className="mt-4 flex-1 divide-y divide-border border-y border-border">
                  {o.items.map((i) => (
                    <li key={i.id} className="flex gap-3 py-3 text-2xl text-foreground">
                      <span className="w-12 shrink-0 font-bold text-primary">{i.qty} ×</span>
                      <span className="font-medium">{i.name}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  className="mt-5 h-16 w-full rounded-2xl text-2xl font-bold"
                  onClick={() => void setOrderStatus(o.id, "ready")}
                >
                  Ready
                </Button>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
