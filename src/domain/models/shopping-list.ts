import type { BaseEntity, EntityId, IsoDate } from './common';
import type { Quantity } from './quantity';

export interface ShoppingListItem {
  id: EntityId;
  /** Absent pour un produit ajouté librement (ex. « éponges »). */
  ingredientId?: EntityId;
  label: string;
  quantity?: Quantity;
  shoppingCategory: string;
  checked: boolean;
  source: 'generated' | 'manual';
}

export interface ShoppingList extends BaseEntity {
  periodStart: IsoDate;
  periodEnd: IsoDate;
  items: ShoppingListItem[];
}
