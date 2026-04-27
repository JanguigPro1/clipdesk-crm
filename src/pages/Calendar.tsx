import { useMemo, useState } from "react";
import { useApp } from "../store/AppContext";
import { Avatar, Badge, Button, Card } from "../components/ui";
import { Icon } from "../components/Icons";
import type { Order } from "../types";
import { cn } from "../utils/cn";
import { fmtDate } from "../utils/format";

type ViewMode = "day" | "week" | "month";
type Kind = "editing" | "delivering" | "revision" | "completed";

const DAY = 86400000;
const sod = (d: Date) => { const n = new Date(d); n.setHours(0, 0, 0, 0); return n; };
const add = (d: Date, n: number) => new Date(d.getTime() + n * DAY);
const dk = (d: Date | string) => {
  const x = typeof d === "string" ? new Date(d) : d;
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};
const fdk = (k: string) => new Date(`${k}T12:00:00`);
const sow = (d: Date) => add(sod(d), -sod(d).getDay());
const somg = (d: Date) => sow(new Date(d.getFullYear(), d.getMonth(), 1));

const color = (o: Order, cfg: (s: string) => { color: string } | undefined, done: (s: string) => boolean) => {
  const s = o.status.toLowerCase();
  if (done(o.status)) return "#10b981";
  if (s.includes("revision")) return "#ef4444";
  if (s.includes("deliver")) return "#f97316";
  if (s.includes("edit")) return "#3b82f6";
  return cfg(o.status)?.color || "#64748b";
};

interface Bar {
  order: Order;
  col: number;
  span: number;
  c: string;
  isFirst: boolean;
}

