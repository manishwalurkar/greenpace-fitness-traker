/**
 * Screen 3 — Active Workout Session
 * One exercise at a time featuring:
 *  - Last lifted weight display
 *  - Small increase suggestion (+2.5 kg / +5 lb) when all sets & reps were completed
 *  - Weight & reps logging inputs per set
 *  - Rest timer ring with -10s / +15s / Skip rest
 *  - Large thumb-zone Done and Skip buttons
 *  - Session completion summary with total volume lifted
 */

import { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Flame,
  Pause,
  Play,
  SkipForward,
  Timer,
  TrendingUp,
  X,
} from 'lucide-react';
import { getExerciseById } from '../data/exerciseLibrary';
import type {
  ExerciseHistoryEntry,
  ExerciseResult,
  SetLogEntry,
  UnitSystem,
  WorkoutDay,
  WorkoutSessionLog,
} from '../types/fitness';
import { formatClock, toLocalDateKey } from '../utils/dates';
import { displayToKg, formatWeight, kgToDisplay, weightUnitLabel } from '../utils/units';

interface ActiveWorkoutScreenProps {
  workout: WorkoutDay;
  exerciseHistory: Record<string, ExerciseHistoryEntry>;
  units: UnitSystem;
  onFinish: (session: WorkoutSessionLog) => void;
  onExit: () => void;
}

