/**
 * Weekly workout plan generator following the exact Monday–Sunday split:
 *  Mon: Chest & Triceps
 *  Tue: Back & Biceps
 *  Wed: Legs
 *  Thu: Shoulders & Core
 *  Fri: Chest & Back
 *  Sat: Arms, Core & Cardio
 *  Sun: Rest & Recovery
 *
 * Strictly excludes exercises that conflict with user injuries, matches equipment,
 * includes warm-up & cool-down on every gym day, and scales sets/reps to level & goal.
 */

import { EXERCISE_LIBRARY } from '../data/exerciseLibrary';
import { WEEKDAY_NAMES, WEEKDAY_SHORT } from './dates';
import { evaluateSafety, getCalorieIntakeTarget, getProteinTargetRange } from './safety';
import type {
  DailyGoals,
  EquipmentType,
  Exercise,
  ExperienceLevel,
  FitnessGoal,
  LimitationType,
  MedicalCondition,
  MuscleSplitGroup,
  PlannedExercise,
  UserProfile,
  WeeklyPlan,
  WorkoutDay,
  WorkoutRoutineStep,
  WorkoutSessionLog,
} from '../types/fitness';

/** Calculates sensible default daily goals while respecting medical/age/pregnancy safety rules. */
export function computeDefaultGoals(input: {
  goal: FitnessGoal;
  experience: ExperienceLevel;
  weightKg: number;
  heightCm: number;
  age: number;
  isPregnant: boolean;
  medicalConditions: MedicalCondition[];
}): DailyGoals {
  const safety = evaluateSafety({
    age: input.age,
    isPregnant: input.isPregnant,
    medicalConditions: input.medicalConditions,
  });

  const baseSteps = input.goal === 'lose_fat' ? 10000 : input.goal === 'stay_fit' ? 8000 : 7500;
  const baseWater = input.goal === 'build_muscle' ? 2800 : 2500;
  const baseCalories =
    input.goal === 'lose_fat' ? 480 : input.goal === 'build_muscle' ? 400 : 350;
  const baseMinutes =
    input.experience === 'advanced' ? 50 : input.experience === 'intermediate' ? 40 : 30;

  if (safety.restricted) {
    return {
      steps: baseSteps,
      waterMl: baseWater,
      caloriesBurned: baseCalories,
      workoutMinutes: baseMinutes,
      proteinGrams: null,
      calorieIntakeTarget: null,
    };
  }

  const proteinRange = getProteinTargetRange(input.weightKg, input.goal);
  const calorieIntakeTarget = getCalorieIntakeTarget(
    input.weightKg,
    input.heightCm,
    input.age,
    input.goal
  );

  return {
    steps: baseSteps,
    waterMl: baseWater,
    caloriesBurned: baseCalories,
    workoutMinutes: baseMinutes,
    proteinGrams: proteinRange.recommendedGrams,
    calorieIntakeTarget,
  };
}

/**
 * Evaluates recent workout sessions to gently adapt training volume.
 */
export function computeDifficultyAdjustment(sessions: WorkoutSessionLog[]): {
  adjustment: number;
  reason: string;
} {
  const recent = [...sessions]
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
    .slice(0, 5);

  if (recent.length === 0) {
    return {
      adjustment: 0,
      reason: 'Calibrated to your selected experience level.',
    };
  }

  let totalCompleted = 0;
  let totalSkipped = 0;
  recent.forEach((s) => {
    totalCompleted += s.completedExercises;
    totalSkipped += s.skippedExercises;
  });

  const total = totalCompleted + totalSkipped;
  if (total === 0) {
    return { adjustment: 0, reason: 'Steady pace based on your onboarding profile.' };
  }

  const ratio = totalCompleted / total;

  if (recent.length >= 3 && ratio >= 0.92) {
    return {
      adjustment: 1,
      reason: `Volume nudged up after completing ${Math.round(ratio * 100)}% of recent exercises.`,
    };
  }

  if (ratio < 0.65) {
    return {
      adjustment: -1,
      reason: `Volume eased slightly based on skipped exercises (${Math.round((1 - ratio) * 100)}% skipped).`,
    };
  }

  return {
    adjustment: 0,
    reason: `Holding steady at ${Math.round(ratio * 100)}% recent completion rate.`,
  };
}

