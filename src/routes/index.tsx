import { createFileRoute, Link } from "@tanstack/react-router";
import { ChefHat, ClipboardList, QrCode, ShieldCheck } from "lucide-react";
import { cardClass } from "@/components/app-ui";
import { useRestaurantSync } from "@/lib/use-restaurant-sync";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Table Tandoor — Table Ordering" },
      {
        name: "description",
        content: "Order from your table, and manage orders at reception and in the kitchen.",
      },
      { property: "og:title", content: "Table Tandoor — Table Ordering" },
      {
        property: "og:description",
        content: "Order from your table, and manage orders at reception and in the kitchen.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const { tables } = useRestaurantSync();
  const activeTables = tables.filter((t) => t.active);

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-primary text-primary-foreground">
        <div className="mx-auto max-w-md px-4 py-8">
          <h1 className="text-3xl font-bold">Table Tandoor</h1>
          <p className="mt-1 text-sm opacity-90">Choose a page to open.</p>
        </div>
      </header>
      <main className="mx-auto max-w-md p-4">
        <h2 className="text-lg font-semibold text-foreground">Customer tables</h2>
        <nav className="mt-3 grid grid-cols-3 gap-3">
          {activeTables.map((t) => (
            <Link
              key={t.id}
              to="/t/$tableId"
              params={{ tableId: t.id }}
              aria-label={`${t.label} (customer)`}
              className={`${cardClass} p-4 text-center hover:bg-accent`}
            >
              <span className="block text-xs font-medium text-muted-foreground">Table</span>
              <span className="block text-3xl font-bold text-primary">{t.id}</span>
            </Link>
          ))}
        </nav>

        <h2 className="mt-6 text-lg font-semibold text-foreground">Staff &amp; Admin Portal</h2>
        <nav className="mt-3 space-y-3">
          <Link
            to="/admin"
            className={`${cardClass} flex items-center gap-3 border border-primary/20 p-4 hover:bg-accent`}
          >
            <ShieldCheck className="size-6 shrink-0 text-primary" />
            <span>
              <span className="block font-semibold text-foreground">Admin Portal</span>
              <span className="block text-sm text-muted-foreground">
                Manage staff, menu visibility, tables &amp; sales
              </span>
            </span>
          </Link>
          <Link
            to="/reception"
            className={`${cardClass} flex items-center gap-3 p-4 hover:bg-accent`}
          >
            <ClipboardList className="size-6 shrink-0 text-primary" />
            <span>
              <span className="block font-semibold text-foreground">Reception</span>
              <span className="block text-sm text-muted-foreground">
                Orders, waiter calls and bills
              </span>
            </span>
          </Link>
          <Link
            to="/kitchen"
            className={`${cardClass} flex items-center gap-3 p-4 hover:bg-accent`}
          >
            <ChefHat className="size-6 shrink-0 text-primary" />
            <span>
              <span className="block font-semibold text-foreground">Kitchen</span>
              <span className="block text-sm text-muted-foreground">Orders to cook</span>
            </span>
          </Link>
          <Link to="/qr" className={`${cardClass} flex items-center gap-3 p-4 hover:bg-accent`}>
            <QrCode className="size-6 shrink-0 text-primary" />
            <span>
              <span className="block font-semibold text-foreground">Table QR Codes</span>
              <span className="block text-sm text-muted-foreground">
                Scan or print QR codes for tables
              </span>
            </span>
          </Link>
        </nav>
      </main>
    </div>
  );
}
