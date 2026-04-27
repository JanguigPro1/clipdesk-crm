import { useMemo } from "react";
import { useApp } from "../store/AppContext";
import { Avatar, Badge, Card, EmptyState } from "../components/ui";
import { Icon } from "../components/Icons";
import { computeDelay, fmtCurrency } from "../utils/format";
import { cn } from "../utils/cn";
import type { DayOfWeek } from "../types";

const DAY_NAMES: DayOfWeek[] = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const WEEK_DAYS: DayOfWeek[] = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const DAY_LABELS: Record<DayOfWeek, string> = {
  sunday: "Sun", monday: "Mon", tuesday: "Tue", wednesday: "Wed",
  thursday: "Thu", friday: "Fri", saturday: "Sat",
};

const isAvailableToday = (dayOff?: DayOfWeek | null): boolean => {
  const todayIndex = new Date().getDay();
  const todayName = DAY_NAMES[todayIndex];
  return dayOff !== todayName;
};

export default function Editors() {
  const { users, allOrders, isCompletedStatus, updateUser, currentUser } = useApp();
  const editors = users.filter((u) => u.role === "editor");
  const managers = users.filter((u) => u.role === "manager");
  const canManage = currentUser?.role === "admin" || currentUser?.role === "manager";
  const PROFIT_RATE = 0.335;
  const isCanceled = (status: string) => status.toLowerCase().includes("cancel");

  const editorData = useMemo(() => {
    return editors.map((ed) => {
      const orders = allOrders.filter(
        (o) => o.assignedEditorId === ed.id || o.videos?.some((v) => v.assignedEditorId === ed.id)
      );
      const active = orders.filter((o) => !isCompletedStatus(o.status));
      const delivered = orders.filter((o) => isCompletedStatus(o.status));
      const delayed = orders.filter((o) => {
        const d = computeDelay(o.deadline, o.actualDeliveryDate, o.status);
        return d.tone === "red" && !isCompletedStatus(o.status);
      });
      const revenue = delivered.reduce((s, o) => s + o.price, 0);
      const salesValue = orders
        .filter((o) => !isCanceled(o.status))
        .reduce((s, o) => s + o.price, 0);
      const expectedProfit = revenue * PROFIT_RATE;
      const deliveryTimes = delivered
        .filter((o) => o.actualDeliveryDate)
        .map((o) => (new Date(o.actualDeliveryDate!).getTime() - new Date(o.startDate).getTime()) / (1000 * 60 * 60 * 24));
      const avg = deliveryTimes.length > 0 ? deliveryTimes.reduce((a, b) => a + b, 0) / deliveryTimes.length : 0;
      const onTimeRate = delivered.length === 0 ? 0
        : (delivered.filter((o) => computeDelay(o.deadline, o.actualDeliveryDate, o.status).tone !== "red").length / delivered.length) * 100;
      const available = isAvailableToday(ed.dayOff as DayOfWeek | undefined);
      return { editor: ed, total: orders.length, active: active.length, delivered: delivered.length, delayed: delayed.length, revenue, salesValue, expectedProfit, avgDays: avg, onTimeRate, available };
    });
  }, [editors, allOrders, isCompletedStatus]);

  if (editors.length === 0 && managers.length === 0) {
    return <Card><EmptyState title="No team members yet" message="Add editors from Settings." icon={<Icon.Editors width={20} height={20} />} /></Card>;
  }

  const todayName = DAY_NAMES[new Date().getDay()];

  return (
    <div className="space-y-6">
      {/* Today's availability banner */}
      <Card className="p-5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              Today's availability — {new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              🟢 Available today &nbsp; 🔴 Day off
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          {editorData.map((d) => (
            <div key={d.editor.id} className={cn(
              "flex items-center gap-2.5 rounded-xl border px-4 py-2.5 transition-all",
              d.available
                ? "border-emerald-200 bg-emerald-50/60 dark:border-emerald-500/30 dark:bg-emerald-500/10"
                : "border-red-200 bg-red-50/60 dark:border-red-500/30 dark:bg-red-500/10 opacity-60"
            )}>
              <Avatar user={d.editor} size={32} />
              <div>
                <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">{d.editor.name}</div>
                <div className="text-[10px] text-slate-500">
                  {d.available ? "🟢 Available" : `🔴 Day off (${d.editor.dayOff || "—"})`}
                </div>
              </div>
              <Badge tone={d.available ? "green" : "red"}>
                {d.available ? "ON" : "OFF"}
              </Badge>
            </div>
          ))}
          {managers.map((m) => {
            const avail = isAvailableToday(m.dayOff as DayOfWeek | undefined);
            return (
              <div key={m.id} className={cn(
                "flex items-center gap-2.5 rounded-xl border px-4 py-2.5 transition-all",
                avail
                  ? "border-blue-200 bg-blue-50/60 dark:border-blue-500/30 dark:bg-blue-500/10"
                  : "border-red-200 bg-red-50/60 dark:border-red-500/30 dark:bg-red-500/10 opacity-60"
              )}>
                <Avatar user={m} size={32} />
                <div>
                  <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">{m.name}</div>
                  <div className="text-[10px] text-slate-500">
                    Manager · {m.workingHours || "9 AM → 1 PM"}
                    {!avail && ` · Afternoon off`}
                  </div>
                </div>
                <Badge tone={avail ? "blue" : "red"}>
                  {avail ? "ON" : "PM OFF"}
                </Badge>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Weekly schedule */}
      <Card className="p-5">
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-1">
          Weekly day-off schedule
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          Editors get a full day off. Managers get an afternoon off (work 9 AM → 1 PM).
          {canManage && " Click a cell to toggle day off."}
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200/70 dark:border-slate-700/60">
                <th className="px-3 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500 w-40">Team member</th>
                <th className="px-1 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">Role</th>
                {WEEK_DAYS.map((d) => (
                  <th key={d} className={cn(
                    "px-1 py-2.5 text-center text-[11px] font-semibold uppercase tracking-wider",
                    d === todayName ? "text-blue-600 dark:text-blue-400" : "text-slate-500"
                  )}>
                    {DAY_LABELS[d]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...editors, ...managers].map((user) => (
                <tr
                  key={user.id}
                  className={cn(
                    "border-b transition-colors dark:border-slate-800/50",
                    user.role === "editor"
                      ? "border-violet-100 bg-violet-50/35 hover:bg-violet-50/70 dark:bg-violet-500/[0.04] dark:hover:bg-violet-500/[0.08]"
                      : "border-blue-100 bg-blue-50/35 hover:bg-blue-50/70 dark:bg-blue-500/[0.04] dark:hover:bg-blue-500/[0.08]"
                  )}
                >
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <Avatar user={user} size={26} />
                      <span className="text-sm font-medium text-slate-800 dark:text-slate-100">{user.name}</span>
                    </div>
                  </td>
                  <td className="px-1 py-2.5">
                    <Badge tone={user.role === "editor" ? "violet" : "blue"} className="capitalize">{user.role}</Badge>
                  </td>
                  {WEEK_DAYS.map((day) => {
                    const isOff = user.dayOff === day;
                    const isToday = day === todayName;
                    return (
                      <td key={day} className="px-1 py-2.5 text-center">
                        <button
                          onClick={() => {
                            if (!canManage) return;
                            updateUser(user.id, { dayOff: isOff ? null : day });
                          }}
                          disabled={!canManage}
                          className={cn(
                            "inline-flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold transition-all",
                            isOff
                              ? "bg-red-100 text-red-600 ring-2 ring-red-200 dark:bg-red-500/20 dark:text-red-400 dark:ring-red-500/30"
                              : "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400",
                            isToday && !isOff && "ring-2 ring-blue-400/50",
                            canManage && "cursor-pointer hover:scale-110"
                          )}
                          title={isOff ? `${user.name} is off on ${DAY_LABELS[day]}` : `${user.name} is working on ${DAY_LABELS[day]}`}
                        >
                          {isOff ? "✗" : "✓"}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Editor performance cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {editorData.map((d) => (
          <Card key={d.editor.id} hoverable className="p-5">
            <div className="flex items-center gap-3">
              <Avatar user={d.editor} size={48} />
              <div className="min-w-0 flex-1">
                <div className="text-base font-semibold text-slate-900 dark:text-white truncate">
                  {d.editor.name}
                </div>
                <div className="text-xs text-slate-500 truncate">{d.editor.email}</div>
              </div>
              <Badge tone={d.available ? "green" : "red"}>
                {d.available ? "🟢 Available" : "🔴 Off"}
              </Badge>
            </div>

            {d.editor.dayOff && (
              <div className="mt-2 text-xs text-slate-500">
                Day off: <span className="font-semibold capitalize">{d.editor.dayOff}</span>
                {d.editor.workingHours && ` · ${d.editor.workingHours}`}
              </div>
            )}

            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-slate-50 dark:bg-slate-800/40 py-2">
                <div className="text-lg font-semibold text-slate-800 dark:text-slate-100">{d.active}</div>
                <div className="text-[10px] uppercase tracking-wider text-slate-500">Active</div>
              </div>
              <div className="rounded-lg bg-slate-50 dark:bg-slate-800/40 py-2">
                <div className="text-lg font-semibold text-emerald-600 dark:text-emerald-400">{d.delivered}</div>
                <div className="text-[10px] uppercase tracking-wider text-slate-500">Delivered</div>
              </div>
              <div className="rounded-lg bg-slate-50 dark:bg-slate-800/40 py-2">
                <div className="text-lg font-semibold text-slate-800 dark:text-slate-100">{d.total}</div>
                <div className="text-[10px] uppercase tracking-wider text-slate-500">Total</div>
              </div>
            </div>

            <div className="mt-4 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 text-xs">Sales value</span>
                <span className="font-semibold text-slate-800 dark:text-slate-100">{fmtCurrency(d.salesValue)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 text-xs">Expected profit</span>
                <span className="font-semibold text-amber-600 dark:text-amber-400">{fmtCurrency(d.expectedProfit)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 text-xs">Completed revenue</span>
                <span className="font-semibold text-slate-800 dark:text-slate-100">{fmtCurrency(d.revenue)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 text-xs">Avg delivery</span>
                <span className="font-medium text-slate-700 dark:text-slate-200">{d.avgDays > 0 ? `${d.avgDays.toFixed(1)} days` : "—"}</span>
              </div>
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-500">On-time rate</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">{d.onTimeRate.toFixed(0)}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-200/70 dark:bg-slate-700/40 overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-full transition-all" style={{ width: `${d.onTimeRate}%` }} />
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
