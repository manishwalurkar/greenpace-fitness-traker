/**
 * Core TypeScript data models for GreenPace Fitness Tracker.
 * Designed to be 100% serializable to JSON for offline local storage
 * (web localStorage or React Native AsyncStorage).
 */

export type FitnessGoal = 'lose_fat' | 'build_muscle' | 'stay_fit';

export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';

export type EquipmentType =
  | 'none'
  | 'dumbbells'
  | 'resistance_bands'
  | 'bench'
  | 'pull_up_bar'
  | 'gym';

export type LimitationType =
  | 'none'
  | 'knee'
  | 'lower_back'
  | 'shoulder'
  | 'wrist'
  | 'ankle';

export type MedicalCondition =
  | 'none'
  | 'kidney_disease'
  | 'diabetes'
  | 'heart_condition'
  | 'other';

export type FoodPreference =
  | 'vegetarian'
  | 'eggetarian'
  | 'non_vegetarian'
  | 'vegan';

export type FoodAllergen =
  | 'none'
  | 'dairy'
  | 'eggs'
  | 'nuts'
  | 'soy'
  | 'gluten'
  | 'fish';

export type MealSlot =
  | 'breakfast'
  | 'mid_morning'
  | 'lunch'
  | 'pre_workout'
  | 'post_workout'
  | 'dinner';

export type UnitSystem = 'metric' | 'imperial';

export type TabId = 'home' | 'week' | 'diet' | 'progress' | 'profile';

export type ProgressRange = 'weekly' | 'monthly';

export type LogMetricType = 'steps' | 'water' | 'calories' | 'protein' | 'weight';

export type MuscleSplitGroup =
  | 'chest'
  | 'triceps'
  | 'back'
  | 'biceps'
  | 'legs'
  | 'shoulders'
  | 'core'
  | 'cardio'
  | 'mobility';

export interface DailyGoals {
  steps: number;
  waterMl: number; // Always stored canonically in milliliters
  caloriesBurned: number;
  workoutMinutes: number;
  proteinGrams: number | null; // null when safety rules restrict auto targets
  calorieIntakeTarget: number | null; // null when safety rules restrict auto targets
}

export interface UserProfile {
  name: string;
  age: number;
  heightCm: number; // Canonical storage in centimeters
  weightKg: number; // Canonical storage in kilograms
  goal: FitnessGoal;
  experience: ExperienceLevel;
  equipment: EquipmentType[];
  limitations: LimitationType[];
  medicalConditions: MedicalCondition[];
  isPregnant: boolean;
  foodPreference: FoodPreference;
  allergies: FoodAllergen[];
  goals: DailyGoals;
  createdAt: string;
}

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: string;
  splitGroups: MuscleSplitGroup[];
  equipment: EquipmentType[]; // Any one matches; 'none' means bodyweight
  avoidFor: LimitationType[]; // Limitations that contraindicate this move
  difficulty: 1 | 2 | 3; // 1 beginner, 2 intermediate, 3 advanced
  defaultSets: number;
  defaultReps: string; // e.g., "10-12 reps" or "40 sec"
  targetRepsNumber: number; // Used for overload progression check
  isTimed?: boolean;
  defaultSeconds?: number;
  defaultRestSec: number;
  caloriesPerMin: number;
  instructions: string;
  category: 'strength' | 'cardio' | 'core' | 'mobility';
  usesWeight: boolean;
}

export interface PlannedExercise {
  exerciseId: string;
  sets: number;
  reps: string;
  targetRepsNumber: number;
  restSec: number;
  isTimed?: boolean;
  durationSec?: number;
  /** Note displayed if this move was chosen as a joint-friendly pick */
  safetyNote?: string;
}

export interface WorkoutRoutineStep {
  name: string;
  duration: string;
  note: string;
}

export interface WorkoutDay {
  dayIndex: number; // 0 = Mon, 1 = Tue, ... 6 = Sun
  dayName: string;
  shortName: string;
  title: string;
  focus: string;
  isRestDay: boolean;
  estimatedMinutes: number;
  estimatedCalories: number;
  warmup: WorkoutRoutineStep[];
  exercises: PlannedExercise[];
  cooldown: WorkoutRoutineStep[];
  recoveryTips?: string[];
}

export interface WeeklyPlan {
  id: string;
  generatedAt: string;
  /** Adaptive difficulty offset from -1 (easier) to +2 (harder) */
  difficultyAdjustment: number;
  adjustmentReason: string;
  filteredOutCount: number;
  days: WorkoutDay[];
}

