import { areCompatible, quantityToBuy, sumQuantities } from '../calculations/quantity';
import { formatQuantity, SHOPPING_CATEGORIES } from '../formatting/quantity';
import { shoppingCategoryOf } from '../ingredients/library';
import type { PlannedMealItem } from '../models';
import type {
  EntityId,
  Ingredient,
  InventoryItem,
  IsoDate,
  ManualShoppingItem,
  Quantity,
  ShoppingList,
} from '../models';
import { formatDecimal } from '@/utils/number';

/**
 * Liste de courses = besoins **recalculés** depuis les recettes choisies
 * + état conservé (cases cochées, quantités modifiées, produits ajoutés à la main).
 */

export interface Need {
  /** Clé stable d'une ligne : `ingrédient|unité|pesée`, ou `ingrédient|to-taste`. */
  key: string;
  ingredientId: EntityId;
  /** Quantité totale nécessaire ; absente = « selon les goûts ». */
  quantity?: Quantity;
  /** Nombre de repas concernés. */
  meals: number;
}

const stateOf = (q: Quantity) => q.state ?? 'notApplicable';
export const needKey = (ingredientId: EntityId, quantity?: Quantity) =>
  quantity ? `${ingredientId}|${quantity.unit}|${stateOf(quantity)}` : `${ingredientId}|to-taste`;

/**
 * Agrège les ingrédients identiques et additionne les quantités compatibles (même unité, même
 * pesée). Des quantités incompatibles restent sur des lignes séparées : aucune conversion
 * implicite. Un ingrédient seulement « selon les goûts » donne une ligne sans quantité.
 */
export function aggregateNeeds(meals: readonly { items: readonly PlannedMealItem[] }[]): Need[] {
  const quantities = new Map<EntityId, Quantity[]>();
  const mealCount = new Map<EntityId, number>();
  const toTaste = new Set<EntityId>();

  for (const meal of meals) {
    const seen = new Set<EntityId>();
    for (const item of meal.items) {
      if (item.quantity) {
        quantities.set(item.ingredientId, [
          ...(quantities.get(item.ingredientId) ?? []),
          item.quantity,
        ]);
      } else toTaste.add(item.ingredientId);
      if (!seen.has(item.ingredientId)) {
        seen.add(item.ingredientId);
        mealCount.set(item.ingredientId, (mealCount.get(item.ingredientId) ?? 0) + 1);
      }
    }
  }

  const needs: Need[] = [];
  for (const [ingredientId, list] of quantities) {
    for (const quantity of sumQuantities(list)) {
      needs.push({
        key: needKey(ingredientId, quantity),
        ingredientId,
        quantity,
        meals: mealCount.get(ingredientId) ?? 0,
      });
    }
  }
  for (const ingredientId of toTaste) {
    if (quantities.has(ingredientId)) continue;
    needs.push({
      key: needKey(ingredientId),
      ingredientId,
      meals: mealCount.get(ingredientId) ?? 0,
    });
  }
  return needs;
}

/** Applique la règle d'achat de l'ingrédient (ex. pommes de terre : cuit → cru × 1,22). */
export function purchaseQuantity(
  quantity: Quantity,
  ingredient: Ingredient | undefined,
): { quantity: Quantity; converted: boolean } {
  const rule = ingredient?.purchaseConversion;
  if (!rule || stateOf(quantity) !== rule.from) return { quantity, converted: false };
  const converted: Quantity = {
    amount: Math.round(quantity.amount * rule.factor * 1000) / 1000,
    unit: quantity.unit,
  };
  if (rule.to !== 'notApplicable') converted.state = rule.to;
  return { quantity: converted, converted: true };
}

/** Stock disponible d'un ingrédient, compatible avec la quantité demandée (sinon ignoré). */
function availableStock(
  ingredientId: EntityId,
  need: Quantity,
  inventory: readonly InventoryItem[],
): Quantity | undefined {
  const stock = sumQuantities(
    inventory.filter((item) => item.ingredientId === ingredientId).map((item) => item.quantity),
  );
  return stock.find((q) => areCompatible(q, need));
}

export interface ShoppingLine {
  key: string;
  source: 'generated' | 'manual';
  ingredientId?: EntityId;
  label: string;
  category: string;
  /** Quantité à acheter affichée (modifiée par l'utilisateur, sinon calculée). */
  quantity?: Quantity;
  /** Quantité calculée (après conversion d'achat et déduction du stock). */
  computed?: Quantity;
  overridden: boolean;
  /** Remarque : conversion d'achat, stock déduit… */
  note?: string;
  checked: boolean;
  /** Entièrement couvert par le stock : rien à acheter. */
  covered: boolean;
}

