/**
 * 7-day diet plan generator with strict food-preference matching and allergen exclusion.
 * Includes practical everyday protein sources (paneer, curd, milk, dal, chana, rajma,
 * soya chunks, tofu, sprouts, eggs, chicken, fish) plus optional whey/plant protein note.
 * Sunday automatically receives a lighter recovery-friendly meal plan.
 */

import type {
  DailyMealPlan,
  FitnessGoal,
  FoodAllergen,
  FoodPreference,
  MealItem,
  MealSlot,
  UserProfile,
} from '../types/fitness';
import { WEEKDAY_NAMES, WEEKDAY_SHORT } from '../utils/dates';

const MEAL_CATALOG: MealItem[] = [
  // ================= BREAKFAST =================
  {
    id: 'bf_oats_milk_banana',
    slot: 'breakfast',
    title: 'Oats porridge with milk & banana',
    description: 'Rolled oats simmered in warm milk topped with sliced banana and seeds.',
    portionNote: '60g oats, 250ml milk',
    proteinSources: ['Milk', 'Oats'],
    calories: 390,
    protein: 15,
    carbs: 62,
    fat: 9,
    allowedPreferences: ['vegetarian', 'eggetarian', 'non_vegetarian'],
    allergens: ['dairy', 'gluten'],
  },
  {
    id: 'bf_paneer_besan_chilla',
    slot: 'breakfast',
    title: 'Besan chilla stuffed with paneer',
    description: 'Savory chickpea-flour pancakes filled with spiced grated paneer and herbs.',
    portionNote: '2 chillas + 70g paneer',
    proteinSources: ['Paneer', 'Chickpea flour'],
    calories: 420,
    protein: 24,
    carbs: 34,
    fat: 20,
    allowedPreferences: ['vegetarian', 'eggetarian', 'non_vegetarian'],
    allergens: ['dairy'],
  },
  {
    id: 'bf_moong_sprouts_tofu',
    slot: 'breakfast',
    title: 'Moong dal chilla with tofu scramble',
    description: 'Protein-rich green lentil pancakes paired with lightly spiced crumbled tofu.',
    portionNote: '2 chillas + 100g tofu',
    proteinSources: ['Moong dal', 'Tofu'],
    calories: 370,
    protein: 24,
    carbs: 38,
    fat: 13,
    allowedPreferences: ['vegetarian', 'eggetarian', 'non_vegetarian', 'vegan'],
    allergens: ['soy'],
  },
  {
    id: 'bf_poha_sprouts',
    slot: 'breakfast',
    title: 'Vegetable poha with moong sprouts',
    description: 'Light flattened rice cooked with peas, onions, lemon, and steamed sprouts.',
    portionNote: '1 large bowl + 1 cup sprouts',
    proteinSources: ['Sprouts'],
    calories: 340,
    protein: 12,
    carbs: 58,
    fat: 6,
    allowedPreferences: ['vegetarian', 'eggetarian', 'non_vegetarian', 'vegan'],
    allergens: [],
  },
  {
    id: 'bf_eggs_toast',
    slot: 'breakfast',
    title: 'Scrambled eggs with whole-wheat toast',
    description: 'Three whole eggs scrambled with spinach and tomatoes alongside toasted bread.',
    portionNote: '3 eggs + 2 toast slices',
    proteinSources: ['Eggs'],
    calories: 410,
    protein: 24,
    carbs: 32,
    fat: 19,
    allowedPreferences: ['eggetarian', 'non_vegetarian'],
    allergens: ['eggs', 'gluten'],
  },
  {
    id: 'bf_egg_poha',
    slot: 'breakfast',
    title: 'Boiled eggs & vegetable poha',
    description: 'Flattened rice with veggies paired with seasoned boiled eggs for extra protein.',
    portionNote: '3 boiled eggs + 1 bowl poha',
    proteinSources: ['Eggs'],
    calories: 430,
    protein: 24,
    carbs: 44,
    fat: 17,
    allowedPreferences: ['eggetarian', 'non_vegetarian'],
    allergens: ['eggs'],
  },
  {
    id: 'bf_ragi_sprouts_dosa',
    slot: 'breakfast',
    title: 'Ragi & dal dosa with mint chutney',
    description: 'Crispy gluten-free millet and lentil crepe served with fresh herb chutney.',
    portionNote: '2 dosas + 1/2 cup chutney',
    proteinSources: ['Dal', 'Millet'],
    calories: 330,
    protein: 12,
    carbs: 54,
    fat: 7,
    allowedPreferences: ['vegetarian', 'eggetarian', 'non_vegetarian', 'vegan'],
    allergens: [],
  },

  // ================= MID-MORNING =================
  {
    id: 'mm_sprouts_salad',
    slot: 'mid_morning',
    title: 'Steamed moong sprouts chaat',
    description: 'Sprouted green gram tossed with cucumber, tomato, lemon, and black salt.',
    portionNote: '1 medium bowl (150g)',
    proteinSources: ['Sprouts'],
    calories: 145,
    protein: 10,
    carbs: 24,
    fat: 1,
    allowedPreferences: ['vegetarian', 'eggetarian', 'non_vegetarian', 'vegan'],
    allergens: [],
  },
  {
    id: 'mm_curd_fruit',
    slot: 'mid_morning',
    title: 'Fresh curd bowl with seasonal fruit',
    description: 'Plain thick curd topped with chopped apple or papaya and roasted flaxseed.',
    portionNote: '200g curd + 1 small fruit',
    proteinSources: ['Curd'],
    calories: 195,
    protein: 9,
    carbs: 24,
    fat: 7,
    allowedPreferences: ['vegetarian', 'eggetarian', 'non_vegetarian'],
    allergens: ['dairy'],
  },
  {
    id: 'mm_roasted_chana',
    slot: 'mid_morning',
    title: 'Roasted chana & fresh fruit',
    description: 'Crunchy dry-roasted chickpeas paired with a medium orange or guava.',
    portionNote: '45g roasted chana + 1 fruit',
    proteinSources: ['Chana'],
    calories: 210,
    protein: 10,
    carbs: 34,
    fat: 3,
    allowedPreferences: ['vegetarian', 'eggetarian', 'non_vegetarian', 'vegan'],
    allergens: [],
  },
  {
    id: 'mm_nuts_apple',
    slot: 'mid_morning',
    title: 'Apple slices with soaked almonds',
    description: 'Crisp apple with a small handful of soaked almonds and walnuts.',
    portionNote: '1 apple + 18g mixed nuts',
    proteinSources: ['Almonds'],
    calories: 195,
    protein: 4,
    carbs: 22,
    fat: 10,
    allowedPreferences: ['vegetarian', 'eggetarian', 'non_vegetarian', 'vegan'],
    allergens: ['nuts'],
  },
  {
    id: 'mm_boiled_eggs',
    slot: 'mid_morning',
    title: 'Two boiled eggs with cucumber',
    description: 'Simple protein-rich mid-morning snack with sliced cucumber and pepper.',
    portionNote: '2 boiled eggs + 1 cup cucumber',
    proteinSources: ['Eggs'],
    calories: 165,
    protein: 13,
    carbs: 4,
    fat: 11,
    allowedPreferences: ['eggetarian', 'non_vegetarian'],
    allergens: ['eggs'],
  },

  // ================= LUNCH =================
  {
    id: 'lu_rajma_rice',
    slot: 'lunch',
    title: 'Rajma, steamed rice & kachumber salad',
    description: 'Slow-cooked kidney bean curry with fluffy rice and crunchy cucumber salad.',
    portionNote: '1.5 cups rajma + 1 cup rice',
    proteinSources: ['Rajma'],
    calories: 495,
    protein: 19,
    carbs: 84,
    fat: 8,
    allowedPreferences: ['vegetarian', 'eggetarian', 'non_vegetarian', 'vegan'],
    allergens: [],
  },
  {
    id: 'lu_dal_paneer_roti',
    slot: 'lunch',
    title: 'Dal tadka, paneer bhurji & chapati',
    description: 'Yellow lentil dal paired with spiced cottage cheese and soft wheat flatbreads.',
    portionNote: '2 chapatis + 1 cup dal + 75g paneer',
    proteinSources: ['Dal', 'Paneer'],
    calories: 560,
    protein: 28,
    carbs: 62,
    fat: 21,
    allowedPreferences: ['vegetarian', 'eggetarian', 'non_vegetarian'],
    allergens: ['dairy', 'gluten'],
  },
  {
    id: 'lu_chana_rice_curd',
    slot: 'lunch',
    title: 'Chana masala, jeera rice & curd',
    description: 'Protein-packed chickpea curry served with cumin rice and cooling plain curd.',
    portionNote: '1 cup chana + 1 cup rice + 100g curd',
    proteinSources: ['Chana', 'Curd'],
    calories: 520,
    protein: 20,
    carbs: 78,
    fat: 13,
    allowedPreferences: ['vegetarian', 'eggetarian', 'non_vegetarian'],
    allergens: ['dairy'],
  },
  {
    id: 'lu_soya_pulao',
    slot: 'lunch',
    title: 'Soya chunk vegetable pulao & salad',
    description: 'Fragrant rice cooked with high-protein soya chunks, peas, carrots, and mild spices.',
    portionNote: '50g dry soya chunks + 1 cup cooked rice',
    proteinSources: ['Soya chunks'],
    calories: 480,
    protein: 30,
    carbs: 68,
    fat: 8,
    allowedPreferences: ['vegetarian', 'eggetarian', 'non_vegetarian', 'vegan'],
    allergens: ['soy'],
  },
  {
    id: 'lu_tofu_chana_bowl',
    slot: 'lunch',
    title: 'Spiced tofu & chickpea rice bowl',
    description: 'Pan-seared tofu cubes and tender chickpeas over steamed rice with greens.',
    portionNote: '100g tofu + 1/2 cup chana + 1 cup rice',
    proteinSources: ['Tofu', 'Chana'],
    calories: 510,
    protein: 26,
    carbs: 64,
    fat: 15,
    allowedPreferences: ['vegetarian', 'eggetarian', 'non_vegetarian', 'vegan'],
    allergens: ['soy'],
  },
  {
    id: 'lu_chicken_rice_dal',
    slot: 'lunch',
    title: 'Grilled chicken curry, rice & greens',
    description: 'Lean homestyle chicken breast curry with steamed rice and crisp salad.',
    portionNote: '150g chicken + 1 cup rice',
    proteinSources: ['Chicken'],
    calories: 530,
    protein: 40,
    carbs: 54,
    fat: 14,
    allowedPreferences: ['non_vegetarian'],
    allergens: [],
  },
  {
    id: 'lu_fish_rice_salad',
    slot: 'lunch',
    title: 'Pan-seared fish with rice & sabzi',
    description: 'Turmeric-spiced fish fillet served with steamed rice and sauteed vegetables.',
    portionNote: '150g fish + 1 cup rice + veg',
    proteinSources: ['Fish'],
    calories: 485,
    protein: 35,
    carbs: 52,
    fat: 13,
    allowedPreferences: ['non_vegetarian'],
    allergens: ['fish'],
  },
  {
    id: 'lu_egg_curry_rice',
    slot: 'lunch',
    title: 'Egg curry with steamed rice & salad',
    description: 'Two eggs simmered in tomato-onion gravy with rice and crunchy salad.',
    portionNote: '2 eggs + 1 cup rice + salad',
    proteinSources: ['Eggs'],
    calories: 480,
    protein: 19,
    carbs: 58,
    fat: 17,
    allowedPreferences: ['eggetarian', 'non_vegetarian'],
    allergens: ['eggs'],
  },

  // ================= PRE-WORKOUT =================
  {
    id: 'pre_banana_dates',
    slot: 'pre_workout',
    title: 'Banana & 2 dates',
    description: 'Fast, stomach-friendly natural carbs 30–45 minutes before training.',
    portionNote: '1 medium banana + 2 dates',
    proteinSources: ['Natural energy'],
    calories: 160,
    protein: 2,
    carbs: 40,
    fat: 0.5,
    allowedPreferences: ['vegetarian', 'eggetarian', 'non_vegetarian', 'vegan'],
    allergens: [],
  },
  {
    id: 'pre_banana_pb_toast',
    slot: 'pre_workout',
    title: 'Peanut butter banana toast',
    description: 'Steady energy from whole-grain toast topped with peanut butter and banana.',
    portionNote: '1 toast + 1 tbsp peanut butter + 1/2 banana',
    proteinSources: ['Peanut butter'],
    calories: 230,
    protein: 7,
    carbs: 31,
    fat: 9,
    allowedPreferences: ['vegetarian', 'eggetarian', 'non_vegetarian', 'vegan'],
    allergens: ['nuts', 'gluten'],
  },
  {
    id: 'pre_sweet_potato',
    slot: 'pre_workout',
    title: 'Steamed sweet potato with cinnamon',
    description: 'Slow-release carbohydrates ideal before a longer leg or back session.',
    portionNote: '150g boiled sweet potato',
    proteinSources: ['Complex carbs'],
    calories: 140,
    protein: 3,
    carbs: 32,
    fat: 0.3,
    allowedPreferences: ['vegetarian', 'eggetarian', 'non_vegetarian', 'vegan'],
    allergens: [],
  },

  // ================= POST-WORKOUT =================
  {
    id: 'post_milk_chana',
    slot: 'post_workout',
    title: 'Warm milk & roasted chana',
    description: 'Quick protein + carb recovery pairing (optional: blend in 1 scoop whey).',
    portionNote: '250ml milk + 35g chana',
    proteinSources: ['Milk', 'Chana'],
    calories: 270,
    protein: 16,
    carbs: 33,
    fat: 8,
    allowedPreferences: ['vegetarian', 'eggetarian', 'non_vegetarian'],
    allergens: ['dairy'],
  },
  {
    id: 'post_soya_stir',
    slot: 'post_workout',
    title: 'Spiced soya chunks snack bowl',
    description: 'Boiled soya chunks tossed lightly with pepper, lime, and chopped onion.',
    portionNote: '45g dry soya chunks',
    proteinSources: ['Soya chunks'],
    calories: 185,
    protein: 24,
    carbs: 15,
    fat: 2,
    allowedPreferences: ['vegetarian', 'eggetarian', 'non_vegetarian', 'vegan'],
    allergens: ['soy'],
  },
  {
    id: 'post_egg_whites',
    slot: 'post_workout',
    title: 'Egg white omelette & fruit',
    description: 'Fast-digesting protein from egg whites paired with an orange or banana.',
    portionNote: '4 egg whites + 1 whole egg + fruit',
    proteinSources: ['Eggs'],
    calories: 215,
    protein: 21,
    carbs: 22,
    fat: 5,
    allowedPreferences: ['eggetarian', 'non_vegetarian'],
    allergens: ['eggs'],
  },
  {
    id: 'post_chana_sprouts',
    slot: 'post_workout',
    title: 'Boiled chana & sprouts recovery cup',
    description: 'Allergen-free plant protein recovery snack (optional: add plant protein shake).',
    portionNote: '1 cup boiled chana + 1/2 cup sprouts',
    proteinSources: ['Chana', 'Sprouts'],
    calories: 250,
    protein: 15,
    carbs: 41,
    fat: 3,
    allowedPreferences: ['vegetarian', 'eggetarian', 'non_vegetarian', 'vegan'],
    allergens: [],
  },
  {
    id: 'post_curd_banana',
    slot: 'post_workout',
    title: 'Thick curd & banana recovery bowl',
    description: 'Cooling dairy protein with quick carbs to replenish glycogen after lifting.',
    portionNote: '250g curd + 1 banana',
    proteinSources: ['Curd'],
    calories: 265,
    protein: 12,
    carbs: 38,
    fat: 8,
    allowedPreferences: ['vegetarian', 'eggetarian', 'non_vegetarian'],
    allergens: ['dairy'],
  },

  // ================= DINNER =================
  {
    id: 'di_dal_roti_veg',
    slot: 'dinner',
    title: 'Moong dal khichdi & sautéed greens',
    description: 'Light, easy-to-digest lentil and rice bowl cooked with cumin and seasonal veggies.',
    portionNote: '1.5 bowls khichdi + 1 cup veg',
    proteinSources: ['Moong dal'],
    calories: 385,
    protein: 15,
    carbs: 64,
    fat: 7,
    allowedPreferences: ['vegetarian', 'eggetarian', 'non_vegetarian', 'vegan'],
    allergens: [],
  },
  {
    id: 'di_paneer_stir_veg',
    slot: 'dinner',
    title: 'Grilled paneer tikka & mixed veggies',
    description: 'Marinated paneer cubes roasted with bell peppers and onions over a light salad.',
    portionNote: '120g paneer + 2 cups roasted veg',
    proteinSources: ['Paneer'],
    calories: 410,
    protein: 24,
    carbs: 16,
    fat: 27,
    allowedPreferences: ['vegetarian', 'eggetarian', 'non_vegetarian'],
    allergens: ['dairy'],
  },
  {
    id: 'di_tofu_veg_stir',
    slot: 'dinner',
    title: 'Stir-fried tofu & broccoli over rice',
    description: 'Ginger-garlic tofu sautéed with crisp broccoli and carrots over light rice.',
    portionNote: '130g tofu + 2 cups veg + 1/2 cup rice',
    proteinSources: ['Tofu'],
    calories: 390,
    protein: 24,
    carbs: 34,
    fat: 17,
    allowedPreferences: ['vegetarian', 'eggetarian', 'non_vegetarian', 'vegan'],
    allergens: ['soy'],
  },
  {
    id: 'di_chana_soup_salad',
    slot: 'dinner',
    title: 'Warm chickpea & lentil vegetable soup',
    description: 'Hearty tomato-herb soup simmered with chickpeas, red lentils, and spinach.',
    portionNote: '2 large bowls + cucumber salad',
    proteinSources: ['Chana', 'Dal'],
    calories: 350,
    protein: 18,
    carbs: 54,
    fat: 6,
    allowedPreferences: ['vegetarian', 'eggetarian', 'non_vegetarian', 'vegan'],
    allergens: [],
  },
  {
    id: 'di_chicken_veg',
    slot: 'dinner',
    title: 'Herb-grilled chicken & roasted veggies',
    description: 'Tender chicken breast seasoned with garlic and herbs beside warm roasted vegetables.',
    portionNote: '160g chicken + 2 cups veg',
    proteinSources: ['Chicken'],
    calories: 380,
    protein: 42,
    carbs: 16,
    fat: 15,
    allowedPreferences: ['non_vegetarian'],
    allergens: [],
  },
  {
    id: 'di_fish_veg',
    slot: 'dinner',
    title: 'Baked lemon fish & steamed greens',
    description: 'Lightly spiced white fish fillet with roasted zucchini, beans, and lemon.',
    portionNote: '160g fish + 2 cups veg',
    proteinSources: ['Fish'],
    calories: 340,
    protein: 36,
    carbs: 14,
    fat: 14,
    allowedPreferences: ['non_vegetarian'],
    allergens: ['fish'],
  },
  {
    id: 'di_egg_bhurji_salad',
    slot: 'dinner',
    title: 'Spiced egg bhurji & sauteed veggies',
    description: 'Three eggs scrambled with onions, tomatoes, coriander, and warm vegetables.',
    portionNote: '3 eggs + 1.5 cups veg',
    proteinSources: ['Eggs'],
    calories: 360,
    protein: 22,
    carbs: 16,
    fat: 23,
    allowedPreferences: ['eggetarian', 'non_vegetarian'],
    allergens: ['eggs'],
  },
];

