import { useCallback, useState } from 'react';
import { useStorage } from '@/app/storage/useStorage';
import { useToast } from '@/components/ui';
import type { EquivalenceTable, Ingredient, NutritionPlan, Recipe } from '@/domain/models';
import { pickActivePlan } from '@/domain/nutrition-plan/editing';
import type { AnalysisContext } from '@/domain/recipes/program-check';
import { useAsync } from '@/hooks/useAsync';

interface RecipeData {
  recipes: Recipe[];
  ingredients: Ingredient[];
  tables: EquivalenceTable[];
  plan: NutritionPlan | undefined;
}

/**
 * Recettes et références nécessaires à leur affichage et à leur analyse
 * (ingrédients, tables d'équivalences, programme actif).
 */
export function useRecipeLibrary() {
  const storage = useStorage();
  const toast = useToast();
  const [local, setLocal] = useState<Recipe[] | null>(null);

  const load = useCallback(async (): Promise<RecipeData> => {
    const [recipes, ingredients, tables, plans] = await Promise.all([
      storage.recipes.getAll(),
      storage.ingredients.getAll(),
      storage.equivalenceTables.getAll(),
      storage.nutritionPlans.getAll(),
    ]);
    return { recipes, ingredients, tables, plan: pickActivePlan(plans) };
  }, [storage]);

  const result = useAsync(load);
  const loaded = result.status === 'success' ? result.data : undefined;
  const recipes = local ?? loaded?.recipes ?? [];
  const context: AnalysisContext = {
    ingredients: loaded?.ingredients ?? [],
    tables: loaded?.tables ?? [],
    plan: loaded?.plan,
  };

  const save = useCallback(
    async (recipe: Recipe, message: string): Promise<Recipe | null> => {
      const stamped: Recipe = { ...recipe, updatedAt: new Date().toISOString() };
      try {
        await storage.recipes.put(stamped);
        setLocal((current) => {
          const base = current ?? loaded?.recipes ?? [];
          return base.some((r) => r.id === stamped.id)
            ? base.map((r) => (r.id === stamped.id ? stamped : r))
            : [...base, stamped];
        });
        toast.show(message);
        return stamped;
      } catch {
        toast.show("L'enregistrement a échoué. Réessayez.", 'error');
        return null;
      }
    },
    [storage, toast, loaded],
  );

  const remove = useCallback(
    async (recipeId: string): Promise<boolean> => {
      try {
        await storage.recipes.delete(recipeId);
        setLocal((current) => (current ?? loaded?.recipes ?? []).filter((r) => r.id !== recipeId));
        toast.show('Recette supprimée');
        return true;
      } catch {
        toast.show('La suppression a échoué. Réessayez.', 'error');
        return false;
      }
    },
    [storage, toast, loaded],
  );

  return { result, recipes, context, save, remove };
}
