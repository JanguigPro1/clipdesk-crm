import { useMemo } from "react";
import { useApp } from "../store/AppContext";
import { Card } from "../components/ui";
import { fmtCurrency } from "../utils/format";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export default function Analytics() {
  const { allOrders, users, theme, getOrderStyles, isCompletedStatus } = useApp();
  const editors = users.filter((u) => u.role === "editor");
  const PROFIT_RATE = 0.335;
  const isCanceled = (status: string) => status.toLowerCase().includes("cancel");

  const monthly = useMemo(() => {
    const months: { key: string; label: string; revenue: number; expectedProfit: number; orders: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const next = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      const matched = allOrders.filter((o) => {
        const c = new Date(o.createdAt);
        return c >= d && c < next;
      });
      const revenue = matched
        .filter((o) => !isCanceled(o.status))
        .reduce((s, o) => s + o.price, 0);
      const completedRevenue = matched
        .filter((o) => isCompletedStatus(o.status) && !isCanceled(o.status))
        .reduce((s, o) => s + o.price, 0);
      months.push({
        key: d.toISOString(),
        label: d.toLocaleDateString("en-US", { month: "short" }),
        revenue,
        expectedProfit: completedRevenue * PROFIT_RATE,
        orders: matched.length,
      });
    }
    return months;
  }, [allOrders]);

  const editorRevenue = useMemo(() => {
    return editors
      .map((ed) => {
        const editorOrders = allOrders.filter(
          (o) => o.assignedEditorId === ed.id || o.videos?.some((v) => v.assignedEditorId === ed.id)
        );
        const rev = editorOrders
          .filter((o) => !isCanceled(o.status))
          .reduce((s, o) => s + o.price, 0);
        return {
          name: ed.name.split(" ")[0],
          revenue: rev,
          expectedProfit: editorOrders
            .filter((o) => isCompletedStatus(o.status) && !isCanceled(o.status))
            .reduce((s, o) => s + o.price, 0) * PROFIT_RATE,
          color: ed.avatarColor,
        };
      })
      .sort((a, b) => b.revenue - a.revenue);
  }, [allOrders, editors]);

  const styleStats = useMemo(() => {
    const counts: Record<string, number> = {};
    allOrders.forEach((o) => {
      getOrderStyles(o).forEach((style) => {
        counts[style.name] = (counts[style.name] || 0) + 1;
      });
    });
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
  }, [allOrders, getOrderStyles]);

  const chartTextColor = theme === "dark" ? "#94a3b8" : "#64748b";
  const chartGridColor = theme === "dark" ? "#1e293b" : "#e2e8f0";

  const totalRevenue = allOrders
    .filter((o) => !isCanceled(o.status))
    .reduce((s, o) => s + o.price, 0);
  const completedRevenue = allOrders
    .filter((o) => isCompletedStatus(o.status) && !isCanceled(o.status))
    .reduce((s, o) => s + o.price, 0);
  const expectedProfit = completedRevenue * PROFIT_RATE;
  const avgOrderValue = allOrders.length
    ? totalRevenue / allOrders.filter((o) => isCompletedStatus(o.status)).length
    : 0;

  return (
    <div className="space-y-4">
      {/* KPI strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Kpi label="Total revenue" value={fmtCurrency(totalRevenue)} />
        <Kpi label="Expected profit" value={fmtCurrency(expectedProfit)} />
        <Kpi label="Total orders" value={allOrders.length.toString()} />
        <Kpi
          label="Avg order value"
          value={fmtCurrency(Math.round(avgOrderValue || 0))}
        />
        <Kpi label="Active editors" value={editors.length.toString()} />
      </div>

      {/* Revenue trend */}
      <Card className="p-5">
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-1">
          Revenue & order volume (6 months)
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          Monthly sales revenue and expected profit (33.5%) compared with new orders created
        </p>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={monthly} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: chartTextColor }}
                axisLine={{ stroke: chartGridColor }}
                tickLine={false}
              />
              <YAxis
                yAxisId="left"
                tick={{ fontSize: 11, fill: chartTextColor }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `$${v}`}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                tick={{ fontSize: 11, fill: chartTextColor }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  background: theme === "dark" ? "#0f172a" : "#fff",
                  border: `1px solid ${chartGridColor}`,
                  borderRadius: 8,
                  fontSize: 12,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="revenue"
                name="Revenue"
                stroke="#3b82f6"
                strokeWidth={2.5}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="expectedProfit"
                name="Expected profit"
                stroke="#f59e0b"
                strokeWidth={2.5}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="orders"
                name="Orders"
                stroke="#10b981"
                strokeWidth={2.5}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid lg:grid-cols-2 gap-4">
        {/* Editor revenue */}
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-1">
            Sales & expected profit by editor
          </h3>
          <p className="text-xs text-slate-500 mb-4">Expected profit = 33.5% of sales value</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={editorRevenue}
                margin={{ top: 5, right: 10, left: -10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} vertical={false} />
                <XAxis
                  dataKey="name"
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
                  cursor={{ fill: chartGridColor + "60" }}
                  contentStyle={{
                    background: theme === "dark" ? "#0f172a" : "#fff",
                    border: `1px solid ${chartGridColor}`,
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  formatter={(v: any, name: any) => [fmtCurrency(v as number), name]}
                />
                <Bar dataKey="revenue" name="Sales" radius={[6, 6, 0, 0]}>
                  {editorRevenue.map((_, i) => (
                    <Cell
                      key={i}
                      fill={
                        ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4"][
                          i % 6
                        ]
                      }
                    />
                  ))}
                </Bar>
                <Bar dataKey="expectedProfit" name="Expected profit" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Top video styles */}
        <Card className="p-5">
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-1">
            Most requested video styles
          </h3>
          <p className="text-xs text-slate-500 mb-4">Based on all orders</p>
          <div className="space-y-2.5">
            {styleStats.map((s, i) => {
              const max = styleStats[0]?.value || 1;
              return (
                <div key={s.name}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-slate-700 dark:text-slate-200 font-medium">
                      {s.name}
                    </span>
                    <span className="text-slate-500">{s.value}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${(s.value / max) * 100}%`,
                        background: ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4", "#0ea5e9", "#a855f7"][i % 8],
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <Card hoverable className="p-4">
      <div className="text-[11px] uppercase tracking-wider text-slate-500 font-medium">
        {label}
      </div>
      <div className="text-xl md:text-2xl font-semibold text-slate-900 dark:text-white mt-1">
        {value}
      </div>
    </Card>
  );
}
