import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/lib/order-store";

export function PageHeader({
  title,
  right,
  wide,
  hideHome,
}: {
  title: string;
  right?: ReactNode;
  wide?: boolean;
  hideHome?: boolean;
}) {
  return (
    <header className="bg-primary text-primary-foreground">
      <div
        className={cn(
          "mx-auto flex items-center justify-between gap-3 px-4 py-4",
          wide ? "max-w-5xl" : "max-w-md",
        )}
      >
        <div className="min-w-0">
          <p className="text-xs font-medium opacity-90">Table Tandoor</p>
          <h1 className="truncate text-2xl font-bold">{title}</h1>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {right}
          {!hideHome && (
            <Link
              to="/"
              className="rounded-full border border-primary-foreground/50 px-3 py-1 text-sm font-medium"
            >
              Home
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

const BADGE: Record<OrderStatus, string> = {
  placed: "bg-status-new/15 text-status-new",
  kitchen: "bg-status-kitchen/15 text-status-kitchen",
  ready: "bg-status-ready/15 text-status-ready",
  cancelled: "bg-destructive/15 text-destructive",
};

export function StatusBadge({ status, children }: { status: OrderStatus; children: ReactNode }) {
  return (
    <span className={cn("shrink-0 rounded-full px-3 py-1 text-xs font-semibold", BADGE[status])}>
      {children}
    </span>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="text-lg font-semibold text-foreground">{children}</h2>;
}

export const cardClass = "rounded-2xl bg-card shadow-card";
