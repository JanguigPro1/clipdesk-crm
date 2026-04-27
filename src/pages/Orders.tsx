import { useMemo, useState } from "react";
import { useApp } from "../store/AppContext";
import { Avatar, Badge, Button, Card, EmptyState, Input, Select, StatusBadge } from "../components/ui";
import { Icon } from "../components/Icons";
import type { Order, OrderStyle, OrderVideo, VideoStatus } from "../types";
import { computeDelay, fmtCurrency, fmtDate } from "../utils/format";
import { cn } from "../utils/cn";
import DeadlineBar from "../components/DeadlineBar";

const fmtPerVideoPrice = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: Number.isInteger(value) ? 0 : 2,
  }).format(value);

interface Props {
  onOpenOrder: (id: string) => void;
  onOpenVideo: (orderId: string, videoId: string, edit?: boolean) => void;
  onNewOrder: () => void;
}

type SortKey = "price" | "deadline" | "status" | "createdAt";
type SortDir = "asc" | "desc";

export default function Orders({ onOpenOrder, onOpenVideo, onNewOrder }: Props) {
  const { orders, users, styles, statuses, currentUser, getOrderStyles, isCompletedStatus, updateVideoStatus } = useApp();
  const editors = users.filter((u) => u.role === "editor");
  const role = currentUser?.role;

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [editorFilter, setEditorFilter] = useState<string>("all");
  const [styleFilter, setStyleFilter] = useState<string>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("createdAt");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const filtered = useMemo(() => {
    let list = [...orders];
    const s = search.trim().toLowerCase();
    if (s) {
      list = list.filter(
        (o) =>
          o.id.toLowerCase().includes(s) ||
          (role !== "editor" && o.clientName.toLowerCase().includes(s)) ||
          (role !== "editor" && o.fiverrUsername.toLowerCase().includes(s)) ||
          (o.videos || []).some((video) => `${o.id} ${video.videoNumber}`.toLowerCase().includes(s)) ||
          getOrderStyles(o)
            .map((style) => style.name.toLowerCase())
            .join(" ")
            .includes(s)
      );
    }
    if (statusFilter !== "all") list = list.filter((o) => o.status === statusFilter);
    if (styleFilter !== "all") {
      list = list.filter((o) => (o.styleIds || []).includes(styleFilter));
    }
    if (editorFilter !== "all") {
      if (editorFilter === "unassigned") list = list.filter((o) => !o.assignedEditorId);
      else list = list.filter((o) => o.assignedEditorId === editorFilter);
    }
    if (from) list = list.filter((o) => new Date(o.deadline) >= new Date(from));
    if (to) list = list.filter((o) => new Date(o.deadline) <= new Date(to));

    const order = sortDir === "asc" ? 1 : -1;
    list.sort((a, b) => {
      if (sortKey === "price") return (a.price - b.price) * order;
      if (sortKey === "deadline")
        return (new Date(a.deadline).getTime() - new Date(b.deadline).getTime()) * order;
      if (sortKey === "status") return a.status.localeCompare(b.status) * order;
      return (
        (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * order
      );
    });
    return list;
  }, [orders, search, statusFilter, styleFilter, editorFilter, from, to, sortKey, sortDir, getOrderStyles, role]);

  const toggleSort = (k: SortKey) => {
    if (sortKey === k) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else {
      setSortKey(k);
      setSortDir("asc");
    }
  };

  const sortIcon = (k: SortKey) => {
    if (sortKey !== k)
      return <span className="text-slate-300 dark:text-slate-600">↕</span>;
    return sortDir === "asc" ? <span>↑</span> : <span>↓</span>;
  };

  const reset = () => {
    setSearch("");
    setStatusFilter("all");
    setEditorFilter("all");
    setStyleFilter("all");
    setFrom("");
    setTo("");
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <Card className="p-3 md:p-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="flex-1 min-w-0">
            <Input
              placeholder="Search by order ID, client, fiverr username, style..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              icon={<Icon.Search width={16} height={16} />}
            />
          </div>
          <div className="grid grid-cols-2 lg:flex gap-2 lg:items-center">
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="lg:w-36"
            >
              <option value="all">All order status</option>
              {statuses.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </Select>
            {role !== "editor" && (
              <Select
                value={editorFilter}
                onChange={(e) => setEditorFilter(e.target.value)}
                className="lg:w-44"
              >
                <option value="all">All editors</option>
                <option value="unassigned">Unassigned</option>
                {editors.map((ed) => (
                  <option key={ed.id} value={ed.id}>
                    {ed.name}
                  </option>
                ))}
              </Select>
            )}
            <Select
              value={styleFilter}
              onChange={(e) => setStyleFilter(e.target.value)}
              className="lg:w-44"
            >
              <option value="all">All styles</option>
              {styles.map((style) => (
                <option key={style.id} value={style.id}>
                  {style.name}
                </option>
              ))}
            </Select>
            <Input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="lg:w-36"
            />
            <Input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="lg:w-36"
            />
            <Button variant="ghost" size="md" onClick={reset} title="Reset filters">
              <Icon.Reset width={14} height={14} />
            </Button>
            {(role === "admin" || role === "manager") && (
              <Button onClick={onNewOrder}>
                <Icon.Plus width={14} height={14} />
                New
              </Button>
            )}
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
          <Icon.Filter width={12} height={12} />
          {filtered.length} of {orders.length} orders
        </div>
      </Card>

      {role === "editor" ? (
        <EditorVideoList
          orders={filtered}
          onOpenVideo={onOpenVideo}
          onUpdateVideoStatus={updateVideoStatus}
        />
      ) : (
      <Card className="overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            title="No orders match your filters"
            message="Try clearing filters or creating a new order."
            icon={<Icon.Orders width={20} height={20} />}
            action={
              <Button variant="outline" onClick={reset}>
                <Icon.Reset width={14} height={14} /> Reset filters
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200/70 dark:border-slate-700/60 text-left text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Client</th>
                  <th className="px-4 py-3 font-medium hidden md:table-cell">Style</th>
                  <th className="px-4 py-3 font-medium hidden lg:table-cell">Editor</th>
                  <th
                    className="px-4 py-3 font-medium cursor-pointer hover:text-slate-800 dark:hover:text-slate-200"
                    onClick={() => toggleSort("status")}
                  >
                    Status {sortIcon("status")}
                  </th>
                  <th
                    className="px-4 py-3 font-medium cursor-pointer hover:text-slate-800 dark:hover:text-slate-200 hidden md:table-cell"
                    onClick={() => toggleSort("deadline")}
                  >
                    Max Delivery {sortIcon("deadline")}
                  </th>
                  <th
                    className="px-4 py-3 font-medium cursor-pointer hover:text-slate-800 dark:hover:text-slate-200 text-right"
                    onClick={() => toggleSort("price")}
                  >
                    Price / Per Video {sortIcon("price")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => (
                  <OrderGroup
                    key={o.id}
                    o={o}
                    users={users}
                    styles={getOrderStyles(o)}
                    isCompleted={isCompletedStatus(o.status)}
                    onClick={() => onOpenOrder(o.id)}
                    onOpenVideo={onOpenVideo}
                    onUpdateVideoStatus={updateVideoStatus}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      )}
    </div>
  );
}

function OrderGroup({
  o,
  users,
  styles,
  isCompleted,
  onClick,
  onOpenVideo,
  onUpdateVideoStatus,
}: {
  o: Order;
  users: any[];
  styles: OrderStyle[];
  isCompleted: boolean;
  onClick: () => void;
  onOpenVideo: (orderId: string, videoId: string, edit?: boolean) => void;
  onUpdateVideoStatus: (orderId: string, videoId: string, status: VideoStatus) => void;
}) {
  const d = computeDelay(o.deadline, o.actualDeliveryDate, o.status);
  const isLate = d.tone === "red" && !isCompleted;
  const assignedEditors = [
    o.assignedEditorId,
    ...(o.videos || []).map((video) => video.assignedEditorId),
  ]
    .filter(Boolean)
    .filter((id, index, arr) => arr.indexOf(id) === index)
    .map((id) => users.find((user) => user.id === id))
    .filter(Boolean);

  return (
    <>
    <tr
      onClick={onClick}
      className={cn(
        "border-b border-slate-100/70 dark:border-slate-800/50 last:border-0 cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors",
        isLate && "bg-red-50/40 dark:bg-red-500/[0.04]"
      )}
    >
      <td className="px-4 py-3.5">
        <div className="flex items-center gap-2">
          {isLate && (
            <span className="h-2 w-2 rounded-full bg-red-500 late-glow" />
          )}
          <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-200">
            {o.id}
          </span>
          <Badge tone="violet">Order</Badge>
        </div>
        <div className="text-[10px] text-slate-400 mt-0.5">
          {fmtDate(o.createdAt)} · {o.totalVideos || o.videoQuantity} videos
        </div>
      </td>
      <td className="px-4 py-3.5">
        <div className="flex items-center gap-2">
          {o.clientLogo && (
            <img
              src={o.clientLogo}
              alt={`${o.clientName} logo`}
              className="h-7 w-7 rounded-lg object-cover ring-1 ring-slate-200 dark:ring-slate-700"
            />
          )}
          <div>
            <div className="text-sm font-medium text-slate-800 dark:text-slate-100">
              {o.clientName}
            </div>
            <div className="text-xs text-slate-500">@{o.fiverrUsername}</div>
          </div>
        </div>
      </td>
      <td className="px-4 py-3.5 hidden md:table-cell">
        <div className="flex flex-wrap gap-1.5 max-w-[260px]">
          {styles.map((style) => (
            <StylePill key={style.id} style={style} />
          ))}
        </div>
      </td>
      <td className="px-4 py-3.5 hidden lg:table-cell">
        {assignedEditors.length ? (
          <div className="flex flex-wrap items-center gap-2 max-w-[260px]">
            {assignedEditors.map((editor) => (
              <div
                key={editor.id}
                className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2 py-1 dark:bg-slate-800/70"
              >
                <Avatar user={editor} size={20} />
                <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                  {editor.name}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <span className="text-xs text-slate-400 italic">Unassigned</span>
        )}
      </td>
      <td className="px-4 py-3.5">
        <StatusBadge status={o.status} />
      </td>
      <td className="px-4 py-3.5 hidden md:table-cell min-w-[180px]">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="text-xs text-slate-600 dark:text-slate-300">
            {fmtDate(o.deadline)}
          </span>
          <Badge tone={d.tone}>{d.label}</Badge>
        </div>
        <DeadlineBar
          startDate={o.startDate}
          deadline={o.deadline}
          actualDeliveryDate={o.actualDeliveryDate}
          status={o.status}
        />
      </td>
      <td className="px-4 py-3.5 text-right">
        <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          {fmtCurrency(o.price)}
        </div>
        <div className="text-[10px] text-slate-400">
          {(o.videos || []).length} video{(o.videos || []).length !== 1 ? "s" : ""}
        </div>
        <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
          {fmtPerVideoPrice(o.price / Math.max((o.videos || []).length, 1))} / video
        </div>
      </td>
    </tr>
    {(o.videos || []).map((video) => (
      <VideoRow
        key={video.id}
        order={o}
        video={video}
        users={users}
        styles={styles}
        onOpenVideo={onOpenVideo}
        onUpdateVideoStatus={onUpdateVideoStatus}
      />
    ))}
    </>
  );
}

function VideoRow({
  order,
  video,
  users,
  styles,
  onOpenVideo,
  onUpdateVideoStatus,
}: {
  order: Order;
  video: OrderVideo;
  users: any[];
  styles: OrderStyle[];
  onOpenVideo: (orderId: string, videoId: string, edit?: boolean) => void;
  onUpdateVideoStatus: (orderId: string, videoId: string, status: VideoStatus) => void;
}) {
  const editor = users.find((user) => user.id === video.assignedEditorId);
  const videoStyles = (video.styleIds || [])
    .map((id) => styles.find((style) => style.id === id))
    .filter(Boolean) as OrderStyle[];

  return (
    <tr
      onClick={() => onOpenVideo(order.id, video.id, false)}
      className="cursor-pointer border-b border-slate-100/70 bg-slate-50/40 transition-colors hover:bg-slate-100/80 dark:border-slate-800/50 dark:bg-slate-900/20 dark:hover:bg-slate-800/40"
    >
      <td className="px-4 py-2.5 pl-10">
        <div className="flex items-center gap-2">
          <span className="text-slate-400">↳</span>
          <span className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-200">
            {order.id} {video.videoNumber}
          </span>
          <Badge tone="yellow">Video</Badge>
        </div>
      </td>
      <td className="px-4 py-2.5 text-xs text-slate-500">Video task</td>
      <td className="hidden px-4 py-2.5 md:table-cell">
        <div className="flex max-w-[240px] flex-wrap gap-1.5">
          {videoStyles.map((style) => (
            <StylePill key={style.id} style={style} />
          ))}
          {videoStyles.length === 0 && <span className="text-xs text-slate-400">No style</span>}
        </div>
      </td>
      <td className="hidden px-4 py-2.5 lg:table-cell">
        {editor ? (
          <div className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-2 py-1 dark:bg-slate-800/70">
            <Avatar user={editor} size={20} />
            <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
              {editor.name}
            </span>
          </div>
        ) : (
          <span className="text-xs text-slate-400 italic">Unassigned</span>
        )}
      </td>
      <td className="px-4 py-2.5">
        <VideoStatusSelect
          value={video.status}
          onChange={(status) => onUpdateVideoStatus(order.id, video.id, status)}
        />
      </td>
      <td className="hidden px-4 py-2.5 md:table-cell">
        <div className="space-y-0.5">
          <div className="text-xs font-medium text-slate-700 dark:text-slate-200">
            {fmtDate(video.maxDeliveryDate)}
          </div>
          <div className="text-[10px] uppercase tracking-wider text-slate-400">
            max delivery
          </div>
        </div>
      </td>
      <td className="px-4 py-2.5 text-right">
        <div className="flex items-center justify-end gap-2">
          <div className="text-right">
            <div className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
              {fmtPerVideoPrice(order.price / Math.max((order.videos || []).length, 1))}
            </div>
          </div>
          <Button
            size="sm"
            className="bg-gradient-to-b from-blue-500 to-blue-600 text-white shadow-sm shadow-blue-600/20 hover:from-blue-500 hover:to-blue-700"
            onClick={(e) => {
              e.stopPropagation();
              onOpenVideo(order.id, video.id, false);
            }}
          >
            Open
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={(e) => {
              e.stopPropagation();
              onOpenVideo(order.id, video.id, true);
            }}
          >
            Edit
          </Button>
        </div>
      </td>
    </tr>
  );
}

function EditorVideoList({
  orders,
  onOpenVideo,
  onUpdateVideoStatus,
}: {
  orders: Order[];
  onOpenVideo: (orderId: string, videoId: string, edit?: boolean) => void;
  onUpdateVideoStatus: (orderId: string, videoId: string, status: VideoStatus) => void;
}) {
  const tasks = orders.flatMap((order) =>
    (order.videos || []).map((video) => ({ order, video }))
  );

  return (
    <Card className="overflow-hidden">
      <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
        {tasks.map(({ order, video }) => (
          <div
            key={`${order.id}-${video.id}`}
            onClick={() => onOpenVideo(order.id, video.id, false)}
            className="flex cursor-pointer items-center gap-3 px-4 py-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
          >
            <span className="text-slate-400">↳</span>
            <div className="min-w-0 flex-1">
              <div className="font-mono text-sm font-semibold text-slate-800 dark:text-slate-100">
                {order.id} {video.videoNumber}
              </div>
              <div className="text-xs text-slate-500">Video task only</div>
            </div>
            <Badge tone="yellow">Video</Badge>
            <VideoStatusSelect
              value={video.status}
              onChange={(status) => onUpdateVideoStatus(order.id, video.id, status)}
            />
            <Button
              size="sm"
              className="bg-gradient-to-b from-blue-500 to-blue-600 text-white shadow-sm shadow-blue-600/20 hover:from-blue-500 hover:to-blue-700"
              onClick={(e) => {
                e.stopPropagation();
                onOpenVideo(order.id, video.id, false);
              }}
            >
              Open
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={(e) => {
                e.stopPropagation();
                onOpenVideo(order.id, video.id, true);
              }}
            >
              Edit
            </Button>
          </div>
        ))}
      </div>
    </Card>
  );
}

function VideoStatusSelect({
  value,
  onChange,
}: {
  value: VideoStatus;
  onChange: (status: VideoStatus) => void;
}) {
  const statuses: VideoStatus[] = ["New Video", "Editing", "Delivered", "Revision", "Approved"];
  return (
    <select
      onClick={(e) => e.stopPropagation()}
      value={value}
      onChange={(e) => onChange(e.target.value as VideoStatus)}
      className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
    >
      {statuses.map((status) => (
        <option key={status} value={status}>
          {status}
        </option>
      ))}
    </select>
  );
}

function StylePill({ style }: { style: OrderStyle }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-inset ring-slate-200 dark:bg-slate-800/70 dark:text-slate-200 dark:ring-slate-700">
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: style.color }} />
      {style.name}
    </span>
  );
}
