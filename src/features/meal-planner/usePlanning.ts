import { useCallback, useMemo, useState } from 'react';
import { useStorage } from '@/app/storage/useStorage';
import { useToast } from '@/components/ui';
import { GENERIC_FRUIT_INGREDIENT_ID, NOTEBOOK_ROTATION } from '@/data/seeds';
import {
  createRecipeMeal,
  emptyRecipeSlots,
  rotationAssignments,
  type PlanningContext,
} from '@/domain/meal-planner/meals';
import type { IsoDate, MealSlot, PlannedMeal, Recipe } from '@/domain/models';
import { pickActivePlan } from '@/domain/nutrition-plan/editing';
import { useAsync } from '@/hooks/useAsync';
import { createId } from '@/utils/id';

interface PlanningData {
  plannedMeals: PlannedMeal[];
  recipes: Recipe[];
  context: PlanningContext;
}

/**
 * Planning : repas planifiés, recettes et programme. Choisir une recette enregistre un
 * instantané du repas ; la rotation du carnet ne remplit que les créneaux vides.
 */
export function usePlanning() {
  const storage = useStorage();
  const toast = useToast();
  const [local, setLocal] = useState<PlannedMeal[] | null>(null);

  const load = useCallback(async (): Promise<PlanningData> => {
    const [plannedMeals, recipes, plans, ingredients, tables] = await Promise.all([
      storage.plannedMeals.getAll(),
      storage.recipes.getAll(),
      storage.nutritionPlans.getAll(),
      storage.ingredients.getAll(),
      storage.equivalenceTables.getAll(),
    ]);
    return {
      plannedMeals,
      recipes,
      context: {
        ingredients,
        tables,
        plan: pickActivePlan(plans),
        genericFruitId: GENERIC_FRUIT_INGREDIENT_ID,
      },
    };
  }, [storage]);

  const result = useAsync(load);
  const loaded = result.status === 'success' ? result.data : undefined;
  const plannedMeals = useMemo(() => local ?? loaded?.plannedMeals ?? [], [local, loaded]);

  /** Remplace les repas des mêmes créneaux (date + créneau) puis enregistre. */
  const writeMeals = useCallback(
    async (meals: PlannedMeal[], removed: PlannedMeal[]) => {
      await Promise.all(removed.map((meal) => storage.plannedMeals.delete(meal.id)));
      if (meals.length > 0) await storage.plannedMeals.putMany(meals);
      setLocal((current) => {
        const base = current ?? loaded?.plannedMeals ?? [];
        const removedIds = new Set(removed.map((m) => m.id));
        return [...base.filter((m) => !removedIds.has(m.id)), ...meals];
      });
    },
    [storage, loaded],
  );

  const assignRecipe = useCallback(
    async (date: IsoDate, slot: MealSlot, recipe: Recipe): Promise<boolean> => {
      if (!loaded) return false;
      const plan = loaded.context.plan;
      if (!plan) return false;
      const meal = createRecipeMeal({
        date,
        slot,
        recipe,
        plan,
        context: loaded.context,
        createId,
        now: new Date().toISOString(),
      });
      const previous = plannedMeals.filter((m) => m.date === date && m.slotId === slot.id);
      try {
        await writeMeals([meal], previous);
        toast.show(`${slot.name} : ${recipe.name}`);
        return true;
      } catch {
        toast.show("L'enregistrement a échoué. Réessayez.", 'error');
        return false;
      }
    },
    [loaded, plannedMeals, writeMeals, toast],
  );

  const clearSlot = useCallback(
    async (date: IsoDate, slotId: string): Promise<boolean> => {
      const previous = plannedMeals.filter((m) => m.date === date && m.slotId === slotId);
      try {
        await writeMeals([], previous);
        toast.show('Repas retiré du planning');
        return true;
      } catch {
        toast.show('La modification a échoué. Réessayez.', 'error');
        return false;
      }
    },
    [plannedMeals, writeMeals, toast],
  );

  /** Remplit les créneaux vides de la période avec la rotation du carnet. Retourne le nombre. */
  const applyRotation = useCallback(
    async (start: IsoDate, end: IsoDate): Promise<number> => {
      if (!loaded) return 0;
      const plan = loaded.context.plan;
      if (!plan) return 0;
      const assignments = rotationAssignments(
        emptyRecipeSlots(start, end, plannedMeals, plan),
        plan,
        NOTEBOOK_ROTATION,
        loaded.recipes,
      );
      const now = new Date().toISOString();
      const meals = assignments.map(({ date, slot, recipe }) =>
        createRecipeMeal({ date, slot, recipe, plan, context: loaded.context, createId, now }),
      );
      try {
        await writeMeals(meals, []);
        toast.show(
          meals.length > 0
            ? `${String(meals.length)} repas planifiés avec la rotation du carnet`
            : 'Aucun créneau vide à compléter',
          meals.length > 0 ? 'success' : 'info',
        );
        return meals.length;
      } catch {
        toast.show("L'enregistrement a échoué. Réessayez.", 'error');
        return 0;
      }
    },
    [loaded, plannedMeals, writeMeals, toast],
  );

  /** Nombre de créneaux que la rotation remplirait sur la période. */
  const rotationCount = useCallback(
    (start: IsoDate, end: IsoDate) =>
      loaded?.context.plan
        ? rotationAssignments(
            emptyRecipeSlots(start, end, plannedMeals, loaded.context.plan),
            loaded.context.plan,
            NOTEBOOK_ROTATION,
            loaded.recipes,
          ).length
        : 0,
    [loaded, plannedMeals],
  );

  return {
    result,
    plannedMeals,
    recipes: loaded?.recipes ?? [],
    context: loaded?.context,
    assignRecipe,
    clearSlot,
    applyRotation,
    rotationCount,
  };
}
