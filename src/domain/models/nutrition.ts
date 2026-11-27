/**
 * Valeurs nutritionnelles pour 100 g (prévu pour la V2, non utilisé en V1).
 * Toutes les valeurs sont facultatives : aucune donnée ne doit être inventée.
 */
export interface NutritionFactsPer100g {
  energyKcal?: number;
  proteinG?: number;
  carbohydrateG?: number;
  fatG?: number;
  fiberG?: number;
  /** Source de la donnée (ex. « CIQUAL », « étiquette produit »). */
  source?: string;
}
