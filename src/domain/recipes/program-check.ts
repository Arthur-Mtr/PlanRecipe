import { addQuantities, areCompatible } from '../calculations/quantity';
import { referenceQuantity, UNAVAILABLE_REASON_LABELS } from '../equivalences/conversion';
import { resolveRef } from '../equivalences/references';
import type {
  EquivalenceFamily,
  EquivalenceTable,
  Ingredient,
  MealSlot,
  NutritionPlan,
  Quantity,
  QuantitySpec,
  Recipe,
  RecipeAccompaniment,
  RecipeIngredient,
} from '../models';
import { sortSlots } from '../nutrition-plan/editing';
import { perPortion, roundForUnit } from './quantities';

/**
 * Analyse d'une recette au regard du programme (par portion) :
 * protides, féculents, légumes, produit laitier, fruit, matières grasses.
 *
 * Les quantités sont ramenées à la référence de chaque table d'équivalences via le moteur
 * (aucune extrapolation inventée). Tolérances proposées (à valider) : ±2 % pour une quantité
 * fixe, ±10 % pour une quantité « environ ».
 */

export type CheckKey = EquivalenceFamily | 'vegetables';
export type CheckStatus = 'ok' | 'below' | 'above' | 'unknown' | 'info';

export interface Contribution {
  /** Ligne de préparation concernée (absente pour un accompagnement). */
  line?: RecipeIngredient;
  /** Accompagnement concerné (laitage, fruit…). */
  accompaniment?: RecipeAccompaniment;
  ingredientName: string;
  /** Quantité de la ligne pour une portion. */
  perPortion?: Quantity;
  /** Équivalent dans la référence de la famille (ex. g de viande crue, portions). */
  reference?: Quantity;
  /** Raison pour laquelle la ligne n'a pas pu être comptée. */
  issue?: string;
}

export interface FamilyCheck {
  key: CheckKey;
  label: string;
  target?: QuantitySpec;
  total?: Quantity;
  status: CheckStatus;
  contributions: Contribution[];
}

export interface FatComplement {
  ingredient: Ingredient;
  missingPortions: number;
  /** Quantité de la source par défaut à ajouter, par portion. */
  perPortion: Quantity;
}

export interface RecipeAnalysis {
  slot?: MealSlot;
  checks: FamilyCheck[];
  fatComplement?: FatComplement;
  /** Portions de matières grasses au-delà de la règle (rien n'est retiré automatiquement). */
  fatExcess?: number;
}

export interface AnalysisContext {
  ingredients: readonly Ingredient[];
  tables: readonly EquivalenceTable[];
  plan?: NutritionPlan | undefined;
}

const LABELS: Record<CheckKey, string> = {
  protein: 'Viande, poisson ou œufs',
  carbohydrate: 'Féculents',
  vegetables: 'Légumes',
  dairy: 'Produit laitier',
  fruit: 'Fruit',
  fat: 'Matières grasses',
};

const ORDER: CheckKey[] = ['protein', 'carbohydrate', 'vegetables', 'dairy', 'fruit', 'fat'];

const TOLERANCE: Record<QuantitySpec['kind'], number> = {
  exact: 0.02,
  approximate: 0.1,
  minimum: 0,
  maximum: 0,
};

/** Premier repas « recette au choix » du programme : référence de comparaison. */
export function referenceSlot(plan: NutritionPlan | undefined): MealSlot | undefined {
  return plan ? sortSlots(plan.slots).find((slot) => slot.mode === 'variable') : undefined;
}

export function compareToTarget(total: Quantity, target: QuantitySpec): CheckStatus {
  if (!areCompatible(total, target.quantity)) return 'unknown';
  const expected = target.quantity.amount;
  const actual = total.amount;
  const margin = expected * TOLERANCE[target.kind];
  switch (target.kind) {
    case 'minimum':
      return actual >= expected ? 'ok' : 'below';
    case 'maximum':
      return actual <= expected ? 'ok' : 'above';
    default:
      if (actual < expected - margin) return 'below';
      if (actual > expected + margin) return 'above';
      return 'ok';
  }
}

function targetFor(
  key: CheckKey,
  slot: MealSlot | undefined,
  plan: NutritionPlan | undefined,
  tables: readonly EquivalenceTable[],
): QuantitySpec | undefined {
  if (!slot) return undefined;
  if (key === 'fat') {
    const rule = plan?.fatPortionsRule;
    if (!rule?.enabled || !rule.appliesToSlotIds.includes(slot.id)) return undefined;
    // Carnet du diététicien : « 3 portions à ajouter par repas environ ».
    return {
      quantity: { amount: rule.portionsPerMeal, unit: 'portion' },
      kind: 'approximate',
      optional: false,
    };
  }
  if (key === 'vegetables') {
    return slot.components.find(
      (c) => c.target.type === 'category' && c.target.category === 'vegetables',
    )?.spec;
  }
  const table = tables.find((t) => t.family === key);
  return slot.components.find(
    (c) =>
      c.target.type === 'equivalence' &&
      c.target.tableId === table?.id &&
      !c.substitutesComponentId,
  )?.spec;
}

function sum(quantities: Quantity[]): Quantity | undefined {
  try {
    return quantities.reduce<Quantity | undefined>(
      (acc, q) => (acc ? addQuantities(acc, q) : q),
      undefined,
    );
  } catch {
    return undefined;
  }
}

/** Élément compté : ligne de préparation ou accompagnement, ramené à une portion. */
interface CountedItem {
  line?: RecipeIngredient;
  accompaniment?: RecipeAccompaniment;
  ingredient?: Ingredient;
  /** Famille « au choix » (accompagnement rattaché à une table, ex. fruit). */
  tableId?: string;
  name: string;
  perPortion?: Quantity;
}

