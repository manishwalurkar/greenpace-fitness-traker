/**
 * Screen 4 — Diet & Protein Plan
 * Features:
 *  - 7-day meal plan (Breakfast, Mid-morning, Lunch, Pre-workout, Post-workout, Dinner)
 *  - Strictly filtered by food preference (veg, egg, non-veg, vegan) & allergens
 *  - Lighter portion plan on Sunday
 *  - Protein progress bar & meal check-off (synced live with Home protein ring)
 *  - Safety restriction notice when age < 18, pregnant, or medical conditions apply
 *  - Practical protein suggestions tailored to user preference
 */

import { useMemo, useState } from 'react';
import { Bed, Check, Plus, ShieldAlert, Utensils } from 'lucide-react';
import { generateWeeklyDietPlan, getProteinSuggestions } from '../data/dietLibrary';
import {
  ALLERGEN_LABELS,
  FOOD_PREF_LABELS,
  MEAL_SLOT_LABELS,
  type DailyLog,
  type MealItem,
  type UserProfile,
} from '../types/fitness';
import { getMondayDayIndex } from '../utils/dates';
import { getProfileSafety, getProteinTargetRange } from '../utils/safety';

interface DietScreenProps {
  profile: UserProfile;
  todayLog: DailyLog;
  onToggleMeal: (meal: MealItem) => void;
  onLogExtraProtein: () => void;
}

