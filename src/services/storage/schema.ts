import type { DBSchema, IDBPDatabase, IDBPTransaction, StoreNames } from 'idb';
import type {
  EquivalenceTable,
  Ingredient,
  InventoryItem,
  NutritionPlan,
  PlannedMeal,
  Recipe,
  ShoppingList,
} from '@/domain/models';

export const DB_NAME = 'planrecipe';

/**
 * Version du schéma IndexedDB. Toute modification de structure (nouveau store, index…)
 * doit incrémenter cette valeur ET ajouter une migration dans `MIGRATIONS`.
 */
export const DB_VERSION = 1;

export interface PlanRecipeDB extends DBSchema {
  nutritionPlans: { key: string; value: NutritionPlan };
  ingredients: { key: string; value: Ingredient; indexes: { byCategory: string } };
  equivalenceTables: { key: string; value: EquivalenceTable };
  recipes: { key: string; value: Recipe };
  plannedMeals: { key: string; value: PlannedMeal; indexes: { byDate: string } };
  inventory: { key: string; value: InventoryItem; indexes: { byIngredient: string } };
  shoppingLists: { key: string; value: ShoppingList };
  meta: { key: string; value: unknown };
}

export type EntityStoreName = Exclude<StoreNames<PlanRecipeDB>, 'meta'>;

type UpgradeTx = IDBPTransaction<PlanRecipeDB, StoreNames<PlanRecipeDB>[], 'versionchange'>;
type Migration = (db: IDBPDatabase<PlanRecipeDB>, tx: UpgradeTx) => void;

/** Migrations indexées par version cible. Elles s'exécutent dans l'ordre, une seule fois. */
export const MIGRATIONS: Record<number, Migration> = {
  1: (db) => {
    db.createObjectStore('nutritionPlans', { keyPath: 'id' });
    db.createObjectStore('ingredients', { keyPath: 'id' }).createIndex('byCategory', 'category');
    db.createObjectStore('equivalenceTables', { keyPath: 'id' });
    db.createObjectStore('recipes', { keyPath: 'id' });
    db.createObjectStore('plannedMeals', { keyPath: 'id' }).createIndex('byDate', 'date');
    db.createObjectStore('inventory', { keyPath: 'id' }).createIndex(
      'byIngredient',
      'ingredientId',
    );
    db.createObjectStore('shoppingLists', { keyPath: 'id' });
    db.createObjectStore('meta');
  },
};

export function runMigrations(
  db: IDBPDatabase<PlanRecipeDB>,
  tx: UpgradeTx,
  oldVersion: number,
  newVersion: number,
): void {
  for (let version = oldVersion + 1; version <= newVersion; version++) {
    const migration = MIGRATIONS[version];
    if (!migration) throw new Error(`Migration manquante pour la version ${String(version)}`);
    migration(db, tx);
  }
}
