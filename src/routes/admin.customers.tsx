import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search, Users } from "lucide-react";
import { AdminPage, StatCard } from "@/components/admin/AdminShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  type AdminCustomer,
  fetchCustomerOrders,
  fetchCustomers,
} from "@/lib/api";
import { formatPKR } from "@/lib/format";
import { useAuth } from "@/store/auth";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/customers")({
  head: () => ({
    meta: [
      { title: "Customers — PINDI CRUST Admin" },
      {
        name: "description",
        content:
          "Browse PINDI CRUST customers, tiers, spend and order history.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Customers — PINDI CRUST Admin" },
      {
        property: "og:description",
        content:
          "Browse PINDI CRUST customers, tiers, spend and order history.",
      },
    ],
  }),
  component: CustomersPage,
});

const tierTone: Record<string, string> = {
  Platinum: "bg-primary text-primary-foreground",
  Gold: "bg-warning/20 text-warning",
  Silver: "bg-muted text-foreground",
  Bronze: "bg-primary-soft text-primary",
};

function CustomersPage() {
  const userId = useAuth((state) => state.userId);
  const role = useAuth((state) => state.role);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<AdminCustomer | null>(null);

  const {
    data: customersList = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["admin-customers", userId, role],
    queryFn: fetchCustomers,
  });
  const {
    data: activeOrders = [],
    isLoading: loadingOrders,
    isError: ordersUnavailable,
    refetch: retryOrders,
  } = useQuery({
    queryKey: ["admin-customer-orders", userId, role, active?.id],
    queryFn: () => (active ? fetchCustomerOrders(active.id) : []),
    enabled: !!active,
  });

  const filtered = useMemo(
    () =>
      customersList.filter(
        (c) =>
          c.name.toLowerCase().includes(query.toLowerCase()) ||
          c.email.toLowerCase().includes(query.toLowerCase()),
      ),
    [customersList, query],
  );

  const totalSpend = customersList.reduce((s, c) => s + c.spent, 0);
  const avgSpend = customersList.length ? totalSpend / customersList.length : 0;
  const now = new Date();
  const newThisMonth = customersList.filter((c) => {
    const d = new Date(c.joined);
    return (
      d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
    );
  }).length;
  const returningRate = customersList.length
    ? Math.round(
        (customersList.filter((c) => c.orders > 1).length /
          customersList.length) *
          100,
      )
    : 0;

  return (
    <AdminPage
      title="Customers"
      subtitle="Understand and support the people who keep PINDI CRUST busy."
    >
      {isError ? (
        <div>
          <p className="text-sm text-destructive" role="alert">
            Customers couldn’t be loaded.
          </p>
          <Button variant="outline" className="mt-2" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : isLoading ? (
        <p className="text-sm text-muted-foreground" role="status">
          Loading customers…
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              label="Total Customers"
              value={String(customersList.length)}
              icon={<Users className="size-4.5" />}
              tone="primary"
            />
            <StatCard
              label="New This Month"
              value={String(newThisMonth)}
              icon={<Users className="size-4.5" />}
              tone="success"
            />
            <StatCard
              label="Returning Rate"
              value={`${returningRate}%`}
              icon={<Users className="size-4.5" />}
            />
            <StatCard
              label="Avg. Spend"
              value={formatPKR(Math.round(avgSpend))}
              icon={<Users className="size-4.5" />}
              tone="warning"
            />
          </div>

          <div className="mt-4 flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2.5">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search customers by name or email…"
              aria-label="Search customers"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>

          {filtered.length === 0 && (
            <p className="mt-4 text-sm text-muted-foreground">
              {query.trim()
                ? "No customers match your search."
                : "No customers found."}
            </p>
          )}

          <div className="mt-4 hidden overflow-x-auto rounded-2xl border border-border bg-card shadow-soft lg:block">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs font-bold text-muted-foreground uppercase">
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Orders</th>
                  <th className="px-4 py-3">Spent</th>
                  <th className="px-4 py-3">Tier</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr
                    key={c.id}
                    className="border-b border-border/60 last:border-0 hover:bg-muted/40"
                  >
                    <td className="px-4 py-3">
                      <p className="truncate font-semibold">{c.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {c.email}
                      </p>
                    </td>
                    <td className="px-4 py-3">{c.orders}</td>
                    <td className="px-4 py-3 font-semibold">
                      {formatPKR(c.spent)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge className={cn("border-0", tierTone[c.tier])}>
                        {c.tier}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {c.joined}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label={`View ${c.name}`}
                        onClick={() => setActive(c)}
                      >
                        Details
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
            {filtered.map((c) => (
              <button
                key={c.id}
                onClick={() => setActive(c)}
                className="min-w-0 rounded-2xl border border-border bg-card p-3 text-left shadow-soft"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-semibold">{c.name}</p>
                  <Badge className={cn("border-0 shrink-0", tierTone[c.tier])}>
                    {c.tier}
                  </Badge>
                </div>
                <p className="truncate text-xs text-muted-foreground">
                  {c.email}
                </p>
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span>{c.orders} orders</span>
                  <span className="font-semibold text-primary">
                    {formatPKR(c.spent)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </>
      )}

      <Sheet open={!!active} onOpenChange={(v) => !v && setActive(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          {active && (
            <>
              <SheetHeader>
                <SheetTitle>{active.name}</SheetTitle>
                <SheetDescription>
                  {active.email} · {active.phone}
                </SheetDescription>
              </SheetHeader>
              <div className="mt-4 space-y-5 px-4 pb-6">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl border border-border p-3">
                    <p className="font-display text-lg font-bold">
                      {active.orders}
                    </p>
                    <p className="text-[10px] text-muted-foreground uppercase">
                      Orders
                    </p>
                  </div>
                  <div className="rounded-xl border border-border p-3">
                    <p className="font-display text-lg font-bold">
                      {formatPKR(active.spent)}
                    </p>
                    <p className="text-[10px] text-muted-foreground uppercase">
                      Spent
                    </p>
                  </div>
                  <div className="rounded-xl border border-border p-3">
                    <Badge className={cn("border-0", tierTone[active.tier])}>
                      {active.tier}
                    </Badge>
                    <p className="mt-1 text-[10px] text-muted-foreground uppercase">
                      Tier
                    </p>
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-bold">Order history</h3>
                  <div className="mt-2 space-y-2">
                    {loadingOrders ? (
                      <p
                        className="text-xs text-muted-foreground"
                        role="status"
                      >
                        Loading orders…
                      </p>
                    ) : ordersUnavailable ? (
                      <div>
                        <p className="text-sm text-destructive" role="alert">
                          Order history couldn’t be loaded.
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => retryOrders()}
                        >
                          Retry
                        </Button>
                      </div>
                    ) : activeOrders.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        No orders yet.
                      </p>
                    ) : (
                      activeOrders.map((o) => (
                        <div
                          key={o.id}
                          className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-xl border border-border/70 p-2.5 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold">{o.id}</p>
                            <p className="truncate text-xs text-muted-foreground">
                              {o.items.map((i) => i.name).join(", ")}
                            </p>
                          </div>
                          <p className="shrink-0 font-semibold">
                            {formatPKR(o.total)}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </AdminPage>
  );
}
