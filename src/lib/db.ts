import type { Data } from './types';

const NAME = 'family-money';
const STORES = ['members', 'accounts', 'categories', 'txns', 'prefs'] as const;
export type StoreName = (typeof STORES)[number];

let opening: Promise<IDBDatabase> | undefined;

function open(): Promise<IDBDatabase> {
  return (opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(NAME, 1);
    request.onupgradeneeded = () => {
      for (const name of STORES) request.result.createObjectStore(name, { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }));
}

export async function getAll<T>(store: StoreName): Promise<T[]> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const request = db.transaction(store).objectStore(store).getAll();
    request.onsuccess = () => resolve(request.result as T[]);
    request.onerror = () => reject(request.error);
  });
}

/** Resolves only once the write is committed to disk. */
export async function put<T>(store: StoreName, ...items: T[]): Promise<void> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    for (const item of items) tx.objectStore(store).put(item);
    tx.oncomplete = () => resolve();
    tx.onabort = tx.onerror = () => reject(tx.error);
  });
}

export async function remove(store: StoreName, id: string): Promise<void> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).delete(id);
    tx.oncomplete = () => resolve();
    tx.onabort = tx.onerror = () => reject(tx.error);
  });
}

export async function loadData(): Promise<Data> {
  const [members, accounts, categories, txns] = await Promise.all([
    getAll<Data['members'][number]>('members'),
    getAll<Data['accounts'][number]>('accounts'),
    getAll<Data['categories'][number]>('categories'),
    getAll<Data['txns'][number]>('txns'),
  ]);
  return { members, accounts, categories, txns };
}
