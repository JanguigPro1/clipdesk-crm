import { useEffect, useRef, useState } from "react";
import { Button, Card, Input, Modal, Select, Textarea } from "./ui";
import { useApp } from "../store/AppContext";
import type { Order, OrderStyle, OrderVideo, VideoStatus } from "../types";
import { clampWorkHour, fmtDateInput } from "../utils/format";
import { cn } from "../utils/cn";

const WORK_HOURS = Array.from({ length: 11 }, (_, i) => i + 9); // 9,10,...,19
const ALL_HOURS = Array.from({ length: 24 }, (_, i) => i); // 0,1,...,23

interface Props {
  open: boolean;
  onClose: () => void;
  initial?: Order | null;
  onSaved?: (o: Order) => void;
  embedded?: boolean;
}

const isoFromInput = (value: string) => new Date(`${value}T12:00:00`).toISOString();

const getEarliestDate = (dates: string[]) =>
  dates.filter(Boolean).sort((a, b) => new Date(a).getTime() - new Date(b).getTime())[0];

const getLatestDate = (dates: string[]) =>
  dates.filter(Boolean).sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0];

export default function OrderForm({ open, onClose, initial, onSaved, embedded }: Props) {
  const {
    users,
    styles,
    statuses,
    accounts,
    closers,
    levels,
    createOrder,
    updateOrder,
    getOrderStyles,
  } = useApp();
  const editors = users.filter((u) => u.role === "editor");
  const defaultStyleIds = styles[0]?.id ? [styles[0].id] : [];
  const today = new Date().toISOString();

  const makeVideo = (index: number, currentForm?: typeof blank): OrderVideo => ({
    id: `video-${Date.now()}-${index + 1}`,
    videoNumber: `v${index + 1}`,
    status: "New Video",
    note: "",
    deliveryFileLink: "",
    requirementsFileLink: "",
    startEditingDate: today,
    editorDeliveryDate: (currentForm || blank).editorDeliveryDate,
    maxDeliveryDate: (currentForm || blank).maxDeliveryDate,
    assignedEditorId: null,
    styleIds: defaultStyleIds,
  });

  const blank: Omit<Order, "createdAt"> = {
    id: "",
    clientName: "",
    clientLogo: "",
    fiverrUsername: "",
    saleDate: today,
    orderDate: today,
    accountId: accounts[0]?.id || null,
    videoQuantity: 0,
    totalVideos: 0,
    videos: [],
    saleMadeById: closers[0]?.id || null,
    levelId: levels[0]?.id || null,
    videoStyle: styles[0]?.name || "",
    styleIds: defaultStyleIds,
    price: 100,
    assignedEditorId: null,
    status: statuses[0]?.name || "Pending",
    startDate: today,
    editorDeliveryDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 4).toISOString(),
    maxDeliveryDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 5).toISOString(),
    deadline: new Date(Date.now() + 1000 * 60 * 60 * 24 * 5).toISOString(),
    actualDeliveryDate: null,
    notes: "",
  };

  const [form, setForm] = useState<Omit<Order, "createdAt">>(blank);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setError(null);
    if (initial) {
      setForm({
        ...initial,
        saleDate: initial.saleDate || initial.createdAt,
        orderDate: initial.orderDate || initial.createdAt,
        startDate: initial.startDate || initial.orderDate || initial.createdAt,
        editorDeliveryDate: initial.editorDeliveryDate || initial.deadline,
        maxDeliveryDate: initial.maxDeliveryDate || initial.deadline,
        styleIds:
          initial.styleIds?.length > 0
            ? initial.styleIds
            : getOrderStyles(initial).map((style) => style.id),
      });
    } else {
      setForm(blank);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial, open, accounts.length, closers.length, levels.length, styles.length, statuses.length]);

  const selectedAccount = accounts.find((account) => account.id === form.accountId);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const normalized = {
      ...form,
      id: form.id.trim(),
      orderNumber: form.id.trim(),          // ← required by backend Zod schema
      clientName: form.clientName.trim() || form.id.trim(),
      fiverrUsername: selectedAccount?.username || form.fiverrUsername || "",
      styleIds: [...new Set((form.videos || []).flatMap((video) => video.styleIds))],
      startDate: getEarliestDate((form.videos || []).map((video) => video.startEditingDate)) || form.orderDate,
      editorDeliveryDate:
        getEarliestDate((form.videos || []).map((video) => video.editorDeliveryDate)) || form.editorDeliveryDate,
      maxDeliveryDate:
        getLatestDate((form.videos || []).map((video) => video.maxDeliveryDate)) || form.maxDeliveryDate,
      deadline: getLatestDate((form.videos || []).map((video) => video.maxDeliveryDate)) || form.maxDeliveryDate,
      price: Number(form.price || 0),
      videoQuantity: (form.videos || []).length,
      totalVideos: (form.videos || []).length,
      assignedEditorId: form.videos[0]?.assignedEditorId || form.assignedEditorId,
      videos: (form.videos || []).map((video, index) => ({
        ...video,
        id: video.id || `${form.id.trim()}-v${index + 1}`,
        videoNumber: `v${index + 1}`,
        styleIds: video.styleIds.length ? video.styleIds : defaultStyleIds,
      })),
    };

    if (!normalized.id) {
      setError("Order Number is required.");
      return;
    }

    if (!(normalized.videos || []).length) {
      setError("Add at least one video task before creating the order.");
      return;
    }

    if (initial) {
      await updateOrder(initial.id, normalized);
      onSaved?.({ ...initial, ...normalized });
      onClose();
      return;
    }

    const result = await createOrder(normalized);
    if (!result.ok || !result.order) {
      setError(result.error || "Could not create order.");
      return;
    }
    onSaved?.(result.order);
    onClose();
  };

  const addVideo = () =>
    setForm((current) => ({ ...current, videos: [...(current.videos || []), makeVideo((current.videos || []).length, current as any)] }));

  const updateVideo = (index: number, patch: Partial<OrderVideo>) =>
    setForm((current) => ({
      ...current,
      videos: (current.videos || []).map((video, i) => (i === index ? { ...video, ...patch } : video)),
    }));

  const removeVideo = (index: number) =>
    setForm((current) => ({
      ...current,
      videos: current.videos
        .filter((_, i) => i !== index)
        .map((video, i) => ({ ...video, videoNumber: `v${i + 1}` })),
    }));

  const setLogoFromFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file for the client logo.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setForm((current) => ({ ...current, clientLogo: String(reader.result || "") }));
    reader.readAsDataURL(file);
  };

  const pasteLogo = async () => {
    setError(null);
    try {
      if (navigator.clipboard && "read" in navigator.clipboard) {
        const items = await navigator.clipboard.read();
        for (const item of items) {
          const imageType = item.types.find((type) => type.startsWith("image/"));
          if (imageType) {
            const blob = await item.getType(imageType);
            setLogoFromFile(new File([blob], "client-logo.png", { type: imageType }));
            return;
          }
        }
      }

      const text = await navigator.clipboard?.readText?.();
      if (text && /^https?:\/\//i.test(text.trim())) {
        setForm((current) => ({ ...current, clientLogo: text.trim() }));
        return;
      }
    } catch {
      // Browser may block clipboard image access; fall back to upload/paste URL.
    }

    const url = prompt("Paste image URL, or cancel to upload from your computer:");
    if (url?.trim()) {
      setForm((current) => ({ ...current, clientLogo: url.trim() }));
    } else {
      fileInputRef.current?.click();
    }
  };

  const formBody = (
      <form onSubmit={submit} className="space-y-5">
        <FormSection title="Order timeline">
          <div className="md:col-span-2">
            <div className="mb-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
              Client logo
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-700 dark:bg-slate-900/40">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white ring-1 ring-slate-200 dark:bg-slate-950 dark:ring-slate-700">
                {form.clientLogo ? (
                  <img
                    src={form.clientLogo}
                    alt="Client logo"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-xs font-semibold text-slate-400">Logo</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-slate-800 dark:text-slate-100">
                  Upload or paste client logo
                </div>
                <div className="text-xs text-slate-500">
                  Copy an image from a website, then click Paste image. You can also upload a local file.
                </div>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setLogoFromFile(file);
                  e.currentTarget.value = "";
                }}
              />
              <div className="flex shrink-0 gap-2">
                <Button type="button" variant="outline" onClick={pasteLogo}>
                  Paste image
                </Button>
                <Button type="button" variant="secondary" onClick={() => fileInputRef.current?.click()}>
                  Upload
                </Button>
                {form.clientLogo && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setForm({ ...form, clientLogo: "" })}
                  >
                    Remove
                  </Button>
                )}
              </div>
            </div>
          </div>
          <Input
            label="Date Sale"
            type="date"
            value={fmtDateInput(form.saleDate)}
            onChange={(e) =>
              setForm({
                ...form,
                saleDate: isoFromInput(e.target.value),
                orderDate: isoFromInput(e.target.value),
              })
            }
            required
          />
          <Input
            label="Order Number"
            value={form.id}
            onChange={(e) => setForm({ ...form, id: e.target.value })}
            placeholder="Fiverr order number"
            disabled={Boolean(initial)}
            required
          />
          <Select
            label="Status"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
          >
            {statuses.map((status) => (
              <option key={status.id} value={status.name}>
                {status.name}
              </option>
            ))}
          </Select>
          <DateTimeWorkInput
            label="Editor Delivery Date"
            value={form.editorDeliveryDate}
            onChange={(iso) =>
              setForm({ ...form, editorDeliveryDate: iso })
            }
          />
          <DateTimeWorkInput
            label="Max Delivery Order"
            value={form.maxDeliveryDate}
            fullDay
            onChange={(iso) => {
              setForm({
                ...form,
                maxDeliveryDate: iso,
                deadline: iso,
                videos: (form.videos || []).map((v) => ({ ...v, maxDeliveryDate: iso })),
              });
            }}
          />
        </FormSection>

        <FormSection title="Sale details">
          <Input
            label="Price"
            type="number"
            min={0}
            step={1}
            value={form.price}
            onChange={(e) => setForm({ ...form, price: Number(e.target.value || 0) })}
            required
          />
          <Select
            label="Account"
            value={form.accountId || ""}
            onChange={(e) => setForm({ ...form, accountId: e.target.value || null })}
          >
            <option value="">Select account</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name} ({account.username})
              </option>
            ))}
          </Select>
          <Select
            label="Sale Made By"
            value={form.saleMadeById || ""}
            onChange={(e) => setForm({ ...form, saleMadeById: e.target.value || null })}
          >
            <option value="">Select closer</option>
            {closers.map((closer) => (
              <option key={closer.id} value={closer.id}>
                {closer.name}
              </option>
            ))}
          </Select>
          <Select
            label="Level"
            value={form.levelId || ""}
            onChange={(e) => setForm({ ...form, levelId: e.target.value || null })}
          >
            <option value="">Select level</option>
            {levels.map((level) => (
              <option key={level.id} value={level.id}>
                {level.name} - {level.category}
              </option>
            ))}
          </Select>
        </FormSection>

        <section className="space-y-3 border-b border-slate-200/70 pb-5 dark:border-slate-700/60">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Videos inside this order
              </h4>
              <p className="mt-1 text-xs text-slate-500">
                Add unlimited video lines. Each video has its own schedule, editor, style, and status.
              </p>
            </div>
            <Button type="button" onClick={addVideo}>
              + New video
            </Button>
          </div>

          <div className="space-y-3">
            {(form.videos || []).map((video, index) => (
              <VideoLine
                key={video.id}
                index={index}
                video={video}
                editors={editors}
                styles={styles}
                onChange={(patch) => updateVideo(index, patch)}
                onRemove={() => removeVideo(index)}
              />
            ))}
            {(form.videos || []).length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500 dark:border-slate-700">
                No videos yet. Click <span className="font-semibold">+ New video</span> to create v1.
              </div>
            )}
          </div>
        </section>

        <FormSection title="Optional internal notes">
          <Textarea
            label="Notes"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="Brief instructions, references, revision context..."
          />
        </FormSection>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
            {error}
          </div>
        )}
      </form>
  );

  const actions = (
    <>
      <Button variant="ghost" onClick={onClose}>
        Cancel
      </Button>
      <Button onClick={submit}>{initial ? "Save changes" : "Create order"}</Button>
    </>
  );

  if (embedded) {
    return (
      <div className="mx-auto max-w-6xl fade-in">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200/70 px-5 py-4 dark:border-slate-700/60">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                {initial ? `Edit ${initial.id}` : "Create new order"}
              </h2>
              <p className="mt-0.5 text-sm text-slate-500">
                Build the order directly in the workspace.
              </p>
            </div>
            <div className="flex gap-2">{actions}</div>
          </div>
          <div className="p-5">{formBody}</div>
        </Card>
      </div>
    );
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? `Edit ${initial.id}` : "Create new order"}
      size="lg"
      footer={actions}
    >
      {formBody}
    </Modal>
  );
}

function FormSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 border-b border-slate-200/70 pb-5 last:border-0 last:pb-0 dark:border-slate-700/60">
      <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</h4>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">{children}</div>
    </section>
  );
}

function VideoLine({
  index,
  video,
  editors,
  styles,
  onChange,
  onRemove,
}: {
  index: number;
  video: OrderVideo;
  editors: { id: string; name: string }[];
  styles: OrderStyle[];
  onChange: (patch: Partial<OrderVideo>) => void;
  onRemove: () => void;
}) {
  const videoStatuses: VideoStatus[] = ["New Video", "Editing", "Delivered", "Revision", "Approved"];

  const toggleStyle = (styleId: string) => {
    const current = video.styleIds || [];
    const exists = current.includes(styleId);
    if (exists && current.length === 1) return;
    onChange({
      styleIds: exists ? current.filter((id) => id !== styleId) : [...current, styleId],
    });
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-700 dark:bg-slate-900/40">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <div className="font-mono text-sm font-semibold text-slate-900 dark:text-white">
            Video {index + 1} ({video.videoNumber})
          </div>
          <p className="text-xs text-slate-500">Independent task inside this order</p>
        </div>
        <Button type="button" variant="danger" size="sm" onClick={onRemove}>
          Remove
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Select
          label="Status"
          value={video.status}
          onChange={(e) => onChange({ status: e.target.value as VideoStatus })}
        >
          {videoStatuses.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </Select>
        <DateTimeWorkInput
          label="Start editing"
          value={video.startEditingDate}
          onChange={(iso) => onChange({ startEditingDate: iso })}
        />
        <DateTimeWorkInput
          label="Editor delivery"
          value={video.editorDeliveryDate}
          onChange={(iso) => onChange({ editorDeliveryDate: iso })}
        />
        <DateTimeWorkInput
          label="Max delivery order"
          value={video.maxDeliveryDate}
          disabled
          fullDay
          hint="Set from order level"
        />
        <Select
          label="Editor"
          value={video.assignedEditorId || ""}
          onChange={(e) => onChange({ assignedEditorId: e.target.value || null })}
        >
          <option value="">Select editor</option>
          {editors.map((editor) => (
            <option key={editor.id} value={editor.id}>
              {editor.name}
            </option>
          ))}
        </Select>
        <Input
          label="Delivery file link"
          type="url"
          value={video.deliveryFileLink}
          onChange={(e) => onChange({ deliveryFileLink: e.target.value })}
          placeholder="https://drive.google.com/..."
        />
        <Input
          label="All requirement file link"
          type="url"
          value={video.requirementsFileLink}
          onChange={(e) => onChange({ requirementsFileLink: e.target.value })}
          placeholder="https://drive.google.com/..."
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
            placeholder="Specific instructions or updates for this video..."
          />
        </div>
      </div>
    </div>
  );
}

function DateTimeWorkInput({
  label,
  value,
  onChange,
  disabled,
  hint,
  fullDay,
}: {
  label: string;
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
  const hours = fullDay ? ALL_HOURS : WORK_HOURS;

  const update = (dateVal: string, h: number, m: number) => {
    if (!onChange) return;
    const clamped = fullDay ? h : Math.max(9, Math.min(19, h));
    const next = new Date(`${dateVal}T00:00:00`);
    next.setHours(clamped, m, 0, 0);
    onChange(fullDay ? next.toISOString() : clampWorkHour(next.toISOString()));
  };

  return (
    <div className="w-full">
      <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
        {label}
      </label>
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