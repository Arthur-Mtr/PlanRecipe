import { insertMissing, type Seed } from '@/services/storage';
import { EQUIVALENCE_TABLES } from './equivalence-tables';
import { SEED_INGREDIENTS } from './ingredients';
import { SEED_DATE } from './helpers';
import { PDM6_PLAN } from './pdm6-plan';
import { OBSOLETE_STARTER_IDS, STARTER_INGREDIENTS } from './starter-ingredients';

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
  {
    // Retire la liste générique provisoire (développement) si elle n'a pas été modifiée.
    id: 'cleanup-generic-starter',
    version: 1,
    apply: async (storage) => {
      for (const id of OBSOLETE_STARTER_IDS) {
        const existing = await storage.ingredients.getById(id);
        if (existing?.updatedAt === SEED_DATE) await storage.ingredients.delete(id);
      }
    },
  },
  {
    // Ingrédients habituels du Product Owner (phase 4), distincts de ceux du programme.
    id: 'personal-ingredients',
    version: 1,
    apply: (storage) => insertMissing(storage, 'ingredients', STARTER_INGREDIENTS),
  },
];

export { EQUIVALENCE_TABLE_IDS, EQUIVALENCE_TABLES } from './equivalence-tables';
export { INGREDIENT_IDS, SEED_INGREDIENTS } from './ingredients';
export { STARTER_INGREDIENTS } from './starter-ingredients';
export { PDM6_PLAN, PDM6_PLAN_ID, PDM6_SLOT_IDS } from './pdm6-plan';