export interface SetLogEntry {
  setNumber: number;
  weightKg: number;
  reps: number;
  completed: boolean;
}

export interface ExerciseHistoryEntry {
  exerciseId: string;
  lastDate: string;
  lastWeightKg: number;
  lastReps: number;
  allSetsCompleted: boolean;
  suggestIncrease: boolean;
  suggestedNextKg: number;
}

export interface ExerciseResult {
  exerciseId: string;
  completedSets: number;
  targetSets: number;
  skipped: boolean;
  sets: SetLogEntry[];
  totalVolumeKg: number;
  suggestIncrease: boolean;
}

export interface WorkoutSessionLog {
  id: string;
  date: string; // YYYY-MM-DD
  completedAt: string; // ISO timestamp
  dayIndex: number;
  title: string;
  durationMinutes: number;
  caloriesBurned: number;
  completedExercises: number;
  skippedExercises: number;
  totalVolumeKg: number;
  results: ExerciseResult[];
}

export interface MealItem {
  id: string;
  slot: MealSlot;
  title: string;
  description: string;
  portionNote: string;
  proteinSources: string[];
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  allowedPreferences: FoodPreference[];
  allergens: Exclude<FoodAllergen, 'none'>[];
}

export interface DailyMealPlan {
  dayIndex: number; // 0 = Mon ... 6 = Sun
  dayName: string;
  shortName: string;
  isLighterDay: boolean;
  meals: MealItem[];
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
}

export interface DailyLog {
  date: string; // YYYY-MM-DD in local timezone
  steps: number;
  waterMl: number;
  caloriesBurned: number;
  workoutMinutes: number;
  workoutsCompleted: number;
  proteinGrams: number;
  checkedMealIds: string[];
  volumeKg: number;
}

export interface WeightEntry {
  date: string; // YYYY-MM-DD
  weightKg: number;
}

export interface ReminderSettings {
  enabled: boolean;
  time: string; // 24h "HH:mm", e.g., "07:30"
  waterReminders: boolean;
  lastTriggeredDate?: string;
}

export interface AppSettings {
  units: UnitSystem;
  darkMode: boolean;
  reminders: ReminderSettings;
}

export interface FitnessState {
  version: number;
  onboardingComplete: boolean;
  profile: UserProfile | null;
  plan: WeeklyPlan | null;
  dailyLogs: Record<string, DailyLog>;
  weightEntries: WeightEntry[];
  sessionLogs: WorkoutSessionLog[];
  exerciseHistory: Record<string, ExerciseHistoryEntry>;
  settings: AppSettings;
}

export const GOAL_LABELS: Record<FitnessGoal, string> = {
  lose_fat: 'Lose fat',
  build_muscle: 'Build muscle',
  stay_fit: 'Stay fit',
};

export const EXPERIENCE_LABELS: Record<ExperienceLevel, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};

export const EQUIPMENT_LABELS: Record<EquipmentType, string> = {
  none: 'Bodyweight only',
  dumbbells: 'Dumbbells',
  resistance_bands: 'Resistance bands',
  bench: 'Workout bench',
  pull_up_bar: 'Pull-up bar',
  gym: 'Full gym access',
};

export const LIMITATION_LABELS: Record<LimitationType, string> = {
  none: 'No injuries',
  knee: 'Knee sensitivity',
  lower_back: 'Lower back pain',
  shoulder: 'Shoulder issue',
  wrist: 'Wrist discomfort',
  ankle: 'Ankle limitation',
};

export const MEDICAL_CONDITION_LABELS: Record<MedicalCondition, string> = {
  none: 'None',
  kidney_disease: 'Kidney disease',
  diabetes: 'Diabetes',
  heart_condition: 'Heart condition',
  other: 'Other condition',
};

export const FOOD_PREF_LABELS: Record<FoodPreference, string> = {
  vegetarian: 'Vegetarian',
  eggetarian: 'Eggetarian',
  non_vegetarian: 'Non-vegetarian',
  vegan: 'Vegan',
};

export const ALLERGEN_LABELS: Record<FoodAllergen, string> = {
  none: 'No allergies',
  dairy: 'Dairy',
  eggs: 'Eggs',
  nuts: 'Nuts',
  soy: 'Soy',
  gluten: 'Gluten',
  fish: 'Fish',
};

export const MEAL_SLOT_LABELS: Record<MealSlot, string> = {
  breakfast: 'Breakfast',
  mid_morning: 'Mid-morning',
  lunch: 'Lunch',
  pre_workout: 'Pre-workout',
  post_workout: 'Post-workout',
  dinner: 'Dinner',
};
