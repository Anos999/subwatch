import { CalendarClock, CheckCircle2 } from 'lucide-react';
import { CATEGORY_COLORS, formatINR, formatShortDate } from '../utils/format.js';

function getStatusMeta(item) {
  if (item.isOverdue) {
    return {
      label: `Overdue ${Math.abs(item.daysUntilRenewal)}d`,
      dot: 'bg-rose-500 ring-rose-500/30 shadow-[0_0_12px_rgba(244,63,94,0.65)]',
      badge: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300',
    };
  }
  if (item.isDueSoon) {
    return {
      label: item.daysUntilRenewal === 0 ? 'Due today' : `In ${item.daysUntilRenewal}d`,
      dot: 'bg-amber-400 ring-amber-400/30 shadow-[0_0_12px_rgba(251,191,36,0.65)]',
      badge: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
    };
  }
  return {
    label: `In ${item.daysUntilRenewal}d`,
    dot: 'bg-emerald-400 ring-emerald-400/25 shadow-[0_0_10px_rgba(52,211,153,0.45)]',
    badge: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  };
}

/**
 * RenewalTimeline is intentionally modular via the `layout` prop so future layouts
 * (e.g. "horizontal") can be added in one place without touching parent Dashboard code.
 */
export function RenewalTimeline({
  items = [],
  alertWindowDays = 7,
  onMarkRenewed,
  renewingId = null,
  layout = 'vertical',
}) {
  if (!items.length) {
    return (
      <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300/80 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
        <CalendarClock className="mb-2 h-6 w-6 opacity-60" />
        No active renewals scheduled.
      </div>
    );
  }

  return (
    <div data-layout={layout} className="relative pl-7">
      {/* Glowing 3D vertical spine */}
      <div
        className="absolute bottom-2 left-[10px] top-2 w-[3px] rounded-full bg-gradient-to-b from-indigo-500/60 via-sky-400/40 to-emerald-400/30"
        aria-hidden="true"
      />
      <ol className="space-y-3.5">
        {items.map((item) => {
          const meta = getStatusMeta(item);
          const color = CATEGORY_COLORS[item.category] || CATEGORY_COLORS.Other;
          return (
            <li key={item.id} className="relative">
              <span
                className={`absolute -left-7 top-4 h-3.5 w-3.5 rounded-full ring-4 ${meta.dot}`}
                aria-hidden="true"
              />
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/70 bg-white/80 p-3.5 shadow-[0_10px_24px_-14px_rgba(15,23,42,0.22)] backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_30px_-14px_rgba(99,102,241,0.28)] dark:border-slate-700/60 dark:bg-slate-900/75 dark:shadow-[0_14px_28px_-14px_rgba(0,0,0,0.65)]">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {item.name}
                    </span>
                    <span
                      className="rounded-full px-2 py-0.5 text-[11px] font-semibold text-white shadow-sm"
                      style={{
                        backgroundColor: color,
                        boxShadow: `0 4px 12px -4px ${color}aa`,
                      }}
                    >
                      {item.category}
                    </span>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${meta.badge}`}>
                      {meta.label}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {formatShortDate(item.nextRenewalDate)} · {item.billingCycle} ·{' '}
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {formatINR(item.amount)}
                    </span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onMarkRenewed(item.id)}
                  disabled={renewingId === item.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200/80 bg-gradient-to-b from-emerald-50 to-emerald-100/80 px-3 py-1.5 text-xs font-semibold text-emerald-700 shadow-sm transition hover:brightness-95 disabled:opacity-60 dark:border-emerald-500/30 dark:from-emerald-500/20 dark:to-emerald-500/10 dark:text-emerald-200"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {renewingId === item.id ? 'Updating…' : 'Mark Renewed'}
                </button>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
        Highlighting renewals due within your {alertWindowDays}-day alert window.
      </p>
    </div>
  );
}