export function ActiveWorkoutScreen({
  workout,
  exerciseHistory,
  units,
  onFinish,
  onExit,
}: ActiveWorkoutScreenProps) {
  const [exerciseIdx, setExerciseIdx] = useState(0);
  const [currentSet, setCurrentSet] = useState(1);
  const [isResting, setIsResting] = useState(false);
  const [restRemaining, setRestRemaining] = useState(0);
  const [restTotal, setRestTotal] = useState(45);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [paused, setPaused] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [completedSession, setCompletedSession] = useState<WorkoutSessionLog | null>(null);
  const [results, setResults] = useState<ExerciseResult[]>([]);

  const currentPlanned = workout.exercises[exerciseIdx];
  const currentExercise = currentPlanned
    ? getExerciseById(currentPlanned.exerciseId)
    : undefined;
  const lastHistory = currentExercise ? exerciseHistory[currentExercise.id] : undefined;

  const [weightInput, setWeightInput] = useState<string>('');
  const [repsInput, setRepsInput] = useState<string>('');
  const [moveRemaining, setMoveRemaining] = useState<number>(
    currentPlanned?.durationSec ?? 0
  );

  const currentSetsRef = useRef<SetLogEntry[]>([]);

  // Pre-fill weight & reps when moving to a new exercise
  useEffect(() => {
    if (!currentPlanned || !currentExercise) return;
    const hist = exerciseHistory[currentExercise.id];
    if (currentExercise.usesWeight) {
      const initialKg = hist
        ? hist.suggestIncrease
          ? hist.suggestedNextKg
          : hist.lastWeightKg
        : 10;
      setWeightInput(String(kgToDisplay(initialKg, units)));
    } else {
      setWeightInput('0');
    }
    setRepsInput(String(currentPlanned.targetRepsNumber));
    setMoveRemaining(currentPlanned.durationSec ?? 0);
  }, [exerciseIdx, currentPlanned?.exerciseId, currentExercise?.id, units]);

  // Reset timed move counter for each set
  useEffect(() => {
    if (currentPlanned?.isTimed && currentPlanned.durationSec && !isResting) {
      setMoveRemaining(currentPlanned.durationSec);
    }
  }, [currentSet, isResting, currentPlanned?.isTimed, currentPlanned?.durationSec]);

  // Master 1-second timer
  useEffect(() => {
    if (paused || completedSession || showExitConfirm) return;
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);

      if (isResting) {
        setRestRemaining((prev) => {
          if (prev <= 1) {
            setIsResting(false);
            return 0;
          }
          return prev - 1;
        });
      } else if (currentPlanned?.isTimed) {
        setMoveRemaining((prev) => Math.max(0, prev - 1));
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [paused, isResting, completedSession, showExitConfirm, currentPlanned?.isTimed]);

  const finishWorkoutSession = (finalResults: ExerciseResult[]) => {
    const completedExercises = finalResults.filter((r) => !r.skipped).length;
    const skippedExercises = finalResults.filter((r) => r.skipped).length;
    const durationMinutes = Math.max(1, Math.round(elapsedSec / 60));
    const totalVolumeKg = finalResults.reduce((acc, r) => acc + r.totalVolumeKg, 0);

    const totalCount = Math.max(1, workout.exercises.length);
    const completionRatio = completedExercises / totalCount;
    const estimatedCalories = Math.max(
      15,
      Math.round(
        Math.max(
          workout.estimatedCalories * completionRatio,
          durationMinutes * 4.8 * completionRatio
        )
      )
    );

    setCompletedSession({
      id: `session_${Date.now()}`,
      date: toLocalDateKey(),
      completedAt: new Date().toISOString(),
      dayIndex: workout.dayIndex,
      title: workout.title,
      durationMinutes,
      caloriesBurned: estimatedCalories,
      completedExercises,
      skippedExercises,
      totalVolumeKg: Math.round(totalVolumeKg),
      results: finalResults,
    });
  };

  const advanceToNextExercise = (entry: ExerciseResult) => {
    const nextResults = [...results, entry];
    setResults(nextResults);
    currentSetsRef.current = [];

    if (exerciseIdx + 1 >= workout.exercises.length) {
      setIsResting(false);
      finishWorkoutSession(nextResults);
    } else {
      setExerciseIdx((prev) => prev + 1);
      setCurrentSet(1);
    }
  };

  const handleDoneSet = () => {
    if (!currentPlanned || !currentExercise) return;

    const numericWeight = Math.max(0, Number(weightInput) || 0);
    const weightKg = currentExercise.usesWeight ? displayToKg(numericWeight, units) : 0;
    const repsDone = Math.max(0, Math.round(Number(repsInput) || currentPlanned.targetRepsNumber));

    currentSetsRef.current.push({
      setNumber: currentSet,
      weightKg,
      reps: repsDone,
      completed: true,
    });

    if (currentSet < currentPlanned.sets) {
      setCurrentSet((prev) => prev + 1);
      setRestTotal(currentPlanned.restSec);
      setRestRemaining(currentPlanned.restSec);
      setIsResting(true);
    } else {
      const setsCopy = [...currentSetsRef.current];
      const totalVolumeKg = setsCopy.reduce((sum, s) => sum + s.weightKg * s.reps, 0);
      const hitAllReps = setsCopy.every((s) => s.reps >= currentPlanned.targetRepsNumber);
      const suggestIncrease =
        currentExercise.usesWeight && setsCopy.length >= currentPlanned.sets && hitAllReps;

      const hasNext = exerciseIdx + 1 < workout.exercises.length;
      advanceToNextExercise({
        exerciseId: currentExercise.id,
        completedSets: setsCopy.length,
        targetSets: currentPlanned.sets,
        skipped: false,
        sets: setsCopy,
        totalVolumeKg: Math.round(totalVolumeKg),
        suggestIncrease,
      });

      if (hasNext) {
        setRestTotal(Math.min(45, currentPlanned.restSec));
        setRestRemaining(Math.min(45, currentPlanned.restSec));
        setIsResting(true);
      }
    }
  };

  const handleSkipExercise = () => {
    if (!currentPlanned || !currentExercise) return;
    setIsResting(false);
    const setsCopy = [...currentSetsRef.current];
    const totalVolumeKg = setsCopy.reduce((sum, s) => sum + s.weightKg * s.reps, 0);

    advanceToNextExercise({
      exerciseId: currentExercise.id,
      completedSets: setsCopy.length,
      targetSets: currentPlanned.sets,
      skipped: true,
      sets: setsCopy,
      totalVolumeKg: Math.round(totalVolumeKg),
      suggestIncrease: false,
    });
  };

  if (completedSession) {
    const increaseCount = completedSession.results.filter((r) => r.suggestIncrease).length;
    const displayVol =
      units === 'imperial'
        ? `${Math.round(kgToDisplay(completedSession.totalVolumeKg, units)).toLocaleString()} lb`
        : `${Math.round(completedSession.totalVolumeKg).toLocaleString()} kg`;

    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-white px-5 py-10 text-neutral-900 dark:bg-[#0b1110] dark:text-neutral-100">
        <div className="w-full max-w-md text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600 dark:bg-green-950/60 dark:text-green-400">
            <CheckCircle2 className="h-9 w-9" />
          </div>

          <h1 className="mt-5 text-2xl font-bold tracking-tight sm:text-3xl">
            Workout complete
          </h1>
          <p className="mt-2 text-base text-neutral-600 dark:text-neutral-400">
            {workout.title} saved offline to your progress & volume charts.
          </p>

          <div className="mt-7 grid grid-cols-3 gap-3 rounded-2xl border border-neutral-200 bg-neutral-50/70 p-4 dark:border-neutral-800 dark:bg-[#131c1a]">
            <div>
              <Timer className="mx-auto h-4 w-4 text-green-600 dark:text-green-400" />
              <p className="mt-1.5 font-display text-lg font-bold tabular-nums">
                {completedSession.durationMinutes} min
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Duration</p>
            </div>
            <div>
              <Flame className="mx-auto h-4 w-4 text-green-600 dark:text-green-400" />
              <p className="mt-1.5 font-display text-lg font-bold tabular-nums">
                {completedSession.caloriesBurned}
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">kcal</p>
            </div>
            <div>
              <TrendingUp className="mx-auto h-4 w-4 text-green-600 dark:text-green-400" />
              <p className="mt-1.5 font-display text-lg font-bold tabular-nums">
                {displayVol}
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">Volume</p>
            </div>
          </div>

          {increaseCount > 0 && (
            <p className="mt-4 rounded-xl bg-green-50 p-3 text-sm font-medium text-green-800 dark:bg-green-950/40 dark:text-green-300">
              Nice work! {increaseCount} {increaseCount === 1 ? 'exercise is' : 'exercises are'} ready for a small weight increase next time.
            </p>
          )}

          <button
            type="button"
            onClick={() => onFinish(completedSession)}
            className="mt-7 min-h-[52px] w-full rounded-xl bg-green-600 px-6 text-base font-semibold text-white transition-colors hover:bg-green-700 dark:hover:bg-green-500"
          >
            Save & return home
          </button>
        </div>
      </div>
    );
  }

  if (!currentPlanned || !currentExercise) return null;

  const progressPct =
    ((exerciseIdx + (currentSet - 1) / currentPlanned.sets) /
      Math.max(1, workout.exercises.length)) *
    100;
  const restProgress = restTotal > 0 ? restRemaining / restTotal : 0;
  const restRadius = 64;
  const restCircumference = 2 * Math.PI * restRadius;

  return (
    <div className="flex min-h-screen flex-col bg-white text-neutral-900 dark:bg-[#0b1110] dark:text-neutral-100">
      {/* Top session controls */}
      <header className="mx-auto flex w-full max-w-2xl items-center justify-between px-4 py-4 pt-safe">
        <button
          type="button"
          onClick={() => setShowExitConfirm(true)}
          aria-label="Exit workout"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-neutral-200 text-neutral-700 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-sm font-semibold text-neutral-800 tabular-nums dark:text-neutral-200">
          <Timer className="h-4 w-4 text-green-600 dark:text-green-400" />
          <span>{formatClock(elapsedSec)}</span>
        </div>

        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? 'Resume workout timer' : 'Pause workout timer'}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-neutral-200 text-neutral-700 transition-colors hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
        >
          {paused ? <Play className="h-4 w-4 fill-current" /> : <Pause className="h-4 w-4" />}
        </button>
      </header>

      {/* Progress bar */}
      <div className="mx-auto w-full max-w-2xl px-4">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
          <div
            className="h-full rounded-full bg-green-600 transition-all duration-300 dark:bg-green-500"
            style={{ width: `${Math.min(100, progressPct)}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between text-xs font-medium text-neutral-500 tabular-nums dark:text-neutral-400">
          <span>
            Exercise {exerciseIdx + 1} of {workout.exercises.length}
          </span>
          <span>{workout.title}</span>
        </div>
      </div>

      {/* Main focus card */}
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-5 py-6">
        {isResting ? (
          <div className="flex flex-col items-center text-center">
            <p className="text-sm font-semibold text-green-700 dark:text-green-400">
              Rest timer
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">Catch your breath</h1>

            <div className="relative my-8 flex h-40 w-40 items-center justify-center">
              <svg width="160" height="160" viewBox="0 0 160 160" className="-rotate-90">
                <circle
                  cx="80"
                  cy="80"
                  r={restRadius}
                  fill="none"
                  strokeWidth="10"
                  className="stroke-neutral-200 dark:stroke-neutral-800"
                />
                <circle
                  cx="80"
                  cy="80"
                  r={restRadius}
                  fill="none"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={restCircumference}
                  strokeDashoffset={
                    restCircumference * (1 - Math.max(0, Math.min(1, restProgress)))
                  }
                  className="stroke-green-600 transition-[stroke-dashoffset] duration-500 dark:stroke-green-500"
                />
              </svg>
              <span className="absolute font-display text-4xl font-bold text-neutral-900 tabular-nums dark:text-neutral-100">
                {formatClock(restRemaining)}
              </span>
            </div>

            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Up next:{' '}
              <strong className="text-neutral-900 dark:text-neutral-100">
                {currentExercise.name}
              </strong>{' '}
              · Set {currentSet} of {currentPlanned.sets}
            </p>

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setRestRemaining((r) => Math.max(5, r - 10))}
                className="min-h-[48px] rounded-xl border border-neutral-200 px-4 text-sm font-semibold text-neutral-700 tabular-nums hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
              >
                -10s
              </button>
              <button
                type="button"
                onClick={() => {
                  setRestRemaining((r) => r + 15);
                  setRestTotal((t) => Math.max(t, restRemaining + 15));
                }}
                className="min-h-[48px] rounded-xl border border-neutral-200 px-4 text-sm font-semibold text-neutral-700 tabular-nums hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
              >
                +15s
              </button>
              <button
                type="button"
                onClick={() => setIsResting(false)}
                className="min-h-[48px] rounded-xl bg-green-600 px-6 text-sm font-semibold text-white hover:bg-green-700 dark:hover:bg-green-500"
              >
                Skip rest
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5 text-center">
            <div>
              <p className="text-sm font-medium text-neutral-500 dark:text-neutral-400">
                {currentExercise.muscleGroup}
              </p>
              <h1 className="mt-1.5 text-3xl font-bold tracking-tight sm:text-4xl">
                {currentExercise.name}
              </h1>
            </div>

            {/* Last Lifted Weight & Progressive Overload Suggestion */}
            {lastHistory && currentExercise.usesWeight && (
              <div className="mx-auto max-w-md rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-xs text-neutral-700 dark:border-neutral-800 dark:bg-[#131c1a] dark:text-neutral-300">
                <p className="tabular-nums">
                  Last lifted:{' '}
                  <strong className="text-neutral-900 dark:text-neutral-100">
                    {formatWeight(lastHistory.lastWeightKg, units)} × {lastHistory.lastReps} reps
                  </strong>
                </p>
                {lastHistory.suggestIncrease && (
                  <p className="mt-1 flex items-center justify-center gap-1 font-semibold text-green-700 dark:text-green-400">
                    <TrendingUp className="h-3.5 w-3.5" />
                    <span>
                      All sets met last time — try {formatWeight(lastHistory.suggestedNextKg, units)} today
                    </span>
                  </p>
                )}
              </div>
            )}

            {/* Set / Target / Rest overview */}
            <div className="mx-auto grid max-w-sm grid-cols-3 gap-2 rounded-2xl border border-neutral-200 bg-neutral-50/70 p-4 dark:border-neutral-800 dark:bg-[#131c1a]">
              <div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">Set</p>
                <p className="mt-0.5 font-display text-xl font-bold tabular-nums">
                  {currentSet} / {currentPlanned.sets}
                </p>
              </div>
              <div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">Target</p>
                <p className="mt-0.5 font-display text-xl font-bold tabular-nums">
                  {currentPlanned.reps}
                </p>
              </div>
              <div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">Rest</p>
                <p className="mt-0.5 font-display text-xl font-bold tabular-nums">
                  {currentPlanned.restSec}s
                </p>
              </div>
            </div>

            {/* Weight & Reps Logging Inputs */}
            <div className="mx-auto grid max-w-sm grid-cols-2 gap-3 text-left">
              {currentExercise.usesWeight && (
                <div>
                  <label
                    htmlFor="log-set-weight"
                    className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400"
                  >
                    Weight ({weightUnitLabel(units)})
                  </label>
                  <input
                    id="log-set-weight"
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    min="0"
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    className="min-h-[50px] w-full rounded-xl border border-neutral-300 bg-white px-4 text-lg font-bold tabular-nums focus:border-green-600 focus:outline-none dark:border-neutral-700 dark:bg-[#131c1a]"
                  />
                </div>
              )}

              <div className={currentExercise.usesWeight ? '' : 'col-span-2'}>
                <label
                  htmlFor="log-set-reps"
                  className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400"
                >
                  {currentPlanned.isTimed ? 'Seconds held' : 'Reps completed'}
                </label>
                <input
                  id="log-set-reps"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  value={repsInput}
                  onChange={(e) => setRepsInput(e.target.value)}
                  className="min-h-[50px] w-full rounded-xl border border-neutral-300 bg-white px-4 text-lg font-bold tabular-nums focus:border-green-600 focus:outline-none dark:border-neutral-700 dark:bg-[#131c1a]"
                />
              </div>
            </div>

            {currentPlanned.isTimed && (
              <div className="py-1">
                <p className="font-display text-4xl font-bold text-green-700 tabular-nums dark:text-green-400">
                  {formatClock(moveRemaining)}
                </p>
                <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                  {paused
                    ? 'Paused'
                    : moveRemaining === 0
                      ? 'Time is up — tap Done'
                      : 'Work timer'}
                </p>
              </div>
            )}

            <p className="mx-auto max-w-md text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
              {currentExercise.instructions}
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Stop immediately if you feel sharp pain, chest pain, or dizziness.
            </p>
          </div>
        )}
      </main>

      {/* Large Done & Skip Buttons */}
      {!isResting && (
        <footer className="mx-auto w-full max-w-2xl px-5 pb-6 pb-safe">
          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleSkipExercise}
              className="flex min-h-[56px] items-center justify-center gap-2 rounded-2xl border border-neutral-300 px-6 text-base font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              <SkipForward className="h-5 w-5" />
              <span>Skip</span>
            </button>
            <button
              type="button"
              onClick={handleDoneSet}
              className="flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-2xl bg-green-600 px-6 text-base font-semibold text-white transition-colors hover:bg-green-700 active:scale-[0.99] dark:hover:bg-green-500"
            >
              <Check className="h-5 w-5" strokeWidth={2.5} />
              <span>
                {currentSet < currentPlanned.sets ? `Done set ${currentSet}` : 'Done'}
              </span>
            </button>
          </div>
        </footer>
      )}

      {/* Exit confirm */}
      {showExitConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-3xl border border-neutral-200 bg-white p-6 shadow-xl dark:border-neutral-800 dark:bg-[#131c1a]">
            <h2 className="text-lg font-bold text-neutral-900 dark:text-neutral-100">
              End workout early?
            </h2>
            <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
              Sets from this session won’t be saved if you leave now.
            </p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="min-h-[46px] flex-1 rounded-xl border border-neutral-200 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
              >
                Keep going
              </button>
              <button
                type="button"
                onClick={onExit}
                className="min-h-[46px] flex-1 rounded-xl bg-neutral-900 text-sm font-semibold text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900"
              >
                Leave
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
