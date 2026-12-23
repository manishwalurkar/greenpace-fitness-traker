/**
 * Accessible circular SVG progress ring with smooth stroke-dashoffset transition.
 * Serves as both a visual KPI readout and a large tap target for quick logging.
 */

import type { ReactNode } from 'react';
import { Plus } from 'lucide-react';

interface ProgressRingProps {
  label: string;
  valueText: string;
  goalText: string;
  progress: number; // 0 to 1+
  icon: ReactNode;
  onPress: () => void;
  size?: number;
  strokeWidth?: number;
}

export function ProgressRing({
  label,
  valueText,
  goalText,
  progress,
  icon,
  onPress,
  size = 112,
  strokeWidth = 9,
}: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(1, progress));
  const pct = Math.round(Math.max(0, progress) * 100);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped);
  const isComplete = pct >= 100;

  return (
    <button
      type="button"
      onClick={onPress}
      aria-label={`${label}: ${valueText} of ${goalText}. Tap to log`}
      className="group flex flex-col items-center rounded-2xl border border-neutral-200 bg-neutral-50/70 p-4 text-center transition-colors duration-150 hover:border-green-500/50 hover:bg-green-50/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 active:scale-[0.99] dark:border-neutral-800 dark:bg-neutral-900/70 dark:hover:border-green-500/40 dark:hover:bg-green-950/20"
    >
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          aria-hidden="true"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            className="stroke-neutral-200 dark:stroke-neutral-800"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="stroke-green-600 transition-[stroke-dashoffset] duration-500 ease-out dark:stroke-green-500"
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 px-2">
          <span className="text-green-700 dark:text-green-400">{icon}</span>
          <span className="font-display text-lg font-bold leading-none text-neutral-900 tabular-nums dark:text-neutral-100">
            {valueText}
          </span>
        </div>
      </div>

      <div className="mt-3 w-full">
        <div className="flex items-center justify-center gap-1 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
          <span>{label}</span>
          <Plus className="h-3.5 w-3.5 text-neutral-400 transition-colors group-hover:text-green-600 dark:group-hover:text-green-400" />
        </div>
        <p className="mt-0.5 text-xs text-neutral-500 tabular-nums dark:text-neutral-400">
          {goalText} · {isComplete ? 'Goal met' : `${pct}%`}
        </p>
      </div>
    </button>
  );
}
