import { describe, expect, it } from 'vitest';
import { balance, byCategory, monthSeries, monthSummary, totalBalance } from '../src/lib/calc';
import { addDays, fromJalali, monthEnd, monthKey, monthLength, shiftMonth } from '../src/lib/dates';
import { formatShort, parseAmount } from '../src/lib/money';
import type { Account, Txn } from '../src/lib/types';

const account = (id: string, openingBalance: number): Account => ({ id, name: id, kind: 'bank', openingBalance, order: 0, updatedAt: 0 });
const txn = (over: Partial<Txn>): Txn => ({
  id: Math.random().toString(),
  type: 'expense',
  amount: 100,
  accountId: 'a',
  memberId: 'm1',
  date: '2026-11-28',
  createdAt: 0,
  updatedAt: 0,
  ...over,
});

describe('balances', () => {
  const accounts = [account('a', 1000), account('b', 0)];
  const txns = [
    txn({ amount: 100 }),
    txn({ type: 'income', amount: 500 }),
    txn({ type: 'transfer', amount: 200, toAccountId: 'b' }),
    txn({ type: 'adjust', amount: -50 }),
    txn({ amount: 999, deleted: true }),
  ];

  it('applies every transaction type and ignores deleted ones', () => {
    expect(balance(accounts[0], txns)).toBe(1150);
    expect(balance(accounts[1], txns)).toBe(200);
  });

  it('keeps the total unchanged by transfers', () => {
    expect(totalBalance(accounts, txns)).toBe(1350);
  });

  it('can look back to an earlier day', () => {
    expect(totalBalance(accounts, txns, '2026-11-27')).toBe(1000);
  });

  it('counts only income and expenses in a month, not transfers or corrections', () => {
    expect(monthSummary(txns, monthKey('2026-11-28'))).toMatchObject({ income: 500, expense: 100 });
  });

  it('groups spending by category, largest first', () => {
    const list = [txn({ categoryId: 'x', amount: 10 }), txn({ categoryId: 'y', amount: 30 }), txn({ categoryId: 'x', amount: 5 })];
    expect(byCategory(list, '1405-09')).toEqual([
      { categoryId: 'y', amount: 30 },
      { categoryId: 'x', amount: 15 },
    ]);
  });

  it('returns months oldest first', () => {
    expect(monthSeries([], '1405-02', 3).map((m) => m.key)).toEqual(['1404-12', '1405-01', '1405-02']);
  });
});

describe('Jalali calendar', () => {
  it('turns the month on the Persian boundary, not the Gregorian one', () => {
    expect(monthKey('2026-11-21')).toBe('1405-08');
    expect(monthKey('2026-11-22')).toBe('1405-09');
  });

  it('handles Nowruz and Esfand in leap and common years', () => {
    expect(monthKey('2026-03-21')).toBe('1405-01');
    expect(monthLength(1403, 12)).toBe(30);
    expect(monthLength(1404, 12)).toBe(29);
    expect(monthEnd('1404-12')).toBe(addDays('2026-03-21', -1));
  });

  it('round trips and shifts across years', () => {
    expect(monthKey(fromJalali({ jy: 1405, jm: 12, jd: 1 }))).toBe('1405-12');
    expect(shiftMonth('1405-01', -1)).toBe('1404-12');
    expect(shiftMonth('1405-12', 1)).toBe('1406-01');
  });
});

describe('amounts', () => {
  it('reads Persian, Arabic and Latin digits with separators', () => {
    expect(parseAmount('۱٬۲۵۰٬۰۰۰')).toBe(1250000);
    expect(parseAmount('٥٠٠')).toBe(500);
    expect(parseAmount('2,300')).toBe(2300);
    expect(parseAmount('')).toBe(0);
  });

  it('shortens large amounts', () => {
    expect(formatShort(12_500_000, 'en')).toBe('12.5M');
    expect(formatShort(-2_000, 'en')).toBe('-2K');
    expect(formatShort(950, 'en')).toBe('950');
    expect(formatShort(3_000_000_000, 'fa')).toContain('میلیارد');
  });
});
