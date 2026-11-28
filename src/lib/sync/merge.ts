import type { Base, Data } from '../types';

export const COLLECTIONS = [
  'members',
  'accounts',
  'categories',
  'txns',
  'budgets',
  'goals',
  'goalEntries',
  'debts',
  'assets',
  'assetValues',
] as const;

export const emptyData = (): Data => Object.fromEntries(COLLECTIONS.map((key) => [key, []])) as unknown as Data;

/** JSON with sorted keys, so equal records always give equal text. */
export function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if (value && typeof value === 'object') {
    const entries = Object.entries(value)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : 1));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stable(v)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

/** Should `next` replace `current`? Both phones must reach the same answer. */
export function wins(next: Base, current: Base): boolean {
  if (next.updatedAt !== current.updatedAt) return next.updatedAt > current.updatedAt;
  if (!next.deleted !== !current.deleted) return !!next.deleted;
  return stable(next) > stable(current);
}

/** Records from `incoming` that are new to `local` or newer than what it has. */
export function newer(local: Data, incoming: Data): Data {
  const result = emptyData();
  for (const key of COLLECTIONS) {
    const best = new Map<string, Base>();
    for (const item of incoming[key] as Base[]) {
      const other = best.get(item.id);
      if (!other || wins(item, other)) best.set(item.id, item);
    }
    const mine = new Map((local[key] as Base[]).map((i) => [i.id, i]));
    (result[key] as Base[]) = [...best.values()].filter((i) => {
      const current = mine.get(i.id);
      return !current || wins(i, current);
    });
  }
  return result;
}

export function merge(local: Data, incoming: Data): Data {
  const changes = newer(local, incoming);
  const result = emptyData();
  for (const key of COLLECTIONS) {
    const all = new Map((local[key] as Base[]).map((i) => [i.id, i]));
    for (const item of changes[key] as Base[]) all.set(item.id, item);
    (result[key] as Base[]) = [...all.values()];
  }
  return result;
}

export const countRecords = (data: Data) => COLLECTIONS.reduce((n, key) => n + data[key].length, 0);

/** Rejects anything that would corrupt the books if merged. */
export function parseData(value: unknown): Data {
  const source = value as Partial<Record<keyof Data, unknown>> | null;
  const result = emptyData();
  if (!source || typeof source !== 'object') throw new Error('bad-file');
  for (const key of COLLECTIONS) {
    const list = source[key] ?? [];
    if (!Array.isArray(list)) throw new Error('bad-file');
    for (const item of list) {
      if (!item || typeof item.id !== 'string' || !Number.isFinite(item.updatedAt)) throw new Error('bad-file');
      if (key === 'txns' && !item.deleted) {
        if (!Number.isSafeInteger(item.amount) || !/^\d{4}-\d{2}-\d{2}$/.test(item.date)) throw new Error('bad-file');
      }
    }
    (result[key] as unknown[]) = list;
  }
  return result;
}
