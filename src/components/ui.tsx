import { type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "../utils/cn";
import type { OrderStatus } from "../types";
import { initials } from "../utils/format";
import type { User } from "../types";
import { useApp } from "../store/AppContext";

/* ------------ Button ------------ */
type BtnVariant = "primary" | "secondary" | "ghost" | "danger" | "outline";
type BtnSize = "sm" | "md" | "lg" | "icon";

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: BtnVariant;
  size?: BtnSize;
  loading?: boolean;
}
export function Button({
  variant = "primary",
  size = "md",
  loading,
  className,
  children,
  ...rest
}: BtnProps) {
  const variants: Record<BtnVariant, string> = {
    primary:
      "bg-gradient-to-b from-blue-500 to-blue-600 text-white shadow-sm shadow-blue-600/20 hover:from-blue-500 hover:to-blue-700 active:scale-[0.98]",
    secondary:
      "bg-slate-100 text-slate-800 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700",
    ghost:
      "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800/70",
    danger:
      "bg-red-500/10 text-red-600 hover:bg-red-500/20 dark:text-red-400",
    outline:
      "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-200 dark:hover:bg-slate-800/60",
  };
  const sizes: Record<BtnSize, string> = {
    sm: "h-8 px-3 text-xs rounded-lg gap-1.5",
    md: "h-9 px-3.5 text-sm rounded-lg gap-2",
    lg: "h-11 px-5 text-sm rounded-xl gap-2",
    icon: "h-9 w-9 rounded-lg justify-center",
  };
  return (
    <button
      {...rest}
      disabled={rest.disabled || loading}
      className={cn(
        "inline-flex items-center justify-center font-medium",
        "transition-all duration-150 ease-out",
        "focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:ring-offset-1",
        "dark:focus:ring-offset-slate-900",
        "disabled:opacity-50 disabled:pointer-events-none",
        variants[variant],
        sizes[size],
        className
      )}
    >
      {loading && (
        <span className="h-3.5 w-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
      )}
      {children}
    </button>
  );
}

/* ------------ Input ------------ */
interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  icon?: ReactNode;
  error?: string;
}
export function Input({
  label,
  hint,
  icon,
  error,
  className,
  id,
  ...rest
}: InputProps) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, "-");
  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="block mb-1.5 text-xs font-medium text-slate-600 dark:text-slate-300"
        >
          {label}
        </label>
      )}
      <div className="relative">
        {icon && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            {icon}
          </span>
        )}
        <input
          id={inputId}
          {...rest}
          className={cn(
            "w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm",
            "text-slate-900 placeholder:text-slate-400",
            "focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400",
            "dark:bg-slate-900/60 dark:border-slate-700 dark:text-slate-100 dark:placeholder:text-slate-500",
            "dark:focus:border-blue-500/60",
            "disabled:opacity-60",
            icon && "pl-9",
            error && "border-red-400 focus:ring-red-300/40",
            className
          )}
        />
      </div>
      {hint && !error && (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>
      )}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

/* ------------ Select ------------ */
interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
}
export function Select({ label, className, children, id, ...rest }: SelectProps) {
  const sid = id || label?.toLowerCase().replace(/\s+/g, "-");
  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={sid}
          className="block mb-1.5 text-xs font-medium text-slate-600 dark:text-slate-300"
        >
          {label}
        </label>
      )}
      <select
        id={sid}
        {...rest}
        className={cn(
          "w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm",
          "text-slate-900",
          "focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400",
          "dark:bg-slate-900/60 dark:border-slate-700 dark:text-slate-100",
          "dark:focus:border-blue-500/60",
          className
        )}
      >
        {children}
      </select>
    </div>
  );
}

/* ------------ Textarea ------------ */
interface TAProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
}
export function Textarea({ label, className, id, ...rest }: TAProps) {
  const tid = id || label?.toLowerCase().replace(/\s+/g, "-");
  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={tid}
          className="block mb-1.5 text-xs font-medium text-slate-600 dark:text-slate-300"
        >
          {label}
        </label>
      )}
      <textarea
        id={tid}
        {...rest}
        className={cn(
          "w-full min-h-[88px] rounded-lg border border-slate-200 bg-white p-3 text-sm",
          "text-slate-900 placeholder:text-slate-400 resize-y",
          "focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-400",
          "dark:bg-slate-900/60 dark:border-slate-700 dark:text-slate-100 dark:placeholder:text-slate-500",
          className
        )}
      />
    </div>
  );
}

