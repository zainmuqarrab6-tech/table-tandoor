import { createFileRoute, Link } from "@tanstack/react-router";
import { Printer, Plus, ExternalLink } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";
import { PageHeader, SectionTitle, cardClass } from "@/components/app-ui";
import { Button } from "@/components/ui/button";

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
  // We read window.location.origin inside useEffect so server-side rendering (SSR) does not crash.
  const [origin, setOrigin] = useState("http://localhost:5173");
  const [tableCount, setTableCount] = useState(3);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const tables = Array.from({ length: tableCount }, (_, i) => String(i + 1));
  const cleanOrigin = origin.trim().replace(/\/+$/, "");

  return (
    <div className="min-h-screen bg-background">
      <div className="print:hidden">
        <PageHeader title="Table QR Codes" wide />
      </div>

      <main className="mx-auto max-w-5xl space-y-6 p-4 pb-10">
        <section className={`${cardClass} space-y-4 p-4 print:hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <SectionTitle>Scan to open menu</SectionTitle>
              <p className="mt-1 text-sm text-muted-foreground">
                Each QR code opens that table&apos;s menu directly. When the customer places an
                order, it goes straight to Reception.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" onClick={() => setTableCount((n) => n + 1)}>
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
          {tables.map((t) => {
            const url = `${cleanOrigin}/t/${t}`;
            return (
              <div
                key={t}
                className={`${cardClass} flex flex-col items-center p-6 text-center print:break-inside-avoid print:border print:border-border print:shadow-none`}
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Table Tandoor
                </p>
                <h2 className="mt-1 text-2xl font-bold text-foreground">Table {t}</h2>
                <p className="mt-1 text-xs text-muted-foreground">Scan to view menu &amp; order</p>

                <div className="mt-4 rounded-xl bg-white p-3 shadow-sm">
                  <QRCodeSVG value={url} size={176} level="M" includeMargin={false} />
                </div>

                <p className="mt-3 max-w-full truncate text-xs text-muted-foreground" title={url}>
                  {url}
                </p>

                <Link
                  to="/t/$tableId"
                  params={{ tableId: t }}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-input bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-accent print:hidden"
                >
                  <ExternalLink className="size-4" />
                  Open Table {t} Menu
                </Link>
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}
