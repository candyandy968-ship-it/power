import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  CreditCard,
  FileSpreadsheet,
  FileText,
  ClipboardList,
  Percent,
  Receipt,
  ShoppingBag,
  Users,
} from "lucide-react";
import { AdminPage } from "@/components/admin/AdminShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/store/auth";
import {
  downloadReportCsv,
  printReport,
  type ReportTable,
  type ReportCell,
} from "@/lib/report-export";
import {
  fetchReportHistory,
  fetchReportOrders,
  fetchReportItems,
  fetchReportPayments,
  fetchReportTaxes,
  fetchRevenueTrend,
  fetchCustomers,
} from "@/lib/api";

export const Route = createFileRoute("/admin/reports")({
  head: () => ({
    meta: [
      { title: "Reports — PINDI CRUST Admin" },
      {
        name: "description",
        content:
          "Generate sales, orders, items, customer, payment and tax reports for PINDI CRUST.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Reports — PINDI CRUST Admin" },
      {
        property: "og:description",
        content: "Exportable business reports for the PINDI CRUST team.",
      },
    ],
  }),
  component: ReportsPage,
});

const reportTypes = [
  { id: "sales", label: "Sales", icon: Receipt },
  { id: "orders", label: "Orders", icon: ClipboardList },
  { id: "items", label: "Items", icon: ShoppingBag },
  { id: "customers", label: "Customers", icon: Users },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "taxes", label: "Taxes", icon: Percent },
] as const;

const ranges = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
] as const;
type ReportType = (typeof reportTypes)[number]["id"];
type ReportDays = (typeof ranges)[number]["days"];

async function buildReportData(
  type: ReportType,
  days: number,
): Promise<ReportTable> {
  switch (type) {
    case "sales": {
      const rows = await fetchRevenueTrend(days);
      return {
        headers: ["Day", "Revenue", "Orders"],
        rows: rows.map((r) => [r.day, r.revenue, r.orders]),
      };
    }
    case "orders": {
      const rows = await fetchReportOrders(days);
      return {
        headers: ["Order ID", "Date", "Status", "Total", "Payment"],
        rows: rows.map(
          (r: {
            order_id: ReportCell;
            created_at: string;
            status: ReportCell;
            total: ReportCell;
            payment_method: ReportCell;
          }) => [
            r.order_id,
            new Date(r.created_at).toLocaleString("en-PK", {
              timeZone: "Asia/Karachi",
            }),
            r.status,
            r.total,
            r.payment_method,
          ],
        ),
      };
    }
    case "items": {
      const rows = await fetchReportItems(days);
      return {
        headers: ["Product", "Qty Sold", "Revenue"],
        rows: rows.map(
          (r: {
            product_name: ReportCell;
            quantity_sold: ReportCell;
            revenue: ReportCell;
          }) => [r.product_name, r.quantity_sold, r.revenue],
        ),
      };
    }
    case "customers": {
      const rows = await fetchCustomers();
      return {
        headers: ["Name", "Email", "Orders", "Spend", "Tier"],
        rows: rows.map((r) => [r.name, r.email, r.orders, r.spent, r.tier]),
      };
    }
    case "payments": {
      const rows = await fetchReportPayments(days);
      return {
        headers: ["Method", "Orders", "Total"],
        rows: rows.map(
          (r: {
            payment_method: ReportCell;
            orders: ReportCell;
            total: ReportCell;
          }) => [r.payment_method, r.orders, r.total],
        ),
      };
    }
    case "taxes": {
      const rows = await fetchReportTaxes(days);
      return {
        headers: ["Day", "Tax Collected", "Taxable Revenue"],
        rows: rows.map(
          (r: {
            day: ReportCell;
            tax_collected: ReportCell;
            taxable_revenue: ReportCell;
          }) => [r.day, r.tax_collected, r.taxable_revenue],
        ),
      };
    }
  }
}

