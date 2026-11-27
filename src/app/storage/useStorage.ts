import { useContext } from 'react';
import type { AppStorage } from '@/services/storage';
import { StorageContext } from './storage-context';

/** Accès aux repositories depuis un composant. Disponible sous `<StorageProvider>`. */
export function useStorage(): AppStorage {
  const storage = useContext(StorageContext);
  if (!storage) throw new Error('useStorage doit être utilisé dans un <StorageProvider>');
  return storage;
}
