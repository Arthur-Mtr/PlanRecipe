import type {
  EntityId,
  EquivalenceTable,
  Ingredient,
  IsoDate,
  MealSlot,
  NutritionPlan,
  PlannedMeal,
  PlannedMealItem,
  Quantity,
  Recipe,
} from '../models';
import { sortSlots } from '../nutrition-plan/editing';
import { analyzeRecipe } from '../recipes/program-check';
import { perPortion } from '../recipes/quantities';
import { datesBetween, weekday } from './dates';

/**
 * Planning : un repas = un créneau du programme à une date.
 * - Repas « recette au choix » (déjeuner, dîner) : enregistrés quand une recette est choisie,
 *   avec un **instantané** des ingrédients d'une portion (l'historique ne bouge plus).
 * - Repas fixes (petit-déjeuner, collations) : déduits du programme pour chaque jour
 *   (option « ajouter automatiquement au planning »).
 */

export interface PlanningContext {
  ingredients: readonly Ingredient[];
  tables: readonly EquivalenceTable[];
  plan: NutritionPlan | undefined;
  /** Ingrédient générique « Fruits » : cible des fruits « au choix ». */
  genericFruitId?: EntityId | undefined;
}

/** Repas de la période, quelle qu'en soit l'origine, prêt pour le calcul des courses. */
export interface PeriodMeal {
  date: IsoDate;
  slotId: EntityId;
  slotName: string;
  kind: 'recipe' | 'fixed';
  recipeName?: string;
  items: PlannedMealItem[];
}

type ItemDraft = Omit<PlannedMealItem, 'id'>;

function nameOf(context: PlanningContext, ingredientId: EntityId): string {
  return context.ingredients.find((i) => i.id === ingredientId)?.name ?? 'Ingrédient supprimé';
}

/** Fruit « au choix » (famille du carnet) → ingrédient générique « Fruits », en portions. */
function genericFruitItem(
  context: PlanningContext,
  tableId: EntityId,
  quantity: Quantity,
): ItemDraft | undefined {
  const table = context.tables.find((t) => t.id === tableId);
  if (table?.family !== 'fruit' || !context.genericFruitId || quantity.unit !== 'portion') {
    return undefined;
  }
  return {
    ingredientId: context.genericFruitId,
    ingredientNameSnapshot: nameOf(context, context.genericFruitId),
    quantity,
    optional: false,
  };
}

function withIds(drafts: ItemDraft[], createId: () => EntityId): PlannedMealItem[] {
  return drafts.map((draft) => ({ id: createId(), ...draft }));
}

/**
 * Ingrédients d'**une portion** de recette : lignes de préparation, dessert (accompagnements)
 * et complément de matières grasses éventuel (règle du programme).
 */
export function recipeMealItems(
  recipe: Recipe,
  context: PlanningContext,
  createId: () => EntityId,
): PlannedMealItem[] {
  const drafts: ItemDraft[] = recipe.ingredients.map((line) => {
    const draft: ItemDraft = {
      ingredientId: line.ingredientId,
      ingredientNameSnapshot: nameOf(context, line.ingredientId),
      optional: line.optional,
    };
    if (line.quantity) draft.quantity = perPortion(line.quantity, recipe.servings);
    return draft;
  });

  for (const side of recipe.accompaniments ?? []) {
    if (side.target.type === 'ingredient') {
      drafts.push({
        ingredientId: side.target.ingredientId,
        ingredientNameSnapshot: nameOf(context, side.target.ingredientId),
        quantity: side.quantityPerPortion,
        optional: false,
      });
    } else {
      const fruit = genericFruitItem(context, side.target.tableId, side.quantityPerPortion);
      if (fruit) drafts.push(fruit);
    }
  }

  const complement = analyzeRecipe(recipe, context).fatComplement;
  if (complement) {
    drafts.push({
      ingredientId: complement.ingredient.id,
      ingredientNameSnapshot: complement.ingredient.name,
      quantity: complement.perPortion,
      optional: false,
    });
  }
  return withIds(drafts, createId);
}

