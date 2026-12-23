/**
 * Screen 5 — Progress & Charts
 * Displays:
 *  1. Body weight line chart
 *  2. Weekly volume bar chart (total kg or lb lifted)
 *  3. Protein intake bar chart (grams per day vs target)
 *  4. Monthly attendance calendar (completed workout days & Sunday rest)
 */

import { useMemo, useState } from 'react';
import { Bed, ChevronLeft, ChevronRight, Scale } from 'lucide-react';
import { MetricBarChart, type MetricBarPoint } from '../components/MetricBarChart';
import { WeightLineChart } from '../components/WeightLineChart';
import type {
  DailyLog,
  ProgressRange,
  UnitSystem,
  UserProfile,
  WeightEntry,
  WorkoutSessionLog,
} from '../types/fitness';
import {
  addDays,
  formatReadableDate,
  formatShortDate,
  getMonthCalendarCells,
  isSundayDateKey,
  toLocalDateKey,
  WEEKDAY_SHORT,
} from '../utils/dates';
import { formatWater, kgToDisplay, weightUnitLabel } from '../utils/units';

interface ProgressScreenProps {
  profile: UserProfile;
  dailyLogs: Record<string, DailyLog>;
  weightEntries: WeightEntry[];
  sessionLogs: WorkoutSessionLog[];
  completedDates: Set<string>;
  units: UnitSystem;
  onLogWeight: () => void;
  onOpenWeek: () => void;
  onOpenDiet: () => void;
}

