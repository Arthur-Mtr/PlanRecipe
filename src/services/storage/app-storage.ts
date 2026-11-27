import type {
  EquivalenceTable,
  Ingredient,
  InventoryItem,
  NutritionPlan,
  PlannedMeal,
  Recipe,
  ShoppingList,
} from '@/domain/models';
import {
  createIndexedDbMetaStore,
  createIndexedDbRepository,
  openDatabase,
  type Database,
} from './indexeddb';
import type { KeyValueStore, Repository } from './repository';

/** Point d'accès unique aux données de l'application. Les composants ne voient que ce contrat. */
export interface AppStorage {
  nutritionPlans: Repository<NutritionPlan>;
  ingredients: Repository<Ingredient>;
  equivalenceTables: Repository<EquivalenceTable>;
  recipes: Repository<Recipe>;
  plannedMeals: Repository<PlannedMeal>;
  inventory: Repository<InventoryItem>;
  shoppingLists: Repository<ShoppingList>;
  meta: KeyValueStore;
}

export function createAppStorage(db: Database): AppStorage {
  return {
    nutritionPlans: createIndexedDbRepository(db, 'nutritionPlans'),
    ingredients: createIndexedDbRepository(db, 'ingredients'),
    equivalenceTables: createIndexedDbRepository(db, 'equivalenceTables'),
    recipes: createIndexedDbRepository(db, 'recipes'),
    plannedMeals: createIndexedDbRepository(db, 'plannedMeals'),
    inventory: createIndexedDbRepository(db, 'inventory'),
    shoppingLists: createIndexedDbRepository(db, 'shoppingLists'),
    meta: createIndexedDbMetaStore(db),
  };
}

export async function openAppStorage(dbName?: string): Promise<AppStorage> {
  return createAppStorage(await openDatabase(dbName));
}
