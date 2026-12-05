/**
 * Mécanisme de rotation hebdomadaire du carnet : une recette fait 2 portions, le dîner d'un jour
 * et le déjeuner du lendemain.
 * Jours au format JavaScript : 0 = dimanche, 1 = lundi… 6 = samedi.
 */
export interface RotationEntry {
  recipeId: string;
  dinnerWeekday: number;
  lunchWeekday: number;
}

/**
 * Aucune rotation : le Product Owner ne définit aucune fréquence hebdomadaire fixe pour les
 * recettes (2026-12-05). Le mécanisme est conservé : une liste non vide le réactive.
 */
export const NOTEBOOK_ROTATION: readonly RotationEntry[] = [];
