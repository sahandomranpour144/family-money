import { monthKey, shiftMonth } from './dates';
import type { Account, Txn } from './types';

export const live = <T extends { deleted?: boolean }>(items: T[]): T[] => items.filter((i) => !i.deleted);

/** Effect of one transaction on one account. */
export function effect(t: Txn, accountId: string): number {
  if (t.deleted) return 0;
  let sum = 0;
  if (t.accountId === accountId) {
    sum += t.type === 'income' || t.type === 'adjust' ? t.amount : -t.amount;
  }
  if (t.type === 'transfer' && t.toAccountId === accountId) sum += t.amount;
  return sum;
}

export function balance(account: Account, txns: Txn[]): number {
  return txns.reduce((sum, t) => sum + effect(t, account.id), account.openingBalance);
}

/** Money across all accounts, optionally as it stood at the end of a given day. */
export function totalBalance(accounts: Account[], txns: Txn[], upTo?: string): number {
  const used = upTo ? txns.filter((t) => t.date <= upTo) : txns;
  return live(accounts).reduce((sum, a) => sum + balance(a, used), 0);
}

export interface MonthSummary {
  key: string;
  income: number;
  expense: number;
}

export function monthSummary(txns: Txn[], key: string): MonthSummary {
  const result = { key, income: 0, expense: 0 };
  for (const t of txns) {
    if (t.deleted || (t.type !== 'income' && t.type !== 'expense') || monthKey(t.date) !== key) continue;
    result[t.type] += t.amount;
  }
  return result;
}

/** The last `count` Jalali months ending at `key`, oldest first. */
export function monthSeries(txns: Txn[], key: string, count: number): MonthSummary[] {
  return Array.from({ length: count }, (_, i) => monthSummary(txns, shiftMonth(key, i - count + 1)));
}

export function byCategory(txns: Txn[], key: string): { categoryId: string; amount: number }[] {
  const sums = new Map<string, number>();
  for (const t of txns) {
    if (t.deleted || t.type !== 'expense' || monthKey(t.date) !== key) continue;
    const id = t.categoryId ?? '';
    sums.set(id, (sums.get(id) ?? 0) + t.amount);
  }
  return [...sums].map(([categoryId, amount]) => ({ categoryId, amount })).sort((a, b) => b.amount - a.amount);
}

/** Newest day first; within a day, newest entry first. */
export function newestFirst(a: Txn, b: Txn): number {
  return b.date.localeCompare(a.date) || b.createdAt - a.createdAt;
}
