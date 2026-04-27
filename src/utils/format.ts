export const fmtCurrency = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);

export const fmtDate = (iso: string | null | undefined) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

export const fmtDateInput = (iso: string | null | undefined) => {
  if (!iso) return "";
  return new Date(iso).toISOString().slice(0, 10);
};

export const fmtDateTimeLocal = (iso: string | null | undefined) => {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const fmtDateTime = (iso: string | null | undefined) => {
  if (!iso) return "—";
  const d = new Date(iso);
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
  const date = d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  return `${date}, ${time}`;
};

export const clampWorkHour = (iso: string): string => {
  const d = new Date(iso);
  const h = d.getHours();
  if (h < 9) d.setHours(9, 0, 0, 0);
  if (h > 19) d.setHours(19, 0, 0, 0);
  return d.toISOString();
};

export const daysBetween = (a: string, b: string) => {
  const ms = new Date(b).getTime() - new Date(a).getTime();
  return Math.round(ms / (1000 * 60 * 60 * 24));
};

export interface DelayInfo {
  kind: "ontime" | "warning" | "late" | "delivered-ontime" | "delivered-late";
  days: number; // positive
  label: string;
  tone: "gray" | "green" | "yellow" | "red";
}

export const computeDelay = (
  deadline: string,
  actualDelivery: string | null,
  status: string
): DelayInfo => {
  const now = new Date();
  const dl = new Date(deadline);

  if (actualDelivery) {
    const d = daysBetween(deadline, actualDelivery);
    if (d > 0) {
      return {
        kind: "delivered-late",
        days: d,
        label: `Delivered ${d}d late`,
        tone: "red",
      };
    }
    return {
      kind: "delivered-ontime",
      days: Math.abs(d),
      label: `On-time delivery`,
      tone: "green",
    };
  }

  if (status === "Delivered") {
    return { kind: "delivered-ontime", days: 0, label: "Delivered", tone: "green" };
  }

  const remaining = daysBetween(now.toISOString(), dl.toISOString());
  if (remaining < 0) {
    return {
      kind: "late",
      days: Math.abs(remaining),
      label: `${Math.abs(remaining)}d overdue`,
      tone: "red",
    };
  }
  if (remaining <= 2) {
    return {
      kind: "warning",
      days: remaining,
      label: remaining === 0 ? "Due today" : `${remaining}d left`,
      tone: "yellow",
    };
  }
  return {
    kind: "ontime",
    days: remaining,
    label: `${remaining}d left`,
    tone: "gray",
  };
};

export const initials = (name: string) =>
  name
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

export const relativeTime = (iso: string) => {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
};
