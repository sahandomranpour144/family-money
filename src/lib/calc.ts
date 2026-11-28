import { addDays, addJalaliMonths, jalali, monthKey, monthLength, shiftMonth } from './dates';
import type { Account, AssetValue, Budget, Data, Debt, GoalEntry, Txn } from './types';

export const live = <T extends { deleted?: boolean }>(items: T[]): T[] => items.filter((i) => !i.deleted);

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

/** Effect of one transaction on one account. */
export function effect(t: Txn, accountId: string): number {
  if (t.deleted) return 0;
  let total = 0;
  if (t.accountId === accountId) {
    total += t.type === 'expense' || t.type === 'transfer' ? -t.amount : t.amount;
  }
  if (t.type === 'transfer' && t.toAccountId === accountId) total += t.amount;
  return total;
}

export function balance(account: Account, txns: Txn[]): number {
  return txns.reduce((total, t) => total + effect(t, account.id), account.openingBalance);
}

/** Money across all accounts, optionally as it stood at the end of a given day. */
export function totalBalance(accounts: Account[], txns: Txn[], upTo?: string): number {
  const used = upTo ? txns.filter((t) => t.date <= upTo) : txns;
  return sum(live(accounts).map((a) => balance(a, used)));
}

/** A loan installment or debt payment you made: real money gone this month. */
export const isRepayment = (t: Txn) => t.type === 'debt' && !t.opening && t.amount < 0;

export const INSTALLMENTS = 'installments';

/** What an entry counts as in monthly figures, if anything. */
function spending(t: Txn): { categoryId: string; amount: number } | null {
  if (t.deleted) return null;
  if (t.type === 'expense') return { categoryId: t.categoryId ?? '', amount: t.amount };
  if (isRepayment(t)) return { categoryId: INSTALLMENTS, amount: -t.amount };
  return null;
}

export interface MonthSummary {
  key: string;
  income: number;
  expense: number;
}

export function monthSummary(txns: Txn[], key: string): MonthSummary {
  const result = { key, income: 0, expense: 0 };
  for (const t of txns) {
    if (t.deleted || monthKey(t.date) !== key) continue;
    if (t.type === 'income') result.income += t.amount;
    result.expense += spending(t)?.amount ?? 0;
  }
  return result;
}

/** The last `count` Jalali months ending at `key`, oldest first. */
export function monthSeries(txns: Txn[], key: string, count: number): MonthSummary[] {
  return Array.from({ length: count }, (_, i) => monthSummary(txns, shiftMonth(key, i - count + 1)));
}

function totals(txns: Txn[], key: string, group: (t: Txn, categoryId: string) => string): Map<string, number> {
  const result = new Map<string, number>();
  for (const t of txns) {
    const s = spending(t);
    if (!s || monthKey(t.date) !== key) continue;
    const id = group(t, s.categoryId);
    result.set(id, (result.get(id) ?? 0) + s.amount);
  }
  return result;
}

export function byCategory(txns: Txn[], key: string): { categoryId: string; amount: number }[] {
  return [...totals(txns, key, (_, c) => c)]
    .map(([categoryId, amount]) => ({ categoryId, amount }))
    .sort((a, b) => b.amount - a.amount);
}

export const byMember = (txns: Txn[], key: string) => totals(txns, key, (t) => t.memberId);

/** Spending for each day of a Jalali month; index 0 is day 1. */
export function dailySpending(txns: Txn[], key: string): number[] {
  const [jy, jm] = key.split('-').map(Number);
  const days = Array<number>(monthLength(jy, jm)).fill(0);
  for (const [day, amount] of totals(txns, key, (t) => String(jalali(t.date).jd))) days[Number(day) - 1] = amount;
  return days;
}

export function budgetStatus(budgets: Budget[], txns: Txn[], key: string) {
  const spent = totals(txns, key, (_, c) => c);
  return live(budgets)
    .map((b) => ({ ...b, spent: spent.get(b.categoryId) ?? 0, ratio: b.amount ? (spent.get(b.categoryId) ?? 0) / b.amount : 0 }))
    .sort((a, b) => b.ratio - a.ratio);
}

export const goalSaved = (goalId: string, entries: GoalEntry[]) =>
  sum(live(entries).filter((e) => e.goalId === goalId).map((e) => e.amount));

export function debtPaid(debt: Debt, txns: Txn[], upTo?: string): number {
  return sum(
    live(txns)
      .filter((t) => t.type === 'debt' && t.debtId === debt.id && !t.opening && (!upTo || t.date <= upTo))
      .map((t) => Math.abs(t.amount)),
  );
}

export const debtRemaining = (debt: Debt, txns: Txn[], upTo?: string) => Math.max(0, debt.total - debtPaid(debt, txns, upTo));

/** The next payment that has not been covered yet, or null when settled or undated. */
export function nextDue(debt: Debt, txns: Txn[]): { date: string; amount: number } | null {
  const remaining = debtRemaining(debt, txns);
  if (!remaining || !debt.firstDue) return null;
  if (!debt.installment) return { date: debt.firstDue, amount: remaining };
  const paid = debtPaid(debt, txns);
  const covered = Math.floor(paid / debt.installment);
  const partial = paid - covered * debt.installment;
  return { date: addJalaliMonths(debt.firstDue, covered), amount: Math.min(debt.installment - partial, remaining) };
}

/** Payments due within `days` (overdue ones included), soonest first. */
export function upcoming(debts: Debt[], txns: Txn[], today: string, days: number) {
  const limit = addDays(today, days);
  return live(debts)
    .flatMap((debt) => {
      const due = nextDue(debt, txns);
      return due && due.date <= limit ? [{ debt, ...due, overdue: due.date < today }] : [];
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function latestValue(assetId: string, values: AssetValue[], upTo?: string): AssetValue | undefined {
  let best: AssetValue | undefined;
  for (const v of values) {
    if (v.deleted || v.assetId !== assetId || (upTo && v.date > upTo)) continue;
    if (!best || v.date > best.date || (v.date === best.date && v.updatedAt > best.updatedAt)) best = v;
  }
  return best;
}

export const worth = (v?: AssetValue) => (v ? Math.round(v.quantity * v.price) : 0);

export function netWorth(data: Data, upTo?: string) {
  const accounts = totalBalance(data.accounts.filter((a) => !a.archived), data.txns, upTo);
  const assets = sum(live(data.assets).map((a) => worth(latestValue(a.id, data.assetValues, upTo))));
  let owed = 0;
  let owe = 0;
  for (const d of live(data.debts)) {
    if (upTo && d.startDate > upTo) continue;
    const remaining = debtRemaining(d, data.txns, upTo);
    if (d.direction === 'owed') owed += remaining;
    else owe += remaining;
  }
  return { accounts, assets, owed, owe, total: accounts + assets + owed - owe };
}

/** Newest day first; within a day, newest entry first. */
export function newestFirst(a: Txn, b: Txn): number {
  return b.date.localeCompare(a.date) || b.createdAt - a.createdAt;
}
