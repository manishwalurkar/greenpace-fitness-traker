/**
 * Onboarding Wizard — 4-step offline setup collecting:
 *  1. Name, age, height, weight
 *  2. Goal (lose fat, build muscle, stay fit) & experience level
 *  3. Equipment, injuries, medical conditions & pregnancy safety check
 *  4. Food preference (veg, eggetarian, non-veg, vegan) & food allergies
 */

import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Dumbbell, ShieldAlert, ShieldCheck } from 'lucide-react';
import {
  ALLERGEN_LABELS,
  EQUIPMENT_LABELS,
  EXPERIENCE_LABELS,
  FOOD_PREF_LABELS,
  GOAL_LABELS,
  LIMITATION_LABELS,
  MEDICAL_CONDITION_LABELS,
  type EquipmentType,
  type ExperienceLevel,
  type FitnessGoal,
  type FoodAllergen,
  type FoodPreference,
  type LimitationType,
  type MedicalCondition,
  type UnitSystem,
  type UserProfile,
} from '../types/fitness';
import { computeDefaultGoals } from '../utils/planGenerator';
import { toLocalDateKey } from '../utils/dates';
import { evaluateSafety } from '../utils/safety';
import { cmToFeetInches, displayToKg, feetInchesToCm, kgToDisplay } from '../utils/units';

interface OnboardingScreenProps {
  units: UnitSystem;
  onChangeUnits: (units: UnitSystem) => void;
  onComplete: (profile: UserProfile) => void;
  onLoadSample: () => void;
  onCancel?: () => void;
}

const GOALS: { id: FitnessGoal; desc: string }[] = [
  { id: 'lose_fat', desc: 'Higher step target, leaner portions, 1.6–2.2 g/kg protein guidance.' },
  { id: 'build_muscle', desc: 'Strength focus, longer rest, generous portions & progressive overload.' },
  { id: 'stay_fit', desc: 'Balanced split, mobility, and 1.2–1.6 g/kg protein guidance.' },
];

const LEVELS: { id: ExperienceLevel; desc: string }[] = [
  { id: 'beginner', desc: '5 exercises/day, lighter volume.' },
  { id: 'intermediate', desc: '6 exercises/day, steady pace.' },
  { id: 'advanced', desc: '6 exercises/day, extra sets.' },
];

const EQUIPMENT_LIST: EquipmentType[] = [
  'none',
  'dumbbells',
  'resistance_bands',
  'bench',
  'pull_up_bar',
  'gym',
];

const LIMITATION_LIST: LimitationType[] = [
  'none',
  'knee',
  'lower_back',
  'shoulder',
  'wrist',
  'ankle',
];

const MEDICAL_LIST: MedicalCondition[] = [
  'none',
  'kidney_disease',
  'diabetes',
  'heart_condition',
  'other',
];

const FOOD_PREFS: FoodPreference[] = [
  'vegetarian',
  'eggetarian',
  'non_vegetarian',
  'vegan',
];

const ALLERGEN_LIST: FoodAllergen[] = [
  'none',
  'dairy',
  'eggs',
  'nuts',
  'soy',
  'gluten',
  'fish',
];