function isMealSafe(
  meal: MealItem,
  pref: FoodPreference,
  allergies: FoodAllergen[]
): boolean {
  if (!meal.allowedPreferences.includes(pref)) return false;
  const activeAllergens = allergies.filter(
    (a): a is Exclude<FoodAllergen, 'none'> => a !== 'none'
  );
  return !meal.allergens.some((a) => activeAllergens.includes(a));
}

function scaleMeal(meal: MealItem, multiplier: number, isSunday: boolean): MealItem {
  const factor = Math.round((multiplier * (isSunday ? 0.85 : 1)) * 100) / 100;
  return {
    ...meal,
    id: `${meal.id}_d${isSunday ? 'sun' : 'wk'}`,
    calories: Math.round(meal.calories * factor),
    protein: Math.round(meal.protein * factor),
    carbs: Math.round(meal.carbs * factor),
    fat: Math.round(meal.fat * factor),
    portionNote: isSunday
      ? `Lighter rest-day portion · ${meal.portionNote}`
      : factor > 1.05
        ? `Generous muscle-building portion · ${meal.portionNote}`
        : factor < 0.95
          ? `Lighter cut portion · ${meal.portionNote}`
          : meal.portionNote,
  };
}

function getGoalPortionMultiplier(goal: FitnessGoal): number {
  if (goal === 'build_muscle') return 1.15;
  if (goal === 'lose_fat') return 0.9;
  return 1.0;
}

