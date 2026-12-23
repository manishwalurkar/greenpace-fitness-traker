/**
 * Screen 6 — Profile & Settings
 * Allows editing all onboarding details (including medical conditions, pregnancy,
 * food preference, allergies), daily goals, reminders, kg/lb switch, dark mode,
 * extra training/safety tips, and offline storage management.
 */

import { useState } from 'react';
import { Bell, Check, Moon, RotateCcw, ShieldCheck, Sun, Trash2 } from 'lucide-react';
import {
  ALLERGEN_LABELS,
  EQUIPMENT_LABELS,
  EXPERIENCE_LABELS,
  FOOD_PREF_LABELS,
  GOAL_LABELS,
  LIMITATION_LABELS,
  MEDICAL_CONDITION_LABELS,
  type AppSettings,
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
import {
  getNextReminderLabel,
  getNotificationPermission,
  requestNotificationPermission,
  showLocalReminder,
} from '../utils/reminders';
import { evaluateSafety, TRAINING_TIPS } from '../utils/safety';
import { displayToMl, mlToDisplay, waterUnitLabel } from '../utils/units';

interface ProfileScreenProps {
  profile: UserProfile;
  settings: AppSettings;
  onUpdateProfile: (profile: UserProfile) => void;
  onUpdateSettings: (settings: AppSettings) => void;
  onLoadSampleData: () => void;
  onResetAllData: () => void;
  onReopenOnboarding: () => void;
}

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

const FOOD_PREF_LIST: FoodPreference[] = [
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

export function ProfileScreen({
  profile,
  settings,
  onUpdateProfile,
  onUpdateSettings,
  onLoadSampleData,
  onResetAllData,
  onReopenOnboarding,
}: ProfileScreenProps) {
  const [name, setName] = useState(profile.name);
  const [age, setAge] = useState(String(profile.age));
  const [goal, setGoal] = useState<FitnessGoal>(profile.goal);
  const [experience, setExperience] = useState<ExperienceLevel>(profile.experience);
  const [equipment, setEquipment] = useState<EquipmentType[]>(profile.equipment);
  const [limitations, setLimitations] = useState<LimitationType[]>(profile.limitations);
  const [medicalConditions, setMedicalConditions] = useState<MedicalCondition[]>(
    profile.medicalConditions
  );
  const [isPregnant, setIsPregnant] = useState(profile.isPregnant);
  const [foodPreference, setFoodPreference] = useState<FoodPreference>(profile.foodPreference);
  const [allergies, setAllergies] = useState<FoodAllergen[]>(profile.allergies);

  const [stepsGoal, setStepsGoal] = useState(String(profile.goals.steps));
  const [waterGoal, setWaterGoal] = useState(
    String(mlToDisplay(profile.goals.waterMl, settings.units))
  );
  const [caloriesGoal, setCaloriesGoal] = useState(String(profile.goals.caloriesBurned));
  const [minutesGoal, setMinutesGoal] = useState(String(profile.goals.workoutMinutes));

  const [savedNotice, setSavedNotice] = useState(false);
  const [reminderStatus, setReminderStatus] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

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

  const handleUnitToggle = (nextUnits: UnitSystem) => {
    if (nextUnits === settings.units) return;
    const canonicalWaterMl = displayToMl(
      Number(waterGoal) || profile.goals.waterMl,
      settings.units
    );
    setWaterGoal(String(mlToDisplay(canonicalWaterMl, nextUnits)));
    onUpdateSettings({ ...settings, units: nextUnits });
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAge = Math.max(10, Math.min(100, Math.round(Number(age) || profile.age)));
    const safety = evaluateSafety({
      age: parsedAge,
      isPregnant,
      medicalConditions,
    });
    const recomputed = computeDefaultGoals({
      goal,
      experience,
      weightKg: profile.weightKg,
      heightCm: profile.heightCm,
      age: parsedAge,
      isPregnant,
      medicalConditions,
    });

    const updated: UserProfile = {
      ...profile,
      name: name.trim() || profile.name,
      age: parsedAge,
      goal,
      experience,
      equipment,
      limitations,
      medicalConditions,
      isPregnant,
      foodPreference,
      allergies,
      goals: {
        steps: Math.max(1000, Math.round(Number(stepsGoal) || recomputed.steps)),
        waterMl: Math.max(
          500,
          displayToMl(
            Number(waterGoal) || mlToDisplay(recomputed.waterMl, settings.units),
            settings.units
          )
        ),
        caloriesBurned: Math.max(100, Math.round(Number(caloriesGoal) || recomputed.caloriesBurned)),
        workoutMinutes: Math.max(10, Math.round(Number(minutesGoal) || recomputed.workoutMinutes)),
        proteinGrams: safety.restricted ? null : recomputed.proteinGrams,
        calorieIntakeTarget: safety.restricted ? null : recomputed.calorieIntakeTarget,
      },
    };
    onUpdateProfile(updated);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2600);
  };

  const handleToggleReminders = async () => {
    const nextEnabled = !settings.reminders.enabled;
    onUpdateSettings({
      ...settings,
      reminders: { ...settings.reminders, enabled: nextEnabled },
    });

    if (nextEnabled) {
      const perm = getNotificationPermission();
      if (perm === 'default') {
        const res = await requestNotificationPermission();
        setReminderStatus(
          res === 'granted'
            ? 'Daily notifications enabled on this device.'
            : 'Saved locally. Allow notifications in browser settings for alerts.'
        );
      } else if (perm === 'unsupported' || perm === 'denied') {
        setReminderStatus('Reminder time saved locally. Browser alerts are unavailable here.');
      } else {
        setReminderStatus('Daily notifications active.');
      }
    } else {
      setReminderStatus('');
    }
  };

  const handleTestReminder = () => {
    const sent = showLocalReminder(
      'GreenPace reminder',
      `Time for today’s workout, ${profile.name}. Let’s keep your streak moving.`
    );
    setReminderStatus(
      sent
        ? 'Test notification sent.'
        : 'Browser blocked live notifications here; your schedule is saved offline.'
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl dark:text-neutral-100">
          Profile & settings
        </h1>
        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
          Changes automatically update your workouts, injury filters, diet plan, and safety checks.
        </p>
      </div>

      {/* Appearance, Units, Reminders */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-[#131c1a]">
          <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
            Appearance & units
          </h2>

          <div className="flex items-center justify-between gap-4 py-1">
            <div className="flex items-center gap-3">
              {settings.darkMode ? (
                <Moon className="h-5 w-5 text-green-400" />
              ) : (
                <Sun className="h-5 w-5 text-green-600" />
              )}
              <div>
                <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  Dark mode
                </p>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Switch between light and dark theme
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.darkMode}
              onClick={() => onUpdateSettings({ ...settings, darkMode: !settings.darkMode })}
              className={`relative h-8 w-14 rounded-full transition-colors ${
                settings.darkMode ? 'bg-green-600' : 'bg-neutral-300 dark:bg-neutral-700'
              }`}
            >
              <span
                className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow-xs transition-transform ${
                  settings.darkMode ? 'left-7' : 'left-1'
                }`}
              />
            </button>
          </div>

          <div className="h-px bg-neutral-200 dark:bg-neutral-800" />

          <div className="flex items-center justify-between gap-4 py-1">
            <div>
              <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                Weight & water units
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {settings.units === 'metric' ? 'kg, cm, ml' : 'lb, ft/in, oz'}
              </p>
            </div>
            <div className="grid grid-cols-2 rounded-xl bg-neutral-100 p-1 text-xs font-semibold dark:bg-neutral-800">
              <button
                type="button"
                onClick={() => handleUnitToggle('metric')}
                className={`min-h-[36px] rounded-lg px-3 transition-colors ${
                  settings.units === 'metric'
                    ? 'bg-white text-neutral-900 shadow-xs dark:bg-neutral-900 dark:text-neutral-100'
                    : 'text-neutral-600 dark:text-neutral-400'
                }`}
              >
                kg
              </button>
              <button
                type="button"
                onClick={() => handleUnitToggle('imperial')}
                className={`min-h-[36px] rounded-lg px-3 transition-colors ${
                  settings.units === 'imperial'
                    ? 'bg-white text-neutral-900 shadow-xs dark:bg-neutral-900 dark:text-neutral-100'
                    : 'text-neutral-600 dark:text-neutral-400'
                }`}
              >
                lb
              </button>
            </div>
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-[#131c1a]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Bell className="h-5 w-5 text-green-600 dark:text-green-400" />
              <div>
                <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                  Daily reminders
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  {settings.reminders.enabled
                    ? `Next: ${getNextReminderLabel(settings.reminders.time)}`
                    : 'Reminders paused'}
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.reminders.enabled}
              onClick={handleToggleReminders}
              className={`relative h-8 w-14 rounded-full transition-colors ${
                settings.reminders.enabled ? 'bg-green-600' : 'bg-neutral-300 dark:bg-neutral-700'
              }`}
            >
              <span
                className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow-xs transition-transform ${
                  settings.reminders.enabled ? 'left-7' : 'left-1'
                }`}
              />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="reminder-time" className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
              Reminder time
            </label>
            <input
              id="reminder-time"
              type="time"
              value={settings.reminders.time}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  reminders: { ...settings.reminders, time: e.target.value },
                })
              }
              className="min-h-[42px] rounded-xl border border-neutral-300 bg-white px-3 text-sm font-semibold tabular-nums dark:border-neutral-700 dark:bg-neutral-900"
            />
            <button
              type="button"
              onClick={handleTestReminder}
              className="min-h-[42px] rounded-xl border border-neutral-200 px-3.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              Send test
            </button>
          </div>

          {reminderStatus && (
            <p className="text-xs text-neutral-600 dark:text-neutral-400">{reminderStatus}</p>
          )}
        </section>
      </div>

      {/* Edit Details Form */}
      <form
        onSubmit={handleSaveProfile}
        className="space-y-6 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-6 dark:border-neutral-800 dark:bg-[#131c1a]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
            Personal, health & diet details
          </h2>
          <button
            type="button"
            onClick={onReopenOnboarding}
            className="text-xs font-semibold text-green-700 hover:underline dark:text-green-400"
          >
            Re-run onboarding
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="prof-name" className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">
              Name
            </label>
            <input
              id="prof-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border border-neutral-300 bg-white px-3.5 text-sm dark:border-neutral-700 dark:bg-neutral-900"
            />
          </div>
          <div>
            <label htmlFor="prof-age" className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">
              Age
            </label>
            <input
              id="prof-age"
              type="number"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border border-neutral-300 bg-white px-3.5 text-sm tabular-nums dark:border-neutral-700 dark:bg-neutral-900"
            />
          </div>
          <div>
            <label htmlFor="prof-goal" className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">
              Goal
            </label>
            <select
              id="prof-goal"
              value={goal}
              onChange={(e) => setGoal(e.target.value as FitnessGoal)}
              className="min-h-[46px] w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-900"
            >
              {(Object.keys(GOAL_LABELS) as FitnessGoal[]).map((k) => (
                <option key={k} value={k}>
                  {GOAL_LABELS[k]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="prof-exp" className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">
              Experience
            </label>
            <select
              id="prof-exp"
              value={experience}
              onChange={(e) => setExperience(e.target.value as ExperienceLevel)}
              className="min-h-[46px] w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-900"
            >
              {(Object.keys(EXPERIENCE_LABELS) as ExperienceLevel[]).map((k) => (
                <option key={k} value={k}>
                  {EXPERIENCE_LABELS[k]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="goal-steps" className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">
              Daily steps goal
            </label>
            <input
              id="goal-steps"
              type="number"
              value={stepsGoal}
              onChange={(e) => setStepsGoal(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border border-neutral-300 bg-white px-3.5 text-sm tabular-nums dark:border-neutral-700 dark:bg-neutral-900"
            />
          </div>
          <div>
            <label htmlFor="goal-water" className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">
              Daily water ({waterUnitLabel(settings.units)})
            </label>
            <input
              id="goal-water"
              type="number"
              value={waterGoal}
              onChange={(e) => setWaterGoal(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border border-neutral-300 bg-white px-3.5 text-sm tabular-nums dark:border-neutral-700 dark:bg-neutral-900"
            />
          </div>
          <div>
            <label htmlFor="goal-cal" className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">
              Active kcal goal
            </label>
            <input
              id="goal-cal"
              type="number"
              value={caloriesGoal}
              onChange={(e) => setCaloriesGoal(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border border-neutral-300 bg-white px-3.5 text-sm tabular-nums dark:border-neutral-700 dark:bg-neutral-900"
            />
          </div>
          <div>
            <label htmlFor="goal-min" className="mb-1 block text-xs font-medium text-neutral-600 dark:text-neutral-400">
              Workout minutes
            </label>
            <input
              id="goal-min"
              type="number"
              value={minutesGoal}
              onChange={(e) => setMinutesGoal(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border border-neutral-300 bg-white px-3.5 text-sm tabular-nums dark:border-neutral-700 dark:bg-neutral-900"
            />
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-medium text-neutral-600 dark:text-neutral-400">
              Equipment
            </p>
            <div className="flex flex-wrap gap-2">
              {EQUIPMENT_LIST.map((item) => {
                const selected = equipment.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleMulti(equipment, item, 'none', setEquipment)}
                    className={`min-h-[40px] rounded-xl border px-3 text-xs font-medium ${
                      selected
                        ? 'border-green-600 bg-green-50 text-green-800 dark:border-green-500 dark:bg-green-950/40 dark:text-green-200'
                        : 'border-neutral-200 text-neutral-700 dark:border-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    {EQUIPMENT_LABELS[item]}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-medium text-neutral-600 dark:text-neutral-400">
              Injuries (excluded automatically)
            </p>
            <div className="flex flex-wrap gap-2">
              {LIMITATION_LIST.map((item) => {
                const selected = limitations.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleMulti(limitations, item, 'none', setLimitations)}
                    className={`min-h-[40px] rounded-xl border px-3 text-xs font-medium ${
                      selected
                        ? 'border-green-600 bg-green-50 text-green-800 dark:border-green-500 dark:bg-green-950/40 dark:text-green-200'
                        : 'border-neutral-200 text-neutral-700 dark:border-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    {LIMITATION_LABELS[item]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-medium text-neutral-600 dark:text-neutral-400">
              Medical conditions
            </p>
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
                    className={`min-h-[40px] rounded-xl border px-3 text-xs font-medium ${
                      selected
                        ? 'border-green-600 bg-green-50 text-green-800 dark:border-green-500 dark:bg-green-950/40 dark:text-green-200'
                        : 'border-neutral-200 text-neutral-700 dark:border-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    {MEDICAL_CONDITION_LABELS[item]}
                  </button>
                );
              })}
            </div>
            <label className="mt-3 flex cursor-pointer items-center gap-2.5 text-sm font-medium">
              <input
                type="checkbox"
                checked={isPregnant}
                onChange={(e) => setIsPregnant(e.target.checked)}
                className="h-4 w-4 accent-green-600"
              />
              <span>Currently pregnant</span>
            </label>
          </div>

          <div className="space-y-4">
            <div>
              <p className="mb-2 text-xs font-medium text-neutral-600 dark:text-neutral-400">
                Food preference
              </p>
              <div className="flex flex-wrap gap-2">
                {FOOD_PREF_LIST.map((pref) => (
                  <button
                    key={pref}
                    type="button"
                    onClick={() => setFoodPreference(pref)}
                    className={`min-h-[40px] rounded-xl border px-3 text-xs font-medium ${
                      foodPreference === pref
                        ? 'border-green-600 bg-green-600 text-white'
                        : 'border-neutral-200 text-neutral-700 dark:border-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    {FOOD_PREF_LABELS[pref]}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-medium text-neutral-600 dark:text-neutral-400">
                Food allergies
              </p>
              <div className="flex flex-wrap gap-2">
                {ALLERGEN_LIST.map((a) => {
                  const selected = allergies.includes(a);
                  return (
                    <button
                      key={a}
                      type="button"
                      onClick={() => toggleMulti(allergies, a, 'none', setAllergies)}
                      className={`min-h-[40px] rounded-xl border px-3 text-xs font-medium ${
                        selected
                          ? 'border-green-600 bg-green-50 text-green-800 dark:border-green-500 dark:bg-green-950/40 dark:text-green-200'
                          : 'border-neutral-200 text-neutral-700 dark:border-neutral-700 dark:text-neutral-300'
                      }`}
                    >
                      {ALLERGEN_LABELS[a]}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-green-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-green-700 dark:hover:bg-green-500"
        >
          {savedNotice ? (
            <>
              <Check className="h-4 w-4" />
              <span>Saved & plan updated</span>
            </>
          ) : (
            <span>Save changes</span>
          )}
        </button>
      </form>

      {/* Extra Training & Safety Tips */}
      <section className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-[#131c1a]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-green-600 dark:text-green-400" />
          <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
            Training & safety essentials
          </h2>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TRAINING_TIPS.map((tip) => (
            <div
              key={tip.title}
              className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5 dark:border-neutral-800 dark:bg-neutral-900/50"
            >
              <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                {tip.title}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                {tip.detail}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-neutral-500 dark:text-neutral-400">
          Plans provided in GreenPace are general guidance only and are not medical advice.
        </p>
      </section>

      {/* Offline Data Management */}
      <section className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-5 dark:border-neutral-800 dark:bg-[#131c1a]">
        <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
          Offline data
        </h2>
        <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">
          All logs, charts, workouts, and diet selections stay privately in this device’s local storage.
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onLoadSampleData}
            className="flex min-h-[44px] items-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 text-sm font-medium text-neutral-800 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Load sample data</span>
          </button>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="flex min-h-[44px] items-center gap-2 rounded-xl border border-red-200 bg-white px-4 text-sm font-medium text-red-700 hover:bg-red-50 dark:border-red-900/50 dark:bg-neutral-900 dark:text-red-400"
            >
              <Trash2 className="h-4 w-4" />
              <span>Clear all data</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmClear(false);
                  onResetAllData();
                }}
                className="min-h-[44px] rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700"
              >
                Confirm clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[44px] rounded-xl border border-neutral-200 bg-white px-3 text-sm font-medium text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
