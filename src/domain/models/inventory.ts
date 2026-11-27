import type { BaseEntity, EntityId } from './common';
import type { Quantity } from './quantity';

export interface InventoryItem extends BaseEntity {
  ingredientId: EntityId;
  quantity: Quantity;
}