export default function Calendar({ onOpenOrder }: { onOpenOrder: (id: string) => void }) {
  const { allOrders, users, statuses, updateOrder, getStatusConfig, isCompletedStatus } = useApp();
  const [view, setView] = useState<ViewMode>("month");
  const [cursor, setCursor] = useState(() => sod(new Date()));
  const [dragId, setDragId] = useState<string | null>(null);
  const [hoverKey, setHoverKey] = useState<string | null>(null);
  const [kinds, setKinds] = useState<Record<Kind, boolean>>({ editing: true, delivering: true, revision: true, completed: false });

  const editors = users.filter((u) => u.role === "editor");
  const kind = (o: Order): Kind => {
    const s = o.status.toLowerCase();
    if (isCompletedStatus(o.status)) return "completed";
    if (s.includes("revision")) return "revision";
    if (s.includes("deliver")) return "delivering";
    return "editing";
  };

  const days = useMemo(() => {
    if (view === "day") return [sod(cursor)];
    if (view === "week") return Array.from({ length: 7 }, (_, i) => add(sow(cursor), i));
    return Array.from({ length: 42 }, (_, i) => add(somg(cursor), i));
  }, [cursor, view]);

  const rows = useMemo(() => {
    if (view === "day") return [days];
    const r: Date[][] = [];
    for (let i = 0; i < days.length; i += 7) r.push(days.slice(i, i + 7));
    return r;
  }, [days, view]);

  const rowBars = useMemo(() => rows.map((rd) => {
    const rs = sod(rd[0]), re = sod(rd[rd.length - 1]);
    const bars: Bar[] = [];
    allOrders.forEach((o) => {
      if (!o.editorDeliveryDate || !kinds[kind(o)]) return;
      const os = sod(new Date(o.editorDeliveryDate));
      let oe = sod(new Date(o.maxDeliveryDate || o.deadline || o.editorDeliveryDate));
      if (oe < os) oe = os;
      if (oe < rs || os > re) return;
      const cs = os < rs ? rs : os, ce = oe > re ? re : oe;
      const col = Math.round((cs.getTime() - rs.getTime()) / DAY);
      const span = Math.round((ce.getTime() - cs.getTime()) / DAY) + 1;
      bars.push({ order: o, col: Math.max(0, col), span: Math.min(span, rd.length - col), c: color(o, getStatusConfig, isCompletedStatus), isFirst: os >= rs });
    });
    return bars;
  }), [rows, allOrders, kinds, getStatusConfig, isCompletedStatus]);

  const todayK = dk(new Date());
  const title = view === "day"
    ? cursor.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })
    : view === "week"
    ? `Week of ${fmtDate(sow(cursor).toISOString())}`
    : cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const shift = (d: -1 | 1) => {
    if (view === "day") setCursor(add(cursor, d));
    if (view === "week") setCursor(add(cursor, d * 7));
    if (view === "month") setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + d, 1));
  };

  const move = (oid: string, tk: string) => {
    const o = allOrders.find((x) => x.id === oid);
    if (!o) return;
    updateOrder(oid, { editorDeliveryDate: fdk(tk).toISOString() });
  };

  const chg = (oid: string, s: string) => updateOrder(oid, { status: s });

  const getEditor = (id: string | null) => editors.find((u) => u.id === id);

  // DAY VIEW
  if (view === "day") {
    const list = allOrders.filter((o) => o.editorDeliveryDate && dk(o.editorDeliveryDate) === dk(cursor) && kinds[kind(o)]);
    return (
      <div className="space-y-4 overflow-hidden">
        <Hdr title={title} view={view} setView={setView} shift={shift} setCursor={setCursor} kinds={kinds} setKinds={setKinds} />
        <Card className="p-5">
          <div className="mb-4">
            <div className="text-lg font-semibold text-slate-900 dark:text-white">{cursor.toLocaleDateString("en-US", { weekday: "long" })}</div>
            <div className="text-sm text-slate-500">{fmtDate(cursor.toISOString())}</div>
          </div>
          <div className="space-y-3">
            {list.map((o) => <OCard key={o.id} o={o} c={color(o, getStatusConfig, isCompletedStatus)} editor={getEditor(o.assignedEditorId)} statuses={statuses} onOpen={onOpenOrder} onChg={chg} />)}
            {!list.length && <div className="py-16 text-center text-sm text-slate-400">No orders on this day.</div>}
          </div>
        </Card>
      </div>
    );
  }

  // GRID VIEW
  return (
    <div className="space-y-4 overflow-hidden">
      <Hdr title={title} view={view} setView={setView} shift={shift} setCursor={setCursor} kinds={kinds} setKinds={setKinds} />
      <Card className="overflow-hidden">
        <div className="grid grid-cols-7 border-b border-slate-200/70 bg-slate-50/80 dark:border-slate-700/60 dark:bg-slate-900/60">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div key={d} className="py-2 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500">{d}</div>
          ))}
        </div>

        {rows.map((rd, ri) => {
          const bars = rowBars[ri] || [];
          const lanes: Bar[][] = [];
          bars.forEach((b) => {
            let ok = false;
            for (const l of lanes) { if (!l.some((x) => !(b.col >= x.col + x.span || b.col + b.span <= x.col))) { l.push(b); ok = true; break; } }
            if (!ok) lanes.push([b]);
          });
          const bh = lanes.length * 88;

          return (
            <div key={ri} className="relative grid grid-cols-7 border-b border-slate-200/70 dark:border-slate-700/60" style={{ minHeight: `${Math.max(110, 30 + bh + 12)}px` }}>
              {/* Day cells */}
              {rd.map((day, ci) => {
                const k = dk(day);
                const today = k === todayK;
                const muted = view === "month" && day.getMonth() !== cursor.getMonth();
                const hover = hoverKey === k && Boolean(dragId);
                return (
                  <div key={k}
                    onDragOver={(e) => { e.preventDefault(); setHoverKey(k); }}
                    onDragLeave={() => setHoverKey(null)}
                    onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData("text/plain") || dragId; if (id) move(id, k); setDragId(null); setHoverKey(null); }}
                    className={cn(
                      "border-r border-slate-200/70 dark:border-slate-800/70",
                      ci === 6 && "border-r-0",
                      muted ? "bg-slate-50/50 dark:bg-slate-900/20" : "bg-white dark:bg-slate-950/40",
                      hover && "!bg-blue-50 dark:!bg-blue-500/10"
                    )}>
                    <div className="flex items-center justify-between px-2 pt-1.5 pb-0.5">
                      <span className={cn(
                        "flex h-7 min-w-7 items-center justify-center rounded-full text-xs font-bold",
                        today ? "bg-blue-600 text-white shadow-sm shadow-blue-500/30" : muted ? "text-slate-300 dark:text-slate-600" : "text-slate-800 dark:text-slate-200"
                      )}>{day.getDate()}</span>
                    </div>
                  </div>
                );
              })}

              {/* Bars overlay */}
              {lanes.length > 0 && (
                <div className="pointer-events-none absolute inset-x-0 z-10" style={{ top: "34px" }}>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "0" }}>
                    {lanes.map((lane, li) => lane.map((b) => (
                      <div
                        key={`${b.order.id}-${ri}-${li}`}
                        className="pointer-events-auto"
                        style={{ gridColumn: `${b.col + 1} / span ${b.span}`, gridRow: li + 1, padding: "2px 3px", height: "84px" }}
                      >
                        <button
                          draggable
                          onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", b.order.id); setDragId(b.order.id); }}
                          onDragEnd={() => { setDragId(null); setHoverKey(null); }}
                          onClick={() => onOpenOrder(b.order.id)}
                          className={cn(
                            "flex h-full w-full flex-col justify-between rounded-xl border bg-white p-2.5 text-left shadow-sm transition-all hover:shadow-lg dark:bg-slate-900",
                            dragId === b.order.id && "opacity-30 scale-95"
                          )}
                          style={{ borderColor: b.c, borderLeftWidth: "4px" }}
                        >
                          <div className="flex items-start justify-between gap-2 min-w-0">
                            <div className="min-w-0 flex-1">
                              <div className="truncate font-mono text-[12px] font-bold text-slate-900 dark:text-white leading-tight">
                                {b.order.id}
                              </div>
                              <div className="truncate text-[11px] font-medium text-slate-600 dark:text-slate-300 leading-tight mt-0.5">
                                {b.order.clientName}
                              </div>
                            </div>
                            <span className="mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full shadow-sm" style={{ backgroundColor: b.c }} />
                          </div>
                          <div className="flex items-center justify-between gap-1 mt-auto">
                            <div className="flex min-w-0 items-center gap-1.5">
                              <Avatar user={getEditor(b.order.assignedEditorId)} size={18} />
                              <span className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                                {getEditor(b.order.assignedEditorId)?.name || "—"}
                              </span>
                            </div>
                            <select
                              value={b.order.status}
                              onClick={(e) => e.stopPropagation()}
                              onMouseDown={(e) => e.stopPropagation()}
                              onChange={(e) => { e.stopPropagation(); chg(b.order.id, e.target.value); }}
                              className="h-6 max-w-[88px] cursor-pointer rounded-md border border-slate-200 bg-slate-50 px-1 text-[10px] font-semibold text-slate-700 shadow-sm focus:border-blue-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                              {statuses.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
                            </select>
                          </div>
                        </button>
                      </div>
                    )))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </Card>
    </div>
  );
}

/* ── Order card for day view ── */
function OCard({ o, c, editor, statuses, onOpen, onChg }: {
  o: Order; c: string; editor: any;
  statuses: { id: string; name: string }[];
  onOpen: (id: string) => void; onChg: (id: string, s: string) => void;
}) {
  return (
    <div onClick={() => onOpen(o.id)}
      className="flex cursor-pointer items-center gap-4 rounded-2xl border bg-white px-5 py-4 shadow-sm transition-all hover:shadow-lg dark:bg-slate-900"
      style={{ borderColor: c, borderLeftWidth: "5px" }}>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">{o.id}</span>
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c }} />
        </div>
        <div className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">{o.clientName}</div>
      </div>
      <div className="flex items-center gap-3">
        <Avatar user={editor} size={28} />
        <span className="hidden text-xs text-slate-500 sm:inline">{editor?.name || "—"}</span>
      </div>
      <select value={o.status} onClick={(e) => e.stopPropagation()}
        onChange={(e) => { e.stopPropagation(); onChg(o.id, e.target.value); }}
        className="h-9 cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 shadow-sm focus:border-blue-400 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
        {statuses.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
      </select>
      <div className="text-right hidden md:block">
        <div className="text-[10px] text-slate-400">Max delivery</div>
        <div className="text-xs font-medium text-slate-600 dark:text-slate-300">{fmtDate(o.maxDeliveryDate || o.deadline)}</div>
      </div>
    </div>
  );
}

