/**
 * GreenPace — Main Application Orchestrator
 * Coordinates offline local storage state, theme syncing, daily reminders,
 * adaptive Mon–Sun workout split, Diet plan & protein tracking, exercise history
 * with progressive overload suggestions, and all 6 screens.
 */

import { useEffect, useMemo, useState } from 'react';
import { AppShell } from './components/AppShell';
import { QuickLogModal } from './components/QuickLogModal';
import { createEmptyState, createSeedState } from './data/seedData';
import { ActiveWorkoutScreen } from './screens/ActiveWorkoutScreen';
import { DietScreen } from './screens/DietScreen';
import { HomeScreen } from './screens/HomeScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { ProgressScreen } from './screens/ProgressScreen';
import { WorkoutPlanScreen } from './screens/WorkoutPlanScreen';
import { clearFitnessStorage, loadFitnessState, saveFitnessState } from './storage/storage';
import type {
  AppSettings,
  DailyLog,
  ExerciseHistoryEntry,
  FitnessState,
  LogMetricType,
  MealItem,
  PlannedExercise,
  TabId,
  UnitSystem,
  UserProfile,
  WorkoutSessionLog,
} from './types/fitness';
import { calculateStreak, getMondayDayIndex, toLocalDateKey } from './utils/dates';
import { estimateWorkoutTotals, generateWeeklyPlan } from './utils/planGenerator';
import { showLocalReminder } from './utils/reminders';

function ensureDailyLog(logs: Record<string, DailyLog>, dateKey: string): DailyLog {
  return (
    logs[dateKey] ?? {
      date: dateKey,
      steps: 0,
      waterMl: 0,
      caloriesBurned: 0,
      workoutMinutes: 0,
      workoutsCompleted: 0,
      proteinGrams: 0,
      checkedMealIds: [],
      volumeKg: 0,
    }
  );
}

