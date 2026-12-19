import { useState } from 'react';
import { CATEGORY_COLORS, formatINR } from '../utils/format.js';

const RADIUS = 72;
const STROKE = 28;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const EXTRUSION_LAYERS = 10;

function darkenHex(hex, factor = 0.62) {
  const clean = hex.replace('#', '');
  const r = Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor));
  const g = Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor));
  const b = Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor));
  return `rgb(${r}, ${g}, ${b})`;
}

export function CategoryDonutChart({ data = [], total = 0 }) {
  const [hovered, setHovered] = useState(null);

  if (!data.length || total <= 0) {
    return (
      <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300/80 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
        Add an active subscription to see the 3D category breakdown.
      </div>
    );
  }

  let offset = 0;
  const segments = data.map((item) => {
    const fraction = item.monthlyAmount / total;
    const dash = fraction * CIRCUMFERENCE;
    const currentOffset = offset;
    offset += dash;
    const color = CATEGORY_COLORS[item.category] || CATEGORY_COLORS.Other;
    return {
      ...item,
      color,
      sideColor: darkenHex(color, 0.58),
      dash,
      offset: currentOffset,
    };
  });

  const activeSegment = hovered
    ? segments.find((s) => s.category === hovered)
    : null;

  return (
    <div className="grid grid-cols-1 items-center gap-6 sm:grid-cols-2">
      <div className="sw-donut-stage relative mx-auto flex h-60 w-60 items-center justify-center">
        {/* Soft 3D ambient floor shadow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-5 h-10 w-44 rounded-full bg-indigo-950/25 blur-xl dark:bg-black/65"
        />

        <div className="sw-donut-tilt relative h-52 w-52">
          <svg
            viewBox="0 0 210 225"
            className="h-full w-full overflow-visible"
            role="img"
            aria-label="3D monthly subscription spend by category"
          >
            {/* Extruded 3D thickness layers */}
            {Array.from({ length: EXTRUSION_LAYERS }).map((_, idx) => {
              const depthY = (EXTRUSION_LAYERS - idx) * 1.9;
              return (
                <g
                  key={`layer-${idx}`}
                  transform={`translate(105, ${100 + depthY}) rotate(-90)`}
                  opacity={0.92}
                >
                  {segments.map((seg) => {
                    const isActive = hovered === seg.category;
                    return (
                      <circle
                        key={`${seg.category}-${idx}`}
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

            {/* Top glossy ring surface */}
            <g transform="translate(105, 100) rotate(-90)">
              {segments.map((seg) => {
                const isActive = hovered === seg.category;
                return (
                  <circle
                    key={seg.category}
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
                    onMouseEnter={() => setHovered(seg.category)}
                    onMouseLeave={() => setHovered(null)}
                  />
                );
              })}

              {/* Specular inner rim highlight */}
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

          {/* Center floating KPI readout */}
          <div className="pointer-events-none absolute inset-0 flex -translate-y-2 flex-col items-center justify-center text-center">
            <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
              {activeSegment ? activeSegment.category : 'Monthly Total'}
            </span>
            <span className="mt-0.5 text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
              {formatINR(activeSegment ? activeSegment.monthlyAmount : total)}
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
          const isActive = hovered === seg.category;
          return (
            <li
              key={seg.category}
              onMouseEnter={() => setHovered(seg.category)}
              onMouseLeave={() => setHovered(null)}
              className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-sm transition-all duration-200 ${
                isActive
                  ? 'translate-x-1 border-slate-300/80 bg-white/90 shadow-md dark:border-slate-600/70 dark:bg-slate-800/90'
                  : 'border-transparent hover:bg-white/50 dark:hover:bg-slate-800/40'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="h-3 w-3 rounded-full shadow-sm"
                  style={{
                    backgroundColor: seg.color,
                    boxShadow: `0 0 10px ${seg.color}88`,
                  }}
                />
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                  {seg.category}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  ({seg.count})
                </span>
              </div>
              <div className="text-right">
                <span className="font-bold text-slate-900 dark:text-white">
                  {formatINR(seg.monthlyAmount)}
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
  );
}
