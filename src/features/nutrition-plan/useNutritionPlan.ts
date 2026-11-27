import { useCallback, useState } from 'react';
import { useStorage } from '@/app/storage/useStorage';
import { useToast } from '@/components/ui';
import type { EquivalenceTable, Ingredient, NutritionPlan } from '@/domain/models';
import { pickActivePlan } from '@/domain/nutrition-plan/editing';
import { useAsync } from '@/hooks/useAsync';

export interface NutritionPlanReferences {
  ingredients: Ingredient[];
  tables: EquivalenceTable[];
}

interface LoadedData extends NutritionPlanReferences {
  plan: NutritionPlan | undefined;
}

/**
 * Charge le programme actif et ses références (ingrédients, tables d'équivalences),
 * et expose `save` qui enregistre localement puis confirme par un message.
 */
export function useNutritionPlan() {
  const storage = useStorage();
  const toast = useToast();
  const [saved, setSaved] = useState<NutritionPlan | null>(null);

  const load = useCallback(async (): Promise<LoadedData> => {
    const [plans, ingredients, tables] = await Promise.all([
      storage.nutritionPlans.getAll(),
      storage.ingredients.getAll(),
      storage.equivalenceTables.getAll(),
    ]);
    return { plan: pickActivePlan(plans), ingredients, tables };
  }, [storage]);

  const result = useAsync(load);

  const save = useCallback(
    async (next: NutritionPlan, message: string): Promise<boolean> => {
      const stamped: NutritionPlan = { ...next, updatedAt: new Date().toISOString() };
      try {
        await storage.nutritionPlans.put(stamped);
        setSaved(stamped);
        toast.show(message);
        return true;
      } catch {
        toast.show("L'enregistrement a échoué. Réessayez.", 'error');
        return false;
      }
    },
    [storage, toast],
  );

  const loadedPlan = result.status === 'success' ? result.data.plan : undefined;
  return { result, plan: saved ?? loadedPlan, save };
}