/* ── Header ── */
function Hdr({ title, view, setView, shift, setCursor, kinds, setKinds }: {
  title: string; view: ViewMode; setView: (v: ViewMode) => void;
  shift: (d: -1 | 1) => void; setCursor: (d: Date) => void;
  kinds: Record<Kind, boolean>; setKinds: React.Dispatch<React.SetStateAction<Record<Kind, boolean>>>;
}) {
  return (
    <Card className="p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Calendar</h2>
          <p className="mt-1 text-sm text-slate-500">Drag orders between days. Bars show duration until max delivery.</p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="outline" onClick={() => setCursor(sod(new Date()))}>Today</Button>
          <div className="flex items-center rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900/60">
            <button onClick={() => shift(-1)} className="p-2.5 text-slate-500 hover:text-slate-900 dark:hover:text-white"><Icon.Chevron width={16} height={16} className="rotate-180" /></button>
            <div className="min-w-[160px] px-2 text-center text-sm font-semibold text-slate-800 dark:text-slate-100">{title}</div>
            <button onClick={() => shift(1)} className="p-2.5 text-slate-500 hover:text-slate-900 dark:hover:text-white"><Icon.Chevron width={16} height={16} /></button>
          </div>
          <select value={view} onChange={(e) => setView(e.target.value as ViewMode)}
            className="h-10 w-28 cursor-pointer rounded-xl border border-slate-200 bg-white px-2 text-sm font-medium dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-100">
            <option value="day">Day</option>
            <option value="week">Week</option>
            <option value="month">Month</option>
          </select>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {([["editing", "Editing", "blue"], ["delivering", "Delivering", "yellow"], ["revision", "Revision", "red"], ["completed", "Completed", "green"]] as [Kind, string, "blue" | "yellow" | "red" | "green"][]).map(([k, l, t]) => (
          <button key={k} onClick={() => setKinds((c) => ({ ...c, [k]: !c[k] }))}
            className={cn("rounded-full transition-all", kinds[k] ? "opacity-100" : "opacity-40 grayscale")}>
            <Badge tone={t}>{kinds[k] ? "✓ " : ""}{l}</Badge>
          </button>
        ))}
      </div>
    </Card>
  );
}
