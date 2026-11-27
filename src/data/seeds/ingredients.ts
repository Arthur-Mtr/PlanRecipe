import type { Ingredient } from '@/domain/models';
import { seedId } from '@/utils/id';
import { rowId, EQUIVALENCE_TABLE_IDS } from './equivalence-tables';
import { seedTimestamps } from './helpers';

/**
 * Ingrédients nécessaires aux repas fixes du programme PDM6 et à la règle des matières grasses.
 * La bibliothèque complète sera constituée en phase 4. Aucune valeur nutritionnelle n'est saisie.
 */
export const INGREDIENT_IDS = {
  gainer: seedId('ingredient', 'gainer'),
  nuts: seedId('ingredient', 'nuts'),
  riceCream: seedId('ingredient', 'rice-cream'),
  fromageBlanc0: seedId('ingredient', 'fromage-blanc-0'),
  oatFlakes: seedId('ingredient', 'oat-flakes'),
  plantMilk: seedId('ingredient', 'unsweetened-plant-milk'),
  oliveOil: seedId('ingredient', 'olive-oil'),
} as const;

export const SEED_INGREDIENTS: readonly Ingredient[] = [
  {
    id: INGREDIENT_IDS.gainer,
    name: 'Gainer (poudre)',
    category: 'supplements',
    allowedUnits: ['g'],
    defaultUnit: 'g',
    equivalenceRefs: [],
    ...seedTimestamps,
  },
  {
    id: INGREDIENT_IDS.nuts,
    name: 'Oléagineux',
    category: 'nuts-seeds',
    allowedUnits: ['g'],
    defaultUnit: 'g',
    equivalenceRefs: [{ tableId: EQUIVALENCE_TABLE_IDS.fat, rowId: rowId('fat', 'nuts') }],
    notes: 'Amandes, noix, noisettes, noix de cajou…',
    ...seedTimestamps,
  },
  {
    id: INGREDIENT_IDS.riceCream,
    name: 'Crème de riz',
    category: 'starches',
    allowedUnits: ['g'],
    defaultUnit: 'g',
    equivalenceRefs: [],
    ...seedTimestamps,
  },
  {
    id: INGREDIENT_IDS.fromageBlanc0,
    name: 'Fromage blanc 0 %',
    category: 'dairy',
    allowedUnits: ['g'],
    defaultUnit: 'g',
    equivalenceRefs: [
      { tableId: EQUIVALENCE_TABLE_IDS.dairy, rowId: rowId('dairy', 'fromage-blanc') },
    ],
    ...seedTimestamps,
  },
  {
    id: INGREDIENT_IDS.oatFlakes,
    name: "Flocons d'avoine",
    category: 'starches',
    allowedUnits: ['g'],
    defaultUnit: 'g',
    equivalenceRefs: [],
    ...seedTimestamps,
  },
  {
    id: INGREDIENT_IDS.plantMilk,
    name: 'Lait végétal sans sucre',
    category: 'other',
    allowedUnits: ['ml'],
    defaultUnit: 'ml',
    equivalenceRefs: [],
    ...seedTimestamps,
  },
  {
    id: INGREDIENT_IDS.oliveOil,
    name: "Huile d'olive",
    category: 'fats',
    allowedUnits: ['g', 'ml'],
    defaultUnit: 'g',
    equivalenceRefs: [{ tableId: EQUIVALENCE_TABLE_IDS.fat, rowId: rowId('fat', 'oil') }],
    ...seedTimestamps,
  },
];