function ReportsPage() {
  const userId = useAuth((state) => state.userId);
  const role = useAuth((state) => state.role);
  const [type, setType] = useState<ReportType>("sales");
  const [days, setDays] = useState<ReportDays>(7);
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<{
    table: ReportTable;
    title: string;
    filename: string;
  }>();
  const pending = useRef(false);
  const {
    data: history = [],
    isError,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["reports-history", userId, role],
    queryFn: fetchReportHistory,
  });
  const isCurrentSession = () => {
    const actor = useAuth.getState();
    return actor.userId === userId && actor.role === role;
  };

  async function loadReport() {
    if (pending.current || !isCurrentSession()) return;
    pending.current = true;
    setLoading(true);
    setReport(undefined);
    try {
      const data = await buildReportData(type, days);
      if (!isCurrentSession()) return;

      const label = reportTypes.find((item) => item.id === type)?.label ?? type;
      const period =
        type === "customers"
          ? "Current customer records"
          : `${days}-day report`;
      const today = new Intl.DateTimeFormat("en-CA", {
        dateStyle: "short",
        timeZone: "Asia/Karachi",
      }).format();
      setReport({
        table: data,
        title: `${label} · ${period}`,
        filename: `${type}-${today}.csv`,
      });
    } catch {
      if (isCurrentSession())
        toast.error("Couldn’t load this report. Try again.");
    } finally {
      pending.current = false;
      setLoading(false);
    }
  }

  function exportReport(format: "csv" | "print") {
    if (!report || !isCurrentSession()) return;

    try {
      if (format === "csv") downloadReportCsv(report.table, report.filename);
      else printReport(report.title, report.table);
    } catch (error) {
      toast.error(
        format === "print" &&
          error instanceof Error &&
          error.message.includes("blocked")
          ? "The browser blocked the print window. Allow pop-ups and try again."
          : "Couldn’t open the export. Try again.",
      );
    }
  }

  return (
    <AdminPage
      title="Reports"
      subtitle="Load current report data and export as CSV or print."
    >
      <div className="rounded-2xl border border-border bg-card p-4 shadow-soft sm:p-5">
        <h2 className="font-display text-lg font-bold">Report type</h2>
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {reportTypes.map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={loading}
              aria-pressed={type === item.id}
              onClick={() => {
                setType(item.id);
                setReport(undefined);
              }}
              className={cn(
                "flex min-w-0 flex-col items-center gap-1.5 rounded-xl border p-3 text-center transition-colors",
                type === item.id
                  ? "border-transparent bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              <item.icon className="size-5" />
              <span className="text-xs font-bold">{item.label}</span>
            </button>
          ))}
        </div>

        {type === "customers" ? (
          <p className="mt-4 text-sm text-muted-foreground">
            This report uses current customer records.
          </p>
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-muted-foreground uppercase">
              Range
            </span>
            {ranges.map((range) => (
              <Button
                key={range.days}
                size="sm"
                disabled={loading}
                aria-pressed={days === range.days}
                variant={days === range.days ? "default" : "outline"}
                onClick={() => {
                  setDays(range.days);
                  setReport(undefined);
                }}
              >
                {range.label}
              </Button>
            ))}
          </div>
        )}
        <Button
          variant="hero"
          className="mt-4 w-full sm:w-auto"
          disabled={loading}
          onClick={loadReport}
        >
          {loading ? "Loading report…" : "Load report"}
        </Button>
      </div>

      {report && (
        <section className="mt-4 rounded-2xl border border-border bg-card p-4 shadow-soft sm:p-5">
          <h2 className="font-display text-lg font-bold">{report.title}</h2>
          <p className="mt-1 text-sm text-muted-foreground" role="status">
            {report.table.rows.length
              ? `${report.table.rows.length.toLocaleString()} rows returned.`
              : "The report contains no rows for this selection."}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => exportReport("csv")}>
              <FileSpreadsheet /> Download CSV
            </Button>
            <Button variant="outline" onClick={() => exportReport("print")}>
              <FileText /> Print or save as PDF
            </Button>
          </div>
        </section>
      )}

      <section className="mt-4 rounded-2xl border border-border bg-card p-4 shadow-soft sm:p-5">
        <h2 className="font-display text-lg font-bold">Report history</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Previous records are listed for reference. Saved report files are
          unavailable.
        </p>
        {isLoading ? (
          <p className="mt-4 text-sm text-muted-foreground" role="status">
            Loading report history…
          </p>
        ) : isError ? (
          <div className="mt-4">
            <p className="text-sm text-destructive" role="alert">
              Report history is unavailable.
            </p>
            <Button
              className="mt-2"
              variant="outline"
              onClick={() => refetch()}
            >
              Retry history
            </Button>
          </div>
        ) : history.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            No previous report records.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-sm">
              <thead>
                <tr className="text-xs font-bold text-muted-foreground uppercase">
                  <th scope="col" className="pb-2 pr-3">
                    Report
                  </th>
                  <th scope="col" className="pb-2 pr-3">
                    Range label
                  </th>
                  <th scope="col" className="pb-2 pr-3">
                    Recorded status
                  </th>
                  <th scope="col" className="pb-2">
                    Created
                  </th>
                </tr>
              </thead>
              <tbody>
                {history.map((row) => (
                  <tr key={row.id} className="border-t border-border">
                    <td className="py-2.5 pr-3 font-semibold">
                      {row.id} · {row.type}
                    </td>
                    <td className="py-2.5 pr-3 text-muted-foreground">
                      {row.range}
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge variant="outline" className="capitalize">
                        {row.status}
                      </Badge>
                    </td>
                    <td className="py-2.5 text-muted-foreground">
                      {new Date(row.created_at).toLocaleString("en-PK", {
                        timeZone: "Asia/Karachi",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <DailyFigures days={days} />
    </AdminPage>
  );
}

function DailyFigures({ days }: { days: ReportDays }) {
  const userId = useAuth((state) => state.userId);
  const role = useAuth((state) => state.role);
  const {
    data: rows = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["reports-daily-figures", userId, role, days],
    queryFn: () => fetchRevenueTrend(days),
  });

  return (
    <section className="mt-4 rounded-2xl border border-border bg-card p-4 shadow-soft sm:p-5">
      <h2 className="font-display text-lg font-bold">
        Daily figures · {days} days
      </h2>
      {isLoading ? (
        <p className="mt-4 text-sm text-muted-foreground" role="status">
          Loading daily figures…
        </p>
      ) : isError ? (
        <div className="mt-4">
          <p className="text-sm text-destructive" role="alert">
            Daily figures are unavailable.
          </p>
          <Button className="mt-2" variant="outline" onClick={() => refetch()}>
            Retry figures
          </Button>
        </div>
      ) : rows.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          No daily figures for this period.
        </p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-sm">
            <thead>
              <tr className="text-xs font-bold text-muted-foreground uppercase">
                <th scope="col" className="pb-2 pr-3">
                  Day
                </th>
                <th scope="col" className="pb-2 pr-3">
                  Revenue
                </th>
                <th scope="col" className="pb-2">
                  Orders
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((day, index) => (
                <tr key={index} className="border-t border-border">
                  <td className="py-2.5 pr-3 font-semibold">{day.day}</td>
                  <td className="py-2.5 pr-3">
                    PKR {day.revenue.toLocaleString()}
                  </td>
                  <td className="py-2.5">{day.orders}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