const SLOTS_ORDER: MealSlot[] = [
  'breakfast',
  'mid_morning',
  'lunch',
  'pre_workout',
  'post_workout',
  'dinner',
];

export function generateWeeklyDietPlan(profile: UserProfile): DailyMealPlan[] {
  const mult = getGoalPortionMultiplier(profile.goal);

  const bySlot = new Map<MealSlot, MealItem[]>();
  SLOTS_ORDER.forEach((slot) => {
    const safe = MEAL_CATALOG.filter(
      (m) => m.slot === slot && isMealSafe(m, profile.foodPreference, profile.allergies)
    );
    // Guarantee safe vegan/allergen-free fallback if everything gets filtered
    if (safe.length === 0) {
      const universal = MEAL_CATALOG.filter(
        (m) => m.slot === slot && m.allergens.length === 0 && m.allowedPreferences.includes('vegan')
      );
      bySlot.set(slot, universal);
    } else {
      bySlot.set(slot, safe);
    }
  });

  return WEEKDAY_NAMES.map((dayName, dayIndex) => {
    const isSunday = dayIndex === 6;
    const meals: MealItem[] = SLOTS_ORDER.map((slot, slotIdx) => {
      const options = bySlot.get(slot) ?? [];
      const chosen = options[(dayIndex + slotIdx) % options.length];
      return scaleMeal(chosen, mult, isSunday);
    }).map((m) => ({
      ...m,
      id: `${m.id}_${dayIndex}`,
    }));

    return {
      dayIndex,
      dayName,
      shortName: WEEKDAY_SHORT[dayIndex],
      isLighterDay: isSunday,
      meals,
      totalCalories: meals.reduce((sum, m) => sum + m.calories, 0),
      totalProtein: meals.reduce((sum, m) => sum + m.protein, 0),
      totalCarbs: meals.reduce((sum, m) => sum + m.carbs, 0),
      totalFat: meals.reduce((sum, m) => sum + m.fat, 0),
    };
  });
}

