/**
 * Screen 1 — Home Dashboard
 * Displays:
 *  - Today's workout (chosen by weekday) or Sunday rest card
 *  - 5 interactive progress rings: Steps, Water, Calories, Protein, Workout Minutes
 *  - Current workout streak (Sunday rest does not break it)
 *  - Safety consultation notice if restricted
 *  - Daily training/recovery tip
 */

import {
  Bed,
  Check,
  ChevronRight,
  Droplet,
  Flame,
  Footprints,
  Lightbulb,
  Play,
  Scale,
  ShieldAlert,
  Timer,
  Utensils,
} from 'lucide-react';
import { ProgressRing } from '../components/ProgressRing';
import type {
  DailyLog,
  LogMetricType,
  UnitSystem,
  UserProfile,
  WorkoutDay,
} from '../types/fitness';
import {
  formatReadableDate,
  getCurrentWeekKeys,
  getDailyTipIndex,
  isSundayDateKey,
  toLocalDateKey,
  WEEKDAY_SHORT,
} from '../utils/dates';
import { getProfileSafety, TRAINING_TIPS } from '../utils/safety';
import { formatWater, formatWeight, mlToDisplay, waterUnitLabel } from '../utils/units';

interface HomeScreenProps {
  profile: UserProfile;
  todayLog: DailyLog;
  todayWorkout: WorkoutDay | null;
  completedDates: Set<string>;
  streak: number;
  latestWeightKg: number | null;
  units: UnitSystem;
  onOpenLog: (metric: LogMetricType) => void;
  onStartWorkout: (dayIndex: number) => void;
  onOpenWeek: () => void;
  onOpenDiet: () => void;
}

