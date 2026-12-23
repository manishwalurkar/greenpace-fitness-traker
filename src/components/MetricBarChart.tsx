/**
 * Reusable responsive SVG bar chart for Weekly Volume (kg/lb lifted)
 * and daily Protein intake (grams vs target).
 */

import { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { EmptyState } from './EmptyState';

export interface MetricBarPoint {
  key: string;
  label: string;
  fullLabel: string;
  value: number;
}

interface MetricBarChartProps {
  data: MetricBarPoint[];
  unitLabel: string;
  goalValue?: number | null;
  goalNote?: string;
  emptyTitle: string;
  emptyDescription: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
}

export function MetricBarChart({
  data,
  unitLabel,
  goalValue,
  goalNote,
  emptyTitle,
  emptyDescription,
  emptyActionLabel,
  onEmptyAction,
}: MetricBarChartProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const total = data.reduce((acc, d) => acc + d.value, 0);

  if (total === 0) {
    return (
      <EmptyState
        icon={<BarChart3 className="h-5 w-5" />}
        title={emptyTitle}
        description={emptyDescription}
        actionLabel={emptyActionLabel}
        onAction={onEmptyAction}
      />
    );
  }

  const maxData = Math.max(...data.map((d) => d.value), goalValue ?? 0, 10);
  const yMax = Math.ceil(maxData * 1.15);

  const width = 560;
  const height = 220;
  const margin = { top: 20, right: 16, bottom: 32, left: 48 };
  const plotW = width - margin.left - margin.right;
  const plotH = height - margin.top - margin.bottom;

  const slotW = plotW / Math.max(1, data.length);
  const barW = Math.min(34, slotW * 0.62);
  const goalY =
    goalValue && goalValue > 0
      ? margin.top + plotH - (Math.min(goalValue, yMax) / yMax) * plotH
      : null;

  const activeBar =
    selectedIdx !== null
      ? data[selectedIdx]
      : data.reduce((best, cur) => (cur.value >= best.value ? cur : best), data[0]);

  const formatTick = (v: number) =>
    v >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${Math.round(v)}`;

  const yTicks = [0, Math.round(yMax / 2), yMax];

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <span className="font-display text-2xl font-bold text-neutral-900 tabular-nums dark:text-neutral-100">
            {Math.round(total).toLocaleString()} {unitLabel}
          </span>
          <span className="text-sm text-neutral-500 dark:text-neutral-400">total</span>
        </div>
        {activeBar && (
          <span className="text-sm text-neutral-600 tabular-nums dark:text-neutral-400">
            {activeBar.fullLabel}:{' '}
            <strong className="font-semibold text-neutral-900 dark:text-neutral-100">
              {Math.round(activeBar.value).toLocaleString()} {unitLabel}
            </strong>
          </span>
        )}
      </div>

      <div className="w-full overflow-x-auto no-scrollbar">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full min-w-[280px] select-none"
          role="img"
          aria-label={`Bar chart in ${unitLabel}`}
        >
          {yTicks.map((tick) => {
            const y = margin.top + plotH - (tick / yMax) * plotH;
            return (
              <g key={tick}>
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
                  {formatTick(tick)}
                </text>
              </g>
            );
          })}

          {goalY !== null && (
            <line
              x1={margin.left}
              y1={goalY}
              x2={width - margin.right}
              y2={goalY}
              strokeDasharray="4 4"
              strokeWidth="1.25"
              className="stroke-green-700/55 dark:stroke-green-400/55"
            />
          )}

          {data.map((d, i) => {
            const x = margin.left + i * slotW + (slotW - barW) / 2;
            const barH = Math.max(0, (d.value / yMax) * plotH);
            const y = margin.top + plotH - barH;
            const isSelected = selectedIdx === i;
            const isHit = goalValue ? d.value >= goalValue : false;

            return (
              <g
                key={d.key}
                className="cursor-pointer"
                onMouseEnter={() => setSelectedIdx(i)}
                onClick={() => setSelectedIdx(i)}
              >
                <rect
                  x={margin.left + i * slotW}
                  y={margin.top}
                  width={slotW}
                  height={plotH + 22}
                  fill="transparent"
                />
                <rect
                  x={x}
                  y={d.value > 0 ? y : margin.top + plotH - 3}
                  width={barW}
                  height={d.value > 0 ? barH : 3}
                  rx={Math.min(6, barW / 2)}
                  className={
                    d.value === 0
                      ? 'fill-neutral-200 dark:fill-neutral-800'
                      : isSelected || isHit
                        ? 'fill-green-600 dark:fill-green-500'
                        : 'fill-green-500/75 dark:fill-green-500/70'
                  }
                />
                {d.label && (
                  <text
                    x={margin.left + i * slotW + slotW / 2}
                    y={height - 10}
                    textAnchor="middle"
                    className={`text-[11px] ${
                      isSelected
                        ? 'fill-neutral-900 font-semibold dark:fill-neutral-100'
                        : 'fill-neutral-500 dark:fill-neutral-400'
                    }`}
                  >
                    {d.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {goalNote && (
        <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{goalNote}</p>
      )}
    </div>
  );
}
