import { useEffect, useMemo, useState } from "react";
import { useApp } from "../store/AppContext";
import { Avatar, Badge, Button, Card, StatusBadge } from "../components/ui";
import { Icon } from "../components/Icons";
import { computeDelay, fmtCurrency, fmtDate } from "../utils/format";
import { cn } from "../utils/cn";
import type { OrderStyle } from "../types";
import {
  Area,
  AreaChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface Props {
  onOpenOrder: (id: string) => void;
  onNewOrder: () => void;
  onSeeAll: () => void;
}

type DashboardSection = "welcome" | "stats" | "alerts" | "charts" | "finance" | "recent";

const DEFAULT_DASHBOARD_ORDER: DashboardSection[] = [
  "welcome",
  "stats",
  "alerts",
  "charts",
  "finance",
  "recent",
];

const SECTION_LABELS: Record<DashboardSection, string> = {
  welcome: "Welcome header",
  stats: "Metric cards",
  alerts: "Delayed alerts",
  charts: "Revenue and status charts",
  finance: "Income vs Expenses",
  recent: "Recent orders and top editors",
};

const DASHBOARD_ORDER_KEY = "clipdesk:dashboardOrder";

type MetricId =
  | "monthlyRevenue"
  | "expectedProfit"
  | "sales"
  | "income"
  | "expenses"
  | "totalOrders"
  | "active"
  | "completed"
  | "canceled"
  | "delayed";

const DEFAULT_METRIC_ORDER: MetricId[] = [
  "monthlyRevenue",
  "expectedProfit",
  "sales",
  "income",
  "expenses",
  "totalOrders",
  "active",
  "completed",
  "canceled",
  "delayed",
];

const METRIC_ORDER_KEY = "clipdesk:dashboardMetricOrder";
const METRIC_HIDDEN_KEY = "clipdesk:dashboardMetricHidden";

export default function Dashboard({ onOpenOrder, onNewOrder, onSeeAll }: Props) {
  const {
    orders,
    currentUser,
    theme,
    users,
    statuses,
    expenses,
    incomes,
    getOrderStyles,
    isCompletedStatus,
  } = useApp();
  const role = currentUser?.role;
  const [revenueView, setRevenueView] = useState<"days" | "weeks" | "months">("days");
  const [customize, setCustomize] = useState(false);
  const [sectionOrder, setSectionOrder] = useState<DashboardSection[]>(() => {
    try {
      const saved = localStorage.getItem(DASHBOARD_ORDER_KEY);
      if (!saved) return DEFAULT_DASHBOARD_ORDER;
      const parsed = JSON.parse(saved) as DashboardSection[];
      const valid = parsed.filter((id) => DEFAULT_DASHBOARD_ORDER.includes(id));
      const missing = DEFAULT_DASHBOARD_ORDER.filter((id) => !valid.includes(id));
      return [...valid, ...missing];
    } catch {
      return DEFAULT_DASHBOARD_ORDER;
    }
  });
  const [metricOrder, setMetricOrder] = useState<MetricId[]>(() => {
    try {
      const saved = localStorage.getItem(METRIC_ORDER_KEY);
      if (!saved) return DEFAULT_METRIC_ORDER;
      const parsed = JSON.parse(saved) as MetricId[];
      const valid = parsed.filter((id) => DEFAULT_METRIC_ORDER.includes(id));
      const missing = DEFAULT_METRIC_ORDER.filter((id) => !valid.includes(id));
      return [...valid, ...missing];
    } catch {
      return DEFAULT_METRIC_ORDER;
    }
  });
  const [hiddenMetrics, setHiddenMetrics] = useState<MetricId[]>(() => {
    try {
      const saved = localStorage.getItem(METRIC_HIDDEN_KEY);
      if (!saved) return [];
      return (JSON.parse(saved) as MetricId[]).filter((id) => DEFAULT_METRIC_ORDER.includes(id));
    } catch {
      return [];
    }
  });
  const PROFIT_RATE = 0.335;
  const isCanceledStatus = (status: string) =>
    status.toLowerCase().includes("cancel") || status.toLowerCase().includes("canceled");

  useEffect(() => {
    localStorage.setItem(DASHBOARD_ORDER_KEY, JSON.stringify(sectionOrder));
  }, [sectionOrder]);

  useEffect(() => {
    localStorage.setItem(METRIC_ORDER_KEY, JSON.stringify(metricOrder));
  }, [metricOrder]);

  useEffect(() => {
    localStorage.setItem(METRIC_HIDDEN_KEY, JSON.stringify(hiddenMetrics));
  }, [hiddenMetrics]);

  const moveSection = (id: DashboardSection, direction: -1 | 1) => {
    setSectionOrder((current) => {
      const index = current.indexOf(id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const sectionPosition = (id: DashboardSection) => sectionOrder.indexOf(id);

  const moveMetric = (id: MetricId, direction: -1 | 1) => {
    setMetricOrder((current) => {
      const index = current.indexOf(id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const toggleMetric = (id: MetricId) => {
    setHiddenMetrics((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
  };

  const stats = useMemo(() => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    weekStart.setHours(0, 0, 0, 0);
    const nextWeekStart = new Date(weekStart);
    nextWeekStart.setDate(weekStart.getDate() + 7);

    const inCurrentMonth = (iso: string | undefined) => {
      const d = new Date(iso || now);
      return d >= monthStart && d < nextMonthStart;
    };
    const inCurrentWeek = (iso: string | undefined) => {
      const d = new Date(iso || now);
      return d >= weekStart && d < nextWeekStart;
    };

    const delivered = orders.filter((o) => isCompletedStatus(o.status));
    const monthExpenses = expenses.filter((expense) => inCurrentMonth(expense.date));
    const monthIncomes = incomes.filter((income) => inCurrentMonth(income.date));
    const monthSalesOrders = orders.filter((o) => inCurrentMonth(o.saleDate || o.createdAt));
    const weekSalesOrders = orders.filter((o) => inCurrentWeek(o.saleDate || o.createdAt));
    const monthRevenue = monthSalesOrders
      .filter((o) => !isCanceledStatus(o.status))
      .reduce((s, o) => s + o.price, 0);
    const monthCompletedRevenue = monthSalesOrders
      .filter((o) => isCompletedStatus(o.status) && !isCanceledStatus(o.status))
      .reduce((s, o) => s + o.price, 0);
    const weekRevenue = weekSalesOrders
      .filter((o) => !isCanceledStatus(o.status))
      .reduce((s, o) => s + o.price, 0);

    const active = orders.filter((o) => !isCompletedStatus(o.status) && !isCanceledStatus(o.status));
    const delayed = orders.filter((o) => {
      const d = computeDelay(o.deadline, o.actualDeliveryDate, o.status);
      return d.tone === "red" && !isCompletedStatus(o.status) && !isCanceledStatus(o.status);
    });
    const monthCompleted = monthSalesOrders.filter((o) => isCompletedStatus(o.status));
    const monthCanceled = monthSalesOrders.filter((o) => isCanceledStatus(o.status));

    return {
      monthRevenue,
      monthCompletedRevenue,
      expectedMonthlyProfit: monthCompletedRevenue * PROFIT_RATE,
      weekRevenue,
      totalSales: orders.filter((o) => !isCanceledStatus(o.status)).length,
      monthCompleted: monthCompleted.length,
      monthCanceled: monthCanceled.length,
      monthExpenses: monthExpenses.reduce((s, expense) => s + expense.amount, 0),
      monthIncomes: monthIncomes.reduce((s, income) => s + income.amount, 0),
      totalExpenses: expenses.reduce((s, expense) => s + expense.amount, 0),
      totalIncomes: incomes.reduce((s, income) => s + income.amount, 0),
      total: orders.length,
      active: active.length,
      delayed: delayed.length,
      completed: delivered.length,
    };
  }, [orders, expenses, incomes, isCompletedStatus]);

  const financeData = useMemo(() => {
    const now = new Date();
    const rows: { label: string; income: number; expenses: number; net: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      const income = incomes
        .filter((item) => new Date(item.date) >= start && new Date(item.date) < end)
        .reduce((s, item) => s + item.amount, 0);
      const expense = expenses
        .filter((item) => new Date(item.date) >= start && new Date(item.date) < end)
        .reduce((s, item) => s + item.amount, 0);
      rows.push({
        label: start.toLocaleDateString("en-US", { month: "short" }),
        income,
        expenses: expense,
        net: income - expense,
      });
    }
    return rows;
  }, [expenses, incomes]);

  // Revenue chart data grouped by days, weeks, or months.
  const revenueData = useMemo(() => {
    const buckets: { date: string; revenue: number; label: string }[] = [];
    const now = new Date();
    const count = revenueView === "days" ? 30 : revenueView === "weeks" ? 8 : 6;
    for (let i = count - 1; i >= 0; i--) {
      let d: Date;
      let next: Date;
      let label: string;

      if (revenueView === "months") {
        d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        next = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
        const lastDay = new Date(next.getTime() - 1).getDate();
        label = `${d.toLocaleDateString("en-US", { month: "short" })} 1-${lastDay}`;
      } else if (revenueView === "weeks") {
        d = new Date(now);
        d.setDate(now.getDate() - i * 7);
        d.setDate(d.getDate() - d.getDay());
        d.setHours(0, 0, 0, 0);
        next = new Date(d);
        next.setDate(d.getDate() + 7);
        label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      } else {
        d = new Date(now);
        d.setDate(now.getDate() - i);
        d.setHours(0, 0, 0, 0);
        next = new Date(d);
        next.setDate(d.getDate() + 1);
        label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      }

      const rev = orders
        .filter(
          (o) =>
            !o.status.toLowerCase().includes("cancel") &&
            new Date(o.saleDate || o.createdAt) >= d &&
            new Date(o.saleDate || o.createdAt) < next
        )
        .reduce((s, o) => s + o.price, 0);
      buckets.push({ date: d.toISOString(), revenue: rev, label });
    }
    return buckets;
  }, [orders, isCompletedStatus, revenueView]);

  // Donut chart: status distribution
  const statusData = useMemo(() => {
    const counts: Record<string, number> = Object.fromEntries(
      statuses.map((status) => [status.name, 0])
    );
    orders.forEach((o) => (counts[o.status] = (counts[o.status] || 0) + 1));
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [orders, statuses]);

  // Editor performance
  const editorStats = useMemo(() => {
    const editors = users.filter((u) => u.role === "editor");
    return editors
      .map((ed) => {
        const myOrders = orders.filter(
          (o) => o.assignedEditorId === ed.id || o.videos?.some((v) => v.assignedEditorId === ed.id)
        );
        const salesValue = myOrders
          .filter((o) => !isCanceledStatus(o.status))
          .reduce((s, o) => s + o.price, 0);
        const delivered = myOrders.filter((o) => isCompletedStatus(o.status));
        const revenue = delivered.reduce((s, o) => s + o.price, 0);
        const deliveryTimes = delivered
          .filter((o) => o.actualDeliveryDate)
          .map((o) => {
            const start = new Date(o.startDate).getTime();
            const end = new Date(o.actualDeliveryDate!).getTime();
            return (end - start) / (1000 * 60 * 60 * 24);
          });
        const avg =
          deliveryTimes.length > 0
            ? deliveryTimes.reduce((a, b) => a + b, 0) / deliveryTimes.length
            : 0;
        return {
          editor: ed,
          orders: myOrders.length,
          delivered: delivered.length,
          revenue,
          salesValue,
          expectedProfit: revenue * PROFIT_RATE,
          avgDays: avg,
        };
      })
      .sort((a, b) => b.salesValue - a.salesValue);
  }, [orders, users, isCompletedStatus]);

  // Recent orders
  const recent = useMemo(() => {
    return [...orders]
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .slice(0, 6);
  }, [orders]);

  // Delayed orders alert
  const delayedOrders = useMemo(() => {
    return orders
      .filter((o) => {
        const d = computeDelay(o.deadline, o.actualDeliveryDate, o.status);
        return d.tone === "red" && !isCompletedStatus(o.status);
      })
      .slice(0, 5);
  }, [orders, isCompletedStatus]);

  const chartTextColor = theme === "dark" ? "#94a3b8" : "#64748b";
  const chartGridColor = theme === "dark" ? "#1e293b" : "#e2e8f0";
  const now = new Date();
  const monthRangeLabel = `${now.toLocaleDateString("en-US", {
    month: "short",
  })} 1-${new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()}`;

  const metricCards = {
    monthlyRevenue: (
      <StatCard icon={<Icon.Money width={18} height={18} />} label="Monthly revenue" value={fmtCurrency(stats.monthRevenue)} sublabel={`${fmtCurrency(stats.weekRevenue)} this week`} tone="emerald" />
    ),
    expectedProfit: (
      <StatCard icon={<Icon.Sparkles width={18} height={18} />} label="Expected profit" value={fmtCurrency(stats.expectedMonthlyProfit)} sublabel={`33.5% of completed revenue (${fmtCurrency(stats.monthCompletedRevenue)})`} tone="amber" />
    ),
    sales: (
      <StatCard icon={<Icon.Money width={18} height={18} />} label="Sales" value={stats.totalSales.toString()} sublabel="Total orders" tone="blue" />
    ),
    income: (
      <StatCard icon={<Icon.Money width={18} height={18} />} label="Income" value={fmtCurrency(stats.monthIncomes)} sublabel={`${fmtCurrency(stats.totalIncomes)} total`} tone="emerald" />
    ),
    expenses: (
      <StatCard icon={<Icon.Warning width={18} height={18} />} label="Expenses" value={fmtCurrency(stats.monthExpenses)} sublabel={`${fmtCurrency(stats.totalExpenses)} total`} tone="red" />
    ),
    totalOrders: (
      <StatCard icon={<Icon.Orders width={18} height={18} />} label={role === "editor" ? "My orders" : "Total orders"} value={stats.total.toString()} sublabel="All-time" tone="blue" />
    ),
    active: (
      <StatCard icon={<Icon.Sparkles width={18} height={18} />} label="Active" value={stats.active.toString()} sublabel="Pending / editing" tone="amber" />
    ),
    completed: (
      <StatCard icon={<Icon.CheckCircle width={18} height={18} />} label="Completed" value={role === "editor" ? stats.completed.toString() : stats.monthCompleted.toString()} sublabel={role === "editor" ? "Successfully delivered" : "This month"} tone="violet" />
    ),
    canceled: (
      <StatCard icon={<Icon.Warning width={18} height={18} />} label="Canceled" value={stats.monthCanceled.toString()} sublabel="This month" tone="red" />
    ),
    delayed: (
      <StatCard icon={<Icon.Warning width={18} height={18} />} label="Delayed" value={stats.delayed.toString()} sublabel="Past deadline" tone="red" />
    ),
  };

  const adminMetricIds: MetricId[] = metricOrder;
  const editorMetricIds: MetricId[] = ["totalOrders", "active", "completed", "delayed"];
  const visibleMetricIds = (role === "editor" ? editorMetricIds : adminMetricIds).filter(
    (id) => !hiddenMetrics.includes(id)
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Welcome */}
      <section style={{ order: sectionPosition("welcome") }}>
      {customize && (
        <SectionControls id="welcome" order={sectionOrder} onMove={moveSection} />
      )}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-xl md:text-2xl font-semibold text-slate-900 dark:text-white">
            Welcome back, {currentUser?.name.split(" ")[0]} 👋
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            {role === "editor"
              ? "Here's a snapshot of your assigned work."
              : "Here's what's happening across your studio today."}
          </p>
        </div>
        {(role === "admin" || role === "manager") && (
          <div className="flex flex-wrap gap-2">
            <Button variant={customize ? "primary" : "outline"} onClick={() => setCustomize((v) => !v)}>
              <Icon.Settings width={14} height={14} /> {customize ? "Done arranging" : "Customize dashboard"}
            </Button>
            <Button onClick={onNewOrder}>
              <Icon.Plus width={14} height={14} /> Quick add order
            </Button>
          </div>
        )}
      </div>
      </section>

      {/* Stat cards */}
      <section style={{ order: sectionPosition("stats") }}>
      {customize && (
        <SectionControls id="stats" order={sectionOrder} onMove={moveSection} />
      )}
      <div
        className={cn(
          "grid grid-cols-2 gap-3 md:gap-4",
          role === "editor" ? "lg:grid-cols-4" : "lg:grid-cols-4 2xl:grid-cols-7"
        )}
      >
        {visibleMetricIds.map((id) => (
          <div key={id} className="relative">
            {customize && role !== "editor" && (
              <MetricControls
                id={id}
                order={metricOrder}
                onMove={moveMetric}
                onToggle={toggleMetric}
              />
            )}
            {metricCards[id]}
          </div>
        ))}
      </div>
      {customize && role !== "editor" && hiddenMetrics.length > 0 && (
        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900/40">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Hidden cards
          </div>
          <div className="flex flex-wrap gap-2">
            {hiddenMetrics.map((id) => (
              <Button key={id} size="sm" variant="outline" onClick={() => toggleMetric(id)}>
                Show {id}
              </Button>
            ))}
          </div>
        </div>
      )}
      </section>

      {/* Delayed orders banner */}
      {delayedOrders.length > 0 && (
      <section style={{ order: sectionPosition("alerts") }}>
      {customize && (
        <SectionControls id="alerts" order={sectionOrder} onMove={moveSection} />
      )}
        <Card className="p-4 border-l-4 border-l-red-500 bg-red-50/50 dark:bg-red-500/[0.06]">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="h-9 w-9 rounded-lg bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-300 flex items-center justify-center shrink-0">
              <Icon.Warning width={18} height={18} />
            </span>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                {delayedOrders.length} order
                {delayedOrders.length === 1 ? " is" : "s are"} past deadline
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                Take action to avoid client cancellations.
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {delayedOrders.slice(0, 3).map((o) => (
                <button
                  key={o.id}
                  onClick={() => onOpenOrder(o.id)}
                  className="text-xs font-mono bg-white dark:bg-slate-800 px-2 py-1 rounded hover:ring-2 hover:ring-red-300 transition-all"
                >
                  {o.id}
                </button>
              ))}
            </div>
          </div>
        </Card>
      </section>
      )}

      {/* Charts row */}
      <section style={{ order: sectionPosition("charts") }}>
      {customize && (
        <SectionControls id="charts" order={sectionOrder} onMove={moveSection} />
      )}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Revenue — hidden for editors */}
        {role !== "editor" && (
        <Card className="lg:col-span-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                Revenue by {revenueView}
              </h3>
              <p className="text-xs text-slate-500">
                Based on sale date. Monthly totals use full calendar months ({monthRangeLabel}).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                {(["days", "weeks", "months"] as const).map((view) => (
                  <button
                    key={view}
                    onClick={() => setRevenueView(view)}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-all",
                      revenueView === view
                        ? "bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white"
                        : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    )}
                  >
                    {view}
                  </button>
                ))}
              </div>
              <Badge tone="green">
                {fmtCurrency(revenueData.reduce((s, d) => s + d.revenue, 0))}
              </Badge>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={revenueData}
                margin={{ top: 10, right: 8, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: chartTextColor }}
                  axisLine={{ stroke: chartGridColor }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: chartTextColor }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `$${v}`}
                />
                <Tooltip
                  contentStyle={{
                    background: theme === "dark" ? "#0f172a" : "#fff",
                    border: `1px solid ${chartGridColor}`,
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  formatter={(v: any) => [fmtCurrency(v as number), "Revenue"]}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  fill="url(#revGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        )}

        {/* Status donut */}
        <Card className={cn("p-5", role === "editor" && "lg:col-span-3")}>
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            Order status
          </h3>
          <p className="text-xs text-slate-500 mb-3">Live distribution</p>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  innerRadius={48}
                  outerRadius={72}
                  paddingAngle={3}
                  dataKey="value"
                  stroke="none"
                >
                  {statusData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={statuses.find((status) => status.name === entry.name)?.color || "#94a3b8"}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    background: theme === "dark" ? "#0f172a" : "#fff",
                    border: `1px solid ${chartGridColor}`,
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {statusData.map((s) => (
              <div key={s.name} className="flex items-center gap-2 text-xs">
                <span
                  className="h-2.5 w-2.5 rounded-sm"
                  style={{
                    background:
                      statuses.find((status) => status.name === s.name)?.color || "#94a3b8",
                  }}
                />
                <span className="text-slate-600 dark:text-slate-300 flex-1">
                  {s.name}
                </span>
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                  {s.value}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
      </section>

      {role !== "editor" && (
        <section style={{ order: sectionPosition("finance") }}>
        {customize && (
          <SectionControls id="finance" order={sectionOrder} onMove={moveSection} />
        )}
        <Card className="p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                Income vs Expenses
              </h3>
              <p className="text-xs text-slate-500">
                Last 6 calendar months, including net profit.
              </p>
            </div>
            <div className="flex gap-2 text-xs">
              <Badge tone="green">Income</Badge>
              <Badge tone="red">Expenses</Badge>
              <Badge tone={stats.monthIncomes - stats.monthExpenses >= 0 ? "blue" : "yellow"}>
                Net {fmtCurrency(stats.monthIncomes - stats.monthExpenses)} this month
              </Badge>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={financeData} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.28} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ef4444" stopOpacity={0.24} />
                    <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: chartTextColor }}
                  axisLine={{ stroke: chartGridColor }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: chartTextColor }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `$${v}`}
                />
                <Tooltip
                  contentStyle={{
                    background: theme === "dark" ? "#0f172a" : "#fff",
                    border: `1px solid ${chartGridColor}`,
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  formatter={(v: any, name: any) => [fmtCurrency(v as number), name]}
                />
                <Area type="monotone" dataKey="income" name="Income" stroke="#10b981" strokeWidth={2.5} fill="url(#incomeGrad)" />
                <Area type="monotone" dataKey="expenses" name="Expenses" stroke="#ef4444" strokeWidth={2.5} fill="url(#expenseGrad)" />
                <Area type="monotone" dataKey="net" name="Net" stroke="#3b82f6" strokeWidth={2} fill="transparent" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        </section>
      )}

      {/* Recent orders + editor performance */}
      <section style={{ order: sectionPosition("recent") }}>
      {customize && (
        <SectionControls id="recent" order={sectionOrder} onMove={moveSection} />
      )}
      <div className="grid lg:grid-cols-3 gap-4">
        <Card className={cn("p-5", role === "editor" ? "lg:col-span-3" : "lg:col-span-2")}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              Recent orders
            </h3>
            <button
              onClick={onSeeAll}
              className="text-xs text-blue-600 hover:underline dark:text-blue-400"
            >
              View all →
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/60 -mx-5">
            {recent.map((o) => (
              <button
                key={o.id}
                onClick={() => onOpenOrder(o.id)}
                className="w-full px-5 py-2.5 flex items-center gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors text-left"
              >
                <div className="font-mono text-[11px] font-semibold text-slate-500 w-16 shrink-0">
                  {o.id}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">
                    {o.clientName}
                  </div>
                  <div className="text-xs text-slate-500 truncate">
                    {fmtDate(o.deadline)}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {getOrderStyles(o)
                      .slice(0, 3)
                      .map((style) => (
                        <StylePill key={style.id} style={style} />
                      ))}
                  </div>
                </div>
                <StatusBadge status={o.status} />
                {role !== "editor" && (
                  <div className="hidden sm:block text-sm font-semibold text-slate-700 dark:text-slate-200 w-16 text-right">
                    {fmtCurrency(o.price)}
                  </div>
                )}
              </button>
            ))}
            {recent.length === 0 && (
              <div className="px-5 py-10 text-center text-sm text-slate-500">
                No orders yet.
              </div>
            )}
          </div>
        </Card>

        {role !== "editor" && (
          <Card className="p-5">
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-3">
              Top editors
            </h3>
            <div className="space-y-3">
              {editorStats.slice(0, 5).map((s) => (
                <div key={s.editor.id} className="flex items-center gap-3">
                  <Avatar user={s.editor} size={32} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">
                      {s.editor.name}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {s.delivered}/{s.orders} delivered ·{" "}
                      {s.avgDays > 0 ? `${s.avgDays.toFixed(1)}d avg` : "—"}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1.5 text-[10px]">
                      <span className="rounded-full bg-blue-50 px-1.5 py-0.5 font-semibold text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
                        Sales {fmtCurrency(s.salesValue)}
                      </span>
                      <span className="rounded-full bg-amber-50 px-1.5 py-0.5 font-semibold text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                        Profit {fmtCurrency(s.expectedProfit)}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                      {fmtCurrency(s.salesValue)}
                    </div>
                    <div className="text-[10px] text-slate-400">sales</div>
                    <div className="text-[10px] text-amber-600 dark:text-amber-400">
                      {fmtCurrency(s.expectedProfit)} profit
                    </div>
                  </div>
                </div>
              ))}
              {editorStats.length === 0 && (
                <div className="text-xs text-slate-500 py-6 text-center">
                  No editors yet.
                </div>
              )}
            </div>
          </Card>
        )}
      </div>
      </section>
    </div>
  );
}

function StylePill({ style }: { style: OrderStyle }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 ring-1 ring-inset ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700">
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: style.color }} />
      {style.name}
    </span>
  );
}

function SectionControls({
  id,
  order,
  onMove,
}: {
  id: DashboardSection;
  order: DashboardSection[];
  onMove: (id: DashboardSection, direction: -1 | 1) => void;
}) {
  const index = order.indexOf(id);
  return (
    <div className="mb-2 flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-2 text-xs dark:border-blue-500/30 dark:bg-blue-500/10">
      <div className="font-semibold text-blue-700 dark:text-blue-300">
        Arrange: {SECTION_LABELS[id]}
      </div>
      <div className="flex gap-1">
        <Button
          size="sm"
          variant="outline"
          disabled={index <= 0}
          onClick={() => onMove(id, -1)}
        >
          Move up
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={index === order.length - 1}
          onClick={() => onMove(id, 1)}
        >
          Move down
        </Button>
      </div>
    </div>
  );
}

function MetricControls({
  id,
  order,
  onMove,
  onToggle,
}: {
  id: MetricId;
  order: MetricId[];
  onMove: (id: MetricId, direction: -1 | 1) => void;
  onToggle: (id: MetricId) => void;
}) {
  const index = order.indexOf(id);
  return (
    <div className="absolute left-2 right-2 top-2 z-10 flex items-center justify-end gap-1">
      <button
        type="button"
        disabled={index <= 0}
        onClick={() => onMove(id, -1)}
        className="rounded-md bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 shadow-sm ring-1 ring-slate-200 disabled:opacity-30 dark:bg-slate-900/90 dark:text-slate-300 dark:ring-slate-700"
      >
        ←
      </button>
      <button
        type="button"
        disabled={index === order.length - 1}
        onClick={() => onMove(id, 1)}
        className="rounded-md bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 shadow-sm ring-1 ring-slate-200 disabled:opacity-30 dark:bg-slate-900/90 dark:text-slate-300 dark:ring-slate-700"
      >
        →
      </button>
      <button
        type="button"
        onClick={() => onToggle(id)}
        className="rounded-md bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold text-red-600 shadow-sm ring-1 ring-red-200 dark:bg-slate-900/90 dark:text-red-400 dark:ring-red-500/30"
      >
        Hide
      </button>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  sublabel,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sublabel?: string;
  tone: "emerald" | "blue" | "amber" | "red" | "violet";
}) {
  const tones: Record<string, string> = {
    emerald:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
    blue: "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
    amber: "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
    red: "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300",
    violet:
      "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300",
  };
  return (
    <Card hoverable className="p-4">
      <div className="flex items-center gap-2.5 mb-2">
        <span className={`h-8 w-8 rounded-lg flex items-center justify-center ${tones[tone]}`}>
          {icon}
        </span>
        <span className="text-[11px] uppercase tracking-wider text-slate-500 font-medium">
          {label}
        </span>
      </div>
      <div className="text-xl md:text-2xl font-semibold text-slate-900 dark:text-white">
        {value}
      </div>
      {sublabel && (
        <div className="text-[11px] text-slate-500 mt-0.5">{sublabel}</div>
      )}
    </Card>
  );
}
