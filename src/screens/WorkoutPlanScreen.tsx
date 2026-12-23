/**
 * Screen 2 — Week Schedule (Monday to Sunday)
 * Shows Mon–Sun cards with today highlighted and completed days ticked.
 * Includes Warm-up, 5–6 exercises (with Swap and Edit dialogs), Cool-down,
 * and Sunday rest day recovery tips. Opens Workout screen for any gym day.
 */

import { useState } from 'react';
import {
  ArrowLeftRight,
  Bed,
  Check,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Pencil,
  Play,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { getExerciseById, getSwapAlternatives } from '../data/exerciseLibrary';
import {
  LIMITATION_LABELS,
  type Exercise,
  type ExerciseHistoryEntry,
  type PlannedExercise,
  type UnitSystem,
  type UserProfile,
  type WeeklyPlan,
} from '../types/fitness';
import { getCurrentWeekKeys, getMondayDayIndex } from '../utils/dates';
import { formatWeight } from '../utils/units';

interface WorkoutPlanScreenProps {
  profile: UserProfile;
  plan: WeeklyPlan | null;
  completedDates: Set<string>;
  exerciseHistory: Record<string, ExerciseHistoryEntry>;
  units: UnitSystem;
  onStartWorkout: (dayIndex: number) => void;
  onRegeneratePlan: (forceAdjustment?: number) => void;
  onUpdateDayExercise: (dayIndex: number, exerciseIdx: number, updated: PlannedExercise) => void;
}

export function WorkoutPlanScreen({
  profile,
  plan,
  completedDates,
  exerciseHistory,
  units,
  onStartWorkout,
  onRegeneratePlan,
  onUpdateDayExercise,
}: WorkoutPlanScreenProps) {
  const todayIdx = getMondayDayIndex();
  const weekKeys = getCurrentWeekKeys();
  const [selectedDay, setSelectedDay] = useState(todayIdx);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Swap modal state
  const [swapTarget, setSwapTarget] = useState<{ dayIndex: number; exerciseIdx: number; current: PlannedExercise } | null>(null);
  // Edit modal state
  const [editTarget, setEditTarget] = useState<{ dayIndex: number; exerciseIdx: number; current: PlannedExercise } | null>(null);
  const [editSets, setEditSets] = useState('3');
  const [editReps, setEditReps] = useState('10 reps');
  const [editRest, setEditRest] = useState('60');

  if (!plan) {
    return (
      <EmptyState
        icon={<Dumbbell className="h-5 w-5" />}
        title="No weekly schedule yet"
        description="Generate your personalized Monday–Sunday plan tailored to your equipment and injuries."
        actionLabel="Generate plan"
        onAction={() => onRegeneratePlan()}
      />
    );
  }

  const day = plan.days[selectedDay] ?? plan.days[0];
  const activeLimitations = profile.limitations.filter((l) => l !== 'none');

  const openEditModal = (dayIndex: number, exerciseIdx: number, current: PlannedExercise) => {
    setEditTarget({ dayIndex, exerciseIdx, current });
    setEditSets(String(current.sets));
    setEditReps(current.reps);
    setEditRest(String(current.restSec));
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    const parsedSets = Math.max(1, Math.min(8, Math.round(Number(editSets) || editTarget.current.sets)));
    const parsedRest = Math.max(15, Math.min(240, Math.round(Number(editRest) || editTarget.current.restSec)));
    const repsText = editReps.trim() || editTarget.current.reps;
    const numMatch = repsText.match(/\d+/);
    const parsedTargetNum = numMatch ? Number(numMatch[0]) : editTarget.current.targetRepsNumber;

    onUpdateDayExercise(editTarget.dayIndex, editTarget.exerciseIdx, {
      ...editTarget.current,
      sets: parsedSets,
      reps: repsText,
      targetRepsNumber: parsedTargetNum,
      restSec: parsedRest,
      durationSec: editTarget.current.isTimed ? parsedTargetNum : editTarget.current.durationSec,
    });
    setEditTarget(null);
  };

  const handleSelectSwap = (replacement: Exercise) => {
    if (!swapTarget) return;
    onUpdateDayExercise(swapTarget.dayIndex, swapTarget.exerciseIdx, {
      exerciseId: replacement.id,
      sets: swapTarget.current.sets,
      reps: replacement.defaultReps,
      targetRepsNumber: replacement.targetRepsNumber,
      restSec: replacement.defaultRestSec,
      isTimed: replacement.isTimed,
      durationSec: replacement.defaultSeconds,
      safetyNote: activeLimitations.length > 0 ? 'Swapped safely for your profile' : undefined,
    });
    setSwapTarget(null);
  };

  const swapAlternatives = swapTarget
    ? (() => {
        const curEx = getExerciseById(swapTarget.current.exerciseId);
        return getSwapAlternatives(
          swapTarget.current.exerciseId,
          curEx?.splitGroups ?? [],
          profile.equipment,
          profile.limitations
        );
      })()
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl dark:text-neutral-100">
            Weekly schedule
          </h1>
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
            Monday–Saturday gym split · Sunday rest day keeps your streak safe
          </p>
        </div>

        <button
          type="button"
          onClick={() => onRegeneratePlan()}
          className="flex min-h-[44px] items-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-50 dark:border-neutral-700 dark:bg-[#131c1a] dark:text-neutral-200 dark:hover:bg-neutral-800"
        >
          <RefreshCw className="h-4 w-4" />
          <span>Reset defaults</span>
        </button>
      </div>

      {/* Injury filter status */}
      <div className="flex items-start gap-3 rounded-2xl border border-neutral-200 bg-neutral-50/70 p-4 dark:border-neutral-800 dark:bg-[#131c1a]">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-green-600 dark:text-green-400" />
        <div>
          <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            {activeLimitations.length > 0 ? 'Injury-safe filter active' : 'Full exercise pool active'}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
            {activeLimitations.length > 0
              ? `Excluded ${plan.filteredOutCount} conflicting exercises for: ${activeLimitations
                  .map((l) => LIMITATION_LABELS[l].toLowerCase())
                  .join(', ')}. You can swap or edit any move below.`
              : 'Tap Swap or Edit on any exercise below to customize sets, reps, rest, or movements.'}
          </p>
        </div>
      </div>

      {/* Monday to Sunday cards */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-7">
        {plan.days.map((d) => {
          const isSelected = d.dayIndex === selectedDay;
          const isToday = d.dayIndex === todayIdx;
          const isCompleted = completedDates.has(weekKeys[d.dayIndex]);

          return (
            <button
              key={d.dayIndex}
              type="button"
              onClick={() => {
                setSelectedDay(d.dayIndex);
                setExpandedId(null);
              }}
              className={`flex min-h-[78px] flex-col items-start justify-between rounded-2xl border p-3.5 text-left transition-colors ${
                isSelected
                  ? 'border-green-600 bg-green-600 text-white dark:border-green-500'
                  : isToday
                    ? 'border-green-600 bg-green-50/70 text-neutral-900 dark:border-green-500 dark:bg-green-950/30 dark:text-neutral-100'
                    : 'border-neutral-200 bg-white text-neutral-900 hover:border-neutral-300 dark:border-neutral-800 dark:bg-[#131c1a] dark:text-neutral-100'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span
                  className={`text-xs font-semibold ${
                    isSelected
                      ? 'text-green-100'
                      : isToday
                        ? 'text-green-700 dark:text-green-400'
                        : 'text-neutral-500 dark:text-neutral-400'
                  }`}
                >
                  {d.shortName}
                  {isToday ? ' · Today' : ''}
                </span>
                {isCompleted ? (
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full ${
                      isSelected ? 'bg-white text-green-700' : 'bg-green-600 text-white'
                    }`}
                  >
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                ) : d.isRestDay ? (
                  <Bed
                    className={`h-4 w-4 ${isSelected ? 'text-green-100' : 'text-neutral-400'}`}
                  />
                ) : null}
              </div>

              <span className="mt-2 text-xs font-bold leading-snug line-clamp-2">
                {d.title}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Day Full Breakdown */}
      {day.isRestDay ? (
        <section className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-[#131c1a]">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-400">
              <Bed className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
                Sunday · Rest & Recovery
              </h2>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                Give muscles time to rebuild — Sunday never breaks your streak.
              </p>
            </div>
          </div>

          <ul className="mt-5 divide-y divide-neutral-200 dark:divide-neutral-800">
            {(day.recoveryTips ?? []).map((tip, i) => (
              <li key={i} className="flex items-start gap-3 py-3 text-sm text-neutral-700 dark:text-neutral-300">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-green-600 dark:text-green-400" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <div className="space-y-4">
          {/* Day summary header */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-[#131c1a]">
            <div>
              <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                {day.dayName} · {day.focus}
              </p>
              <h2 className="mt-1 text-xl font-bold text-neutral-900 dark:text-neutral-100">
                {day.title}
              </h2>
              <p className="mt-1 text-sm text-neutral-600 tabular-nums dark:text-neutral-400">
                {day.exercises.length} exercises · ~{day.estimatedMinutes} min · ~{day.estimatedCalories} kcal
              </p>
            </div>
            <button
              type="button"
              onClick={() => onStartWorkout(day.dayIndex)}
              className="flex min-h-[48px] items-center gap-2 rounded-xl bg-green-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-green-700 dark:hover:bg-green-500"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Start workout</span>
            </button>
          </div>

          {/* Warm-up */}
          <section className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-5 dark:border-neutral-800 dark:bg-[#131c1a]">
            <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
              Warm-up (5–10 minutes)
            </h3>
            <div className="mt-3 divide-y divide-neutral-200 dark:divide-neutral-800">
              {day.warmup.map((step, i) => (
                <div key={i} className="flex items-baseline justify-between gap-4 py-2 text-sm">
                  <div>
                    <p className="font-medium text-neutral-900 dark:text-neutral-100">{step.name}</p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">{step.note}</p>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-green-700 tabular-nums dark:text-green-400">
                    {step.duration}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Main Exercises with Swap & Edit */}
          <div className="divide-y divide-neutral-200 overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-[#131c1a]">
            {day.exercises.map((planned, index) => {
              const ex = getExerciseById(planned.exerciseId);
              if (!ex) return null;
              const isOpen = expandedId === `${day.dayIndex}-${ex.id}-${index}`;
              const history = exerciseHistory[ex.id];

              return (
                <div key={`${day.dayIndex}-${ex.id}-${index}`}>
                  <div className="flex items-center justify-between gap-2 px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(isOpen ? null : `${day.dayIndex}-${ex.id}-${index}`)
                      }
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="flex items-baseline gap-2.5">
                        <span className="text-xs font-semibold text-green-700 tabular-nums dark:text-green-400">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <h3 className="truncate text-base font-semibold text-neutral-900 dark:text-neutral-100">
                          {ex.name}
                        </h3>
                      </div>
                      <p className="mt-1 pl-6 text-sm text-neutral-600 tabular-nums dark:text-neutral-400">
                        {planned.sets} sets × {planned.reps} · {planned.restSec}s rest
                        {history && history.lastWeightKg > 0
                          ? ` · Last: ${formatWeight(history.lastWeightKg, units)}`
                          : ''}
                      </p>
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Swap ${ex.name}`}
                        onClick={() => setSwapTarget({ dayIndex: day.dayIndex, exerciseIdx: index, current: planned })}
                        className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-neutral-200 text-neutral-700 transition-colors hover:border-green-500 hover:text-green-700 dark:border-neutral-700 dark:text-neutral-300 dark:hover:border-green-500"
                      >
                        <ArrowLeftRight className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Edit ${ex.name}`}
                        onClick={() => openEditModal(day.dayIndex, index, planned)}
                        className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-neutral-200 text-neutral-700 transition-colors hover:border-green-500 hover:text-green-700 dark:border-neutral-700 dark:text-neutral-300 dark:hover:border-green-500"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={isOpen ? 'Collapse details' : 'Expand details'}
                        onClick={() =>
                          setExpandedId(isOpen ? null : `${day.dayIndex}-${ex.id}-${index}`)
                        }
                        className="flex min-h-[40px] min-w-[36px] items-center justify-center text-neutral-400"
                      >
                        {isOpen ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="border-t border-neutral-100 bg-neutral-50/70 px-5 pb-4 pl-11 pt-3 text-sm dark:border-neutral-800/70 dark:bg-neutral-900/40">
                      <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                        Target: {ex.muscleGroup}
                      </p>
                      <p className="mt-1.5 leading-relaxed text-neutral-700 dark:text-neutral-300">
                        {ex.instructions}
                      </p>
                      {planned.safetyNote && (
                        <p className="mt-2 text-xs font-medium text-green-700 dark:text-green-400">
                          {planned.safetyNote}
                        </p>
                      )}
                      {history?.suggestIncrease && ex.usesWeight && (
                        <p className="mt-2 text-xs font-semibold text-green-700 dark:text-green-400">
                          Last session complete — try {formatWeight(history.suggestedNextKg, units)} next time.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Cool-down */}
          <section className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-5 dark:border-neutral-800 dark:bg-[#131c1a]">
            <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
              Cool-down
            </h3>
            <div className="mt-3 divide-y divide-neutral-200 dark:divide-neutral-800">
              {day.cooldown.map((step, i) => (
                <div key={i} className="flex items-baseline justify-between gap-4 py-2 text-sm">
                  <div>
                    <p className="font-medium text-neutral-900 dark:text-neutral-100">{step.name}</p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">{step.note}</p>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-green-700 tabular-nums dark:text-green-400">
                    {step.duration}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Swap Exercise Modal */}
      {swapTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setSwapTarget(null)}
        >
          <div
            className="max-h-[80vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-neutral-200 bg-white p-6 pb-safe shadow-xl sm:rounded-3xl dark:border-neutral-800 dark:bg-[#131c1a]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-neutral-900 dark:text-neutral-100">
                Swap exercise
              </h2>
              <button
                type="button"
                onClick={() => setSwapTarget(null)}
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              Showing compatible alternatives matching your equipment and injury safety settings.
            </p>
            <div className="mt-4 divide-y divide-neutral-200 dark:divide-neutral-800">
              {swapAlternatives.slice(0, 12).map((alt) => (
                <button
                  key={alt.id}
                  type="button"
                  onClick={() => handleSelectSwap(alt)}
                  className="flex w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-neutral-50 dark:hover:bg-neutral-800/40"
                >
                  <div>
                    <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      {alt.name}
                    </p>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      {alt.muscleGroup} · {alt.defaultSets} × {alt.defaultReps}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-green-700 dark:text-green-400">
                    Choose
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Edit Exercise Modal */}
      {editTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditTarget(null)}
        >
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-md space-y-4 rounded-t-3xl border border-neutral-200 bg-white p-6 pb-safe shadow-xl sm:rounded-3xl dark:border-neutral-800 dark:bg-[#131c1a]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-neutral-900 dark:text-neutral-100">
                Edit {getExerciseById(editTarget.current.exerciseId)?.name}
              </h2>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="edit-sets" className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">
                  Sets
                </label>
                <input
                  id="edit-sets"
                  type="number"
                  min="1"
                  max="8"
                  value={editSets}
                  onChange={(e) => setEditSets(e.target.value)}
                  className="min-h-[46px] w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm font-semibold tabular-nums dark:border-neutral-700 dark:bg-neutral-900"
                />
              </div>
              <div>
                <label htmlFor="edit-reps" className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">
                  Reps / Time
                </label>
                <input
                  id="edit-reps"
                  type="text"
                  value={editReps}
                  onChange={(e) => setEditReps(e.target.value)}
                  className="min-h-[46px] w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm font-semibold dark:border-neutral-700 dark:bg-neutral-900"
                />
              </div>
              <div>
                <label htmlFor="edit-rest" className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">
                  Rest (sec)
                </label>
                <input
                  id="edit-rest"
                  type="number"
                  min="15"
                  max="240"
                  value={editRest}
                  onChange={(e) => setEditRest(e.target.value)}
                  className="min-h-[46px] w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm font-semibold tabular-nums dark:border-neutral-700 dark:bg-neutral-900"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="min-h-[48px] flex-1 rounded-xl border border-neutral-200 text-sm font-semibold text-neutral-700 dark:border-neutral-700 dark:text-neutral-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[48px] flex-1 rounded-xl bg-green-600 text-sm font-semibold text-white hover:bg-green-700"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
