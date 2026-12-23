/**
 * Lightweight, responsive SVG bar chart for daily/weekly workout minutes.
 * Displays a dashed goal reference line and interactive bar inspection.
 */

import { useState } from 'react';
import { Timer } from 'lucide-react';
import { EmptyState } from './EmptyState';

export interface MinutesBarPoint {
  key: string;
  label: string;
  fullLabel: string;
  minutes: number;
}

interface MinutesBarChartProps {
  data: MinutesBarPoint[];
  goalMinutes: number;
  onStartWorkout: () => void;
}

export function MinutesBarChart({
  data,
  goalMinutes,
  onStartWorkout,
}: MinutesBarChartProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const totalMinutes = data.reduce((acc, d) => acc + d.minutes, 0);

  if (totalMinutes === 0) {
    return (
      <EmptyState
        icon={<Timer className="h-5 w-5" />}
        title="No workout minutes yet"
        description="Complete a workout session to start building your weekly activity chart."
        actionLabel="Browse workouts"
        onAction={onStartWorkout}
      />
    );
  }

  const maxData = Math.max(...data.map((d) => d.minutes), goalMinutes, 20);
  const yMax = Math.ceil(maxData / 10) * 10;

  const width = 560;
  const height = 220;
  const margin = { top: 20, right: 16, bottom: 32, left: 42 };
  const plotW = width - margin.left - margin.right;
  const plotH = height - margin.top - margin.bottom;

  const slotW = plotW / Math.max(1, data.length);
  const barW = Math.min(34, slotW * 0.62);
  const goalY = margin.top + plotH - (Math.min(goalMinutes, yMax) / yMax) * plotH;

  const activeBar =
    selectedIdx !== null ? data[selectedIdx] : data.reduce((best, cur) => (cur.minutes >= best.minutes ? cur : best), data[0]);

  const yTicks = [0, Math.round(yMax / 2), yMax];

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <span className="font-display text-2xl font-bold text-neutral-900 tabular-nums dark:text-neutral-100">
            {totalMinutes} min
          </span>
          <span className="text-sm text-neutral-500 dark:text-neutral-400">total</span>
        </div>
        {activeBar && (
          <span className="text-sm text-neutral-600 tabular-nums dark:text-neutral-400">
            {activeBar.fullLabel}:{' '}
            <strong className="font-semibold text-neutral-900 dark:text-neutral-100">
              {activeBar.minutes} min
            </strong>
          </span>
        )}
      </div>

      <div className="w-full overflow-x-auto no-scrollbar">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full min-w-[280px] select-none"
          role="img"
          aria-label="Workout minutes bar chart"
        >
          {/* Horizontal gridlines */}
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
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Dashed daily goal reference line */}
          {goalMinutes > 0 && goalMinutes <= yMax && (
            <line
              x1={margin.left}
              y1={goalY}
              x2={width - margin.right}
              y2={goalY}
              strokeDasharray="4 4"
              strokeWidth="1.25"
              className="stroke-green-700/50 dark:stroke-green-400/50"
            />
          )}

          {/* Bars */}
          {data.map((d, i) => {
            const x = margin.left + i * slotW + (slotW - barW) / 2;
            const barH = Math.max(0, (d.minutes / yMax) * plotH);
            const y = margin.top + plotH - barH;
            const isSelected = selectedIdx === i;
            const isHit = d.minutes >= goalMinutes;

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
                  y={d.minutes > 0 ? y : margin.top + plotH - 3}
                  width={barW}
                  height={d.minutes > 0 ? barH : 3}
                  rx={Math.min(6, barW / 2)}
                  className={
                    d.minutes === 0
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

      <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
        Dashed line marks your {goalMinutes} min target.
      </p>
    </div>
  );
}
