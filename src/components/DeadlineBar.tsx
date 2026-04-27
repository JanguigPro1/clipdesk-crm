import { computeDelay } from "../utils/format";
import { cn } from "../utils/cn";

interface Props {
  startDate: string;
  deadline: string;
  actualDeliveryDate: string | null;
  status: string;
}

/**
 * Visual progress bar from start → deadline.
 * - Green if delivered on time
 * - Red if late or overdue
 * - Yellow if approaching
 * - Blue otherwise
 */
export default function DeadlineBar({
  startDate,
  deadline,
  actualDeliveryDate,
  status,
}: Props) {
  const start = new Date(startDate).getTime();
  const end = new Date(deadline).getTime();
  const now = actualDeliveryDate ? new Date(actualDeliveryDate).getTime() : Date.now();
  const total = Math.max(end - start, 1);
  const elapsed = now - start;
  const pct = Math.max(0, Math.min(100, (elapsed / total) * 100));

  const d = computeDelay(deadline, actualDeliveryDate, status);
  const color =
    d.tone === "red"
      ? "from-red-500 to-red-600"
      : d.tone === "yellow"
      ? "from-amber-400 to-amber-500"
      : d.tone === "green"
      ? "from-emerald-500 to-emerald-600"
      : "from-blue-500 to-blue-600";

  return (
    <div className="w-full">
      <div className="h-1.5 w-full rounded-full bg-slate-200/70 dark:bg-slate-700/40 overflow-hidden">
        <div
          className={cn(
            "h-full rounded-full bg-gradient-to-r transition-all duration-500",
            color
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
