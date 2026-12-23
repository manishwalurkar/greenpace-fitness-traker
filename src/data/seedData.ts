/**
 * Realistic sample seed state so users can immediately explore all 6 screens:
 * 5 progress rings, Mon–Sun workout split, exercise lift history, diet meals,
 * protein progress, volume bar chart, weight trend, and monthly attendance calendar.
 */

import { addDays, getMondayDayIndex, isSundayDateKey, toLocalDateKey } from '../utils/dates';
import { computeDefaultGoals, generateWeeklyPlan } from '../utils/planGenerator';
import type {
  DailyLog,
  ExerciseHistoryEntry,
  FitnessState,
  UserProfile,
  WeightEntry,
  WorkoutSessionLog,
} from '../types/fitness';

export const DEFAULT_SETTINGS = {
  units: 'metric' as const,
  darkMode: false,
  reminders: {
    enabled: true,
    time: '07:30',
    waterReminders: true,
  },
};

export function createEmptyState(): FitnessState {
  return {
    version: 2,
    onboardingComplete: false,
    profile: null,
    plan: null,
    dailyLogs: {},
    weightEntries: [],
    sessionLogs: [],
    exerciseHistory: {},
    settings: { ...DEFAULT_SETTINGS, reminders: { ...DEFAULT_SETTINGS.reminders } },
  };
}

export function createSampleProfile(): UserProfile {
  const weightKg = 70.2;
  const heightCm = 173;
  const age = 28;
  const goal = 'build_muscle' as const;
  const experience = 'intermediate' as const;

  return {
    name: 'Aarav',
    age,
    heightCm,
    weightKg,
    goal,
    experience,
    equipment: ['none', 'dumbbells', 'resistance_bands', 'bench'],
    limitations: ['knee'],
    medicalConditions: ['none'],
    isPregnant: false,
    foodPreference: 'vegetarian',
    allergies: ['none'],
    goals: computeDefaultGoals({
      goal,
      experience,
      weightKg,
      heightCm,
      age,
      isPregnant: false,
      medicalConditions: ['none'],
    }),
    createdAt: addDays(toLocalDateKey(), -32),
  };
}

