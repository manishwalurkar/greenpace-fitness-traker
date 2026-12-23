/**
 * Lightweight, responsive SVG line chart for tracking body weight trend.
 * Supports hover/tap inspection, metric/imperial conversion, and dark mode.
 */

import { useState } from 'react';
import { ChartLine } from 'lucide-react';
import type { UnitSystem, WeightEntry } from '../types/fitness';
import { formatShortDate } from '../utils/dates';
import { kgToDisplay, weightUnitLabel } from '../utils/units';
import { EmptyState } from './EmptyState';

interface WeightLineChartProps {
  entries: WeightEntry[];
  units: UnitSystem;
  onLogWeight: () => void;
}

export function WeightLineChart({ entries, units, onLogWeight }: WeightLineChartProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  if (entries.length === 0) {
    return (
      <EmptyState
        icon={<ChartLine className="h-5 w-5" />}
        title="No weight entries yet"
        description="Log your first weigh-in to see your trend line take shape over time."
        actionLabel="Log weight"
        onAction={onLogWeight}
      />
    );
  }

  const unitLabel = weightUnitLabel(units);
  const values = entries.map((e) => kgToDisplay(e.weightKg, units));
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const padding = Math.max(0.8, (rawMax - rawMin) * 0.25);
  const yMin = rawMin - padding;
  const yMax = rawMax + padding;
  const ySpan = Math.max(0.5, yMax - yMin);

  const width = 560;
  const height = 220;
  const margin = { top: 20, right: 20, bottom: 32, left: 48 };
  const plotW = width - margin.left - margin.right;
  const plotH = height - margin.top - margin.bottom;

  const points = entries.map((e, i) => {
    const x =
      entries.length === 1
        ? margin.left + plotW / 2
        : margin.left + (i / (entries.length - 1)) * plotW;
    const val = values[i];
    const y = margin.top + plotH - ((val - yMin) / ySpan) * plotH;
    return { x, y, val, date: e.date };
  });

  // Smooth quadratic polyline path
  const linePath = points
    .map((p, i) => (i === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`))
    .join(' ');

  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x} ${margin.top + plotH} L ${points[0].x} ${margin.top + plotH} Z`
      : '';

  const yTicks = [yMin, yMin + ySpan / 2, yMax];
  const activePoint = selectedIdx !== null ? points[selectedIdx] : points[points.length - 1];
  const firstDate = formatShortDate(entries[0].date);
  const lastDate = formatShortDate(entries[entries.length - 1].date);

  return (
    <div>
      {activePoint && (
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="font-display text-2xl font-bold text-neutral-900 tabular-nums dark:text-neutral-100">
              {activePoint.val.toFixed(1)} {unitLabel}
            </span>
            <span className="text-sm text-neutral-500 dark:text-neutral-400">
              {formatShortDate(activePoint.date)}
            </span>
          </div>
          {entries.length >= 2 && (
            <span className="text-sm font-medium text-neutral-600 tabular-nums dark:text-neutral-400">
              {(() => {
                const diff = values[values.length - 1] - values[0];
                const sign = diff > 0 ? '+' : '';
                return `${sign}${diff.toFixed(1)} ${unitLabel} in range`;
              })()}
            </span>
          )}
        </div>
      )}

      <div className="w-full overflow-x-auto no-scrollbar">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full min-w-[280px] select-none"
          role="img"
          aria-label="Weight progress line chart"
        >
          <defs>
            <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#16a34a" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#16a34a" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal hairline gridlines & Y ticks */}
          {yTicks.map((tick, idx) => {
            const y = margin.top + plotH - ((tick - yMin) / ySpan) * plotH;
            return (
              <g key={idx}>
                <line
                  x1={margin.left}
                  y1={y}
                  x2={width - margin.right}
                  y2={y}
                  strokeWidth="1"
                  className="stroke-neutral-200 dark:stroke-neutral-800"
                />
                <text
                  x={margin.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-neutral-500 text-[11px] tabular-nums dark:fill-neutral-400"
                >
                  {tick.toFixed(1)}
                </text>
              </g>
            );
          })}

          {areaPath && <path d={areaPath} fill="url(#weightAreaGrad)" />}

          {points.length > 1 && (
            <path
              d={linePath}
              fill="none"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="stroke-green-600 dark:stroke-green-500"
            />
          )}

          {/* Interactive data points */}
          {points.map((p, idx) => {
            const isSelected = activePoint?.date === p.date;
            return (
              <g
                key={p.date}
                className="cursor-pointer"
                onMouseEnter={() => setSelectedIdx(idx)}
                onClick={() => setSelectedIdx(idx)}
              >
                <circle cx={p.x} cy={p.y} r="14" fill="transparent" />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isSelected ? 5.5 : 3.5}
                  className={
                    isSelected
                      ? 'fill-green-600 stroke-white stroke-2 dark:fill-green-400 dark:stroke-[#131c1a]'
                      : 'fill-white stroke-green-600 stroke-2 dark:fill-[#131c1a] dark:stroke-green-500'
                  }
                />
              </g>
            );
          })}

          {/* X-axis start and end labels */}
          <text
            x={margin.left}
            y={height - 8}
            textAnchor="start"
            className="fill-neutral-500 text-[11px] dark:fill-neutral-400"
          >
            {firstDate}
          </text>
          {entries.length > 1 && (
            <text
              x={width - margin.right}
              y={height - 8}
              textAnchor="end"
              className="fill-neutral-500 text-[11px] dark:fill-neutral-400"
            >
              {lastDate}
            </text>
          )}
        </svg>
      </div>
    </div>
  );
}