export interface ProteinSourceSuggestion {
  name: string;
  proteinPerServing: string;
  note: string;
}

export function getProteinSuggestions(
  pref: FoodPreference,
  allergies: FoodAllergen[]
): ProteinSourceSuggestion[] {
  const has = (a: FoodAllergen) => allergies.includes(a);
  const list: ProteinSourceSuggestion[] = [];

  if (pref === 'non_vegetarian') {
    list.push({ name: 'Chicken breast', proteinPerServing: '~31g / 100g', note: 'Lean, versatile staple' });
    if (!has('fish')) {
      list.push({ name: 'Fish (salmon, rohu, tilapia)', proteinPerServing: '~22g / 100g', note: 'Light & omega-rich' });
    }
  }
  if ((pref === 'eggetarian' || pref === 'non_vegetarian') && !has('eggs')) {
    list.push({ name: 'Eggs (whole + whites)', proteinPerServing: '~6g / egg', note: 'Easy breakfast or post-workout' });
  }
  if (pref !== 'vegan' && !has('dairy')) {
    list.push(
      { name: 'Paneer (cottage cheese)', proteinPerServing: '~18g / 100g', note: 'Great in curries or bhurji' },
      { name: 'Curd / Greek yogurt', proteinPerServing: '~9g / 200g', note: 'Probiotic snack or side' },
      { name: 'Milk', proteinPerServing: '~8g / 250ml', note: 'Simple oats or shake base' }
    );
  }

  list.push(
    { name: 'Dal (moong, masoor, toor)', proteinPerServing: '~9g / cooked cup', note: 'Everyday lunch/dinner base' },
    { name: 'Chana (chickpeas)', proteinPerServing: '~14g / cooked cup', note: 'Filling curry or roasted snack' },
    { name: 'Rajma (kidney beans)', proteinPerServing: '~15g / cooked cup', note: 'Pair with rice for complete protein' },
    { name: 'Moong sprouts', proteinPerServing: '~10g / bowl', note: 'Light mid-morning chaat' }
  );

  if (!has('soy')) {
    list.push(
      { name: 'Soya chunks', proteinPerServing: '~26g / 50g dry', note: 'Highest plant protein density' },
      { name: 'Tofu', proteinPerServing: '~14g / 100g', note: 'Dairy-free paneer swap' }
    );
  }

  list.push({
    name: pref === 'vegan' ? 'Plant protein (optional)' : 'Whey or plant protein (optional)',
    proteinPerServing: '~20–24g / scoop',
    note: 'Helpful only if busy; whole foods come first',
  });

  return list;
}