export function isExerciseAllowed(
  exercise: Exercise,
  equipment: EquipmentType[],
  limitations: LimitationType[]
): { allowed: boolean; blockedByLimitation: boolean } {
  const activeLimitations = limitations.filter(
    (l): l is Exclude<LimitationType, 'none'> => l !== 'none'
  );
  const blockedByLimitation = exercise.avoidFor.some(
    (flag) => flag !== 'none' && activeLimitations.includes(flag)
  );
  if (blockedByLimitation) {
    return { allowed: false, blockedByLimitation: true };
  }

  const hasEquipment =
    exercise.equipment.includes('none') ||
    exercise.equipment.some((eq) => equipment.includes(eq));

  return { allowed: hasEquipment, blockedByLimitation: false };
}

interface DaySplitBlueprint {
  title: string;
  focus: string;
  isRestDay: boolean;
  slots: MuscleSplitGroup[];
  warmup: WorkoutRoutineStep[];
  cooldown: WorkoutRoutineStep[];
  recoveryTips?: string[];
}

export const WEEKLY_SPLIT_BLUEPRINTS: DaySplitBlueprint[] = [
  {
    title: 'Chest and Triceps',
    focus: 'Upper push strength',
    isRestDay: false,
    slots: ['chest', 'chest', 'chest', 'triceps', 'triceps', 'triceps'],
    warmup: [
      { name: 'Arm circles & shoulder rolls', duration: '2 min', note: 'Slow circles forward and backward' },
      { name: 'Band or wall chest openers', duration: '2 min', note: 'Open chest gently on each exhale' },
      { name: 'Light incline push-ups', duration: '2 min', note: '1 easy set of 8–10 reps' },
    ],
    cooldown: [
      { name: 'Doorway chest stretch', duration: '60 sec', note: '30 sec each side, easy breathing' },
      { name: 'Overhead tricep stretch', duration: '60 sec', note: 'Gentle pull behind the head' },
    ],
  },
  {
    title: 'Back and Biceps',
    focus: 'Upper pull & posture',
    isRestDay: false,
    slots: ['back', 'back', 'back', 'biceps', 'biceps', 'biceps'],
    warmup: [
      { name: 'Brisk march & arm swings', duration: '2 min', note: 'Wake up upper back and blood flow' },
      { name: 'Cat-cow spine mobility', duration: '2 min', note: 'Move smoothly with your breath' },
      { name: 'Light scapular squeezes', duration: '2 min', note: 'Pinch shoulder blades gently for 2 sec' },
    ],
    cooldown: [
      { name: 'Child’s pose lat stretch', duration: '60 sec', note: 'Reach arms long and relax shoulders' },
      { name: 'Seated forearm & bicep stretch', duration: '60 sec', note: '30 sec each arm' },
    ],
  },
  {
    title: 'Legs',
    focus: 'Quads, hamstrings & glutes',
    isRestDay: false,
    slots: ['legs', 'legs', 'legs', 'legs', 'legs', 'legs'],
    warmup: [
      { name: 'March in place', duration: '2 min', note: 'Raise knees smoothly to warm hips' },
      { name: 'Standing hip circles', duration: '2 min', note: 'Both directions, tall torso' },
      { name: 'Bodyweight glute bridges', duration: '2 min', note: '1 easy activation set of 10 reps' },
    ],
    cooldown: [
      { name: 'Standing quad stretch', duration: '60 sec', note: '30 sec per leg, hold a wall if needed' },
      { name: 'Seated hamstring & calf stretch', duration: '90 sec', note: 'Keep back long, no bouncing' },
    ],
  },
  {
    title: 'Shoulders and Core',
    focus: 'Stability, posture & abs',
    isRestDay: false,
    slots: ['shoulders', 'shoulders', 'shoulders', 'core', 'core', 'core'],
    warmup: [
      { name: 'Shoulder rolls & neck release', duration: '2 min', note: 'Keep jaw relaxed and breath steady' },
      { name: 'Wall shoulder slides', duration: '2 min', note: '8–10 slow controlled reps' },
      { name: 'Torso gentle twists', duration: '2 min', note: 'Loosen mid-back and obliques' },
    ],
    cooldown: [
      { name: 'Cross-body shoulder stretch', duration: '60 sec', note: '30 sec per side' },
      { name: 'Supine knee-to-chest relax', duration: '60 sec', note: 'Slow belly breaths' },
    ],
  },
  {
    title: 'Chest and Back',
    focus: 'Balanced upper body pairing',
    isRestDay: false,
    slots: ['chest', 'back', 'chest', 'back', 'chest', 'back'],
    warmup: [
      { name: 'Jumping-free brisk march', duration: '2 min', note: 'Lightly elevate heart rate' },
      { name: 'Arm swings across chest', duration: '2 min', note: 'Smooth rhythm to warm chest & lats' },
      { name: 'Thoracic spine rotations', duration: '2 min', note: '6 slow turns each direction' },
    ],
    cooldown: [
      { name: 'Wide chest & posture opener', duration: '60 sec', note: 'Interlace fingers softly behind hips' },
      { name: 'Upper back hug stretch', duration: '60 sec', note: 'Round upper back gently and breathe' },
    ],
  },
  {
    title: 'Arms, Core and Cardio',
    focus: 'Conditioning & finisher',
    isRestDay: false,
    slots: ['biceps', 'triceps', 'core', 'core', 'cardio', 'cardio'],
    warmup: [
      { name: 'Light side step touch', duration: '2 min', note: 'Easy pace to raise body temperature' },
      { name: 'Wrist & elbow circles', duration: '2 min', note: 'Prep arms smoothly before curls' },
      { name: 'Easy torso hinges', duration: '2 min', note: '8 calm reps activating your core' },
    ],
    cooldown: [
      { name: 'Easy walk to lower heart rate', duration: '2 min', note: 'Slow nasal breathing' },
      { name: 'Arms & side-body stretch', duration: '60 sec', note: '30 sec each side' },
    ],
  },
  {
    title: 'Rest & Recovery',
    focus: 'Active recovery & sleep',
    isRestDay: true,
    slots: [],
    warmup: [],
    cooldown: [],
    recoveryTips: [
      'Take an easy 20–30 minute walk outdoors to boost circulation without fatigue.',
      'Do 10 minutes of gentle full-body stretching focusing on tight hips, chest, and calves.',
      'Aim for 7–9 hours of restful sleep tonight to repair muscles for Monday.',
      'Keep drinking water steadily and enjoy a slightly lighter, balanced meal day.',
      'Sunday rest does NOT break your workout streak.',
    ],
  },
];

