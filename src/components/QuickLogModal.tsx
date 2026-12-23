/**
 * Bottom sheet (mobile) / centered dialog (desktop) for manual logging of
 * Steps, Water, Calories burned, Protein intake, and Body Weight.
 */

import { useEffect, useState } from 'react';
import { Droplet, Flame, Footprints, Scale, Utensils, X } from 'lucide-react';
import type { LogMetricType, UnitSystem } from '../types/fitness';
import {
  displayToKg,
  displayToMl,
  formatWater,
  formatWeight,
  kgToDisplay,
  waterUnitLabel,
  weightUnitLabel,
} from '../utils/units';

interface QuickLogModalProps {
  metric: LogMetricType | null;
  units: UnitSystem;
  currentSteps: number;
  currentWaterMl: number;
  currentCalories: number;
  currentProtein: number;
  currentWeightKg: number | null;
  onClose: () => void;
  onSaveSteps: (steps: number, mode: 'add' | 'set') => void;
  onSaveWater: (waterMl: number, mode: 'add' | 'set') => void;
  onSaveCalories: (calories: number, mode: 'add' | 'set') => void;
  onSaveProtein: (grams: number, mode: 'add' | 'set') => void;
  onSaveWeight: (weightKg: number) => void;
}

const META: Record<LogMetricType, { title: string; subtitle: string; icon: typeof Footprints }> = {
  steps: {
    title: 'Log Steps',
    subtitle: 'Add a walk or update today’s total step count.',
    icon: Footprints,
  },
  water: {
    title: 'Log Water',
    subtitle: 'Tap a quick serving or enter your exact amount.',
    icon: Droplet,
  },
  calories: {
    title: 'Log Calories Burned',
    subtitle: 'Record active calories from walks, sports, or workouts.',
    icon: Flame,
  },
  protein: {
    title: 'Log Protein',
    subtitle: 'Add grams from a meal, snack, or optional protein shake.',
    icon: Utensils,
  },
  weight: {
    title: 'Log Weight',
    subtitle: 'Saves to your body weight line chart for today.',
    icon: Scale,
  },
};

