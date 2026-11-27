import { insertMissing, type Seed } from '@/services/storage';
import { EQUIVALENCE_TABLES } from './equivalence-tables';
import { SEED_INGREDIENTS } from './ingredients';
import { PDM6_PLAN } from './pdm6-plan';

/**
 * Données de démarrage appliquées à l'ouverture de l'application (voir `runSeeds`).
 * Chaque seed n'insère que les entités absentes : les modifications de l'utilisateur sont
 * préservées. Pour ajouter des entités plus tard, incrémenter la `version` du seed concerné.
 */
export const SEEDS: readonly Seed[] = [
  {
    id: 'equivalence-tables',
    version: 1,
    apply: (storage) => insertMissing(storage, 'equivalenceTables', EQUIVALENCE_TABLES),
  },
  {
    id: 'base-ingredients',
    version: 1,
    apply: (storage) => insertMissing(storage, 'ingredients', SEED_INGREDIENTS),
  },
  {
    id: 'pdm6-plan',
    version: 1,
    apply: (storage) => insertMissing(storage, 'nutritionPlans', [PDM6_PLAN]),
  },
];

export { EQUIVALENCE_TABLE_IDS, EQUIVALENCE_TABLES } from './equivalence-tables';
export { INGREDIENT_IDS, SEED_INGREDIENTS } from './ingredients';
export { PDM6_PLAN, PDM6_PLAN_ID, PDM6_SLOT_IDS } from './pdm6-plan';
