/** Identifiant stable d'une entité (UUID pour les données utilisateur, préfixe `seed:` pour les données de démarrage). */
export type EntityId = string;

/** Date ISO 8601 complète, ex. `2026-11-27T14:30:00.000Z`. */
export type IsoDateTime = string;

/** Date calendaire locale au format `YYYY-MM-DD`, utilisée pour le planning. */
export type IsoDate = string;

export interface BaseEntity {
  id: EntityId;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
}