export function OnboardingScreen({
  units,
  onChangeUnits,
  onComplete,
  onLoadSample,
  onCancel,
}: OnboardingScreenProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [name, setName] = useState('');
  const [age, setAge] = useState('28');
  const [heightCm, setHeightCm] = useState('170');
  const [heightFt, setHeightFt] = useState('5');
  const [heightIn, setHeightIn] = useState('7');
  const [weightInput, setWeightInput] = useState(units === 'imperial' ? '150' : '68');
  const [goal, setGoal] = useState<FitnessGoal>('stay_fit');
  const [experience, setExperience] = useState<ExperienceLevel>('beginner');
  const [equipment, setEquipment] = useState<EquipmentType[]>(['none', 'dumbbells']);
  const [limitations, setLimitations] = useState<LimitationType[]>(['none']);
  const [medicalConditions, setMedicalConditions] = useState<MedicalCondition[]>(['none']);
  const [isPregnant, setIsPregnant] = useState(false);
  const [foodPreference, setFoodPreference] = useState<FoodPreference>('vegetarian');
  const [allergies, setAllergies] = useState<FoodAllergen[]>(['none']);
  const [error, setError] = useState('');

  const liveSafety = evaluateSafety({
    age: Number(age) || 28,
    isPregnant,
    medicalConditions,
  });

  const handleUnitSwitch = (next: UnitSystem) => {
    if (next === units) return;
    const currentWeightKg = displayToKg(Number(weightInput) || 68, units);
    setWeightInput(String(kgToDisplay(currentWeightKg, next)));
    if (next === 'imperial') {
      const { feet, inches } = cmToFeetInches(Number(heightCm) || 170);
      setHeightFt(String(feet));
      setHeightIn(String(inches));
    } else {
      setHeightCm(String(feetInchesToCm(Number(heightFt) || 5, Number(heightIn) || 7)));
    }
    onChangeUnits(next);
  };

  function toggleMulti<T extends string>(
    list: T[],
    item: T,
    noneKey: T,
    setter: (next: T[]) => void
  ) {
    if (item === noneKey) {
      setter([noneKey]);
      return;
    }
    const cleaned = list.filter((x) => x !== noneKey);
    const next = cleaned.includes(item)
      ? cleaned.filter((x) => x !== item)
      : [...cleaned, item];
    setter(next.length === 0 ? [noneKey] : next);
  }

  const handleNext = () => {
    setError('');
    if (step === 1) {
      if (!name.trim()) {
        setError('Please enter your first name.');
        return;
      }
      const parsedAge = Number(age);
      if (!Number.isFinite(parsedAge) || parsedAge < 10 || parsedAge > 100) {
        setError('Please enter a valid age between 10 and 100.');
        return;
      }
      const parsedWeight = Number(weightInput);
      if (!Number.isFinite(parsedWeight) || parsedWeight <= 0) {
        setError('Please enter a valid weight.');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      setStep(3);
    } else if (step === 3) {
      setStep(4);
    } else {
      const finalHeightCm =
        units === 'imperial'
          ? feetInchesToCm(Number(heightFt) || 5, Number(heightIn) || 7)
          : Math.max(120, Math.min(240, Math.round(Number(heightCm) || 170)));
      const finalWeightKg = Math.max(
        25,
        Math.min(300, displayToKg(Number(weightInput) || 68, units))
      );
      const finalAge = Math.round(Number(age));

      onComplete({
        name: name.trim(),
        age: finalAge,
        heightCm: finalHeightCm,
        weightKg: finalWeightKg,
        goal,
        experience,
        equipment,
        limitations,
        medicalConditions,
        isPregnant,
        foodPreference,
        allergies,
        goals: computeDefaultGoals({
          goal,
          experience,
          weightKg: finalWeightKg,
          heightCm: finalHeightCm,
          age: finalAge,
          isPregnant,
          medicalConditions,
        }),
        createdAt: toLocalDateKey(),
      });
    }
  };

  return (
    <div className="min-h-screen bg-white text-neutral-900 dark:bg-[#0b1110] dark:text-neutral-100">
      <div className="mx-auto flex min-h-screen w-full max-w-xl flex-col px-5 py-8 sm:py-10">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-600 text-white">
              <Dumbbell className="h-5 w-5" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight">GreenPace</span>
          </div>

          <div className="grid grid-cols-2 rounded-lg bg-neutral-100 p-0.5 text-xs font-medium dark:bg-neutral-800">
            <button
              type="button"
              onClick={() => handleUnitSwitch('metric')}
              className={`min-h-[34px] rounded-md px-2.5 transition-colors ${
                units === 'metric'
                  ? 'bg-white text-neutral-900 shadow-xs dark:bg-neutral-900 dark:text-neutral-100'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              kg / cm
            </button>
            <button
              type="button"
              onClick={() => handleUnitSwitch('imperial')}
              className={`min-h-[34px] rounded-md px-2.5 transition-colors ${
                units === 'imperial'
                  ? 'bg-white text-neutral-900 shadow-xs dark:bg-neutral-900 dark:text-neutral-100'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              lb / ft
            </button>
          </div>
        </div>

        {/* Progress indicator */}
        <div className="mt-7">
          <div className="flex items-center justify-between text-xs font-medium text-neutral-500 dark:text-neutral-400">
            <span>Step {step} of 4</span>
            <span>
              {step === 1
                ? 'Your basics'
                : step === 2
                  ? 'Goal & level'
                  : step === 3
                    ? 'Equipment & health'
                    : 'Diet & allergies'}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
            <div
              className="h-full rounded-full bg-green-600 transition-all duration-300 dark:bg-green-500"
              style={{ width: `${(step / 4) * 100}%` }}
            />
          </div>
        </div>

        {/* Step Body */}
        <div className="mt-7 flex-1">
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  Welcome to GreenPace
                </h1>
                <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">
                  Works 100% offline with no login. Plans are general guidance, not medical advice.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label htmlFor="onboard-name" className="mb-1.5 block text-sm font-medium">
                    First name
                  </label>
                  <input
                    id="onboard-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aarav"
                    className="min-h-[50px] w-full rounded-xl border border-neutral-300 bg-white px-4 text-base dark:border-neutral-700 dark:bg-[#131c1a]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="onboard-age" className="mb-1.5 block text-sm font-medium">
                      Age
                    </label>
                    <input
                      id="onboard-age"
                      type="number"
                      inputMode="numeric"
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      className="min-h-[50px] w-full rounded-xl border border-neutral-300 bg-white px-4 text-base tabular-nums dark:border-neutral-700 dark:bg-[#131c1a]"
                    />
                  </div>
                  <div>
                    <label htmlFor="onboard-weight" className="mb-1.5 block text-sm font-medium">
                      Weight ({units === 'imperial' ? 'lb' : 'kg'})
                    </label>
                    <input
                      id="onboard-weight"
                      type="number"
                      inputMode="decimal"
                      step="0.1"
                      value={weightInput}
                      onChange={(e) => setWeightInput(e.target.value)}
                      className="min-h-[50px] w-full rounded-xl border border-neutral-300 bg-white px-4 text-base tabular-nums dark:border-neutral-700 dark:bg-[#131c1a]"
                    />
                  </div>
                </div>

                {units === 'metric' ? (
                  <div>
                    <label htmlFor="onboard-height" className="mb-1.5 block text-sm font-medium">
                      Height (cm)
                    </label>
                    <input
                      id="onboard-height"
                      type="number"
                      inputMode="numeric"
                      value={heightCm}
                      onChange={(e) => setHeightCm(e.target.value)}
                      className="min-h-[50px] w-full rounded-xl border border-neutral-300 bg-white px-4 text-base tabular-nums dark:border-neutral-700 dark:bg-[#131c1a]"
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="onboard-ft" className="mb-1.5 block text-sm font-medium">
                        Height (ft)
                      </label>
                      <input
                        id="onboard-ft"
                        type="number"
                        inputMode="numeric"
                        value={heightFt}
                        onChange={(e) => setHeightFt(e.target.value)}
                        className="min-h-[50px] w-full rounded-xl border border-neutral-300 bg-white px-4 text-base tabular-nums dark:border-neutral-700 dark:bg-[#131c1a]"
                      />
                    </div>
                    <div>
                      <label htmlFor="onboard-in" className="mb-1.5 block text-sm font-medium">
                        Inches
                      </label>
                      <input
                        id="onboard-in"
                        type="number"
                        inputMode="numeric"
                        min="0"
                        max="11"
                        value={heightIn}
                        onChange={(e) => setHeightIn(e.target.value)}
                        className="min-h-[50px] w-full rounded-xl border border-neutral-300 bg-white px-4 text-base tabular-nums dark:border-neutral-700 dark:bg-[#131c1a]"
                      />
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={onLoadSample}
                className="text-sm font-medium text-green-700 hover:underline dark:text-green-400"
              >
                Or skip setup and explore with sample data
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  Goal & experience
                </h1>
                <p className="mt-1.5 text-sm text-neutral-600 dark:text-neutral-400">
                  Adjusts your weekly split sets, reps, rest times, and meal portions.
                </p>
              </div>

              <div className="space-y-2.5">
                {GOALS.map((g) => {
                  const selected = goal === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setGoal(g.id)}
                      className={`flex min-h-[68px] w-full items-center justify-between rounded-2xl border p-4 text-left transition-colors ${
                        selected
                          ? 'border-green-600 bg-green-50/70 dark:border-green-500 dark:bg-green-950/30'
                          : 'border-neutral-200 bg-neutral-50/60 hover:border-neutral-300 dark:border-neutral-800 dark:bg-[#131c1a]'
                      }`}
                    >
                      <div>
                        <p className="font-semibold text-neutral-900 dark:text-neutral-100">
                          {GOAL_LABELS[g.id]}
                        </p>
                        <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400">
                          {g.desc}
                        </p>
                      </div>
                      {selected && (
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-green-600 text-white">
                          <Check className="h-4 w-4" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div>
                <p className="mb-2.5 text-sm font-semibold">Experience level</p>
                <div className="grid grid-cols-3 gap-2">
                  {LEVELS.map((l) => {
                    const selected = experience === l.id;
                    return (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => setExperience(l.id)}
                        className={`min-h-[64px] rounded-xl border p-2.5 text-center transition-colors ${
                          selected
                            ? 'border-green-600 bg-green-600 text-white dark:border-green-500'
                            : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-300 dark:border-neutral-800 dark:bg-[#131c1a] dark:text-neutral-300'
                        }`}
                      >
                        <p className="text-sm font-semibold">{EXPERIENCE_LABELS[l.id]}</p>
                        <p className={`mt-0.5 text-[11px] ${selected ? 'text-green-100' : 'text-neutral-500 dark:text-neutral-400'}`}>
                          {l.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  Equipment & health check
                </h1>
                <p className="mt-1.5 text-sm text-neutral-600 dark:text-neutral-400">
                  Used to safely filter exercises and apply medical precautions.
                </p>
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold">Available equipment</p>
                <div className="grid grid-cols-2 gap-2">
                  {EQUIPMENT_LIST.map((item) => {
                    const selected = equipment.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleMulti(equipment, item, 'none', setEquipment)}
                        className={`flex min-h-[46px] items-center justify-between rounded-xl border px-3 text-sm font-medium ${
                          selected
                            ? 'border-green-600 bg-green-50 text-green-900 dark:border-green-500 dark:bg-green-950/35 dark:text-green-200'
                            : 'border-neutral-200 bg-neutral-50 text-neutral-700 dark:border-neutral-800 dark:bg-[#131c1a] dark:text-neutral-300'
                        }`}
                      >
                        <span className="truncate">{EQUIPMENT_LABELS[item]}</span>
                        {selected && <Check className="h-4 w-4 shrink-0 text-green-600" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
                  <ShieldCheck className="h-4 w-4 text-green-600 dark:text-green-400" />
                  <span>Injuries</span>
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {LIMITATION_LIST.map((item) => {
                    const selected = limitations.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleMulti(limitations, item, 'none', setLimitations)}
                        className={`flex min-h-[46px] items-center justify-between rounded-xl border px-3 text-sm font-medium ${
                          selected
                            ? 'border-green-600 bg-green-50 text-green-900 dark:border-green-500 dark:bg-green-950/35 dark:text-green-200'
                            : 'border-neutral-200 bg-neutral-50 text-neutral-700 dark:border-neutral-800 dark:bg-[#131c1a] dark:text-neutral-300'
                        }`}
                      >
                        <span className="truncate">{LIMITATION_LABELS[item]}</span>
                        {selected && <Check className="h-4 w-4 shrink-0 text-green-600" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold">Medical conditions</p>
                <div className="flex flex-wrap gap-2">
                  {MEDICAL_LIST.map((item) => {
                    const selected = medicalConditions.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() =>
                          toggleMulti(medicalConditions, item, 'none', setMedicalConditions)
                        }
                        className={`min-h-[42px] rounded-xl border px-3.5 text-xs font-medium ${
                          selected
                            ? 'border-green-600 bg-green-50 text-green-900 dark:border-green-500 dark:bg-green-950/35 dark:text-green-200'
                            : 'border-neutral-200 bg-neutral-50 text-neutral-700 dark:border-neutral-800 dark:bg-[#131c1a] dark:text-neutral-300'
                        }`}
                      >
                        {MEDICAL_CONDITION_LABELS[item]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex min-h-[48px] cursor-pointer items-center justify-between rounded-xl border border-neutral-200 bg-neutral-50 px-4 dark:border-neutral-800 dark:bg-[#131c1a]">
                <span className="text-sm font-medium">Currently pregnant</span>
                <input
                  type="checkbox"
                  checked={isPregnant}
                  onChange={(e) => setIsPregnant(e.target.checked)}
                  className="h-5 w-5 accent-green-600"
                />
              </label>

              {liveSafety.restricted && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-neutral-300 bg-neutral-50 p-3.5 text-xs dark:border-neutral-700 dark:bg-neutral-900">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-neutral-800 dark:text-neutral-200" />
                  <p className="leading-relaxed text-neutral-700 dark:text-neutral-300">
                    {liveSafety.guidance}
                  </p>
                </div>
              )}
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  Diet & allergies
                </h1>
                <p className="mt-1.5 text-sm text-neutral-600 dark:text-neutral-400">
                  Your 7-day meal plan and protein suggestions will strictly match these preferences.
                </p>
              </div>

              <div>
                <p className="mb-2.5 text-sm font-semibold">Food preference</p>
                <div className="grid grid-cols-2 gap-2.5">
                  {FOOD_PREFS.map((pref) => {
                    const selected = foodPreference === pref;
                    return (
                      <button
                        key={pref}
                        type="button"
                        onClick={() => setFoodPreference(pref)}
                        className={`flex min-h-[52px] items-center justify-between rounded-xl border px-4 text-sm font-semibold ${
                          selected
                            ? 'border-green-600 bg-green-600 text-white dark:border-green-500'
                            : 'border-neutral-200 bg-neutral-50 text-neutral-800 dark:border-neutral-800 dark:bg-[#131c1a] dark:text-neutral-200'
                        }`}
                      >
                        <span>{FOOD_PREF_LABELS[pref]}</span>
                        {selected && <Check className="h-4 w-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2.5 text-sm font-semibold">Food allergies (excluded automatically)</p>
                <div className="flex flex-wrap gap-2">
                  {ALLERGEN_LIST.map((item) => {
                    const selected = allergies.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleMulti(allergies, item, 'none', setAllergies)}
                        className={`min-h-[44px] rounded-xl border px-4 text-sm font-medium ${
                          selected
                            ? 'border-green-600 bg-green-50 text-green-900 dark:border-green-500 dark:bg-green-950/35 dark:text-green-200'
                            : 'border-neutral-200 bg-neutral-50 text-neutral-700 dark:border-neutral-800 dark:bg-[#131c1a] dark:text-neutral-300'
                        }`}
                      >
                        {ALLERGEN_LABELS[item]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-4 text-xs leading-relaxed text-neutral-600 dark:border-neutral-800 dark:bg-[#131c1a] dark:text-neutral-400">
                Disclaimer: GreenPace provides general fitness and nutrition guidance, not medical advice. Stop exercising immediately if you feel sharp pain, chest pain, or dizziness.
              </div>
            </div>
          )}

          {error && (
            <p className="mt-4 text-sm font-medium text-red-600 dark:text-red-400">{error}</p>
          )}
        </div>

        {/* Footer buttons */}
        <div className="mt-8 flex items-center gap-3 pt-4">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((step - 1) as 1 | 2 | 3)}
              className="flex min-h-[52px] items-center justify-center gap-1.5 rounded-xl border border-neutral-200 px-5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
          ) : onCancel ? (
            <button
              type="button"
              onClick={onCancel}
              className="flex min-h-[52px] items-center justify-center rounded-xl border border-neutral-200 px-5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              Cancel
            </button>
          ) : null}

          <button
            type="button"
            onClick={handleNext}
            className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-xl bg-green-600 px-5 text-base font-semibold text-white transition-colors hover:bg-green-700 dark:hover:bg-green-500"
          >
            <span>{step === 4 ? 'Create my plan' : 'Continue'}</span>
            {step < 4 && <ArrowRight className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}
