import { createFileRoute, Link } from "@tanstack/react-router";
import { ClipboardList, Clock, LogOut, RefreshCw, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { PageHeader, cardClass } from "@/components/app-ui";
import { StaffGate } from "@/components/staff-gate";
import { Button } from "@/components/ui/button";
import { elapsedMinutes, formatElapsed } from "@/lib/format-time";
import { playAlertChime } from "@/lib/sound";
import { useRestaurantSync } from "@/lib/use-restaurant-sync";
import { cn } from "@/lib/utils";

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
  const sync = useRestaurantSync();
  return (
    <StaffGate allowedRoles={["kitchen"]} staff={sync.staff} title="Kitchen">
      {(session, logout) => (
        <KitchenContent sync={sync} canOpenReception={session.role === "admin"} logout={logout} />
      )}
    </StaffGate>
  );
}

function KitchenContent({
  sync,
  canOpenReception,
  logout,
}: {
  sync: ReturnType<typeof useRestaurantSync>;
  canOpenReception: boolean;
  logout: () => void;
}) {
  const { state, refresh, setOrderStatus } = sync;
  const orders = state.orders.filter((o) => o.status === "kitchen");
  const [soundOn, setSoundOn] = useState(true);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const prevCount = useRef<number | null>(null);
  useEffect(() => {
    if (prevCount.current !== null && orders.length > prevCount.current && soundOn) {
      playAlertChime("order");
    }
    prevCount.current = orders.length;
  }, [orders.length, soundOn]);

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
            <button
              type="button"
              onClick={() => void refresh()}
              aria-label="Refresh kitchen queue"
              className="inline-flex cursor-pointer items-center rounded-full border border-primary-foreground/50 px-2.5 py-1 text-xs font-medium"
            >
              <RefreshCw className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setSoundOn((v) => !v)}
              aria-label={soundOn ? "Mute sound alerts" : "Unmute sound alerts"}
              className="inline-flex cursor-pointer items-center rounded-full border border-primary-foreground/50 px-2.5 py-1 text-xs font-medium"
            >
              {soundOn ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
            </button>
            {canOpenReception && (
              <Link
                to="/reception"
                className="hidden items-center gap-1.5 rounded-full border border-primary-foreground/50 px-3 py-1 text-sm font-medium sm:inline-flex"
              >
                <ClipboardList className="size-4" />
                Reception
              </Link>
            )}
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
      <main className="mx-auto max-w-5xl p-4 pb-10">
        {orders.length === 0 ? (
          <p className={`${cardClass} p-8 text-center text-lg text-muted-foreground`}>
            No orders to cook.
          </p>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {orders.map((o) => {
              const mins = elapsedMinutes(o.createdAt, nowMs);
              const isDelayed = mins >= 10;
              return (
                <li
                  key={o.id}
                  className={cn(
                    `${cardClass} flex flex-col border-t-8 p-5`,
                    isDelayed ? "border-destructive" : "border-primary",
                  )}
                >
                  <div className="flex items-end justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Table</p>
                      <p className="text-5xl font-bold leading-none text-foreground">{o.tableId}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-semibold text-muted-foreground">Order #{o.id}</p>
                      {o.createdAt && (
                        <p
                          className={cn(
                            "mt-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                            isDelayed
                              ? "bg-destructive/15 text-destructive"
                              : "bg-muted text-muted-foreground",
                          )}
                        >
                          <Clock className="size-3" />
                          {formatElapsed(o.createdAt, nowMs)}
                        </p>
                      )}
                    </div>
                  </div>
                  <ul className="mt-4 flex-1 divide-y divide-border border-y border-border">
                    {o.items.map((i) => (
                      <li key={i.id} className="flex gap-3 py-3 text-2xl text-foreground">
                        <span className="w-12 shrink-0 font-bold text-primary">{i.qty} ×</span>
                        <span className="font-medium">{i.name}</span>
                      </li>
                    ))}
                  </ul>
                  {o.note && (
                    <p className="mt-4 rounded-xl border border-primary/30 bg-accent px-4 py-2.5 text-base font-semibold text-accent-foreground">
                      Note: {o.note}
                    </p>
                  )}
                  <Button
                    className="mt-5 h-16 w-full rounded-2xl text-2xl font-bold"
                    onClick={() => void setOrderStatus(o.id, "ready")}
                  >
                    Ready
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
}