function countedItems(recipe: Recipe, context: AnalysisContext): CountedItem[] {
  const findIngredient = (id: string) => context.ingredients.find((i) => i.id === id);
  const lines = recipe.ingredients.map((line): CountedItem => {
    const ingredient = findIngredient(line.ingredientId);
    const item: CountedItem = { line, name: ingredient?.name ?? 'Ingrédient supprimé' };
    if (ingredient) item.ingredient = ingredient;
    if (line.quantity) item.perPortion = perPortion(line.quantity, recipe.servings);
    return item;
  });
  const sides = (recipe.accompaniments ?? []).map((accompaniment): CountedItem => {
    const item: CountedItem = {
      accompaniment,
      name: accompaniment.label,
      perPortion: accompaniment.quantityPerPortion,
    };
    if (accompaniment.target.type === 'ingredient') {
      const ingredient = findIngredient(accompaniment.target.ingredientId);
      if (ingredient) item.ingredient = ingredient;
    } else item.tableId = accompaniment.target.tableId;
    return item;
  });
  return [...lines, ...sides];
}

function contributionOf(item: CountedItem): Contribution {
  const contribution: Contribution = { ingredientName: item.name };
  if (item.line) contribution.line = item.line;
  if (item.accompaniment) contribution.accompaniment = item.accompaniment;
  if (item.perPortion) contribution.perPortion = item.perPortion;
  return contribution;
}

function familyContributions(
  items: readonly CountedItem[],
  family: EquivalenceFamily,
  context: AnalysisContext,
): Contribution[] {
  const table = context.tables.find((t) => t.family === family);
  if (!table) return [];
  const portionTable = table.references.length === 1 && table.references[0]?.unit === 'portion';

  return items.flatMap((item) => {
    const ref = item.ingredient?.equivalenceRefs.find((r) => r.tableId === table.id);
    const anyOfFamily = item.tableId === table.id;
    if ((!ref || !resolveRef(ref, context.tables)) && !anyOfFamily) return [];

    const contribution = contributionOf(item);
    if (!item.perPortion) {
      contribution.issue = 'Quantité non précisée.';
    } else if (anyOfFamily) {
      // « Au choix » dans la famille : compté directement en portions.
      if (portionTable && item.perPortion.unit === 'portion') {
        contribution.reference = item.perPortion;
      } else contribution.issue = 'Quantité à exprimer en portions.';
    } else if (ref) {
      const result = referenceQuantity(table, ref.rowId, item.perPortion);
      if (result.status === 'converted') contribution.reference = result.quantity;
      else contribution.issue = UNAVAILABLE_REASON_LABELS[result.reason];
    }
    return [contribution];
  });
}

function vegetableContributions(items: readonly CountedItem[]): Contribution[] {
  return items.flatMap((item) => {
    if (item.ingredient?.category !== 'vegetables') return [];
    const contribution = contributionOf(item);
    if (!item.perPortion) contribution.issue = 'Quantité non précisée.';
    else if (item.perPortion.unit === 'g') {
      contribution.reference = { amount: item.perPortion.amount, unit: 'g' };
    } else contribution.issue = 'Compté à la pièce : poids non connu.';
    return [contribution];
  });
}

/** Analyse complète d'une recette (par portion) face au premier repas variable du programme. */
export function analyzeRecipe(recipe: Recipe, context: AnalysisContext): RecipeAnalysis {
  const slot = referenceSlot(context.plan);
  const analysis: RecipeAnalysis = { checks: [] };
  if (slot) analysis.slot = slot;

  const items = countedItems(recipe, context);
  for (const key of ORDER) {
    const contributions =
      key === 'vegetables'
        ? vegetableContributions(items)
        : familyContributions(items, key, context);
    const target = targetFor(key, slot, context.plan, context.tables);
    const counted = contributions.flatMap((c) => (c.reference ? [c.reference] : []));
    const total = sum(counted);
    const hasIssues = contributions.some((c) => c.issue);

    let status: CheckStatus = 'info';
    if (target) {
      if (contributions.length === 0) status = 'below';
      else if (!total) status = 'unknown';
      else {
        status = compareToTarget(total, target);
        // Une ligne non comptée rend une conclusion « insuffisant » incertaine.
        if (hasIssues && status === 'below') status = 'unknown';
      }
    }

    const check: FamilyCheck = { key, label: LABELS[key], status, contributions };
    if (target) check.target = target;
    if (total) check.total = total;
    analysis.checks.push(check);
  }

  const fat = analysis.checks.find((c) => c.key === 'fat');
  if (fat?.target && fat.total) {
    const difference = fat.target.quantity.amount - fat.total.amount;
    if (fat.status === 'below') {
      const complement = fatComplementFor(difference, context);
      if (complement) analysis.fatComplement = complement;
    }
    if (fat.status === 'above') analysis.fatExcess = Math.round(-difference * 100) / 100;
  }
  return analysis;
}

/** Quantité de la source par défaut couvrant les portions manquantes (règle validée). */
function fatComplementFor(missing: number, context: AnalysisContext): FatComplement | undefined {
  const sourceId = context.plan?.fatPortionsRule.defaultSourceIngredientId;
  const ingredient = context.ingredients.find((i) => i.id === sourceId);
  const fatTable = context.tables.find((t) => t.family === 'fat');
  const ref = ingredient?.equivalenceRefs.find((r) => r.tableId === fatTable?.id);
  const value = ref && fatTable?.rows.find((r) => r.id === ref.rowId)?.values[0];
  if (!ingredient || !value || missing <= 0) return undefined;
  return {
    ingredient,
    missingPortions: Math.round(missing * 100) / 100,
    perPortion: { ...value, amount: roundForUnit(value.amount * missing, value.unit) },
  };
}