/* ------------ Card ------------ */
export function Card({
  className,
  children,
  hoverable,
}: {
  className?: string;
  children: ReactNode;
  hoverable?: boolean;
}) {
  return (
    <div
      className={cn(
        "glass rounded-2xl shadow-sm",
        hoverable && "hover:shadow-md hover:-translate-y-[1px] transition-all duration-300",
        className
      )}
    >
      {children}
    </div>
  );
}

/* ------------ Badge ------------ */
export function Badge({
  tone = "gray",
  children,
  className,
  pulse,
}: {
  tone?: "gray" | "blue" | "green" | "yellow" | "red" | "violet";
  children: ReactNode;
  className?: string;
  pulse?: boolean;
}) {
  const tones: Record<string, string> = {
    gray:
      "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200 dark:bg-slate-800/70 dark:text-slate-300 dark:ring-slate-700",
    blue:
      "bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200 dark:bg-blue-500/10 dark:text-blue-300 dark:ring-blue-500/30",
    green:
      "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-500/30",
    yellow:
      "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/30",
    red:
      "bg-red-50 text-red-700 ring-1 ring-inset ring-red-200 dark:bg-red-500/10 dark:text-red-300 dark:ring-red-500/30",
    violet:
      "bg-violet-50 text-violet-700 ring-1 ring-inset ring-violet-200 dark:bg-violet-500/10 dark:text-violet-300 dark:ring-violet-500/30",
  };
  const dotTone: Record<string, string> = {
    gray: "bg-slate-400",
    blue: "bg-blue-500",
    green: "bg-emerald-500",
    yellow: "bg-amber-500",
    red: "bg-red-500",
    violet: "bg-violet-500",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium",
        tones[tone],
        className
      )}
    >
      {pulse && (
        <span className="relative inline-flex h-1.5 w-1.5">
          <span
            className={cn(
              "absolute inline-flex h-full w-full rounded-full opacity-75 pulse-dot",
              dotTone[tone]
            )}
          />
          <span className={cn("relative inline-flex h-1.5 w-1.5 rounded-full", dotTone[tone])} />
        </span>
      )}
      {children}
    </span>
  );
}

/* ------------ Status Badge ------------ */
export function StatusBadge({ status }: { status: OrderStatus }) {
  const { getStatusConfig, isCompletedStatus } = useApp();
  const config = getStatusConfig(status);
  const statusKey = status.toLowerCase().trim();
  const c = {
    tone: config?.tone || (statusKey === "open" ? "blue" : "gray"),
    label: config?.name || status,
    pulse: !isCompletedStatus(status) && status.toLowerCase().includes("edit"),
    color: config?.color,
  };
  return (
    <Badge tone={c.tone as any} pulse={c.pulse}>
      {c.color && (
        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: c.color }} />
      )}
      {c.label}
    </Badge>
  );
}

/* ------------ Avatar ------------ */
export function Avatar({
  user,
  size = 32,
  className,
}: {
  user?: Pick<User, "name" | "avatarColor">;
  size?: number;
  className?: string;
}) {
  if (!user) {
    return (
      <div
        style={{ width: size, height: size }}
        className={cn(
          "rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-slate-400 text-[11px]",
          className
        )}
      >
        ?
      </div>
    );
  }
  return (
    <div
      style={{ width: size, height: size, fontSize: size * 0.36 }}
      className={cn(
        "rounded-full text-white font-semibold flex items-center justify-center bg-gradient-to-br shadow-sm",
        user.avatarColor,
        className
      )}
      title={user.name}
    >
      {initials(user.name)}
    </div>
  );
}

/* ------------ Modal ------------ */
export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
}) {
  if (!open) return null;
  const sizes = {
    sm: "max-w-md",
    md: "max-w-xl",
    lg: "max-w-3xl",
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 fade-in">
      <div
        className="absolute inset-0 bg-slate-950/75 backdrop-blur-md"
        onClick={onClose}
      />
      <div
        className={cn(
          "relative w-full rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-[#0b1220] dark:text-slate-100",
          sizes[size]
        )}
      >
        {title && (
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200/70 dark:border-slate-700/60">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {title}
            </h3>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
              aria-label="Close"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}
        <div className="p-5 max-h-[70vh] overflow-y-auto">{children}</div>
        {footer && (
          <div className="px-5 py-3 border-t border-slate-200/70 dark:border-slate-700/60 flex justify-end gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------ Empty state ------------ */
export function EmptyState({
  title,
  message,
  icon,
  action,
}: {
  title: string;
  message?: string;
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-6">
      <div className="h-12 w-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-3">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
        {title}
      </h3>
      {message && (
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
          {message}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
