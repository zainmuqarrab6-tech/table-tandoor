import { createFileRoute, Link } from "@tanstack/react-router";
import { ExternalLink, LogOut, Plus, Printer } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";
import { PageHeader, SectionTitle, cardClass } from "@/components/app-ui";
import { StaffGate } from "@/components/staff-gate";
import { Button } from "@/components/ui/button";
import { useRestaurantSync } from "@/lib/use-restaurant-sync";

export const Route = createFileRoute("/qr")({
  head: () => ({
    meta: [
      { title: "Table QR Codes — Table Tandoor" },
      { name: "description", content: "Generate and print QR codes for each table menu." },
      { property: "og:title", content: "Table QR Codes — Table Tandoor" },
      { property: "og:description", content: "Generate and print QR codes for each table menu." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: QrCodesPage,
});

function QrCodesPage() {
  const sync = useRestaurantSync();
  return (
    <StaffGate allowedRoles={["reception"]} staff={sync.staff} title="Table QR Codes">
      {(_session, logout) => <QrCodesContent sync={sync} logout={logout} />}
    </StaffGate>
  );
}

function QrCodesContent({
  sync,
  logout,
}: {
  sync: ReturnType<typeof useRestaurantSync>;
  logout: () => void;
}) {
  // We read window.location.origin inside useEffect so server-side rendering (SSR) does not crash.
  const [origin, setOrigin] = useState("http://localhost:5173");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const activeTables = sync.tables.filter((t) => t.active);
  const cleanOrigin = origin.trim().replace(/\/+$/, "");

  const handleQuickAddTable = async () => {
    const numericIds = sync.tables.map((t) => Number(t.id)).filter((n) => Number.isFinite(n));
    const nextId = String((numericIds.length > 0 ? Math.max(...numericIds) : 0) + 1);
    await sync.upsertTable({ id: nextId, label: `Table ${nextId}`, active: true });
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="print:hidden">
        <PageHeader
          title="Table QR Codes"
          wide
          right={
            <button
              type="button"
              onClick={logout}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-primary-foreground/50 px-3 py-1 text-sm font-medium"
            >
              <LogOut className="size-4" />
              Lock
            </button>
          }
        />
      </div>

      <main className="mx-auto max-w-5xl space-y-6 p-4 pb-10">
        <section className={`${cardClass} space-y-4 p-4 print:hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <SectionTitle>Scan to open menu</SectionTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                Each QR code opens that table&apos;s customer menu directly (no staff/admin links
                visible to customers). Manage tables from{" "}
                <Link to="/admin" className="font-semibold text-primary underline">
                  Admin Portal
                </Link>
                .
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" onClick={() => void handleQuickAddTable()}>
                <Plus className="size-4" />
                Add Table
              </Button>
              <Button onClick={() => window.print()}>
                <Printer className="size-4" />
                Print QR Cards
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5 sm:max-w-md">
            <label htmlFor="qr-base-url" className="text-xs font-medium text-muted-foreground">
              Base URL encoded in QR codes
            </label>
            <input
              id="qr-base-url"
              type="url"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="https://your-site.com"
              className="h-10 rounded-lg border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-2 print:gap-6">
          {activeTables.map((t) => {
            const url = `${cleanOrigin}/t/${t.id}`;
            return (
              <div
                key={t.id}
                className={`${cardClass} flex flex-col items-center p-6 text-center print:break-inside-avoid print:border print:border-border print:shadow-none`}
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Table Tandoor
                </p>
                <h2 className="mt-1 text-2xl font-bold text-foreground">{t.label}</h2>
                <p className="mt-1 text-xs text-muted-foreground">Scan to view menu &amp; order</p>

                <div className="mt-4 rounded-xl bg-white p-3 shadow-sm">
                  <QRCodeSVG value={url} size={176} level="M" includeMargin={false} />
                </div>

                <p className="mt-3 max-w-full truncate text-xs text-muted-foreground" title={url}>
                  {url}
                </p>

                <Link
                  to="/t/$tableId"
                  params={{ tableId: t.id }}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-input bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-accent print:hidden"
                >
                  <ExternalLink className="size-4" />
                  Open {t.label} Menu
                </Link>
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}
