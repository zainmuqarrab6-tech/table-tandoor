import { createFileRoute, Link } from "@tanstack/react-router";
import {
  BarChart3,
  ChefHat,
  ClipboardList,
  Download,
  Eye,
  EyeOff,
  LogOut,
  Pencil,
  Plus,
  QrCode,
  ShieldCheck,
  Table2,
  Trash2,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { useState } from "react";
import { PageHeader, SectionTitle, StatusBadge, cardClass } from "@/components/app-ui";
import { StaffGate } from "@/components/staff-gate";
import { Button } from "@/components/ui/button";
import { ordersToCsv } from "@/lib/format-time";
import {
  STATUS_LABEL,
  money,
  orderTotal,
  type MenuCategory,
  type MenuItem,
  type StaffRole,
} from "@/lib/order-store";
import { useRestaurantSync } from "@/lib/use-restaurant-sync";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin Portal — Table Tandoor" },
      { name: "description", content: "Manage staff, menu items, tables, QR codes, and sales." },
      { property: "og:title", content: "Admin Portal — Table Tandoor" },
      {
        property: "og:description",
        content: "Manage staff, menu items, tables, QR codes, and sales.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPage,
});

type AdminTab = "menu" | "tables" | "staff" | "sales";

const TABS: { id: AdminTab; label: string; icon: typeof UtensilsCrossed }[] = [
  { id: "menu", label: "Menu", icon: UtensilsCrossed },
  { id: "tables", label: "Tables & QR", icon: Table2 },
  { id: "staff", label: "Staff & PINs", icon: Users },
  { id: "sales", label: "Sales Report", icon: BarChart3 },
];

function AdminPage() {
  const sync = useRestaurantSync();
  return (
    <StaffGate allowedRoles={["admin"]} staff={sync.staff} title="Admin Portal">
      {(session, logout) => <AdminContent sync={sync} staffName={session.name} logout={logout} />}
    </StaffGate>
  );
}

