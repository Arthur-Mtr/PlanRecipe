import type { EntityId } from '@/domain/models';

/** Génère un identifiant unique et stable pour une nouvelle entité utilisateur. */
export function createId(): EntityId {
  return crypto.randomUUID();
}

/** Identifiant déterministe pour les données de démarrage (ne change jamais entre versions). */
export function seedId(kind: string, key: string): EntityId {
  return `seed:${kind}:${key}`;
}
