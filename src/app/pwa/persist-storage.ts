/**
 * Demande au navigateur de conserver durablement les données locales (IndexedDB) :
 * sans cette autorisation, le navigateur peut les effacer en cas de manque d'espace.
 * Sans effet si l'API est absente ; le résultat n'empêche jamais l'application de fonctionner.
 */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (!('storage' in navigator) || typeof navigator.storage.persist !== 'function') return false;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
