/**
 * Offline local storage adapter with schema versioning and safe migration.
 * In React Native + Expo, swap `window.localStorage` calls with
 * `@react-native-async-storage/async-storage`.
 */

import { createSeedState, DEFAULT_SETTINGS } from '../data/seedData';
import type { DailyLog, FitnessState, MedicalCondition, UserProfile } from '../types/fitness';
import { computeDefaultGoals } from '../utils/planGenerator';

const STORAGE_KEY = 'greenpace_fitness_state_v2';

function normalizeProfile(raw: Partial<UserProfile>): UserProfile {
  const goal = raw.goal === 'build_muscle' || raw.goal === 'stay_fit' ? raw.goal : 'lose_fat';
  const experience = raw.experience ?? 'beginner';
  const weightKg = typeof raw.weightKg === 'number' && raw.weightKg > 0 ? raw.weightKg : 70;
  const heightCm = typeof raw.heightCm === 'number' && raw.heightCm > 0 ? raw.heightCm : 170;
  const age = typeof raw.age === 'number' && raw.age > 0 ? raw.age : 28;
  const medicalConditions: MedicalCondition[] =
    Array.isArray(raw.medicalConditions) && raw.medicalConditions.length > 0
      ? raw.medicalConditions
      : ['none'];
  const isPregnant = Boolean(raw.isPregnant);

  const computedGoals = computeDefaultGoals({
    goal,
    experience,
    weightKg,
    heightCm,
    age,
    isPregnant,
    medicalConditions,
  });

  return {
    name: raw.name || 'Friend',
    age,
    heightCm,
    weightKg,
    goal,
    experience,
    equipment: Array.isArray(raw.equipment) && raw.equipment.length > 0 ? raw.equipment : ['none'],
    limitations:
      Array.isArray(raw.limitations) && raw.limitations.length > 0 ? raw.limitations : ['none'],
    medicalConditions,
    isPregnant,
    foodPreference: raw.foodPreference ?? 'vegetarian',
    allergies:
      Array.isArray(raw.allergies) && raw.allergies.length > 0 ? raw.allergies : ['none'],
    goals: {
      steps: raw.goals?.steps ?? computedGoals.steps,
      waterMl: raw.goals?.waterMl ?? computedGoals.waterMl,
      caloriesBurned: raw.goals?.caloriesBurned ?? computedGoals.caloriesBurned,
      workoutMinutes: raw.goals?.workoutMinutes ?? computedGoals.workoutMinutes,
      proteinGrams:
        raw.goals?.proteinGrams !== undefined
          ? raw.goals.proteinGrams
          : computedGoals.proteinGrams,
      calorieIntakeTarget:
        raw.goals?.calorieIntakeTarget !== undefined
          ? raw.goals.calorieIntakeTarget
          : computedGoals.calorieIntakeTarget,
    },
    createdAt: raw.createdAt ?? new Date().toISOString().slice(0, 10),
  };
}

function normalizeDailyLogs(raw: Record<string, Partial<DailyLog>>): Record<string, DailyLog> {
  const result: Record<string, DailyLog> = {};
  Object.entries(raw).forEach(([key, log]) => {
    result[key] = {
      date: log.date ?? key,
      steps: log.steps ?? 0,
      waterMl: log.waterMl ?? 0,
      caloriesBurned: log.caloriesBurned ?? 0,
      workoutMinutes: log.workoutMinutes ?? 0,
      workoutsCompleted: log.workoutsCompleted ?? 0,
      proteinGrams: log.proteinGrams ?? 0,
      checkedMealIds: Array.isArray(log.checkedMealIds) ? log.checkedMealIds : [],
      volumeKg: log.volumeKg ?? 0,
    };
  });
  return result;
}

export function loadFitnessState(): FitnessState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedState();
      saveFitnessState(seeded);
      return seeded;
    }

    const parsed = JSON.parse(raw) as Partial<FitnessState>;
    if (!parsed || typeof parsed !== 'object' || !parsed.settings) {
      const seeded = createSeedState();
      saveFitnessState(seeded);
      return seeded;
    }

    return {
      version: 2,
      onboardingComplete: Boolean(parsed.onboardingComplete),
      profile: parsed.profile ? normalizeProfile(parsed.profile) : null,
      plan: parsed.plan ?? null,
      dailyLogs: parsed.dailyLogs ? normalizeDailyLogs(parsed.dailyLogs) : {},
      weightEntries: Array.isArray(parsed.weightEntries) ? parsed.weightEntries : [],
      sessionLogs: Array.isArray(parsed.sessionLogs) ? parsed.sessionLogs : [],
      exerciseHistory: parsed.exerciseHistory ?? {},
      settings: {
        units: parsed.settings.units === 'imperial' ? 'imperial' : 'metric',
        darkMode: Boolean(parsed.settings.darkMode),
        reminders: {
          ...DEFAULT_SETTINGS.reminders,
          ...(parsed.settings.reminders ?? {}),
        },
      },
    };
  } catch {
    return createSeedState();
  }
}

export function saveFitnessState(state: FitnessState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Gracefully handle quota errors so offline UI stays responsive
  }
}

export function clearFitnessStorage(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}