export function QuickLogModal({
  metric,
  units,
  currentSteps,
  currentWaterMl,
  currentCalories,
  currentProtein,
  currentWeightKg,
  onClose,
  onSaveSteps,
  onSaveWater,
  onSaveCalories,
  onSaveProtein,
  onSaveWeight,
}: QuickLogModalProps) {
  const [mode, setMode] = useState<'add' | 'set'>('add');
  const [inputValue, setInputValue] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!metric) return;
    setError('');
    if (metric === 'weight') {
      setMode('set');
      setInputValue(currentWeightKg ? String(kgToDisplay(currentWeightKg, units)) : '');
    } else {
      setMode('add');
      setInputValue('');
    }
  }, [metric, currentWeightKg, units]);

  if (!metric) return null;

  const { title, subtitle, icon: Icon } = META[metric];

  const presets =
    metric === 'steps'
      ? [
          { label: '+500', value: 500 },
          { label: '+1,000', value: 1000 },
          { label: '+2,500', value: 2500 },
        ]
      : metric === 'water'
        ? units === 'imperial'
          ? [
              { label: '+8 oz', value: 8 },
              { label: '+16 oz', value: 16 },
              { label: '+24 oz', value: 24 },
            ]
          : [
              { label: '+250 ml', value: 250 },
              { label: '+500 ml', value: 500 },
              { label: '+750 ml', value: 750 },
            ]
        : metric === 'calories'
          ? [
              { label: '+100 kcal', value: 100 },
              { label: '+200 kcal', value: 200 },
              { label: '+350 kcal', value: 350 },
            ]
          : metric === 'protein'
            ? [
                { label: '+10 g', value: 10 },
                { label: '+20 g', value: 20 },
                { label: '+30 g', value: 30 },
              ]
            : [];

  const handleQuickAdd = (amount: number) => {
    if (metric === 'steps') {
      onSaveSteps(amount, 'add');
    } else if (metric === 'water') {
      onSaveWater(displayToMl(amount, units), 'add');
    } else if (metric === 'calories') {
      onSaveCalories(amount, 'add');
    } else if (metric === 'protein') {
      onSaveProtein(amount, 'add');
    }
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(inputValue);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError('Please enter a number greater than 0.');
      return;
    }

    if (metric === 'steps') {
      onSaveSteps(Math.round(numeric), mode);
    } else if (metric === 'water') {
      onSaveWater(displayToMl(numeric, units), mode);
    } else if (metric === 'calories') {
      onSaveCalories(Math.round(numeric), mode);
    } else if (metric === 'protein') {
      onSaveProtein(Math.round(numeric), mode);
    } else if (metric === 'weight') {
      const kg = displayToKg(numeric, units);
      if (kg < 25 || kg > 350) {
        setError('Please enter a realistic body weight.');
        return;
      }
      onSaveWeight(kg);
    }
    onClose();
  };

  const currentSummary =
    metric === 'steps'
      ? `Today: ${currentSteps.toLocaleString()} steps`
      : metric === 'water'
        ? `Today: ${formatWater(currentWaterMl, units)}`
        : metric === 'calories'
          ? `Today: ${currentCalories.toLocaleString()} kcal`
          : metric === 'protein'
            ? `Today: ${Math.round(currentProtein)} g protein`
            : currentWeightKg
              ? `Latest: ${formatWeight(currentWeightKg, units)}`
              : 'No weight logged yet';

  const unitSuffix =
    metric === 'steps'
      ? 'steps'
      : metric === 'water'
        ? waterUnitLabel(units)
        : metric === 'calories'
          ? 'kcal'
          : metric === 'protein'
            ? 'g'
            : weightUnitLabel(units);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-log-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-t-3xl border border-neutral-200 bg-white p-6 pb-safe shadow-xl sm:rounded-3xl dark:border-neutral-800 dark:bg-[#131c1a]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-neutral-200 sm:hidden dark:bg-neutral-700" />

        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-green-100 text-green-700 dark:bg-green-950/60 dark:text-green-400">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="quick-log-title"
                className="text-lg font-bold text-neutral-900 dark:text-neutral-100"
              >
                {title}
              </h2>
              <p className="text-xs text-neutral-500 tabular-nums dark:text-neutral-400">
                {currentSummary}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close logging sheet"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-400">{subtitle}</p>

        {presets.length > 0 && (
          <div className="mt-5 grid grid-cols-3 gap-2.5">
            {presets.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => handleQuickAdd(preset.value)}
                className="min-h-[48px] rounded-xl border border-neutral-200 bg-neutral-50 px-3 text-sm font-semibold text-neutral-900 tabular-nums transition-colors hover:border-green-500 hover:bg-green-50 hover:text-green-800 dark:border-neutral-700 dark:bg-neutral-800/60 dark:text-neutral-100 dark:hover:border-green-500 dark:hover:bg-green-950/40 dark:hover:text-green-300"
              >
                {preset.label}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {metric !== 'weight' && (
            <div className="grid grid-cols-2 rounded-xl bg-neutral-100 p-1 dark:bg-neutral-800">
              <button
                type="button"
                onClick={() => setMode('add')}
                className={`min-h-[40px] rounded-lg text-sm font-medium transition-colors ${
                  mode === 'add'
                    ? 'bg-white text-neutral-900 shadow-xs dark:bg-neutral-900 dark:text-neutral-100'
                    : 'text-neutral-600 dark:text-neutral-400'
                }`}
              >
                Add to total
              </button>
              <button
                type="button"
                onClick={() => setMode('set')}
                className={`min-h-[40px] rounded-lg text-sm font-medium transition-colors ${
                  mode === 'set'
                    ? 'bg-white text-neutral-900 shadow-xs dark:bg-neutral-900 dark:text-neutral-100'
                    : 'text-neutral-600 dark:text-neutral-400'
                }`}
              >
                Replace total
              </button>
            </div>
          )}

          <div>
            <label
              htmlFor="quick-log-input"
              className="mb-1.5 block text-sm font-medium text-neutral-700 dark:text-neutral-300"
            >
              {metric === 'weight'
                ? `Current weight (${unitSuffix})`
                : mode === 'add'
                  ? `Amount to add (${unitSuffix})`
                  : `New total (${unitSuffix})`}
            </label>
            <div className="relative flex items-center">
              <input
                id="quick-log-input"
                type="number"
                inputMode="decimal"
                step={metric === 'weight' ? '0.1' : '1'}
                min="0"
                autoFocus
                value={inputValue}
                onChange={(e) => {
                  setInputValue(e.target.value);
                  setError('');
                }}
                placeholder={
                  metric === 'steps'
                    ? 'e.g. 1500'
                    : metric === 'water'
                      ? units === 'imperial'
                        ? 'e.g. 12'
                        : 'e.g. 300'
                      : metric === 'calories'
                        ? 'e.g. 250'
                        : metric === 'protein'
                          ? 'e.g. 25'
                          : units === 'imperial'
                            ? 'e.g. 155.0'
                            : 'e.g. 70.2'
                }
                className="min-h-[52px] w-full rounded-xl border border-neutral-300 bg-white px-4 pr-16 text-lg font-semibold text-neutral-900 tabular-nums focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/20 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:focus:border-green-500"
              />
              <span className="pointer-events-none absolute right-4 text-sm font-medium text-neutral-500 dark:text-neutral-400">
                {unitSuffix}
              </span>
            </div>
            {error && <p className="mt-1.5 text-sm text-red-600 dark:text-red-400">{error}</p>}
          </div>

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] flex-1 rounded-xl border border-neutral-200 px-4 text-sm font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[48px] flex-1 rounded-xl bg-green-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-green-700 dark:hover:bg-green-500"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
