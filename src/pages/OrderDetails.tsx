import { useEffect, useMemo, useState } from "react";
import { useApp } from "../store/AppContext";
import { Avatar, Badge, Button, Card, Input, Select, StatusBadge, Textarea } from "../components/ui";
import { Icon } from "../components/Icons";
import type { Order, OrderStyle, OrderVideo, User, VideoStatus } from "../types";
import { clampWorkHour, computeDelay, fmtCurrency, fmtDate, fmtDateInput, fmtDateTime } from "../utils/format";
import DeadlineBar from "../components/DeadlineBar";
import { cn } from "../utils/cn";

export default function OrderDetails({
  orderId,
  videoId,
  videoEdit = false,
  onBack,
  onIdChange,
}: {
  orderId: string;
  videoId?: string | null;
  videoEdit?: boolean;
  onBack: () => void;
  onIdChange?: (newId: string) => void;
}) {
  const {
    allOrders,
    orders,
    users,
    styles,
    statuses,
    currentUser,
    updateOrder,
    updateVideo,
    updateVideoStatus,
    deleteOrder,
    canEditOrderField,
    getOrderStyles,
  } = useApp();
  const role = currentUser?.role;
  const editors = users.filter((u) => u.role === "editor");

  // Editors can only see their own orders
  const sourceList = role === "editor" ? orders : allOrders;
  const order = useMemo(() => sourceList.find((o) => o.id === orderId), [sourceList, orderId]);

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Order | null>(order || null);

  useEffect(() => {
    if (!order) {
      setForm(null);
      setEditing(false);
      return;
    }

    const safeStyleIds =
      Array.isArray(order.styleIds) && order.styleIds.length
        ? order.styleIds
        : getOrderStyles(order).map((style) => style.id);

    setForm({
      ...order,
      editorDeliveryDate: order.editorDeliveryDate || order.deadline,
      styleIds: safeStyleIds,
      videoStyle: order.videoStyle || getOrderStyles(order)[0]?.name || "Uncategorized",
    });
    setEditing(false);
  }, [order, getOrderStyles]);

  if (!order || !form) {
    return (
      <Card className="p-10 text-center">
        <h3 className="font-semibold text-slate-800 dark:text-slate-100">
          Order not found
        </h3>
        <p className="text-sm text-slate-500 mt-1">
          This order may have been deleted, or you don't have access to it.
        </p>
        <Button variant="outline" className="mt-4" onClick={onBack}>
          ← Back to orders
        </Button>
      </Card>
    );
  }

  const delay = computeDelay(order.deadline, order.actualDeliveryDate, order.status);
  const selectedVideo = videoId ? order.videos.find((video) => video.id === videoId) : null;

  const save = () => {
    const oldId = order.id;
    const newId = form.id?.trim();
    updateOrder(oldId, form);
    setEditing(false);
    // Notify parent if order ID changed (so it can re-open the order under new id)
    if (newId && newId !== oldId && onIdChange) {
      // Verify uniqueness ourselves so we only notify if change will succeed
      const duplicate = allOrders.some(
        (o) => o.id !== oldId && o.id.toLowerCase() === newId.toLowerCase()
      );
      if (!duplicate) {
        onIdChange(newId);
      }
    }
  };

  const cancel = () => {
    setForm(order);
    setEditing(false);
  };

  const onDelete = () => {
    if (confirm(`Delete ${order.id}? This cannot be undone.`)) {
      deleteOrder(order.id);
      onBack();
    }
  };

  const can = (f: keyof Order) => canEditOrderField(f);

  if (videoId && !selectedVideo) {
    return (
      <Card className="p-10 text-center">
        <h3 className="font-semibold text-slate-800 dark:text-slate-100">Video not found</h3>
        <p className="mt-1 text-sm text-slate-500">
          This video may have been deleted, or you don't have access to it.
        </p>
        <Button variant="outline" className="mt-4" onClick={onBack}>
          Back to orders
        </Button>
      </Card>
    );
  }

  if (selectedVideo) {
    return (
      <VideoDetails
        order={order}
        video={selectedVideo}
        users={users}
        styles={styles}
        initialEditing={videoEdit}
        onBack={onBack}
        onUpdateVideo={updateVideo}
        onUpdateVideoStatus={updateVideoStatus}
      />
    );
  }

  if (role === "editor") {
    return (
      <div className="space-y-4 max-w-3xl">
        <button
          onClick={onBack}
          className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 inline-flex items-center gap-1"
        >
          <Icon.Chevron width={12} height={12} className="rotate-180" />
          Back to video tasks
        </button>
        <Card className="p-5">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Order {order.id}
              </h2>
              <p className="text-sm text-slate-500">
                You only have access to assigned videos, not full order details.
              </p>
            </div>
            <StatusBadge status={order.status} />
          </div>
          <div className="mt-5 space-y-2">
            {(order.videos || []).map((video) => (
              <div
                key={video.id}
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white/70 px-3 py-3 dark:border-slate-700 dark:bg-slate-900/50"
              >
                <span className="text-slate-400">↳</span>
                <div className="min-w-0 flex-1">
                  <div className="font-mono text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {order.id} {video.videoNumber}
                  </div>
                  <div className="text-xs text-slate-500">Video task</div>
                </div>
                <Badge tone="yellow">Video</Badge>
                <VideoStatusSelect
                  value={video.status}
                  onChange={(status) => updateVideoStatus(order.id, video.id, status)}
                />
                {(video.requirementsFileLink || video.deliveryFileLink) && (
                  <div className="flex gap-1">
                    {video.requirementsFileLink && (
                      <a
                        href={video.requirementsFileLink}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-blue-600 hover:underline dark:text-blue-400"
                      >
                        Requirements
                      </a>
                    )}
                    {video.deliveryFileLink && (
                      <a
                        href={video.deliveryFileLink}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-emerald-600 hover:underline dark:text-emerald-400"
                      >
                        Delivery
                      </a>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  const toggleStyle = (styleId: string) => {
    const current = form.styleIds || [];
    const exists = current.includes(styleId);
    if (exists && current.length === 1) return;
    setForm({
      ...form,
      styleIds: exists
        ? current.filter((id) => id !== styleId)
        : [...current, styleId],
    });
  };

  return (
    <div className="space-y-4 max-w-5xl">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0 flex-1">
          <button
            onClick={onBack}
            className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 mb-3 inline-flex items-center gap-1"
          >
            <Icon.Chevron width={12} height={12} className="rotate-180" />
            Back to orders
          </button>

          {editing ? (
            <div className="mb-2">
              <label className="block mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                Order Number
              </label>
              <input
                value={form.id}
                onChange={(e) => setForm({ ...form, id: e.target.value })}
                disabled={!can("id" as any)}
                className="font-mono text-sm font-semibold bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400"
              />
            </div>
          ) : (
            <div className="mb-1.5 inline-flex items-center gap-2">
              <span className="font-mono text-sm font-semibold bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded text-slate-700 dark:text-slate-200">
                {order.id}
              </span>
              <span className="text-[10px] uppercase tracking-wider text-slate-400 font-medium">
                Order Number
              </span>
            </div>
          )}

          <h2 className="text-xl md:text-2xl font-semibold text-slate-900 dark:text-white">
            <span className="inline-flex items-center gap-3">
              {order.clientLogo && (
                <img
                  src={order.clientLogo}
                  alt={`${order.clientName} logo`}
                  className="h-9 w-9 rounded-xl object-cover ring-1 ring-slate-200 dark:ring-slate-700"
                />
              )}
              {order.clientName}
            </span>
          </h2>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <StatusBadge status={order.status} />
            <Badge tone={delay.tone}>{delay.label}</Badge>
            <span className="text-xs text-slate-500">
              Sale: {fmtDate(order.saleDate || order.createdAt)}
            </span>
            <span className="text-xs text-slate-500">
              Created {fmtDate(order.createdAt)}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!editing ? (
            <>
              <Button variant="outline" onClick={() => setEditing(true)}>
                <Icon.Edit width={14} height={14} />
                Edit
              </Button>
              {role === "admin" && (
                <Button variant="danger" onClick={onDelete}>
                  <Icon.Trash width={14} height={14} />
                  Delete
                </Button>
              )}
            </>
          ) : (
            <>
              <Button variant="ghost" onClick={cancel}>
                Cancel
              </Button>
              <Button onClick={save}>
                <Icon.Check width={14} height={14} />
                Save changes
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        {/* Main */}
        <div className="lg:col-span-2 space-y-4">
           <Card className="p-5">
            <h3 className="text-xs uppercase tracking-wider text-slate-500 mb-4">
              Order details
            </h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <Field label="Client logo URL" disabled={!editing || !can("clientLogo")}>
                  <Input
                    value={form.clientLogo || ""}
                    onChange={(e) => setForm({ ...form, clientLogo: e.target.value })}
                    disabled={!editing || !can("clientLogo")}
                    placeholder="https://..."
                  />
                </Field>
              </div>
              <div className="sm:col-span-2">
                <Field label="Order number" disabled={!editing || !can("id")}>
                  <Input
                    value={form.id}
                    onChange={(e) => setForm({ ...form, id: e.target.value })}
                    disabled={!editing || !can("id")}
                    placeholder="Fiverr order number"
                    className="font-mono font-semibold"
                  />
                </Field>
              </div>
              <Field label="Client name" disabled={!editing || !can("clientName")}>
                <Input
                  value={form.clientName}
                  onChange={(e) => setForm({ ...form, clientName: e.target.value })}
                  disabled={!editing || !can("clientName")}
                />
              </Field>
              <Field label="Fiverr username" disabled={!editing || !can("fiverrUsername")}>
                <Input
                  value={form.fiverrUsername}
                  onChange={(e) =>
                    setForm({ ...form, fiverrUsername: e.target.value })
                  }
                  disabled={!editing || !can("fiverrUsername")}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Video styles" disabled={!editing || !can("styleIds")}>
                  <StyleSelector
                    styles={styles}
                    selectedIds={form.styleIds || []}
                    readonly={!editing || !can("styleIds")}
                    onToggle={toggleStyle}
                  />
                </Field>
              </div>
              <Field label="Price ($)" disabled={!editing || !can("price")}>
                <Input
                  type="number"
                  value={form.price}
                  onChange={(e) =>
                    setForm({ ...form, price: parseInt(e.target.value || "0", 10) })
                  }
                  disabled={!editing || !can("price")}
                />
              </Field>
              <Field label="Status" disabled={!editing || !can("status")}>
                <Select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value })
                  }
                  disabled={!editing || !can("status")}
                >
                  {statuses.map((s) => (
                    <option key={s.id} value={s.name}>{s.name}</option>
                  ))}
                </Select>
              </Field>

              <Field label="Sale date" disabled={!editing || !can("saleDate")}>
                <Input
                  type="date"
                  value={fmtDateInput(form.saleDate)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      saleDate: new Date(e.target.value).toISOString(),
                    })
                  }
                  disabled={!editing || !can("saleDate")}
                />
              </Field>
              <Field label="Max delivery order" disabled={!editing || !can("maxDeliveryDate")}>
                <DateTimeWork
                  value={form.maxDeliveryDate || form.deadline}
                  fullDay
                  onChange={(iso) => {
                    setForm({
                      ...form,
                      maxDeliveryDate: iso,
                      deadline: iso,
                      videos: (form.videos || []).map((v) => ({ ...v, maxDeliveryDate: iso })),
                    });
                  }}
                  disabled={!editing || !can("maxDeliveryDate")}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Notes" disabled={!editing || !can("notes")}>
                  <Textarea
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    disabled={!editing || !can("notes")}
                    placeholder="Brief, references, brand assets..."
                  />
                </Field>
              </div>
            </div>
          </Card>
        </div>

        {/* Side */}
        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="text-xs uppercase tracking-wider text-slate-500 mb-3">
              Timeline
            </h3>
            <div className="space-y-3 text-sm">
              <Row label="Date sale" value={fmtDate(order.saleDate || order.createdAt)} />
              <Row label="Max delivery order" value={fmtDate(order.maxDeliveryDate || order.deadline)} />
              <Row
                label="Delivered"
                value={fmtDate(order.actualDeliveryDate)}
              />
              <div className="pt-2">
                <DeadlineBar
                  startDate={order.startDate}
                  deadline={order.deadline}
                  actualDeliveryDate={order.actualDeliveryDate}
                  status={order.status}
                />
              </div>
              <div className="pt-1 text-xs text-slate-500">{delay.label}</div>
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="text-xs uppercase tracking-wider text-slate-500 mb-3">
              Assigned editors
            </h3>
            {(() => {
              // Auto-derive assigned editors from videos
              const videoEditorIds = form.videos
                .map((v) => v.assignedEditorId)
                .filter(Boolean) as string[];
              const uniqueIds = [...new Set(videoEditorIds)];
              const assignedEditors = uniqueIds
                .map((id) => users.find((u) => u.id === id))
                .filter(Boolean);

              if (assignedEditors.length === 0) {
                return (
                  <p className="text-sm text-slate-400 italic">
                    No editors assigned to videos yet
                  </p>
                );
              }

              return (
                <div className="space-y-2.5">
                  {assignedEditors.map((ed: any) => {
                    const videoCount = (form.videos || []).filter(
                      (v) => v.assignedEditorId === ed.id
                    ).length;
                    return (
                      <div key={ed.id} className="flex items-center gap-3">
                        <Avatar user={ed} size={36} />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">
                            {ed.name}
                          </div>
                          <div className="text-xs text-slate-500 truncate">
                            {ed.email}
                          </div>
                        </div>
                        <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700 ring-1 ring-blue-200 dark:bg-blue-500/10 dark:text-blue-300 dark:ring-blue-500/30">
                          {videoCount} video{videoCount !== 1 ? "s" : ""}
                        </span>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </Card>

          <Card className="p-5">
            <h3 className="text-xs uppercase tracking-wider text-slate-500 mb-3">
              Revenue
            </h3>
            <div className="text-2xl font-semibold text-slate-900 dark:text-white">
              {fmtCurrency(order.price)}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              {(order.videos || []).length} video{(order.videos || []).length !== 1 ? "s" : ""} · {fmtCurrency(order.price / Math.max((order.videos || []).length, 1))} per video
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {getOrderStyles(order).map((style) => (
                <StylePill key={style.id} style={style} />
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Videos section — full width below notes */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-xs uppercase tracking-wider text-slate-500">
              Videos inside this order
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              {(order.videos || []).length} video{(order.videos || []).length !== 1 ? "s" : ""} · Total: {fmtCurrency(order.price)} · Per video: {fmtCurrency(order.price / Math.max((order.videos || []).length, 1))}
            </p>
          </div>
        </div>
        <div className="space-y-3">
          {(form.videos || []).map((video, videoIndex) => {
            const perVideoPrice = order.price / Math.max((order.videos || []).length, 1);
            return editing ? (
              <InlineVideoEditor
                key={video.id}
                orderId={form.id}
                video={video}
                perVideoPrice={perVideoPrice}
                editors={editors}
                styles={styles}
                onChange={(patch) => {
                  const nextVideos = (form.videos || []).map((v, i) =>
                    i === videoIndex ? { ...v, ...patch } : v
                  );
                  setForm({ ...form, videos: nextVideos });
                }}
              />
            ) : (
              <div
                key={video.id}
                className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3 dark:border-slate-700 dark:bg-slate-900/40"
              >
                <span className="text-slate-400">↳</span>
                <span className="font-mono text-sm font-semibold text-slate-800 dark:text-slate-100 min-w-[120px]">
                  {form.id} {video.videoNumber}
                </span>
                <Badge tone="yellow">Video</Badge>
                <VideoStatusSelect
                  value={video.status}
                  onChange={(status) => updateVideoStatus(order.id, video.id, status)}
                />
                <span className="hidden text-xs text-slate-500 md:inline">
                  {users.find((u) => u.id === video.assignedEditorId)?.name || "Unassigned"}
                </span>
                <span className="hidden text-xs text-slate-400 md:inline">
                  Max delivery: {fmtDate(video.maxDeliveryDate)}
                </span>
                <span className="ml-auto text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                  {fmtCurrency(perVideoPrice)}
                </span>
                <span className="hidden text-xs text-slate-400 lg:inline truncate max-w-[180px]">
                  {video.note || "No video note"}
                </span>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

function StyleSelector({
  styles,
  selectedIds,
  readonly,
  onToggle,
}: {
  styles: OrderStyle[];
  selectedIds: string[];
  readonly: boolean;
  onToggle: (id: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2 rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900/60">
      {styles.map((style) => {
        const active = selectedIds.includes(style.id);
        return (
          <button
            key={style.id}
            type="button"
            onClick={() => !readonly && onToggle(style.id)}
            disabled={readonly}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ring-1 ring-inset transition-all",
              active
                ? "bg-slate-900 text-white ring-slate-900 dark:bg-white dark:text-slate-900 dark:ring-white"
                : "bg-slate-50 text-slate-600 ring-slate-200 dark:bg-slate-800/50 dark:text-slate-300 dark:ring-slate-700",
              readonly ? "cursor-default" : "hover:scale-[1.02]"
            )}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: style.color }}
            />
            {style.name}
          </button>
        );
      })}
    </div>
  );
}

function StylePill({ style }: { style: OrderStyle }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 ring-1 ring-inset ring-slate-200 dark:bg-slate-800/70 dark:text-slate-200 dark:ring-slate-700">
      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: style.color }} />
      {style.name}
    </span>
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

function VideoDetails({
  order,
  video,
  users,
  styles,
  initialEditing,
  onBack,
  onUpdateVideo,
  onUpdateVideoStatus,
}: {
  order: Order;
  video: OrderVideo;
  users: User[];
  styles: OrderStyle[];
  initialEditing: boolean;
  onBack: () => void;
  onUpdateVideo: (orderId: string, videoId: string, patch: Partial<OrderVideo>) => void;
  onUpdateVideoStatus: (orderId: string, videoId: string, status: VideoStatus) => void;
}) {
  const [editing, setEditing] = useState(initialEditing);
  const [form, setForm] = useState<OrderVideo>(video);

  useEffect(() => {
    setForm(video);
    setEditing(initialEditing);
  }, [video, initialEditing]);

  const editors = users.filter((user) => user.role === "editor");
  const videoEditor = users.find((u) => u.id === video.assignedEditorId);
  const videoStyles = (form.styleIds || [])
    .map((id) => styles.find((style) => style.id === id))
    .filter(Boolean) as OrderStyle[];

  const save = () => {
    onUpdateVideo(order.id, video.id, form);
    setEditing(false);
  };

  const toggleStyle = (styleId: string) => {
    const current = form.styleIds || [];
    const exists = current.includes(styleId);
    if (exists && current.length === 1) return;
    setForm({
      ...form,
      styleIds: exists ? current.filter((id) => id !== styleId) : [...current, styleId],
    });
  };

  return (
    <div className="max-w-4xl space-y-4">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
      >
        <Icon.Chevron width={12} height={12} className="rotate-180" />
        Back to orders
      </button>

      <Card className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-mono text-xl font-semibold text-slate-900 dark:text-white">
                {order.id} {video.videoNumber}
              </h2>
              <Badge tone="yellow">Video</Badge>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              Open and edit this single video task inside order {order.id}
            </p>
          </div>
          <div className="flex gap-2">
            {editing ? (
              <>
                <Button variant="ghost" onClick={() => setForm(video)}>
                  Reset
                </Button>
                <Button variant="outline" onClick={() => setEditing(false)}>
                  Cancel edit
                </Button>
                <Button onClick={save}>Save video</Button>
              </>
            ) : (
              <Button onClick={() => setEditing(true)}>
                <Icon.Edit width={14} height={14} /> Edit video
              </Button>
            )}
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {editing ? (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Status
                </label>
                <VideoStatusSelect
                  value={form.status}
                  onChange={(status) => setForm({ ...form, status })}
                />
              </div>
              <Field label="Editor">
                <Select
                  value={form.assignedEditorId || ""}
                  onChange={(e) => setForm({ ...form, assignedEditorId: e.target.value || null })}
                >
                  <option value="">Unassigned</option>
                  {editors.map((editor) => (
                    <option key={editor.id} value={editor.id}>
                      {editor.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <DateTimeWork
                label="Start editing"
                value={form.startEditingDate}
                onChange={(iso) => setForm({ ...form, startEditingDate: iso })}
              />
              <DateTimeWork
                label="Editor delivery"
                value={form.editorDeliveryDate}
                onChange={(iso) => setForm({ ...form, editorDeliveryDate: iso })}
              />
              <DateTimeWork
                label="Max delivery order"
                value={form.maxDeliveryDate}
                disabled
                fullDay
                hint="Set from order level"
              />
              <Input
                label="All requirement file link"
                value={form.requirementsFileLink}
                onChange={(e) => setForm({ ...form, requirementsFileLink: e.target.value })}
              />
              <Input
                label="Delivery file link"
                value={form.deliveryFileLink}
                onChange={(e) => setForm({ ...form, deliveryFileLink: e.target.value })}
              />
              <div className="md:col-span-2">
                <div className="mb-1.5 text-xs font-medium text-slate-500">Video styles</div>
                <div className="flex flex-wrap gap-2 rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900/60">
                  {styles.map((style) => {
                    const active = (form.styleIds || []).includes(style.id);
                    return (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => toggleStyle(style.id)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ring-1 ring-inset transition-all",
                          active
                            ? "bg-slate-900 text-white ring-slate-900 dark:bg-white dark:text-slate-900 dark:ring-white"
                            : "bg-slate-50 text-slate-600 ring-slate-200 dark:bg-slate-800/50 dark:text-slate-300 dark:ring-slate-700"
                        )}
                      >
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: style.color }} />
                        {style.name}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="md:col-span-2">
                <Textarea
                  label="Video note"
                  value={form.note}
                  onChange={(e) => setForm({ ...form, note: e.target.value })}
                />
              </div>
            </>
          ) : (
            <>
              <Info label="Status" value={form.status} />
              <Info label="Editor" value={videoEditor?.name || "Unassigned"} />
              <Info label="Start editing" value={fmtDateTime(form.startEditingDate)} />
              <Info label="Editor delivery" value={fmtDateTime(form.editorDeliveryDate)} />
              <Info label="Max delivery order" value={fmtDateTime(form.maxDeliveryDate)} />
              <div className="md:col-span-2">
                <div className="mb-1.5 text-xs font-medium text-slate-500">Video styles</div>
                <div className="flex flex-wrap gap-1.5">
                  {videoStyles.map((style) => (
                    <StylePill key={style.id} style={style} />
                  ))}
                  {videoStyles.length === 0 && <span className="text-sm text-slate-400">No styles</span>}
                </div>
              </div>
              <div className="md:col-span-2">
                <div className="mb-1.5 text-xs font-medium text-slate-500">Video note</div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-200">
                  {form.note || "No note added."}
                </div>
              </div>
              <VideoLink label="All requirement file" href={form.requirementsFileLink} />
              <VideoLink label="Delivery file" href={form.deliveryFileLink} />
            </>
          )}
        </div>

        {!editing && (
          <div className="mt-4">
            <Button
              variant="outline"
              onClick={() => onUpdateVideoStatus(order.id, video.id, form.status)}
            >
              Save current status
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900/50">
      <div className="mb-1 text-xs font-medium text-slate-500">{label}</div>
      <div className="text-sm font-medium text-slate-800 dark:text-slate-100">{value}</div>
    </div>
  );
}

function VideoLink({ label, href }: { label: string; href: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900/50">
      <div className="mb-1 text-xs font-medium text-slate-500">{label}</div>
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          className="break-all text-sm font-medium text-blue-600 hover:underline dark:text-blue-400"
        >
          {href}
        </a>
      ) : (
        <div className="text-sm text-slate-400">No link added</div>
      )}
    </div>
  );
}

function Field({
  label,
  disabled,
  children,
}: {
  label: string;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={disabled ? "opacity-90" : ""}>
      <label className="block mb-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
        {label}
      </label>
      {children}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-slate-500">{label}</span>
      <span className="text-sm text-slate-800 dark:text-slate-100">{value}</span>
    </div>
  );
}

function InlineVideoEditor({
  orderId,
  video,
  perVideoPrice,
  editors,
  styles,
  onChange,
}: {
  orderId: string;
  video: OrderVideo;
  perVideoPrice?: number;
  editors: { id: string; name: string }[];
  styles: OrderStyle[];
  onChange: (patch: Partial<OrderVideo>) => void;
}) {
  const videoStatuses: VideoStatus[] = ["New Video", "Editing", "Delivered", "Revision", "Approved"];
  const [open, setOpen] = useState(false);

  const toggleStyle = (styleId: string) => {
    const current = video.styleIds || [];
    const exists = current.includes(styleId);
    if (exists && current.length === 1) return;
    onChange({
      styleIds: exists ? current.filter((id) => id !== styleId) : [...current, styleId],
    });
  };

  return (
    <div className="rounded-2xl border border-blue-200 bg-blue-50/30 dark:border-blue-500/30 dark:bg-blue-500/5">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-3 px-4 py-3"
      >
        <span className="text-slate-400">↳</span>
        <span className="font-mono text-sm font-semibold text-slate-800 dark:text-slate-100">
          {orderId} {video.videoNumber}
        </span>
        <Badge tone="yellow">Video</Badge>
        {typeof perVideoPrice === "number" && (
          <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
            {fmtCurrency(perVideoPrice)}
          </span>
        )}
        <span className="flex-1" />
        <span className="text-xs text-blue-600 dark:text-blue-400">
          {open ? "▾ Collapse" : "▸ Expand to edit"}
        </span>
      </button>

      {open && (
        <div className="border-t border-blue-200/60 px-4 py-4 dark:border-blue-500/20">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Status
              </label>
              <select
                value={video.status}
                onChange={(e) => onChange({ status: e.target.value as VideoStatus })}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-100"
              >
                {videoStatuses.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Assigned editor
              </label>
              <select
                value={video.assignedEditorId || ""}
                onChange={(e) => onChange({ assignedEditorId: e.target.value || null })}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-100"
              >
                <option value="">Unassigned</option>
                {editors.map((ed) => (
                  <option key={ed.id} value={ed.id}>{ed.name}</option>
                ))}
              </select>
            </div>
            <DateTimeWork
              label="Start editing"
              value={video.startEditingDate}
              onChange={(iso) => onChange({ startEditingDate: iso })}
            />
            <DateTimeWork
              label="Editor delivery"
              value={video.editorDeliveryDate}
              onChange={(iso) => onChange({ editorDeliveryDate: iso })}
            />
            <DateTimeWork
              label="Max delivery order"
              value={video.maxDeliveryDate}
              disabled
              fullDay
              hint="Set from order level"
            />
            <Input
              label="Delivery file link"
              value={video.deliveryFileLink}
              onChange={(e) => onChange({ deliveryFileLink: e.target.value })}
              placeholder="https://..."
            />
            <Input
              label="All requirement file link"
              value={video.requirementsFileLink}
              onChange={(e) => onChange({ requirementsFileLink: e.target.value })}
              placeholder="https://..."
            />
            <div className="md:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                Video style
              </label>
              <div className="flex max-h-28 flex-wrap gap-2 overflow-y-auto rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-900/60">
                {styles.map((style) => {
                  const active = (video.styleIds || []).includes(style.id);
                  return (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => toggleStyle(style.id)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ring-1 ring-inset transition-all",
                        active
                          ? "bg-slate-900 text-white ring-slate-900 dark:bg-white dark:text-slate-900 dark:ring-white"
                          : "bg-slate-50 text-slate-600 ring-slate-200 hover:bg-slate-100 dark:bg-slate-800/50 dark:text-slate-300 dark:ring-slate-700"
                      )}
                    >
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: style.color }} />
                      {style.name}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="md:col-span-2">
              <Textarea
                label="Video note"
                value={video.note}
                onChange={(e) => onChange({ note: e.target.value })}
                placeholder="Instructions or updates for this video..."
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const WORK_HOURS = Array.from({ length: 11 }, (_, i) => i + 9);

const ALL_HOURS_DT = Array.from({ length: 24 }, (_, i) => i);

function DateTimeWork({
  label,
  value,
  onChange,
  disabled,
  hint,
  fullDay,
}: {
  label?: string;
  value: string;
  onChange?: (iso: string) => void;
  disabled?: boolean;
  hint?: string;
  fullDay?: boolean;
}) {
  const d = value ? new Date(value) : new Date();
  const dateStr = fmtDateInput(value);
  const hour = d.getHours();
  const minute = d.getMinutes();
  const hours = fullDay ? ALL_HOURS_DT : WORK_HOURS;

  const update = (dateVal: string, h: number, m: number) => {
    if (!onChange) return;
    const clamped = fullDay ? h : Math.max(9, Math.min(19, h));
    const next = new Date(`${dateVal}T00:00:00`);
    next.setHours(clamped, m, 0, 0);
    onChange(fullDay ? next.toISOString() : clampWorkHour(next.toISOString()));
  };

  return (
    <div className="w-full">
      {label && (
        <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
          {label}
        </label>
      )}
      <div className="flex gap-2">
        <input
          type="date"
          value={dateStr}
          disabled={disabled}
          onChange={(e) => update(e.target.value, hour, minute)}
          className={cn(
            "h-10 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900",
            "focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40",
            "dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-100",
            "disabled:opacity-60"
          )}
        />
        <select
          value={hour}
          disabled={disabled}
          onChange={(e) => update(dateStr, Number(e.target.value), minute)}
          className={cn(
            "h-10 w-20 rounded-lg border border-slate-200 bg-white px-2 text-sm text-slate-900",
            "focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40",
            "dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-100",
            "disabled:opacity-60"
          )}
        >
          {hours.map((h) => (
            <option key={h} value={h}>
              {h === 0 ? "12 AM" : h > 12 ? `${h - 12} PM` : h === 12 ? "12 PM" : `${h} AM`}
            </option>
          ))}
        </select>
        <select
          value={minute}
          disabled={disabled}
          onChange={(e) => update(dateStr, hour, Number(e.target.value))}
          className={cn(
            "h-10 w-16 rounded-lg border border-slate-200 bg-white px-2 text-sm text-slate-900",
            "focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40",
            "dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-100",
            "disabled:opacity-60"
          )}
        >
          {[0, 15, 30, 45].map((m) => (
            <option key={m} value={m}>
              :{String(m).padStart(2, "0")}
            </option>
          ))}
        </select>
      </div>
      {hint && (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>
      )}
    </div>
  );
}