export default function App() {
  const [state, setState] = useState<FitnessState>(() => loadFitnessState());
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [activeWorkoutDayIndex, setActiveWorkoutDayIndex] = useState<number | null>(null);
  const [logMetric, setLogMetric] = useState<LogMetricType | null>(null);
  const [editingOnboarding, setEditingOnboarding] = useState(false);

  // Persist every change offline to localStorage
  useEffect(() => {
    saveFitnessState(state);
  }, [state]);

  // Keep Tailwind v4 .dark class synced with dark mode toggle
  useEffect(() => {
    const root = document.documentElement;
    if (state.settings.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.settings.darkMode]);

  // Lightweight local reminder check
  useEffect(() => {
    if (!state.settings.reminders.enabled || !state.profile) return;

    const checkReminder = () => {
      const now = new Date();
      const todayKey = toLocalDateKey(now);
      if (state.settings.reminders.lastTriggeredDate === todayKey) return;

      const [targetH, targetM] = state.settings.reminders.time.split(':').map(Number);
      if (
        now.getHours() === (targetH || 0) &&
        now.getMinutes() >= (targetM || 0) &&
        now.getMinutes() < (targetM || 0) + 5
      ) {
        const fired = showLocalReminder(
          'Time to move',
          `Your workout is ready, ${state.profile?.name}.`
        );
        if (fired) {
          setState((prev) => ({
            ...prev,
            settings: {
              ...prev.settings,
              reminders: { ...prev.settings.reminders, lastTriggeredDate: todayKey },
            },
          }));
        }
      }
    };

    const interval = window.setInterval(checkReminder, 30000);
    return () => window.clearInterval(interval);
  }, [state.settings.reminders, state.profile]);

  const todayKey = toLocalDateKey();
  const todayLog = ensureDailyLog(state.dailyLogs, todayKey);

  const completedDates = useMemo(() => {
    const dates = new Set<string>();
    Object.values(state.dailyLogs).forEach((log) => {
      if (log.workoutsCompleted > 0) dates.add(log.date);
    });
    state.sessionLogs.forEach((s) => dates.add(s.date));
    return dates;
  }, [state.dailyLogs, state.sessionLogs]);

  // Sunday rest day does NOT break the streak
  const streak = useMemo(
    () => calculateStreak(completedDates, todayKey),
    [completedDates, todayKey]
  );

  const latestWeightKg = useMemo(() => {
    if (state.weightEntries.length === 0) return state.profile?.weightKg ?? null;
    const sorted = [...state.weightEntries].sort((a, b) => a.date.localeCompare(b.date));
    return sorted[sorted.length - 1].weightKg;
  }, [state.weightEntries, state.profile]);

  const todayWorkout = useMemo(() => {
    if (!state.plan) return null;
    return state.plan.days[getMondayDayIndex()] ?? null;
  }, [state.plan]);

  // --- Action Handlers ---

  const handleCompleteOnboarding = (profile: UserProfile) => {
    const plan = generateWeeklyPlan(profile, []);
    setState((prev) => ({
      ...prev,
      onboardingComplete: true,
      profile,
      plan,
      weightEntries: [
        { date: toLocalDateKey(), weightKg: profile.weightKg },
        ...prev.weightEntries.filter((w) => w.date !== toLocalDateKey()),
      ].sort((a, b) => a.date.localeCompare(b.date)),
    }));
    setEditingOnboarding(false);
    setActiveTab('home');
  };

  const handleUpdateUnits = (units: UnitSystem) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, units },
    }));
  };

  const handleUpdateSettings = (settings: AppSettings) => {
    setState((prev) => ({ ...prev, settings }));
  };

  const handleUpdateProfile = (profile: UserProfile) => {
    setState((prev) => ({
      ...prev,
      profile,
      plan: generateWeeklyPlan(profile, prev.sessionLogs),
    }));
  };

  const handleRegeneratePlan = (forceAdjustment?: number) => {
    setState((prev) => {
      if (!prev.profile) return prev;
      return {
        ...prev,
        plan: generateWeeklyPlan(prev.profile, prev.sessionLogs, forceAdjustment),
      };
    });
  };

  const handleUpdateDayExercise = (
    dayIndex: number,
    exerciseIdx: number,
    updated: PlannedExercise
  ) => {
    setState((prev) => {
      if (!prev.plan) return prev;
      const nextDays = prev.plan.days.map((day) => {
        if (day.dayIndex !== dayIndex) return day;
        const nextExercises = day.exercises.map((ex, idx) =>
          idx === exerciseIdx ? updated : ex
        );
        const { estimatedMinutes, estimatedCalories } = estimateWorkoutTotals(nextExercises);
        return {
          ...day,
          exercises: nextExercises,
          estimatedMinutes,
          estimatedCalories,
        };
      });
      return {
        ...prev,
        plan: { ...prev.plan, days: nextDays },
      };
    });
  };

  const handleSaveSteps = (amount: number, mode: 'add' | 'set') => {
    const key = toLocalDateKey();
    setState((prev) => {
      const current = ensureDailyLog(prev.dailyLogs, key);
      return {
        ...prev,
        dailyLogs: {
          ...prev.dailyLogs,
          [key]: {
            ...current,
            steps: Math.max(0, mode === 'add' ? current.steps + amount : amount),
          },
        },
      };
    });
  };

  const handleSaveWater = (waterMl: number, mode: 'add' | 'set') => {
    const key = toLocalDateKey();
    setState((prev) => {
      const current = ensureDailyLog(prev.dailyLogs, key);
      return {
        ...prev,
        dailyLogs: {
          ...prev.dailyLogs,
          [key]: {
            ...current,
            waterMl: Math.max(0, mode === 'add' ? current.waterMl + waterMl : waterMl),
          },
        },
      };
    });
  };

  const handleSaveCalories = (calories: number, mode: 'add' | 'set') => {
    const key = toLocalDateKey();
    setState((prev) => {
      const current = ensureDailyLog(prev.dailyLogs, key);
      return {
        ...prev,
        dailyLogs: {
          ...prev.dailyLogs,
          [key]: {
            ...current,
            caloriesBurned: Math.max(
              0,
              mode === 'add' ? current.caloriesBurned + calories : calories
            ),
          },
        },
      };
    });
  };

  const handleSaveProtein = (grams: number, mode: 'add' | 'set') => {
    const key = toLocalDateKey();
    setState((prev) => {
      const current = ensureDailyLog(prev.dailyLogs, key);
      return {
        ...prev,
        dailyLogs: {
          ...prev.dailyLogs,
          [key]: {
            ...current,
            proteinGrams: Math.max(0, mode === 'add' ? current.proteinGrams + grams : grams),
          },
        },
      };
    });
  };

  const handleToggleMeal = (meal: MealItem) => {
    const key = toLocalDateKey();
    setState((prev) => {
      const current = ensureDailyLog(prev.dailyLogs, key);
      const alreadyChecked = current.checkedMealIds.includes(meal.id);
      const nextChecked = alreadyChecked
        ? current.checkedMealIds.filter((id) => id !== meal.id)
        : [...current.checkedMealIds, meal.id];
      const nextProtein = Math.max(
        0,
        current.proteinGrams + (alreadyChecked ? -meal.protein : meal.protein)
      );

      return {
        ...prev,
        dailyLogs: {
          ...prev.dailyLogs,
          [key]: {
            ...current,
            checkedMealIds: nextChecked,
            proteinGrams: Math.round(nextProtein),
          },
        },
      };
    });
  };

  const handleSaveWeight = (weightKg: number) => {
    const key = toLocalDateKey();
    setState((prev) => {
      const filtered = prev.weightEntries.filter((e) => e.date !== key);
      const nextEntries = [...filtered, { date: key, weightKg }].sort((a, b) =>
        a.date.localeCompare(b.date)
      );
      return {
        ...prev,
        weightEntries: nextEntries,
        profile: prev.profile ? { ...prev.profile, weightKg } : null,
      };
    });
  };

  const handleFinishWorkout = (session: WorkoutSessionLog) => {
    setState((prev) => {
      const current = ensureDailyLog(prev.dailyLogs, session.date);
      const nextSessions = [session, ...prev.sessionLogs];

      // Update per-exercise last-lifted weight & progressive overload suggestion
      const nextHistory: Record<string, ExerciseHistoryEntry> = { ...prev.exerciseHistory };
      session.results.forEach((res) => {
        if (res.skipped || res.sets.length === 0) return;
        const maxWeight = Math.max(...res.sets.map((s) => s.weightKg));
        const lastSet = res.sets[res.sets.length - 1];
        const incrementKg = maxWeight >= 20 ? 2.5 : 1.5;

        nextHistory[res.exerciseId] = {
          exerciseId: res.exerciseId,
          lastDate: session.date,
          lastWeightKg: maxWeight,
          lastReps: lastSet.reps,
          allSetsCompleted: res.completedSets >= res.targetSets,
          suggestIncrease: res.suggestIncrease,
          suggestedNextKg: res.suggestIncrease
            ? Math.round((maxWeight + incrementKg) * 2) / 2
            : maxWeight,
        };
      });

      return {
        ...prev,
        sessionLogs: nextSessions,
        exerciseHistory: nextHistory,
        dailyLogs: {
          ...prev.dailyLogs,
          [session.date]: {
            ...current,
            workoutMinutes: current.workoutMinutes + session.durationMinutes,
            caloriesBurned: current.caloriesBurned + session.caloriesBurned,
            workoutsCompleted: current.workoutsCompleted + 1,
            volumeKg: current.volumeKg + session.totalVolumeKg,
          },
        },
      };
    });
    setActiveWorkoutDayIndex(null);
    setActiveTab('home');
  };

  const handleLoadSampleData = () => {
    const seeded = createSeedState();
    setState((prev) => ({
      ...seeded,
      settings: {
        ...seeded.settings,
        darkMode: prev.settings.darkMode,
        units: prev.settings.units,
      },
    }));
    setEditingOnboarding(false);
    setActiveTab('home');
  };

  const handleResetAllData = () => {
    clearFitnessStorage();
    setState(createEmptyState());
    setEditingOnboarding(false);
    setActiveTab('home');
  };

  // --- Routing ---

  if (!state.onboardingComplete || !state.profile || editingOnboarding) {
    return (
      <OnboardingScreen
        units={state.settings.units}
        onChangeUnits={handleUpdateUnits}
        onComplete={handleCompleteOnboarding}
        onLoadSample={handleLoadSampleData}
        onCancel={editingOnboarding && state.profile ? () => setEditingOnboarding(false) : undefined}
      />
    );
  }

  if (activeWorkoutDayIndex !== null && state.plan) {
    const selectedWorkout = state.plan.days[activeWorkoutDayIndex];
    if (selectedWorkout && !selectedWorkout.isRestDay) {
      return (
        <ActiveWorkoutScreen
          workout={selectedWorkout}
          exerciseHistory={state.exerciseHistory}
          units={state.settings.units}
          onFinish={handleFinishWorkout}
          onExit={() => setActiveWorkoutDayIndex(null)}
        />
      );
    }
  }

  return (
    <AppShell activeTab={activeTab} onSelectTab={setActiveTab} streak={streak}>
      {activeTab === 'home' && (
        <HomeScreen
          profile={state.profile}
          todayLog={todayLog}
          todayWorkout={todayWorkout}
          completedDates={completedDates}
          streak={streak}
          latestWeightKg={latestWeightKg}
          units={state.settings.units}
          onOpenLog={(metric) => setLogMetric(metric)}
          onStartWorkout={(dayIndex) => setActiveWorkoutDayIndex(dayIndex)}
          onOpenWeek={() => setActiveTab('week')}
          onOpenDiet={() => setActiveTab('diet')}
        />
      )}

      {activeTab === 'week' && (
        <WorkoutPlanScreen
          profile={state.profile}
          plan={state.plan}
          completedDates={completedDates}
          exerciseHistory={state.exerciseHistory}
          units={state.settings.units}
          onStartWorkout={(dayIndex) => setActiveWorkoutDayIndex(dayIndex)}
          onRegeneratePlan={handleRegeneratePlan}
          onUpdateDayExercise={handleUpdateDayExercise}
        />
      )}

      {activeTab === 'diet' && (
        <DietScreen
          profile={state.profile}
          todayLog={todayLog}
          onToggleMeal={handleToggleMeal}
          onLogExtraProtein={() => setLogMetric('protein')}
        />
      )}

      {activeTab === 'progress' && (
        <ProgressScreen
          profile={state.profile}
          dailyLogs={state.dailyLogs}
          weightEntries={state.weightEntries}
          sessionLogs={state.sessionLogs}
          completedDates={completedDates}
          units={state.settings.units}
          onLogWeight={() => setLogMetric('weight')}
          onOpenWeek={() => setActiveTab('week')}
          onOpenDiet={() => setActiveTab('diet')}
        />
      )}

      {activeTab === 'profile' && (
        <ProfileScreen
          profile={state.profile}
          settings={state.settings}
          onUpdateProfile={handleUpdateProfile}
          onUpdateSettings={handleUpdateSettings}
          onLoadSampleData={handleLoadSampleData}
          onResetAllData={handleResetAllData}
          onReopenOnboarding={() => setEditingOnboarding(true)}
        />
      )}

      <QuickLogModal
        metric={logMetric}
        units={state.settings.units}
        currentSteps={todayLog.steps}
        currentWaterMl={todayLog.waterMl}
        currentCalories={todayLog.caloriesBurned}
        currentProtein={todayLog.proteinGrams}
        currentWeightKg={latestWeightKg}
        onClose={() => setLogMetric(null)}
        onSaveSteps={handleSaveSteps}
        onSaveWater={handleSaveWater}
        onSaveCalories={handleSaveCalories}
        onSaveProtein={handleSaveProtein}
        onSaveWeight={handleSaveWeight}
      />
    </AppShell>
  );
}