function tailorExercise(
  ex: Exercise,
  goal: FitnessGoal,
  experience: ExperienceLevel,
  adjustment: number,
  activeLimitations: LimitationType[]
): PlannedExercise {
  const baseSets =
    experience === 'advanced'
      ? ex.defaultSets + 1
      : experience === 'beginner'
        ? Math.max(2, ex.defaultSets - (ex.category === 'mobility' ? 0 : 1))
        : ex.defaultSets;

  const adjustedSets = Math.max(2, Math.min(5, baseSets + (adjustment > 0 ? 1 : adjustment < 0 ? -1 : 0)));

  let restSec = ex.defaultRestSec;
  if (goal === 'lose_fat') restSec = Math.max(30, restSec - 10);
  if (goal === 'build_muscle') restSec = restSec + 10;
  if (adjustment < 0) restSec += 10;

  let reps = ex.defaultReps;
  let targetRepsNumber = ex.targetRepsNumber;
  let durationSec = ex.defaultSeconds;

  if (ex.isTimed && ex.defaultSeconds) {
    const delta = adjustment * 10 + (experience === 'advanced' ? 10 : experience === 'beginner' ? -5 : 0);
    durationSec = Math.max(20, ex.defaultSeconds + delta);
    targetRepsNumber = durationSec;
    reps = `${durationSec} sec`;
  } else if (goal === 'build_muscle') {
    targetRepsNumber = Math.max(8, ex.targetRepsNumber + (adjustment > 0 ? 2 : 0));
    reps = `${targetRepsNumber} reps`;
  } else if (goal === 'lose_fat') {
    targetRepsNumber = Math.min(18, ex.targetRepsNumber + 2 + (adjustment > 0 ? 1 : 0));
    reps = `${targetRepsNumber} reps`;
  } else if (adjustment < 0) {
    targetRepsNumber = Math.max(6, ex.targetRepsNumber - 2);
    reps = `${targetRepsNumber} reps`;
  }

  let safetyNote: string | undefined;
  if (activeLimitations.length > 0 && ex.avoidFor.length === 0) {
    safetyNote = 'Joint-friendly option selected for your profile';
  }

  return {
    exerciseId: ex.id,
    sets: adjustedSets,
    reps,
    targetRepsNumber,
    restSec,
    isTimed: ex.isTimed,
    durationSec,
    safetyNote,
  };
}

