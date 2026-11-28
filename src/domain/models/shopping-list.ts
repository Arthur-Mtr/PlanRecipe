import type { BaseEntity, EntityId, IsoDate } from './common';
import type { Quantity } from './quantity';

/**
 * La liste de courses n'est pas stockée ligne à ligne : les besoins sont **recalculés** à
 * chaque ouverture depuis le planning et le programme. On ne conserve que ce que l'utilisateur
 * a fait : cases cochées, quantités modifiées, produits ajoutés à la main.
 */

/** État d'une ligne calculée, retrouvée par sa clé (ingrédient + unité + pesée). */
export interface GeneratedItemState {
  checked: boolean;
  /** Quantité saisie par l'utilisateur à la place du calcul. */
  quantityOverride?: Quantity;
}

/** Produit ajouté à la main (ex. « éponges ») : conservé lors des recalculs. */
export interface ManualShoppingItem {
  id: EntityId;
  label: string;
  quantity?: Quantity;
  shoppingCategory: string;
  checked: boolean;
}

/** Liste d'une période ; identifiant = `<début>~<fin>`. */
export interface ShoppingList extends BaseEntity {
  periodStart: IsoDate;
  periodEnd: IsoDate;
  generated: Record<string, GeneratedItemState>;
  manualItems: ManualShoppingItem[];
}