export function createSeedState(): FitnessState {
  const today = toLocalDateKey();
  const profile = createSampleProfile();

  const dailyLogs: Record<string, DailyLog> = {};
  const sessionLogs: WorkoutSessionLog[] = [];
  const weightEntries: WeightEntry[] = [];

  const weightCurve = [
    69.1, 69.2, 69.3, 69.2, 69.4, 69.5, 69.4, 69.6, 69.7, 69.7, 69.8, 69.9, 70.0, 69.9, 70.1,
    70.2,
  ];

  weightCurve.forEach((w, idx) => {
    const daysAgo = Math.round(((weightCurve.length - 1 - idx) * 28) / (weightCurve.length - 1));
    weightEntries.push({
      date: addDays(today, -daysAgo),
      weightKg: w,
    });
  });

  const weightMap = new Map<string, number>();
  weightEntries.forEach((e) => weightMap.set(e.date, e.weightKg));
  const sortedWeights: WeightEntry[] = Array.from(weightMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, weightKg]) => ({ date, weightKg }));

  const splitTitles = [
    'Chest and Triceps',
    'Back and Biceps',
    'Legs',
    'Shoulders and Core',
    'Chest and Back',
    'Arms, Core and Cardio',
  ];

  for (let i = 28; i >= 1; i -= 1) {
    const key = addDays(today, -i);
    const sunday = isSundayDateKey(key);
    const dayIdx = getMondayDayIndex(new Date(`${key}T12:00:00`));
    // Keep last week's streak strong, with natural rest days earlier in the month
    const didWorkout = !sunday && (i <= 7 || i % 4 !== 0);
    const minutes = didWorkout ? 36 + ((i * 5) % 16) : 0;
    const volumeKg = didWorkout ? 2150 + ((i * 230) % 1400) : 0;
    const steps = didWorkout ? 7900 + ((i * 421) % 3400) : 5100 + ((i * 317) % 2900);
    const waterMl = 2100 + ((i * 193) % 900);
    const caloriesBurned = didWorkout ? 340 + ((i * 37) % 170) : 170 + ((i * 23) % 95);
    const proteinGrams = sunday ? 105 + ((i * 7) % 20) : 112 + ((i * 11) % 30);

    dailyLogs[key] = {
      date: key,
      steps,
      waterMl,
      caloriesBurned,
      workoutMinutes: minutes,
      workoutsCompleted: didWorkout ? 1 : 0,
      proteinGrams,
      checkedMealIds: [],
      volumeKg,
    };

    if (didWorkout) {
      sessionLogs.push({
        id: `seed_${key}`,
        date: key,
        completedAt: `${key}T07:45:00.000Z`,
        dayIndex: dayIdx,
        title: splitTitles[dayIdx % splitTitles.length],
        durationMinutes: minutes,
        caloriesBurned: Math.round(minutes * 6.5),
        completedExercises: 6,
        skippedExercises: 0,
        totalVolumeKg: volumeKg,
        results: [],
      });
    }
  }

  // Partial live progress for today
  dailyLogs[today] = {
    date: today,
    steps: 4820,
    waterMl: 1500,
    caloriesBurned: 215,
    workoutMinutes: 0,
    workoutsCompleted: 0,
    proteinGrams: 54,
    checkedMealIds: [],
    volumeKg: 0,
  };

  // Seed realistic last-lifted weights for exercises so Workout screen demonstrates progression cues
  const yesterday = addDays(today, -1);
  const exerciseHistory: Record<string, ExerciseHistoryEntry> = {
    db_bench_press: {
      exerciseId: 'db_bench_press',
      lastDate: yesterday,
      lastWeightKg: 17.5,
      lastReps: 10,
      allSetsCompleted: true,
      suggestIncrease: true,
      suggestedNextKg: 20,
    },
    db_floor_press: {
      exerciseId: 'db_floor_press',
      lastDate: yesterday,
      lastWeightKg: 15,
      lastReps: 12,
      allSetsCompleted: true,
      suggestIncrease: true,
      suggestedNextKg: 17.5,
    },
    incline_db_press: {
      exerciseId: 'incline_db_press',
      lastDate: yesterday,
      lastWeightKg: 15,
      lastReps: 10,
      allSetsCompleted: true,
      suggestIncrease: true,
      suggestedNextKg: 17.5,
    },
    db_row: {
      exerciseId: 'db_row',
      lastDate: addDays(today, -2),
      lastWeightKg: 18,
      lastReps: 10,
      allSetsCompleted: true,
      suggestIncrease: true,
      suggestedNextKg: 20.5,
    },
    db_bicep_curl: {
      exerciseId: 'db_bicep_curl',
      lastDate: addDays(today, -2),
      lastWeightKg: 10,
      lastReps: 12,
      allSetsCompleted: false,
      suggestIncrease: false,
      suggestedNextKg: 10,
    },
    hammer_curl: {
      exerciseId: 'hammer_curl',
      lastDate: addDays(today, -2),
      lastWeightKg: 10,
      lastReps: 12,
      allSetsCompleted: true,
      suggestIncrease: true,
      suggestedNextKg: 12.5,
    },
    romanian_deadlift: {
      exerciseId: 'romanian_deadlift',
      lastDate: addDays(today, -3),
      lastWeightKg: 20,
      lastReps: 12,
      allSetsCompleted: true,
      suggestIncrease: true,
      suggestedNextKg: 22.5,
    },
    glute_bridge: {
      exerciseId: 'glute_bridge',
      lastDate: addDays(today, -3),
      lastWeightKg: 15,
      lastReps: 15,
      allSetsCompleted: true,
      suggestIncrease: true,
      suggestedNextKg: 17.5,
    },
    db_shoulder_press: {
      exerciseId: 'db_shoulder_press',
      lastDate: addDays(today, -4),
      lastWeightKg: 12.5,
      lastReps: 10,
      allSetsCompleted: true,
      suggestIncrease: true,
      suggestedNextKg: 15,
    },
    lateral_raise: {
      exerciseId: 'lateral_raise',
      lastDate: addDays(today, -4),
      lastWeightKg: 7.5,
      lastReps: 12,
      allSetsCompleted: false,
      suggestIncrease: false,
      suggestedNextKg: 7.5,
    },
  };

  const plan = generateWeeklyPlan(profile, sessionLogs);

  return {
    version: 2,
    onboardingComplete: true,
    profile,
    plan,
    dailyLogs,
    weightEntries: sortedWeights,
    sessionLogs,
    exerciseHistory,
    settings: { ...DEFAULT_SETTINGS, reminders: { ...DEFAULT_SETTINGS.reminders } },
  };
}
