import { useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { CATEGORY_COLORS, formatINR } from '../utils/format.js';

const RADIUS = 72;
const STROKE = 28;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const EXTRUSION_LAYERS = 10;

const ITEM_PALETTE = [
  '#6366f1',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#8b5cf6',
  '#14b8a6',
  '#f97316',
];

function darkenHex(hex, factor = 0.6) {
  const clean = hex.replace('#', '');
  const r = Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor));
  const g = Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor));
  const b = Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor));
  return `rgb(${r}, ${g}, ${b})`;
}

export function CategoryDonutChart({
  data = [],
  total = 0,
  timeline = [],
  selectedCategory = null,
  onSelectCategory,
}) {
  const [hovered, setHovered] = useState(null);

  const displayData = useMemo(() => {
    if (!selectedCategory) {
      return {
        mode: 'category',
        centerLabel: 'Monthly Total',
        total,
        items: data.map((item) => ({
          key: item.category,
          label: item.category,
          sublabel: `${item.count}`,
          value: item.monthlyAmount,
          percentage: item.percentage,
          color: CATEGORY_COLORS[item.category] || CATEGORY_COLORS.Other,
        })),
      };
    }

    const subs = timeline.filter((s) => s.category === selectedCategory);
    const catTotal = Number(
      subs.reduce((sum, s) => sum + Number(s.monthlyEquivalent || 0), 0).toFixed(2)
    );

    return {
      mode: 'subscription',
      centerLabel: selectedCategory,
      total: catTotal,
      items: subs
        .sort((a, b) => b.monthlyEquivalent - a.monthlyEquivalent)
        .map((sub, idx) => ({
          key: sub.id,
          label: sub.name,
          sublabel: sub.billingCycle,
          value: sub.monthlyEquivalent,
          percentage:
            catTotal > 0
              ? Number(((sub.monthlyEquivalent / catTotal) * 100).toFixed(1))
              : 0,
          color: ITEM_PALETTE[idx % ITEM_PALETTE.length],
        })),
    };
  }, [data, total, timeline, selectedCategory]);

  if (!displayData.items.length || displayData.total <= 0) {
    return (
      <div className="space-y-3">
        {selectedCategory && (
          <button
            type="button"
            onClick={() => {
              setHovered(null);
              onSelectCategory?.(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white/80 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Categories
          </button>
        )}
        <div className="flex h-60 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300/80 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
          Add an active subscription to see the 3D breakdown.
        </div>
      </div>
    );
  }

  let offset = 0;
  const segments = displayData.items.map((item) => {
    const fraction = item.value / displayData.total;
    const dash = fraction * CIRCUMFERENCE;
    const currentOffset = offset;
    offset += dash;
    return {
      ...item,
      sideColor: darkenHex(item.color, 0.58),
      dash,
      offset: currentOffset,
    };
  });

  const activeSegment = hovered
    ? segments.find((s) => s.key === hovered)
    : null;

  const handleSegmentClick = (seg) => {
    if (displayData.mode === 'category' && onSelectCategory) {
      setHovered(null);
      onSelectCategory(seg.key);
    }
  };

  return (
    <div className="space-y-3">
      {selectedCategory && (
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setHovered(null);
              onSelectCategory?.(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white/80 px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Categories
          </button>
          <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-300">
            Showing {selectedCategory} plans
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-2">
        <div className="sw-donut-stage relative mx-auto flex h-60 w-60 items-center justify-center">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-5 h-10 w-44 rounded-full bg-indigo-950/25 blur-xl dark:bg-black/65"
          />

          <div className="sw-donut-tilt relative h-52 w-52">
            <svg
              viewBox="0 0 210 225"
              className="h-full w-full overflow-visible"
              role="img"
              aria-label={
                selectedCategory
                  ? `3D monthly spend for ${selectedCategory} subscriptions`
                  : '3D monthly subscription spend by category'
              }
            >
              {Array.from({ length: EXTRUSION_LAYERS }).map((_, idx) => {
                const depthY = (EXTRUSION_LAYERS - idx) * 1.9;
                return (
                  <g
                    key={`layer-${idx}`}
                    transform={`translate(105, ${100 + depthY}) rotate(-90)`}
                    opacity={0.92}
                  >
                    {segments.map((seg) => {
                      const isActive = hovered === seg.key;
                      return (
                        <circle
                          key={`${seg.key}-${idx}`}
                          cx="0"
                          cy="0"
                          r={RADIUS}
                          fill="none"
                          stroke={seg.sideColor}
                          strokeWidth={isActive ? STROKE + 5 : STROKE}
                          strokeDasharray={`${Math.max(seg.dash - 1.5, 0)} ${CIRCUMFERENCE}`}
                          strokeDashoffset={-seg.offset}
                          transform={isActive ? 'translate(0, -6)' : undefined}
                          className="transition-all duration-200"
                          opacity={hovered && !isActive ? 0.35 : 1}
                        />
                      );
                    })}
                  </g>
                );
              })}

              <g transform="translate(105, 100) rotate(-90)">
                {segments.map((seg) => {
                  const isActive = hovered === seg.key;
                  return (
                    <circle
                      key={seg.key}
                      cx="0"
                      cy="0"
                      r={RADIUS}
                      fill="none"
                      stroke={seg.color}
                      strokeWidth={isActive ? STROKE + 6 : STROKE}
                      strokeDasharray={`${Math.max(seg.dash - 1.5, 0)} ${CIRCUMFERENCE}`}
                      strokeDashoffset={-seg.offset}
                      transform={isActive ? 'translate(0, -6)' : undefined}
                      className="cursor-pointer transition-all duration-200"
                      opacity={hovered && !isActive ? 0.38 : 1}
                      style={
                        isActive
                          ? { filter: `drop-shadow(0 0 12px ${seg.color})` }
                          : undefined
                      }
                      onMouseEnter={() => setHovered(seg.key)}
                      onMouseLeave={() => setHovered(null)}
                      onClick={() => handleSegmentClick(seg)}
                    />
                  );
                })}

                <circle
                  cx="0"
                  cy="0"
                  r={RADIUS + STROKE / 2 - 2}
                  fill="none"
                  stroke="rgba(255,255,255,0.28)"
                  strokeWidth="1.5"
                  pointerEvents="none"
                />
              </g>
            </svg>

            <div className="pointer-events-none absolute inset-0 flex -translate-y-2 flex-col items-center justify-center px-4 text-center">
              <span className="max-w-[110px] truncate text-[11px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                {activeSegment ? activeSegment.label : displayData.centerLabel}
              </span>
              <span className="mt-0.5 text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
                {formatINR(activeSegment ? activeSegment.value : displayData.total)}
              </span>
              {activeSegment && (
                <span className="mt-0.5 rounded-full bg-slate-900/5 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-white/10 dark:text-slate-200">
                  {activeSegment.percentage}% share
                </span>
              )}
            </div>
          </div>
        </div>

        <ul className="space-y-2">
          {segments.map((seg) => {
            const isActive = hovered === seg.key;
            return (
              <li
                key={seg.key}
                onMouseEnter={() => setHovered(seg.key)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => handleSegmentClick(seg)}
                className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-sm transition-all duration-200 ${
                  isActive
                    ? 'translate-x-1 border-slate-300/80 bg-white/90 shadow-md dark:border-slate-600/70 dark:bg-slate-800/90'
                    : 'border-transparent hover:bg-white/50 dark:hover:bg-slate-800/40'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full shadow-sm"
                    style={{
                      backgroundColor: seg.color,
                      boxShadow: `0 0 10px ${seg.color}88`,
                    }}
                  />
                  <span className="truncate font-semibold text-slate-800 dark:text-slate-100">
                    {seg.label}
                  </span>
                  <span className="shrink-0 text-xs capitalize text-slate-500 dark:text-slate-400">
                    ({seg.sublabel})
                  </span>
                </div>
                <div className="ml-2 shrink-0 text-right">
                  <span className="font-bold text-slate-900 dark:text-white">
                    {formatINR(seg.value)}
                  </span>
                  <span className="ml-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                    {seg.percentage}%
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