/** Crée le repas planifié (instantané) correspondant au choix d'une recette. */
export function createRecipeMeal(params: {
  date: IsoDate;
  slot: MealSlot;
  recipe: Recipe;
  plan: NutritionPlan;
  context: PlanningContext;
  createId: () => EntityId;
  now: string;
}): PlannedMeal {
  const { date, slot, recipe, plan, context, createId, now } = params;
  return {
    id: createId(),
    date,
    slotId: slot.id,
    slotNameSnapshot: slot.name,
    source: 'recipe',
    recipeId: recipe.id,
    recipeNameSnapshot: recipe.name,
    nutritionPlanId: plan.id,
    items: recipeMealItems(recipe, context, createId),
    manuallyAdjusted: false,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Ingrédients d'un repas fixe d'après le programme : ingrédients précis et fruits « au choix ».
 * Les aliments décrits librement (eau, « selon la préparation »…) ne s'achètent pas : ignorés.
 */
export function fixedMealItems(slot: MealSlot, context: PlanningContext): PlannedMealItem[] {
  const drafts: ItemDraft[] = [];
  for (const component of slot.components) {
    const { target, spec } = component;
    if (!spec) continue;
    if (target.type === 'ingredient') {
      drafts.push({
        ingredientId: target.ingredientId,
        ingredientNameSnapshot: nameOf(context, target.ingredientId),
        quantity: spec.quantity,
        optional: spec.optional,
      });
    } else if (target.type === 'equivalence') {
      const fruit = genericFruitItem(context, target.tableId, spec.quantity);
      if (fruit) drafts.push(fruit);
    }
  }
  // Identifiants déterministes : les repas fixes sont recalculés à chaque fois.
  return drafts.map((draft, index) => ({ id: `${slot.id}#${String(index)}`, ...draft }));
}

/** Créneaux « recette au choix » du programme, dans l'ordre de la journée. */
export function variableSlots(plan: NutritionPlan | undefined): MealSlot[] {
  return plan ? sortSlots(plan.slots).filter((slot) => slot.mode === 'variable') : [];
}

/** Créneaux fixes ajoutés automatiquement au planning. */
export function autoFixedSlots(plan: NutritionPlan | undefined): MealSlot[] {
  return plan
    ? sortSlots(plan.slots).filter((slot) => slot.mode === 'fixed' && slot.autoAddToPlanner)
    : [];
}

/**
 * Tous les repas d'une période : repas enregistrés (recettes) + repas fixes du programme.
 * Un repas enregistré sur un créneau fixe remplace le repas fixe calculé de ce jour-là.
 */
export function mealsForPeriod(
  start: IsoDate,
  end: IsoDate,
  plannedMeals: readonly PlannedMeal[],
  context: PlanningContext,
): PeriodMeal[] {
  const inPeriod = plannedMeals.filter((meal) => meal.date >= start && meal.date <= end);
  const stored = new Set(inPeriod.map((meal) => `${meal.date}|${meal.slotId}`));

  const meals: PeriodMeal[] = inPeriod.map((meal) => {
    const periodMeal: PeriodMeal = {
      date: meal.date,
      slotId: meal.slotId,
      slotName: meal.slotNameSnapshot,
      kind: meal.source === 'recipe' ? 'recipe' : 'fixed',
      items: meal.items,
    };
    if (meal.recipeNameSnapshot) periodMeal.recipeName = meal.recipeNameSnapshot;
    return periodMeal;
  });

  for (const date of datesBetween(start, end)) {
    for (const slot of autoFixedSlots(context.plan)) {
      if (stored.has(`${date}|${slot.id}`)) continue;
      meals.push({
        date,
        slotId: slot.id,
        slotName: slot.name,
        kind: 'fixed',
        items: fixedMealItems(slot, context),
      });
    }
  }
  return meals.sort((a, b) => a.date.localeCompare(b.date));
}

/** Créneaux « recette au choix » encore vides sur la période. */
export function emptyRecipeSlots(
  start: IsoDate,
  end: IsoDate,
  plannedMeals: readonly PlannedMeal[],
  plan: NutritionPlan | undefined,
): { date: IsoDate; slot: MealSlot }[] {
  const taken = new Set(plannedMeals.map((meal) => `${meal.date}|${meal.slotId}`));
  return datesBetween(start, end).flatMap((date) =>
    variableSlots(plan)
      .filter((slot) => !taken.has(`${date}|${slot.id}`))
      .map((slot) => ({ date, slot })),
  );
}

export interface RotationRule {
  recipeId: EntityId;
  /** 0 = dimanche … 6 = samedi. */
  dinnerWeekday: number;
  lunchWeekday: number;
}

/**
 * Recette prévue par la rotation pour un créneau vide : le premier créneau variable de la
 * journée est le déjeuner, le second le dîner. Les créneaux déjà remplis ne sont jamais
 * modifiés. Les recettes absentes (supprimées) sont ignorées.
 */
export function rotationAssignments(
  emptySlots: readonly { date: IsoDate; slot: MealSlot }[],
  plan: NutritionPlan | undefined,
  rotation: readonly RotationRule[],
  recipes: readonly Recipe[],
): { date: IsoDate; slot: MealSlot; recipe: Recipe }[] {
  const [lunch, dinner] = variableSlots(plan);
  return emptySlots.flatMap(({ date, slot }) => {
    const day = weekday(date);
    const rule = rotation.find(
      (r) =>
        (slot.id === lunch?.id && r.lunchWeekday === day) ||
        (slot.id === dinner?.id && r.dinnerWeekday === day),
    );
    const recipe = rule && recipes.find((r) => r.id === rule.recipeId);
    return recipe ? [{ date, slot, recipe }] : [];
  });
}