function AdminContent({
  sync,
  staffName,
  logout,
}: {
  sync: ReturnType<typeof useRestaurantSync>;
  staffName: string;
  logout: () => void;
}) {
  const [tab, setTab] = useState<AdminTab>("menu");

  // Menu form state (supports both adding a new dish and editing an existing one)
  const [editingDishId, setEditingDishId] = useState<string | null>(null);
  const [dishName, setDishName] = useState("");
  const [dishCategory, setDishCategory] = useState<MenuCategory>("Mains");
  const [dishPrice, setDishPrice] = useState("");
  const [dishDesc, setDishDesc] = useState("");

  // Table form state
  const [newTableId, setNewTableId] = useState("");
  const [newTableLabel, setNewTableLabel] = useState("");

  // Staff form state
  const [newStaffName, setNewStaffName] = useState("");
  const [newStaffRole, setNewStaffRole] = useState<StaffRole>("reception");
  const [newStaffPin, setNewStaffPin] = useState("");
  const [showPins, setShowPins] = useState(false);

  const startEditDish = (item: MenuItem) => {
    setEditingDishId(item.id);
    setDishName(item.name);
    setDishCategory(item.category ?? "Mains");
    setDishPrice(String(item.price));
    setDishDesc(item.description ?? "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetDishForm = () => {
    setEditingDishId(null);
    setDishName("");
    setDishCategory("Mains");
    setDishPrice("");
    setDishDesc("");
  };

  const handleSaveDish = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = dishName.trim();
    const price = Math.round(Number(dishPrice));
    if (!name || !Number.isFinite(price) || price <= 0) return;
    const existing = editingDishId ? sync.menu.find((m) => m.id === editingDishId) : undefined;
    const id = editingDishId ?? `m${Date.now().toString(36)}`;
    await sync.upsertMenuItem({
      id,
      name,
      category: dishCategory,
      price,
      description: dishDesc.trim(),
      available: existing?.available ?? true,
    });
    resetDishForm();
  };

  const handleExportCsv = () => {
    const csv = ordersToCsv(sync.state.orders);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `table-tandoor-sales-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddTable = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = newTableId.trim();
    if (!id) return;
    await sync.upsertTable({
      id,
      label: newTableLabel.trim() || `Table ${id}`,
      active: true,
    });
    setNewTableId("");
    setNewTableLabel("");
  };

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newStaffName.trim();
    const pin = newStaffPin.trim();
    if (!name || pin.length < 4) return;
    await sync.upsertStaff({ name, role: newStaffRole, pin, active: true });
    setNewStaffName("");
    setNewStaffPin("");
  };

  // Sales calculations
  const paidOrders = sync.state.orders.filter((o) => o.paid && o.status !== "cancelled");
  const openOrders = sync.state.orders.filter((o) => !o.paid && o.status !== "cancelled");
  const cancelledOrders = sync.state.orders.filter((o) => o.status === "cancelled");
  const revenue = paidOrders.reduce((sum, o) => sum + orderTotal(o), 0);

  const dishTotals = new Map<string, { name: string; qty: number; revenue: number }>();
  for (const order of paidOrders) {
    for (const item of order.items) {
      const current = dishTotals.get(item.id) ?? { name: item.name, qty: 0, revenue: 0 };
      current.qty += item.qty;
      current.revenue += item.price * item.qty;
      dishTotals.set(item.id, current);
    }
  }
  const topDishes = [...dishTotals.values()].sort((a, b) => b.qty - a.qty);
  const activeAdmins = sync.staff.filter((s) => s.active && s.role === "admin").length;

  return (
    <div className="min-h-screen bg-background">
      <PageHeader
        title="Admin Portal"
        wide
        right={
          <div className="flex items-center gap-2">
            <span className="hidden rounded-full bg-primary-foreground/15 px-3 py-1 text-xs font-medium md:inline-block">
              {sync.mode === "mysql" ? "MySQL Live" : "Demo Mode"} · {staffName}
            </span>
            <Link
              to="/reception"
              className="hidden items-center gap-1 rounded-full border border-primary-foreground/50 px-3 py-1 text-sm font-medium sm:inline-flex"
            >
              <ClipboardList className="size-4" />
              Reception
            </Link>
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

      <div className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-5xl gap-2 overflow-x-auto px-4 py-3">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={cn(
                "inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors",
                tab === id
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-foreground hover:bg-accent",
              )}
            >
              <Icon className="size-4" />
              {label}
            </button>
          ))}
        </div>
      </div>

      <main className="mx-auto max-w-5xl space-y-6 p-4 pb-12">
        {tab === "menu" && (
          <>
            <section className={`${cardClass} p-5`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <SectionTitle>{editingDishId ? "Edit dish" : "Add new dish"}</SectionTitle>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Control exactly what customers see when they scan a table QR code.
                  </p>
                </div>
                {editingDishId && (
                  <Button variant="outline" size="sm" onClick={resetDishForm}>
                    Cancel edit
                  </Button>
                )}
              </div>
              <form
                onSubmit={handleSaveDish}
                className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
              >
                <input
                  required
                  placeholder="Dish name"
                  value={dishName}
                  onChange={(e) => setDishName(e.target.value)}
                  className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
                />
                <select
                  value={dishCategory}
                  onChange={(e) => setDishCategory(e.target.value as MenuCategory)}
                  className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
                >
                  <option value="Mains">Mains</option>
                  <option value="Sides">Sides</option>
                  <option value="Drinks">Drinks</option>
                </select>
                <input
                  required
                  type="number"
                  min={1}
                  placeholder="Price (Rs)"
                  value={dishPrice}
                  onChange={(e) => setDishPrice(e.target.value)}
                  className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
                />
                <input
                  placeholder="Short description"
                  value={dishDesc}
                  onChange={(e) => setDishDesc(e.target.value)}
                  className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
                />
                <Button type="submit" className="h-10">
                  <Plus className="size-4" />
                  {editingDishId ? "Save Changes" : "Add Dish"}
                </Button>
              </form>
            </section>

            <section className="space-y-3">
              <SectionTitle>Menu items ({sync.menu.length})</SectionTitle>
              <ul className="grid gap-3 sm:grid-cols-2">
                {sync.menu.map((item) => {
                  const isVisible = item.available !== false;
                  return (
                    <li
                      key={item.id}
                      className={cn(
                        `${cardClass} flex items-center justify-between gap-3 p-4`,
                        !isVisible && "opacity-60",
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate font-semibold text-foreground">{item.name}</p>
                          <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                            {item.category ?? "Mains"}
                          </span>
                        </div>
                        <p className="truncate text-xs text-muted-foreground">
                          {item.description || "No description"}
                        </p>
                        <p className="mt-1 font-semibold text-primary">{money(item.price)}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          aria-label={`Edit ${item.name}`}
                          onClick={() => startEditDish(item)}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant={isVisible ? "outline" : "default"}
                          onClick={() =>
                            void sync.upsertMenuItem({ ...item, available: !isVisible })
                          }
                        >
                          {isVisible ? (
                            <>
                              <Eye className="size-4" />
                              Visible
                            </>
                          ) : (
                            <>
                              <EyeOff className="size-4" />
                              Hidden
                            </>
                          )}
                        </Button>
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          aria-label={`Delete ${item.name}`}
                          onClick={() => void sync.deleteMenuItem(item.id)}
                        >
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          </>
        )}

        {tab === "tables" && (
          <>
            <section className={`${cardClass} p-5`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <SectionTitle>Add restaurant table</SectionTitle>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Active tables appear on the Home launcher and Table QR Codes page.
                  </p>
                </div>
                <Link
                  to="/qr"
                  className="inline-flex items-center gap-1.5 rounded-full border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent"
                >
                  <QrCode className="size-4" />
                  Print QR Codes
                </Link>
              </div>
              <form onSubmit={handleAddTable} className="mt-4 grid gap-3 sm:grid-cols-3">
                <input
                  required
                  placeholder="Table ID (e.g. 4 or patio1)"
                  value={newTableId}
                  onChange={(e) => setNewTableId(e.target.value)}
                  className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
                />
                <input
                  placeholder="Label (e.g. Table 4)"
                  value={newTableLabel}
                  onChange={(e) => setNewTableLabel(e.target.value)}
                  className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
                />
                <Button type="submit" className="h-10">
                  <Plus className="size-4" />
                  Add Table
                </Button>
              </form>
            </section>

            <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {sync.tables.map((t) => (
                <div
                  key={t.id}
                  className={cn(
                    `${cardClass} flex flex-col justify-between gap-4 p-4`,
                    !t.active && "opacity-60",
                  )}
                >
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">ID: {t.id}</p>
                    <p className="text-xl font-bold text-foreground">{t.label}</p>
                    <p className="mt-1 text-xs text-muted-foreground">URL: /t/{t.id}</p>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <Button
                      size="sm"
                      variant={t.active ? "outline" : "default"}
                      onClick={() => void sync.upsertTable({ ...t, active: !t.active })}
                    >
                      {t.active ? "Active" : "Inactive"}
                    </Button>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Delete ${t.label}`}
                      onClick={() => void sync.deleteTable(t.id)}
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </section>
          </>
        )}

        {tab === "staff" && (
          <>
            <section className={`${cardClass} p-5`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <SectionTitle>Manage staff &amp; PINs</SectionTitle>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Admin accesses everything. Reception accesses Orders &amp; QR. Kitchen accesses
                    cooking queue.
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={() => setShowPins((v) => !v)}>
                  {showPins ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  {showPins ? "Hide PINs" : "Show PINs"}
                </Button>
              </div>
              <form onSubmit={handleAddStaff} className="mt-4 grid gap-3 sm:grid-cols-4">
                <input
                  required
                  placeholder="Staff name"
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                  className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
                />
                <select
                  value={newStaffRole}
                  onChange={(e) => setNewStaffRole(e.target.value as StaffRole)}
                  className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
                >
                  <option value="reception">Reception</option>
                  <option value="kitchen">Kitchen</option>
                  <option value="admin">Admin</option>
                </select>
                <input
                  required
                  minLength={4}
                  maxLength={12}
                  placeholder="PIN (min 4 digits)"
                  value={newStaffPin}
                  onChange={(e) => setNewStaffPin(e.target.value)}
                  className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
                />
                <Button type="submit" className="h-10">
                  <Plus className="size-4" />
                  Add Staff
                </Button>
              </form>
            </section>

            <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {sync.staff.map((member) => {
                const isLastAdmin = member.role === "admin" && member.active && activeAdmins <= 1;
                return (
                  <div
                    key={member.id}
                    className={cn(
                      `${cardClass} flex flex-col justify-between gap-4 p-4`,
                      !member.active && "opacity-60",
                    )}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="size-4 text-primary" />
                        <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold capitalize text-primary">
                          {member.role}
                        </span>
                      </div>
                      <p className="mt-2 text-lg font-bold text-foreground">{member.name}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        PIN:{" "}
                        <span className="font-mono font-semibold text-foreground">
                          {showPins ? member.pin : "••••"}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <Button
                        size="sm"
                        variant={member.active ? "outline" : "default"}
                        disabled={isLastAdmin}
                        onClick={() => void sync.upsertStaff({ ...member, active: !member.active })}
                      >
                        {member.active ? "Active" : "Disabled"}
                      </Button>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        disabled={isLastAdmin}
                        aria-label={`Delete ${member.name}`}
                        onClick={() => void sync.deleteStaff(member.id)}
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </section>
          </>
        )}

        {tab === "sales" && (
          <>
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className={`${cardClass} p-4`}>
                <p className="text-xs font-medium text-muted-foreground">Paid revenue</p>
                <p className="mt-1 text-2xl font-bold text-status-ready">{money(revenue)}</p>
              </div>
              <div className={`${cardClass} p-4`}>
                <p className="text-xs font-medium text-muted-foreground">Paid orders</p>
                <p className="mt-1 text-2xl font-bold text-foreground">{paidOrders.length}</p>
              </div>
              <div className={`${cardClass} p-4`}>
                <p className="text-xs font-medium text-muted-foreground">Open orders</p>
                <p className="mt-1 text-2xl font-bold text-status-kitchen">{openOrders.length}</p>
              </div>
              <div className={`${cardClass} p-4`}>
                <p className="text-xs font-medium text-muted-foreground">Cancelled</p>
                <p className="mt-1 text-2xl font-bold text-destructive">{cancelledOrders.length}</p>
              </div>
            </section>

            <section className={`${cardClass} p-5`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <SectionTitle>Top selling dishes</SectionTitle>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={sync.state.orders.length === 0}
                  onClick={handleExportCsv}
                >
                  <Download className="size-4" />
                  Export CSV
                </Button>
              </div>
              {topDishes.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  No paid orders yet. Complete a table bill from Reception to see sales analytics.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-border">
                  {topDishes.map((d) => (
                    <li key={d.name} className="flex items-center justify-between py-2.5 text-sm">
                      <span className="font-medium text-foreground">{d.name}</span>
                      <span className="text-muted-foreground">
                        {d.qty} sold ·{" "}
                        <strong className="text-foreground">{money(d.revenue)}</strong>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className={`${cardClass} p-5`}>
              <SectionTitle>Recent order history</SectionTitle>
              {sync.state.orders.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">No orders recorded yet.</p>
              ) : (
                <ul className="mt-3 divide-y divide-border">
                  {[...sync.state.orders]
                    .reverse()
                    .slice(0, 20)
                    .map((o) => (
                      <li
                        key={o.id}
                        className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                      >
                        <div>
                          <p className="font-semibold text-foreground">
                            Order #{o.id} · Table {o.tableId}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {o.items.map((i) => `${i.qty} × ${i.name}`).join(", ")}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={o.status}>
                            {o.paid ? "Paid" : STATUS_LABEL[o.status]}
                          </StatusBadge>
                          <span className="font-semibold text-foreground">
                            {money(orderTotal(o))}
                          </span>
                        </div>
                      </li>
                    ))}
                </ul>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
