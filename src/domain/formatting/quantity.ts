import type {
  IngredientCategory,
  PreparationState,
  Quantity,
  QuantityKind,
  QuantitySpec,
  Unit,
} from '../models';
import { formatDecimal } from '@/utils/number';

/** Libellés des unités pour les listes de choix. */
export const UNIT_LABELS: Record<Unit, string> = {
  g: 'Grammes (g)',
  ml: 'Millilitres (ml)',
  unit: 'Unités',
  portion: 'Portions',
  tbsp: 'Cuillères à soupe',
};

export const QUANTITY_KIND_LABELS: Record<QuantityKind, string> = {
  exact: 'Quantité fixe',
  approximate: 'Environ',
  minimum: 'Minimum',
  maximum: 'Maximum',
};

export const PREPARATION_STATE_LABELS: Record<PreparationState, string> = {
  raw: 'Pesé cru',
  cooked: 'Pesé cuit',
  notApplicable: 'Sans objet',
};

export const INGREDIENT_CATEGORY_LABELS: Record<IngredientCategory, string> = {
  'meat-poultry': 'Viandes et volailles',
  'fish-seafood': 'Poissons et fruits de mer',
  eggs: 'Œufs',
  starches: 'Féculents',
  legumes: 'Légumineuses',
  vegetables: 'Légumes',
  fruits: 'Fruits',
  dairy: 'Produits laitiers',
  fats: 'Matières grasses',
  'nuts-seeds': 'Oléagineux',
  'spices-condiments': 'Épices et condiments',
  supplements: 'Compléments alimentaires',
  other: 'Autres',
};

/** Singulier jusqu'à 2 exclu, conformément à l'usage français (« 1,5 portion »). */
function plural(amount: number, singular: string, pluralForm: string): string {
  return amount >= 2 ? pluralForm : singular;
}

function unitText(amount: number, unit: Unit): string {
  switch (unit) {
    case 'g':
      return 'g';
    case 'ml':
      return 'ml';
    case 'unit':
      return plural(amount, 'unité', 'unités');
    case 'portion':
      return plural(amount, 'portion', 'portions');
    case 'tbsp':
      return plural(amount, 'cuillère à soupe', 'cuillères à soupe');
  }
}

/** Ex. « 150 g cru », « 2 portions », « 1 cuillère à soupe ». */
export function formatQuantity(quantity: Quantity): string {
  const base = `${formatDecimal(quantity.amount)} ${unitText(quantity.amount, quantity.unit)}`;
  if (quantity.state === 'raw') return `${base} cru`;
  if (quantity.state === 'cooked') return `${base} cuit`;
  return base;
}

/** Ex. « environ 150 g cru », « 100 g minimum », « 150 g maximum ». */
export function formatQuantitySpec(spec: QuantitySpec): string {
  const quantity = formatQuantity(spec.quantity);
  switch (spec.kind) {
    case 'exact':
      return quantity;
    case 'approximate':
      return `environ ${quantity}`;
    case 'minimum':
      return `${quantity} minimum`;
    case 'maximum':
      return `${quantity} maximum`;
  }
}

/** Heure `HH:mm` affichée à la française : « 8 h », « 12 h 30 ». */
export function formatTime(time: string): string {
  const [hours = '', minutes = ''] = time.split(':');
  const h = String(Number(hours));
  return minutes === '00' ? `${h} h` : `${h} h ${minutes}`;
}