export function DietScreen({
  profile,
  todayLog,
  onToggleMeal,
  onLogExtraProtein,
}: DietScreenProps) {
  const todayIdx = getMondayDayIndex();
  const [selectedDay, setSelectedDay] = useState(todayIdx);

  const weeklyMeals = useMemo(() => generateWeeklyDietPlan(profile), [profile]);
  const proteinSources = useMemo(
    () => getProteinSuggestions(profile.foodPreference, profile.allergies),
    [profile.foodPreference, profile.allergies]
  );

  const safety = getProfileSafety(profile);
  const proteinRange = getProteinTargetRange(profile.weightKg, profile.goal);
  const dayPlan = weeklyMeals[selectedDay] ?? weeklyMeals[0];
  const isTodaySelected = selectedDay === todayIdx;

  const activeAllergies = profile.allergies.filter((a) => a !== 'none');
  const proteinTarget = profile.goals.proteinGrams;
  const proteinProgressPct = proteinTarget
    ? Math.min(100, Math.round((todayLog.proteinGrams / Math.max(1, proteinTarget)) * 100))
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl dark:text-neutral-100">
            Diet plan
          </h1>
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
            {FOOD_PREF_LABELS[profile.foodPreference]}
            {activeAllergies.length > 0
              ? ` · Excluding ${activeAllergies.map((a) => ALLERGEN_LABELS[a].toLowerCase()).join(', ')}`
              : ' · 6 daily meals'}
          </p>
        </div>

        {!safety.restricted && (
          <button
            type="button"
            onClick={onLogExtraProtein}
            className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-green-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-green-700 dark:hover:bg-green-500"
          >
            <Plus className="h-4 w-4" />
            <span>Add protein</span>
          </button>
        )}
      </div>

      {/* Safety Restricted Notice OR Protein Progress Card */}
      {safety.restricted ? (
        <section className="flex items-start gap-3 rounded-2xl border border-neutral-300 bg-neutral-50 p-5 dark:border-neutral-700 dark:bg-[#131c1a]">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-neutral-800 dark:text-neutral-200" />
          <div>
            <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
              {safety.headline}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
              {safety.guidance}
            </p>
            <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
              Below are sample balanced meal ideas only — no automatic calorie or protein targets are enforced.
            </p>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-5 dark:border-neutral-800 dark:bg-[#131c1a]">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                Today’s protein progress
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-neutral-900 tabular-nums dark:text-neutral-100">
                {Math.round(todayLog.proteinGrams)} g{' '}
                <span className="text-base font-medium text-neutral-500 dark:text-neutral-400">
                  / {proteinTarget} g target
                </span>
              </p>
            </div>
            <p className="text-xs text-neutral-600 tabular-nums dark:text-neutral-400">
              Range: {proteinRange.minGrams}–{proteinRange.maxGrams} g/day ({proteinRange.multiplierLabel})
            </p>
          </div>

          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
            <div
              className="h-full rounded-full bg-green-600 transition-all duration-300 dark:bg-green-500"
              style={{ width: `${proteinProgressPct}%` }}
            />
          </div>

          <p className="mt-2.5 text-xs text-neutral-600 dark:text-neutral-400">
            {proteinProgressPct >= 100
              ? 'Daily protein goal reached! Spread across 3–5 meals keeps absorption steady.'
              : `Spread protein across 3–5 meals (${Math.round((proteinTarget ?? 0) / 4)} g per meal avg). General guidance, not medical advice.`}
          </p>
        </section>
      )}

      {/* 7-Day Selector */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {weeklyMeals.map((d) => {
          const active = d.dayIndex === selectedDay;
          const isToday = d.dayIndex === todayIdx;
          return (
            <button
              key={d.dayIndex}
              type="button"
              onClick={() => setSelectedDay(d.dayIndex)}
              className={`flex min-h-[56px] min-w-[72px] shrink-0 flex-col items-center justify-center rounded-2xl border px-3 transition-colors ${
                active
                  ? 'border-green-600 bg-green-600 text-white dark:border-green-500'
                  : 'border-neutral-200 bg-white text-neutral-800 hover:border-neutral-300 dark:border-neutral-800 dark:bg-[#131c1a] dark:text-neutral-200'
              }`}
            >
              <span
                className={`text-[11px] font-medium ${
                  active ? 'text-green-100' : 'text-neutral-500 dark:text-neutral-400'
                }`}
              >
                {d.shortName}
              </span>
              <span className="mt-0.5 flex items-center gap-1 text-xs font-bold whitespace-nowrap">
                {d.isLighterDay ? (
                  <>
                    <Bed className="h-3 w-3" />
                    <span>Light</span>
                  </>
                ) : isToday ? (
                  'Today'
                ) : (
                  '6 meals'
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Day Totals */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-[#131c1a]">
        <div>
          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            {dayPlan.dayName}
            {dayPlan.isLighterDay ? ' · Lighter rest-day menu' : ' · Balanced training-day menu'}
          </p>
          <p className="mt-1 font-display text-xl font-bold text-neutral-900 tabular-nums dark:text-neutral-100">
            {safety.restricted ? 'Sample meal macros' : `${dayPlan.totalCalories.toLocaleString()} kcal planned`}
          </p>
        </div>

        <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm tabular-nums text-neutral-600 dark:text-neutral-400">
          <span>
            Protein: <strong className="text-green-700 dark:text-green-400">{dayPlan.totalProtein}g</strong>
          </span>
          <span>
            Carbs: <strong className="text-neutral-900 dark:text-neutral-100">{dayPlan.totalCarbs}g</strong>
          </span>
          <span>
            Fat: <strong className="text-neutral-900 dark:text-neutral-100">{dayPlan.totalFat}g</strong>
          </span>
        </div>
      </div>

      {/* Meal List with Check-Off */}
      <div className="divide-y divide-neutral-200 overflow-hidden rounded-2xl border border-neutral-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-[#131c1a]">
        {dayPlan.meals.map((meal) => {
          const checked = isTodaySelected && todayLog.checkedMealIds.includes(meal.id);

          return (
            <div key={meal.id} className="flex items-start gap-4 p-5">
              <button
                type="button"
                onClick={() => isTodaySelected && onToggleMeal(meal)}
                disabled={!isTodaySelected}
                aria-label={checked ? `Uncheck ${meal.title}` : `Mark ${meal.title} eaten`}
                className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                  checked
                    ? 'border-green-600 bg-green-600 text-white'
                    : isTodaySelected
                      ? 'border-neutral-300 text-neutral-400 hover:border-green-500 hover:text-green-600 dark:border-neutral-700'
                      : 'border-neutral-200 text-neutral-300 opacity-50 dark:border-neutral-800'
                }`}
              >
                {checked ? <Check className="h-5 w-5" strokeWidth={2.5} /> : <Utensils className="h-4 w-4" />}
              </button>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-green-700 dark:text-green-400">
                    {MEAL_SLOT_LABELS[meal.slot]}
                  </span>
                  <span className="text-xs font-semibold text-neutral-700 tabular-nums dark:text-neutral-300">
                    {meal.calories} kcal · P {meal.protein}g · C {meal.carbs}g · F {meal.fat}g
                  </span>
                </div>

                <h3
                  className={`mt-1 text-base font-bold ${
                    checked
                      ? 'text-neutral-400 line-through dark:text-neutral-500'
                      : 'text-neutral-900 dark:text-neutral-100'
                  }`}
                >
                  {meal.title}
                </h3>
                <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
                  {meal.description}
                </p>
                <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                  {meal.portionNote}
                  {meal.proteinSources.length > 0 ? ` · ${meal.proteinSources.join(', ')}` : ''}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Practical Protein Suggestions */}
      <section className="rounded-2xl border border-neutral-200 bg-neutral-50/70 p-5 dark:border-neutral-800 dark:bg-[#131c1a]">
        <h2 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
          Protein suggestions ({FOOD_PREF_LABELS[profile.foodPreference]})
        </h2>
        <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">
          Whole foods filtered for your preference and allergies. Whey or plant protein powder is always optional.
        </p>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {proteinSources.map((src) => (
            <div
              key={src.name}
              className="rounded-xl border border-neutral-200 bg-white p-3.5 dark:border-neutral-800 dark:bg-neutral-900/60"
            >
              <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                {src.name}
              </p>
              <p className="mt-0.5 text-xs font-medium text-green-700 tabular-nums dark:text-green-400">
                {src.proteinPerServing}
              </p>
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{src.note}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
