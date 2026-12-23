/**
 * Safety rules, medical guidance checks, and daily nutrition/protein target calculator.
 * Enforces:
 * - General guidance disclaimer (not medical advice)
 * - No automatic calorie or protein targets for users under 18, pregnant,
 *   or with kidney disease, diabetes, or heart conditions.
 */

import type { FitnessGoal, MedicalCondition, UserProfile } from '../types/fitness';

export interface SafetyAssessment {
  restricted: boolean;
  reasons: string[];
  headline: string;
  guidance: string;
}

const RESTRICTED_CONDITIONS: MedicalCondition[] = [
  'kidney_disease',
  'diabetes',
  'heart_condition',
];

export function evaluateSafety(input: {
  age: number;
  isPregnant: boolean;
  medicalConditions: MedicalCondition[];
}): SafetyAssessment {
  const reasons: string[] = [];

  if (input.age < 18) {
    reasons.push('under 18 years old');
  }
  if (input.isPregnant) {
    reasons.push('pregnant');
  }
  if (input.medicalConditions.includes('kidney_disease')) {
    reasons.push('kidney disease');
  }
  if (input.medicalConditions.includes('diabetes')) {
    reasons.push('diabetes');
  }
  if (input.medicalConditions.includes('heart_condition')) {
    reasons.push('heart condition');
  }

  if (reasons.length === 0) {
    return {
      restricted: false,
      reasons: [],
      headline: 'General fitness guidance',
      guidance:
        'Workout and nutrition targets are general guidance, not medical advice. Stop immediately if you feel sharp pain, chest pain, or dizziness.',
    };
  }

  return {
    restricted: true,
    reasons,
    headline: 'Please consult a doctor or dietitian',
    guidance: `Because you indicated: ${reasons.join(', ')}, automatic calorie and protein targets are turned off. Please speak with a doctor or registered dietitian before starting a structured exercise or nutrition plan. Stop immediately if you feel sharp pain, chest pain, or dizziness.`,
  };
}

export function getProteinTargetRange(
  weightKg: number,
  goal: FitnessGoal
): { minGrams: number; maxGrams: number; recommendedGrams: number; multiplierLabel: string } {
  // 1.2–1.6 g/kg for general fitness (stay_fit)
  // 1.6–2.2 g/kg for build_muscle or lose_fat
  const [minMult, maxMult] = goal === 'stay_fit' ? [1.2, 1.6] : [1.6, 2.2];
  const midMult = goal === 'build_muscle' ? 1.9 : goal === 'lose_fat' ? 1.8 : 1.4;
  const safeWeight = Math.max(35, weightKg);

  return {
    minGrams: Math.round(safeWeight * minMult),
    maxGrams: Math.round(safeWeight * maxMult),
    recommendedGrams: Math.round(safeWeight * midMult),
    multiplierLabel: `${minMult}–${maxMult} g/kg`,
  };
}

export function getCalorieIntakeTarget(
  weightKg: number,
  heightCm: number,
  age: number,
  goal: FitnessGoal
): number {
  // Neutral Mifflin-St Jeor estimate with light-moderate activity factor
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age - 40;
  const maintenance = Math.max(1500, Math.round(bmr * 1.45));
  if (goal === 'lose_fat') return Math.max(1400, maintenance - 350);
  if (goal === 'build_muscle') return maintenance + 250;
  return maintenance;
}

export function getProfileSafety(profile: UserProfile): SafetyAssessment {
  return evaluateSafety({
    age: profile.age,
    isPregnant: profile.isPregnant,
    medicalConditions: profile.medicalConditions,
  });
}

export const TRAINING_TIPS = [
  {
    title: 'Warm up for 5–10 minutes',
    detail: 'Loosen your joints and raise your heart rate lightly before your first working set.',
  },
  {
    title: 'Learn form before adding weight',
    detail: 'Use smooth, controlled reps first. Small weight increases work best once form feels steady.',
  },
  {
    title: 'Aim for 7–9 hours of sleep',
    detail: 'Muscles recover and grow strongest while you sleep, keeping energy steady for your next session.',
  },
  {
    title: 'Stay consistently hydrated',
    detail: 'Sip water before, during, and after your workout to support focus and joint comfort.',
  },
  {
    title: 'Progress gradually',
    detail: 'Add small increments (like +2.5 kg / +5 lb) only after completing all target sets and reps cleanly.',
  },
  {
    title: 'Listen to warning signs',
    detail: 'Stop exercising immediately if you ever feel sharp pain, chest pain, or dizziness.',
  },
] as const;