/** Generates the 7-day Monday–Sunday personalized workout plan. */
export function generateWeeklyPlan(
  profile: UserProfile,
  sessionLogs: WorkoutSessionLog[] = [],
  forceAdjustment?: number
): WeeklyPlan {
  const activeLimitations = profile.limitations.filter((l) => l !== 'none');
  let filteredOutCount = 0;

  const eligiblePool = EXERCISE_LIBRARY.filter((ex) => {
    const { allowed, blockedByLimitation } = isExerciseAllowed(
      ex,
      profile.equipment,
      profile.limitations
    );
    if (blockedByLimitation) filteredOutCount += 1;
    return allowed;
  });

  const safePool =
    eligiblePool.length >= 6
      ? eligiblePool
      : EXERCISE_LIBRARY.filter((ex) => ex.avoidFor.length === 0);

  const maxDifficulty =
    profile.experience === 'beginner' ? 1 : profile.experience === 'intermediate' ? 2 : 3;

  const { adjustment: autoAdj, reason } = computeDifficultyAdjustment(sessionLogs);
  const difficultyAdjustment = forceAdjustment !== undefined ? forceAdjustment : autoAdj;

  // Beginners get 5 exercises/day; intermediate & advanced get 6 exercises/day
  const exercisesPerDay = profile.experience === 'beginner' ? 5 : 6;

  const days: WorkoutDay[] = WEEKLY_SPLIT_BLUEPRINTS.map((bp, dayIndex) => {
    const dayName = WEEKDAY_NAMES[dayIndex];
    const shortName = WEEKDAY_SHORT[dayIndex];

    if (bp.isRestDay) {
      return {
        dayIndex,
        dayName,
        shortName,
        title: bp.title,
        focus: bp.focus,
        isRestDay: true,
        estimatedMinutes: 0,
        estimatedCalories: 0,
        warmup: [],
        exercises: [],
        cooldown: [],
        recoveryTips: bp.recoveryTips,
      };
    }

    const chosen: Exercise[] = [];
    const targetSlots = bp.slots.slice(0, exercisesPerDay);

    for (const group of targetSlots) {
      // Find unused candidate matching this split group first
      const candidates = safePool
        .filter((ex) => !chosen.some((c) => c.id === ex.id))
        .sort((a, b) => {
          const matchA = a.splitGroups.includes(group) ? 10 : 0;
          const matchB = b.splitGroups.includes(group) ? 10 : 0;
          const diffA = a.difficulty <= maxDifficulty ? 2 : -1;
          const diffB = b.difficulty <= maxDifficulty ? 2 : -1;
          const tieA = ((a.name.length * 5 + dayIndex * 7) % 3) * 0.1;
          const tieB = ((b.name.length * 5 + dayIndex * 7) % 3) * 0.1;
          return matchB + diffB + tieB - (matchA + diffA + tieA);
        });

      if (candidates.length > 0) {
        chosen.push(candidates[0]);
      }
    }

    // If a day still has fewer than 5 due to very tight restrictions, fill with safest mobility/core
    if (chosen.length < 5) {
      const fillers = EXERCISE_LIBRARY.filter(
        (ex) => ex.avoidFor.length === 0 && !chosen.some((c) => c.id === ex.id)
      );
      for (const f of fillers) {
        if (chosen.length >= 5) break;
        chosen.push(f);
      }
    }

    const planned = chosen.map((ex) =>
      tailorExercise(ex, profile.goal, profile.experience, difficultyAdjustment, activeLimitations)
    );

    const { estimatedMinutes, estimatedCalories } = estimateWorkoutTotals(planned);

    return {
      dayIndex,
      dayName,
      shortName,
      title: bp.title,
      focus: bp.focus,
      isRestDay: false,
      estimatedMinutes,
      estimatedCalories,
      warmup: bp.warmup,
      exercises: planned,
      cooldown: bp.cooldown,
    };
  });

  return {
    id: `plan_${Date.now()}`,
    generatedAt: new Date().toISOString(),
    difficultyAdjustment,
    adjustmentReason:
      forceAdjustment !== undefined
        ? forceAdjustment > 0
          ? 'Difficulty nudged up manually.'
          : forceAdjustment < 0
            ? 'Difficulty lowered manually.'
            : 'Reset to your baseline experience level.'
        : reason,
    filteredOutCount,
    days,
  };
}

export function estimateWorkoutTotals(exercises: PlannedExercise[]): {
  estimatedMinutes: number;
  estimatedCalories: number;
} {
  let totalSeconds = 6 * 60 + 2 * 60; // warm-up + cool-down baseline
  let totalCalories = 25;

  exercises.forEach((p) => {
    const ex = EXERCISE_LIBRARY.find((e) => e.id === p.exerciseId);
    const workSec = p.isTimed && p.durationSec ? p.durationSec : 35;
    const exTotalSec = p.sets * workSec + Math.max(0, p.sets - 1) * p.restSec;
    totalSeconds += exTotalSec;
    totalCalories += (exTotalSec / 60) * (ex?.caloriesPerMin ?? 5.5);
  });

  return {
    estimatedMinutes: Math.max(15, Math.round(totalSeconds / 60)),
    estimatedCalories: Math.round(totalCalories),
  };
}
