import { Link } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { cardClass } from "@/components/app-ui";
import { Button } from "@/components/ui/button";
import type { StaffMember, StaffRole } from "@/lib/order-store";

const SESSION_KEY = "table-tandoor-staff-session-v1";

export type StaffSession = {
  staffId: number;
  name: string;
  role: StaffRole;
};

export function readStaffSession(): StaffSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as StaffSession) : null;
  } catch {
    return null;
  }
}

export function clearStaffSession() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

/**
 * PIN-based gate for Staff & Admin routes (/admin, /reception, /kitchen, /qr).
 * Admin role can access every staff screen; Reception/Kitchen access their own screen.
 */
export function StaffGate({
  allowedRoles,
  staff,
  title,
  children,
}: {
  allowedRoles: StaffRole[];
  staff: StaffMember[];
  title: string;
  children: (session: StaffSession, logout: () => void) => ReactNode;
}) {
  const [session, setSession] = useState<StaffSession | null>(null);
  const [mounted, setMounted] = useState(false);
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSession(readStaffSession());
    setMounted(true);
  }, []);

  const canAccess =
    session !== null && (session.role === "admin" || allowedRoles.includes(session.role));

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const matched = staff.find((s) => s.active && s.pin === pin.trim());
    if (!matched) {
      setError("Invalid or inactive staff PIN.");
      return;
    }
    if (matched.role !== "admin" && !allowedRoles.includes(matched.role)) {
      setError(`Your role (${matched.role}) does not have access to ${title}.`);
      return;
    }
    const next: StaffSession = { staffId: matched.id, name: matched.name, role: matched.role };
    try {
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
    } catch {
      // keep session in memory only
    }
    setSession(next);
    setPin("");
    setError(null);
  };

  const logout = () => {
    clearStaffSession();
    setSession(null);
  };

  if (!mounted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <p className="text-sm text-muted-foreground">Loading...</p>
      </div>
    );
  }

  if (!canAccess || !session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <div className={`${cardClass} w-full max-w-sm p-6`}>
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Lock className="size-6" />
          </div>
          <h1 className="mt-4 text-center text-xl font-bold text-foreground">{title}</h1>
          <p className="mt-1 text-center text-xs text-muted-foreground">
            Staff access only. Enter your PIN to continue.
          </p>

          <form onSubmit={handleLogin} className="mt-5 space-y-3">
            <input
              type="password"
              inputMode="numeric"
              autoFocus
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Enter PIN"
              aria-label="Staff PIN"
              className="h-12 w-full rounded-xl border border-input bg-background px-4 text-center text-lg font-semibold tracking-widest text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
            {error && <p className="text-center text-xs font-medium text-destructive">{error}</p>}
            <Button type="submit" className="h-11 w-full rounded-xl text-base font-semibold">
              Unlock {title}
            </Button>
          </form>

          <p className="mt-4 text-center text-[11px] text-muted-foreground">
            Default demo PINs — Admin: <strong>1234</strong> · Reception: <strong>1111</strong> ·
            Kitchen: <strong>2222</strong>
          </p>

          <div className="mt-4 text-center">
            <Link to="/" className="text-xs font-medium text-primary underline underline-offset-2">
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children(session, logout)}</>;
}