export function ProgressScreen({
  profile,
  dailyLogs,
  weightEntries,
  sessionLogs,
  completedDates,
  units,
  onLogWeight,
  onOpenWeek,
  onOpenDiet,
}: ProgressScreenProps) {
  const todayKey = toLocalDateKey();
  const [range, setRange] = useState<ProgressRange>('weekly');
  const [calendarOffset, setCalendarOffset] = useState(0);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);

  const rangeStartKey = useMemo(
    () => addDays(todayKey, range === 'weekly' ? -6 : -29),
    [todayKey, range]
  );

  const filteredWeights = useMemo(
    () =>
      weightEntries
        .filter((e) => e.date >= rangeStartKey && e.date <= todayKey)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [weightEntries, rangeStartKey, todayKey]
  );

  const volumeData: MetricBarPoint[] = useMemo(() => {
    const unitFn = (kg: number) => Math.round(kgToDisplay(kg, units));
    if (range === 'weekly') {
      return Array.from({ length: 7 }, (_, i) => {
        const key = addDays(todayKey, -(6 - i));
        const d = new Date(`${key}T12:00:00`);
        return {
          key,
          label: d.toLocaleDateString(undefined, { weekday: 'short' }),
          fullLabel: formatReadableDate(key),
          value: unitFn(dailyLogs[key]?.volumeKg ?? 0),
        };
      });
    }

    const points: MetricBarPoint[] = [];
    for (let b = 0; b < 10; b += 1) {
      const endOffset = (9 - b) * 3;
      const startKey = addDays(todayKey, -(endOffset + 2));
      const endKey = addDays(todayKey, -endOffset);
      let volKg = 0;
      for (let d = 0; d < 3; d += 1) {
        volKg += dailyLogs[addDays(startKey, d)]?.volumeKg ?? 0;
      }
      points.push({
        key: `${startKey}_${endKey}`,
        label: b % 2 === 0 ? formatShortDate(startKey) : '',
        fullLabel: `${formatShortDate(startKey)} – ${formatShortDate(endKey)}`,
        value: unitFn(volKg),
      });
    }
    return points;
  }, [range, todayKey, dailyLogs, units]);

  const proteinData: MetricBarPoint[] = useMemo(() => {
    if (range === 'weekly') {
      return Array.from({ length: 7 }, (_, i) => {
        const key = addDays(todayKey, -(6 - i));
        const d = new Date(`${key}T12:00:00`);
        return {
          key,
          label: d.toLocaleDateString(undefined, { weekday: 'short' }),
          fullLabel: formatReadableDate(key),
          value: Math.round(dailyLogs[key]?.proteinGrams ?? 0),
        };
      });
    }

    const points: MetricBarPoint[] = [];
    for (let b = 0; b < 10; b += 1) {
      const endOffset = (9 - b) * 3;
      const startKey = addDays(todayKey, -(endOffset + 2));
      const endKey = addDays(todayKey, -endOffset);
      let totalG = 0;
      for (let d = 0; d < 3; d += 1) {
        totalG += dailyLogs[addDays(startKey, d)]?.proteinGrams ?? 0;
      }
      points.push({
        key: `${startKey}_${endKey}`,
        label: b % 2 === 0 ? formatShortDate(startKey) : '',
        fullLabel: `${formatShortDate(startKey)} – ${formatShortDate(endKey)}`,
        value: Math.round(totalG / 3),
      });
    }
    return points;
  }, [range, todayKey, dailyLogs]);

  const calendarDate = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth() + calendarOffset, 1);
  }, [calendarOffset]);

  const calendarTitle = calendarDate.toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  const calendarCells = useMemo(
    () => getMonthCalendarCells(calendarDate.getFullYear(), calendarDate.getMonth()),
    [calendarDate]
  );

  const selectedDayLog = dailyLogs[selectedDateKey];
  const selectedDaySessions = sessionLogs.filter((s) => s.date === selectedDateKey);
  const monthlyCompletedCount = calendarCells.filter(
    (cell) => cell && completedDates.has(cell)
  ).length;

  return (
    <div className="space-y-6">
      {/* Header & Range Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl dark:text-neutral-100">
            Progress
          </h1>
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
            Body weight, lifting volume, protein consistency, and attendance.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Time range filter"
          className="grid grid-cols-2 rounded-xl bg-neutral-100 p-1 dark:bg-neutral-800"
        >
          <button
            type="button"
            role="tab"
            aria-selected={range === 'weekly'}
            onClick={() => setRange('weekly')}
            className={`min-h-[40px] rounded-lg px-4 text-sm font-semibold transition-colors ${
              range === 'weekly'
                ? 'bg-white text-neutral-900 shadow-xs dark:bg-neutral-900 dark:text-neutral-100'
                : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400'
            }`}
          >
            Weekly
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={range === 'monthly'}
            onClick={() => setRange('monthly')}
            className={`min-h-[40px] rounded-lg px-4 text-sm font-semibold transition-colors ${
              range === 'monthly'
                ? 'bg-white text-neutral-900 shadow-xs dark:bg-neutral-900 dark:text-neutral-100'
                : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400'
            }`}
          >
            Monthly
          </button>
        </div>
      </div>

      {/* Weight Line Chart & Weekly Volume Bar Chart */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-[#131c1a]">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                Body weight
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {range === 'weekly' ? 'Past 7 days' : 'Past 30 days'}
              </p>
            </div>
            <button
              type="button"
              onClick={onLogWeight}
              className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-neutral-200 bg-neutral-50 px-3 text-xs font-semibold text-neutral-800 transition-colors hover:border-green-500 hover:bg-green-50 dark:border-neutral-700 dark:bg-neutral-800/70 dark:text-neutral-200"
            >
              <Scale className="h-3.5 w-3.5 text-green-600 dark:text-green-400" />
              <span>Log</span>
            </button>
          </div>
          <WeightLineChart
            entries={filteredWeights}
            units={units}
            onLogWeight={onLogWeight}
          />
        </section>

        <section className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-[#131c1a]">
          <div className="mb-4">
            <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
              {range === 'weekly' ? 'Weekly lifting volume' : '30-day lifting volume'}
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Total weight × reps logged ({weightUnitLabel(units)})
            </p>
          </div>
          <MetricBarChart
            data={volumeData}
            unitLabel={weightUnitLabel(units)}
            emptyTitle="No lifting volume yet"
            emptyDescription="Complete a weighted workout to track your weekly volume progression."
            emptyActionLabel="Open weekly plan"
            onEmptyAction={onOpenWeek}
          />
        </section>
      </div>

      {/* Protein Intake Chart */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-[#131c1a]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
              Protein intake
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {range === 'weekly'
                ? 'Daily grams logged (past 7 days)'
                : '3-day average grams (past 30 days)'}
            </p>
          </div>
          {profile.goals.proteinGrams && (
            <span className="text-xs font-medium text-green-700 tabular-nums dark:text-green-400">
              Target: {profile.goals.proteinGrams} g/day
            </span>
          )}
        </div>
        <MetricBarChart
          data={proteinData}
          unitLabel="g"
          goalValue={profile.goals.proteinGrams}
          goalNote={
            profile.goals.proteinGrams
              ? `Dashed line marks your ${profile.goals.proteinGrams} g daily protein target.`
              : 'Automatic protein targets are disabled under your safety profile.'
          }
          emptyTitle="No protein logged yet"
          emptyDescription="Check off meals on the Diet tab to build your daily protein trend."
          emptyActionLabel="Open diet plan"
          onEmptyAction={onOpenDiet}
        />
      </section>

      {/* Monthly Attendance Calendar */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-[#131c1a]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
              Monthly attendance calendar
            </h2>
            <p className="text-xs text-neutral-500 tabular-nums dark:text-neutral-400">
              {monthlyCompletedCount} workout {monthlyCompletedCount === 1 ? 'day' : 'days'} in{' '}
              {calendarTitle} · Sundays are scheduled rest days
            </p>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => setCalendarOffset((o) => o - 1)}
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-neutral-200 text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[120px] text-center text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              {calendarTitle}
            </span>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => setCalendarOffset((o) => Math.min(0, o + 1))}
              disabled={calendarOffset >= 0}
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-neutral-200 text-neutral-700 hover:bg-neutral-50 disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-7 gap-1.5 text-center">
          {WEEKDAY_SHORT.map((d) => (
            <div key={d} className="pb-1 text-xs font-medium text-neutral-500 dark:text-neutral-400">
              {d.slice(0, 1)}
            </div>
          ))}
          {calendarCells.map((key, idx) => {
            if (!key) return <div key={`blank-${idx}`} />;
            const isCompleted = completedDates.has(key);
            const isRest = isSundayDateKey(key);
            const isToday = key === todayKey;
            const isSelected = key === selectedDateKey;
            const dayNum = Number(key.split('-')[2]);

            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedDateKey(key)}
                className={`flex min-h-[42px] items-center justify-center rounded-xl text-sm font-semibold tabular-nums transition-colors ${
                  isCompleted
                    ? 'bg-green-600 text-white hover:bg-green-700 dark:bg-green-500'
                    : isRest
                      ? 'bg-neutral-100 text-neutral-500 dark:bg-neutral-800/70 dark:text-neutral-400'
                      : isSelected
                        ? 'bg-neutral-200 text-neutral-900 dark:bg-neutral-700 dark:text-neutral-100'
                        : 'text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800'
                } ${isToday && !isCompleted ? 'ring-2 ring-green-600/60' : ''} ${
                  isSelected && isCompleted ? 'ring-2 ring-neutral-900/30 dark:ring-white/40' : ''
                }`}
              >
                {isRest && !isCompleted ? (
                  <span className="flex flex-col items-center leading-none">
                    <span className="text-[11px]">{dayNum}</span>
                    <Bed className="mt-0.5 h-2.5 w-2.5" />
                  </span>
                ) : (
                  dayNum
                )}
              </button>
            );
          })}
        </div>

        {/* Selected day breakdown */}
        <div className="mt-5 border-t border-neutral-200 pt-4 dark:border-neutral-800">
          <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            {formatReadableDate(selectedDateKey)}
            {isSundayDateKey(selectedDateKey) ? ' · Rest day' : ''}
          </p>
          {selectedDayLog || selectedDaySessions.length > 0 ? (
            <div className="mt-2.5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-neutral-600 tabular-nums dark:text-neutral-400">
              <span>
                Steps:{' '}
                <strong className="text-neutral-900 dark:text-neutral-100">
                  {(selectedDayLog?.steps ?? 0).toLocaleString()}
                </strong>
              </span>
              <span>
                Water:{' '}
                <strong className="text-neutral-900 dark:text-neutral-100">
                  {formatWater(selectedDayLog?.waterMl ?? 0, units)}
                </strong>
              </span>
              <span>
                Protein:{' '}
                <strong className="text-neutral-900 dark:text-neutral-100">
                  {Math.round(selectedDayLog?.proteinGrams ?? 0)} g
                </strong>
              </span>
              <span>
                Volume:{' '}
                <strong className="text-neutral-900 dark:text-neutral-100">
                  {Math.round(kgToDisplay(selectedDayLog?.volumeKg ?? 0, units)).toLocaleString()}{' '}
                  {weightUnitLabel(units)}
                </strong>
              </span>
            </div>
          ) : (
            <p className="mt-1.5 text-sm text-neutral-500 dark:text-neutral-400">
              No activity recorded on this day.
            </p>
          )}
          {selectedDaySessions.length > 0 && (
            <div className="mt-2 space-y-1 text-xs text-green-700 dark:text-green-400">
              {selectedDaySessions.map((s) => (
                <p key={s.id}>
                  Completed: {s.title} ({s.durationMinutes} min ·{' '}
                  {Math.round(kgToDisplay(s.totalVolumeKg, units)).toLocaleString()}{' '}
                  {weightUnitLabel(units)} volume)
                </p>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
