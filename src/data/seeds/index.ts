import { insertMissing, updateIfUnmodified, type Seed } from '@/services/storage';
import { seedId } from '@/utils/id';
import { EQUIVALENCE_TABLES } from './equivalence-tables';
import { SEED_DATE } from './helpers';
import { SEED_INGREDIENTS } from './ingredients';
import { PDM6_PLAN } from './pdm6-plan';
import { NOTEBOOK_RECIPES, REMOVED_RECIPE_IDS } from './recipes';
import {
  OBSOLETE_STARTER_IDS,
  RECIPE_NOTEBOOK_INGREDIENT_FIXES,
  STARTER_INGREDIENTS,
} from './starter-ingredients';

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
  {
    // Phase 5 : unités et équivalences ajustées d'après le carnet de recettes (si intacts).
    id: 'recipe-notebook-ingredient-fixes',
    version: 1,
    apply: (storage) =>
      updateIfUnmodified(storage, 'ingredients', RECIPE_NOTEBOOK_INGREDIENT_FIXES, SEED_DATE),
  },
  {
    // Phase 5 : légumes du déjeuner et du dîner rattachés à la catégorie « Légumes » (si intact).
    id: 'pdm6-vegetables-category',
    version: 1,
    apply: (storage) => updateIfUnmodified(storage, 'nutritionPlans', [PDM6_PLAN], SEED_DATE),
  },
  {
    // Phase 5 : carnet de recettes du Product Owner.
    id: 'recipe-notebook',
    version: 1,
    apply: (storage) => insertMissing(storage, 'recipes', NOTEBOOK_RECIPES),
  },
  {
    // Vérification avec le carnet du diététicien : desserts en accompagnements, pommes de
    // terre pesées cuites (tubercules) — recettes non modifiées uniquement.
    id: 'recipe-notebook-dietitian-check',
    version: 1,
    apply: (storage) => updateIfUnmodified(storage, 'recipes', NOTEBOOK_RECIPES, SEED_DATE),
  },
  {
    // Phase 8 : pommes de terre achetées crues (poids cuit × 1,22, validé) — si intactes.
    id: 'potatoes-raw-purchase',
    version: 1,
    apply: (storage) =>
      updateIfUnmodified(
        storage,
        'ingredients',
        STARTER_INGREDIENTS.filter((i) => i.id === seedId('ingredient', 'potatoes')),
        SEED_DATE,
      ),
  },
  {
    // Ingrédient générique « Fruits » (fruit au choix, en portions), demandé par le Product Owner.
    id: 'generic-fruits',
    version: 1,
    apply: (storage) =>
      insertMissing(
        storage,
        'ingredients',
        STARTER_INGREDIENTS.filter((i) => i.id === seedId('ingredient', 'fruits')),
      ),
  },
  {
    // Légumes pesés en grammes (choix du Product Owner) : poivrons et oignons des recettes,
    // unité par défaut en grammes — éléments non modifiés uniquement.
    id: 'vegetables-in-grams',
    version: 1,
    apply: async (storage) => {
      const keys = ['red-bell-pepper', 'yellow-bell-pepper', 'onions'].map((key) =>
        seedId('ingredient', key),
      );
      const vegetables = STARTER_INGREDIENTS.filter((i) => keys.includes(i.id));
      await updateIfUnmodified(storage, 'ingredients', vegetables, SEED_DATE);
      await updateIfUnmodified(storage, 'recipes', NOTEBOOK_RECIPES, SEED_DATE);
    },
  },
  {
    // 2026-12-05 : crème fraîche à 30 %, tortillas (valeurs nutritionnelles) et ail en gousses.
    id: 'recipes-revision-ingredients',
    version: 1,
    apply: async (storage) => {
      const keys = ['heavy-cream', 'wholewheat-tortillas', 'garlic'].map((key) =>
        seedId('ingredient', key),
      );
      const ingredients = STARTER_INGREDIENTS.filter((i) => keys.includes(i.id));
      await insertMissing(storage, 'ingredients', ingredients);
      await updateIfUnmodified(storage, 'ingredients', ingredients, SEED_DATE);
    },
  },
  {
    // 2026-12-05 : saumon teriyaki et poulet curry coco retirés ; quatre recettes actualisées.
    // Une recette modifiée par l'utilisateur est conservée telle quelle.
    id: 'recipes-revision-2026-12',
    version: 1,
    apply: async (storage) => {
      for (const id of REMOVED_RECIPE_IDS) {
        const existing = await storage.recipes.getById(id);
        if (existing?.updatedAt === SEED_DATE) await storage.recipes.delete(id);
      }
      await updateIfUnmodified(storage, 'recipes', NOTEBOOK_RECIPES, SEED_DATE);
    },
  },
  {
    // Conseils complets de la fiche du diététicien — programme non modifié uniquement.
    id: 'pdm6-dietitian-advice',
    version: 1,
    apply: (storage) => updateIfUnmodified(storage, 'nutritionPlans', [PDM6_PLAN], SEED_DATE),
  },
];

export { EQUIVALENCE_TABLE_IDS, EQUIVALENCE_TABLES } from './equivalence-tables';
export { INGREDIENT_IDS, SEED_INGREDIENTS } from './ingredients';
export { STARTER_INGREDIENTS } from './starter-ingredients';
export { PDM6_PLAN, PDM6_PLAN_ID, PDM6_SLOT_IDS } from './pdm6-plan';
export { NOTEBOOK_RECIPES, RECIPE_IDS } from './recipes';
export { NOTEBOOK_ROTATION, type RotationEntry } from './rotation';

/** Ingrédient générique « Fruits » : cible des fruits « au choix » dans le planning et les courses. */
export const GENERIC_FRUIT_INGREDIENT_ID = seedId('ingredient', 'fruits');