export function HomeScreen({
  profile,
  todayLog,
  todayWorkout,
  completedDates,
  streak,
  latestWeightKg,
  units,
  onOpenLog,
  onStartWorkout,
  onOpenWeek,
  onOpenDiet,
}: HomeScreenProps) {
  const todayKey = toLocalDateKey();
  const weekKeys = getCurrentWeekKeys();
  const completedToday = todayLog.workoutsCompleted > 0;
  const safety = getProfileSafety(profile);
  const dailyTip = TRAINING_TIPS[getDailyTipIndex(TRAINING_TIPS.length, todayKey)];

  const greeting = (() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  })();

  const stepsGoal = Math.max(1, profile.goals.steps);
  const waterGoal = Math.max(1, profile.goals.waterMl);
  const calGoal = Math.max(1, profile.goals.caloriesBurned);
  const minGoal = Math.max(1, profile.goals.workoutMinutes);
  const proteinGoal = profile.goals.proteinGrams;

  const waterDisplay =
    units === 'imperial'
      ? `${mlToDisplay(todayLog.waterMl, units)}`
      : todayLog.waterMl >= 1000
        ? `${(todayLog.waterMl / 1000).toFixed(1)}L`
        : `${todayLog.waterMl}`;

  const waterGoalText =
    units === 'imperial'
      ? `${mlToDisplay(waterGoal, units)} ${waterUnitLabel(units)}`
      : formatWater(waterGoal, units);

  return (
    <div className="space-y-6">
      {/* Header & Streak */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-neutral-500 dark:text-neutral-400">
            {formatReadableDate(todayKey)}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl dark:text-neutral-100">
            {greeting}, {profile.name}
          </h1>
        </div>

        <div className="flex items-center gap-2.5 rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-2.5 dark:border-neutral-800 dark:bg-[#131c1a]">
          <Flame className="h-5 w-5 text-green-600 dark:text-green-400" />
          <div className="leading-tight">
            <p className="font-display text-base font-bold text-neutral-900 tabular-nums dark:text-neutral-100">
              {streak} {streak === 1 ? 'day' : 'days'}
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Streak · Sun rest safe
            </p>
          </div>
        </div>
      </div>

      {/* Safety Notice when restricted (under 18, pregnant, kidney, diabetes, heart) */}
      {safety.restricted && (
        <div className="flex items-start gap-3 rounded-2xl border border-neutral-300 bg-neutral-50 p-4 dark:border-neutral-700 dark:bg-[#131c1a]">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-neutral-800 dark:text-neutral-200" />
          <div>
            <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              {safety.headline}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
              {safety.guidance}
            </p>
          </div>
        </div>
      )}

      {/* Weekly 7-day strip */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {weekKeys.map((key, idx) => {
          const isToday = key === todayKey;
          const isDone = completedDates.has(key);
          const isRest = isSundayDateKey(key);
          const dayNum = Number(key.split('-')[2]);
          return (
            <button
              key={key}
              type="button"
              onClick={onOpenWeek}
              className={`flex flex-col items-center justify-center rounded-2xl border py-2.5 transition-colors ${
                isToday
                  ? 'border-green-600 bg-green-50/70 dark:border-green-500 dark:bg-green-950/30'
                  : 'border-neutral-200 bg-white hover:border-neutral-300 dark:border-neutral-800 dark:bg-[#131c1a]'
              }`}
            >
              <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                {WEEKDAY_SHORT[idx]}
              </span>
              <span
                className={`mt-1 flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                  isDone
                    ? 'bg-green-600 text-white dark:bg-green-500'
                    : isRest
                      ? 'bg-neutral-100 text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400'
                      : isToday
                        ? 'text-green-800 dark:text-green-300'
                        : 'text-neutral-800 dark:text-neutral-200'
                }`}
              >
                {isDone ? (
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                ) : isRest ? (
                  <Bed className="h-3.5 w-3.5" />
                ) : (
                  dayNum
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* Today's 5 Progress Rings */}
      <section aria-labelledby="daily-goals-heading">
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h2
            id="daily-goals-heading"
            className="text-lg font-bold text-neutral-900 dark:text-neutral-100"
          >
            Today’s goals
          </h2>
          <span className="text-xs text-neutral-500 dark:text-neutral-400">
            Tap any ring to log
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <ProgressRing
            label="Steps"
            valueText={todayLog.steps.toLocaleString()}
            goalText={stepsGoal.toLocaleString()}
            progress={todayLog.steps / stepsGoal}
            icon={<Footprints className="h-4 w-4" />}
            onPress={() => onOpenLog('steps')}
            size={104}
          />
          <ProgressRing
            label="Water"
            valueText={waterDisplay}
            goalText={waterGoalText}
            progress={todayLog.waterMl / waterGoal}
            icon={<Droplet className="h-4 w-4" />}
            onPress={() => onOpenLog('water')}
            size={104}
          />
          <ProgressRing
            label="Calories"
            valueText={`${todayLog.caloriesBurned}`}
            goalText={`${calGoal} kcal`}
            progress={todayLog.caloriesBurned / calGoal}
            icon={<Flame className="h-4 w-4" />}
            onPress={() => onOpenLog('calories')}
            size={104}
          />
          <ProgressRing
            label="Protein"
            valueText={`${Math.round(todayLog.proteinGrams)}g`}
            goalText={proteinGoal ? `${proteinGoal}g` : 'Doctor set'}
            progress={proteinGoal ? todayLog.proteinGrams / Math.max(1, proteinGoal) : 0}
            icon={<Utensils className="h-4 w-4" />}
            onPress={() => (proteinGoal ? onOpenLog('protein') : onOpenDiet())}
            size={104}
          />
          <ProgressRing
            label="Minutes"
            valueText={`${todayLog.workoutMinutes}`}
            goalText={`${minGoal} min`}
            progress={todayLog.workoutMinutes / minGoal}
            icon={<Timer className="h-4 w-4" />}
            onPress={onOpenWeek}
            size={104}
          />
        </div>
      </section>

      {/* Today's Workout + Quick Actions */}
      <div className="grid gap-4 lg:grid-cols-3 lg:items-stretch">
        <section
          aria-labelledby="today-workout-heading"
          className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-neutral-50/70 p-6 lg:col-span-2 dark:border-neutral-800 dark:bg-[#131c1a]"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-neutral-500 dark:text-neutral-400">
              <span>Today’s workout</span>
              {todayWorkout && !todayWorkout.isRestDay && (
                <span className="tabular-nums">
                  {todayWorkout.dayName} · {todayWorkout.exercises.length} exercises · ~{todayWorkout.estimatedMinutes} min
                </span>
              )}
            </div>

            {todayWorkout && !todayWorkout.isRestDay ? (
              <>
                <h2
                  id="today-workout-heading"
                  className="mt-2 text-xl font-bold text-neutral-900 sm:text-2xl dark:text-neutral-100"
                >
                  {todayWorkout.title}
                </h2>
                <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
                  {todayWorkout.focus} · Warm-up, main sets & cool-down (~{todayWorkout.estimatedCalories} kcal)
                </p>
              </>
            ) : (
              <>
                <h2
                  id="today-workout-heading"
                  className="mt-2 text-xl font-bold text-neutral-900 sm:text-2xl dark:text-neutral-100"
                >
                  Sunday rest & recovery
                </h2>
                <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
                  Rest helps muscles grow stronger and keeps your streak intact. Enjoy light stretching and 7–9 hours of sleep.
                </p>
              </>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {todayWorkout && !todayWorkout.isRestDay ? (
              <button
                type="button"
                onClick={() => onStartWorkout(todayWorkout.dayIndex)}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-green-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-green-700 dark:hover:bg-green-500"
              >
                {completedToday ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Train again</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" />
                    <span>Start workout</span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenWeek}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-green-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-green-700 dark:hover:bg-green-500"
              >
                <Bed className="h-4 w-4" />
                <span>View recovery tips</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenWeek}
              className="flex min-h-[48px] items-center justify-center gap-1 rounded-xl border border-neutral-200 bg-white px-4 text-sm font-semibold text-neutral-800 transition-colors hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              <span>Full week</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </section>

        {/* Quick log weight card */}
        <section className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-[#131c1a]">
          <div>
            <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              Body weight
            </p>
            <p className="mt-2 font-display text-2xl font-bold text-neutral-900 tabular-nums dark:text-neutral-100">
              {latestWeightKg ? formatWeight(latestWeightKg, units) : 'Not logged'}
            </p>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              Updated automatically in Progress charts.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenLog('weight')}
            className="mt-5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-4 text-sm font-semibold text-neutral-900 transition-colors hover:border-green-500 hover:bg-green-50/50 dark:border-neutral-700 dark:bg-neutral-800/70 dark:text-neutral-100 dark:hover:border-green-500"
          >
            <Scale className="h-4 w-4 text-green-600 dark:text-green-400" />
            <span>Log weight</span>
          </button>
        </section>
      </div>

      {/* Daily Tip */}
      <section className="flex items-start gap-3.5 rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-[#131c1a]">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-400">
          <Lightbulb className="h-5 w-5" />
        </div>
        <div>
          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            Daily tip
          </p>
          <h3 className="mt-0.5 text-base font-bold text-neutral-900 dark:text-neutral-100">
            {dailyTip.title}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
            {dailyTip.detail}
          </p>
        </div>
      </section>

      <p className="text-center text-xs text-neutral-500 dark:text-neutral-400">
        General fitness guidance, not medical advice. Stop immediately if you feel sharp pain, chest pain, or dizziness.
      </p>
    </div>
  );
}