export function buildShoppingLines(
  needs: readonly Need[],
  ingredients: readonly Ingredient[],
  inventory: readonly InventoryItem[],
  list: Pick<ShoppingList, 'generated' | 'manualItems'> | undefined,
): ShoppingLine[] {
  const generated = needs.map((need): ShoppingLine => {
    const ingredient = ingredients.find((i) => i.id === need.ingredientId);
    const state = list?.generated[need.key];
    const line: ShoppingLine = {
      key: need.key,
      source: 'generated',
      ingredientId: need.ingredientId,
      label: ingredient?.name ?? 'Ingrédient supprimé',
      category: ingredient ? shoppingCategoryOf(ingredient) : 'Autres',
      overridden: false,
      checked: state?.checked ?? false,
      covered: false,
    };
    if (!need.quantity) return line;

    const notes: string[] = [];
    const purchase = purchaseQuantity(need.quantity, ingredient);
    if (purchase.converted) {
      notes.push(`Poids cru estimé, pour ${formatQuantity(need.quantity)}`);
    }
    const stock = availableStock(need.ingredientId, purchase.quantity, inventory);
    const toBuy = quantityToBuy(purchase.quantity, stock);
    if (stock && stock.amount > 0) notes.push(`${formatShoppingQuantity(stock)} déjà à la maison`);

    line.computed = toBuy;
    line.covered = toBuy.amount === 0;
    line.quantity = state?.quantityOverride ?? toBuy;
    line.overridden = state?.quantityOverride !== undefined;
    if (notes.length > 0) line.note = notes.join(' · ');
    return line;
  });

  const manual = (list?.manualItems ?? []).map((item: ManualShoppingItem): ShoppingLine => {
    const line: ShoppingLine = {
      key: `manual|${item.id}`,
      source: 'manual',
      label: item.label,
      category: item.shoppingCategory,
      overridden: false,
      checked: item.checked,
      covered: false,
    };
    if (item.quantity) line.quantity = item.quantity;
    return line;
  });

  return [...generated, ...manual];
}

export interface ShoppingGroup {
  category: string;
  lines: ShoppingLine[];
}

const collator = new Intl.Collator('fr', { sensitivity: 'base' });

/**
 * Regroupe par rayon, dans l'ordre du parcours en magasin ; dans un rayon, les produits restant
 * à prendre d'abord, puis par nom. Les lignes couvertes par le stock sont exclues.
 */
export function groupByCategory(lines: readonly ShoppingLine[]): ShoppingGroup[] {
  const order = (category: string) => {
    const index = (SHOPPING_CATEGORIES as readonly string[]).indexOf(category);
    return index === -1 ? SHOPPING_CATEGORIES.length : index;
  };
  const groups = new Map<string, ShoppingLine[]>();
  for (const line of lines.filter((l) => !l.covered)) {
    groups.set(line.category, [...(groups.get(line.category) ?? []), line]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => order(a) - order(b) || collator.compare(a, b))
    .map(([category, groupLines]) => ({
      category,
      lines: [...groupLines].sort(
        (a, b) => Number(a.checked) - Number(b.checked) || collator.compare(a.label, b.label),
      ),
    }));
}

/** Avancement des courses (lignes à acheter uniquement). */
export function shoppingProgress(lines: readonly ShoppingLine[]): { done: number; total: number } {
  const toBuy = lines.filter((line) => !line.covered);
  return { done: toBuy.filter((line) => line.checked).length, total: toBuy.length };
}

/** Quantité lisible en magasin : kilogrammes et litres au-delà de 1 000, grammes entiers. */
export function formatShoppingQuantity(quantity: Quantity): string {
  const { amount, unit } = quantity;
  if (unit === 'g' && amount >= 1000) return `${formatDecimal(amount / 1000)} kg`;
  if (unit === 'ml' && amount >= 1000) return `${formatDecimal(amount / 1000)} L`;
  if (unit === 'g' || unit === 'ml') {
    return formatQuantity({ amount: Math.round(amount), unit });
  }
  return formatQuantity({ amount, unit });
}

/** Identifiant de la liste d'une période. */
export const shoppingListId = (start: IsoDate, end: IsoDate) => `${start}~${end}`;

/** Liste vide (aucune case cochée, aucun ajout) pour une période. */
export function emptyShoppingList(start: IsoDate, end: IsoDate, now: string): ShoppingList {
  return {
    id: shoppingListId(start, end),
    periodStart: start,
    periodEnd: end,
    generated: {},
    manualItems: [],
    createdAt: now,
    updatedAt: now,
  };
}
