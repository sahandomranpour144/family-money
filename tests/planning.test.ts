import { describe, expect, it } from 'vitest';
import {
  balance,
  budgetStatus,
  byCategory,
  dailySpending,
  debtRemaining,
  goalSaved,
  latestValue,
  monthSummary,
  netWorth,
  nextDue,
  upcoming,
  worth,
} from '../src/lib/calc';
import { addJalaliMonths, fromJalali, jalali } from '../src/lib/dates';
import { parseDecimal } from '../src/lib/money';
import { emptyData, merge, parseData } from '../src/lib/sync/merge';
import { split } from '../src/lib/sync/engine';
import type { Debt, Txn } from '../src/lib/types';

const day = (jm: number, jd: number) => fromJalali({ jy: 1405, jm, jd });
const txn = (over: Partial<Txn>): Txn => ({
  id: Math.random().toString(),
  type: 'debt',
  amount: -100,
  accountId: 'a',
  debtId: 'loan',
  memberId: 'm1',
  date: day(9, 5),
  createdAt: 0,
  updatedAt: 1,
  ...over,
});
const loan: Debt = {
  id: 'loan',
  name: 'Loan',
  direction: 'owe',
  total: 1000,
  installment: 300,
  firstDue: day(9, 10),
  startDate: day(9, 1),
  updatedAt: 1,
};
const account = { id: 'a', name: 'a', kind: 'bank' as const, openingBalance: 5000, order: 0, updatedAt: 1 };

describe('loans', () => {
  it('moves the next date forward only when a whole installment is covered', () => {
    expect(nextDue(loan, [])).toEqual({ date: day(9, 10), amount: 300 });
    expect(nextDue(loan, [txn({})])).toEqual({ date: day(9, 10), amount: 200 });
    expect(nextDue(loan, [txn({ amount: -300 })])).toEqual({ date: day(10, 10), amount: 300 });
    expect(nextDue(loan, [txn({ amount: -900 })])).toEqual({ date: day(12, 10), amount: 100 });
    expect(nextDue(loan, [txn({ amount: -1000 })])).toBeNull();
  });

  it('does not treat the borrowed money as a repayment, income or spending', () => {
    const received = txn({ amount: 1000, opening: true });
    expect(debtRemaining(loan, [received])).toBe(1000);
    expect(balance(account, [received])).toBe(6000);
    expect(monthSummary([received], '1405-09')).toMatchObject({ income: 0, expense: 0 });
  });

  it('counts a repayment as spending, but not money you get back', () => {
    const paid = txn({ amount: -300 });
    const collected = txn({ amount: 400, debtId: 'friend' });
    expect(monthSummary([paid, collected], '1405-09')).toMatchObject({ income: 0, expense: 300 });
    expect(byCategory([paid, collected], '1405-09')).toEqual([{ categoryId: 'installments', amount: 300 }]);
    expect(dailySpending([paid], '1405-09')[4]).toBe(300);
  });

  it('lists payments due soon, overdue first', () => {
    const cheque: Debt = { ...loan, id: 'cheque', installment: 0, firstDue: day(9, 1), total: 50 };
    const far: Debt = { ...loan, id: 'far', firstDue: day(11, 1) };
    const list = upcoming([loan, far, cheque], [], day(9, 7), 14);
    expect(list.map((d) => [d.debt.id, d.overdue])).toEqual([
      ['cheque', true],
      ['loan', false],
    ]);
  });

  it('keeps the day of month, pulling back at the end of short months', () => {
    expect(jalali(addJalaliMonths(day(6, 31), 1))).toMatchObject({ jm: 7, jd: 30 });
    expect(jalali(addJalaliMonths(day(6, 31), 6))).toMatchObject({ jy: 1405, jm: 12, jd: 29 });
    expect(jalali(addJalaliMonths(day(6, 31), 7))).toMatchObject({ jy: 1406, jm: 1, jd: 31 });
  });
});

describe('net worth, budgets and goals', () => {
  const value = { id: 'v1', assetId: 'gold', date: day(8, 1), quantity: 10, price: 100, updatedAt: 1 };
  const data = {
    ...emptyData(),
    accounts: [account],
    txns: [txn({ amount: -300 })],
    debts: [loan, { ...loan, id: 'lent', direction: 'owed' as const, total: 200, installment: 0 }],
    assets: [{ id: 'gold', name: 'Gold', kind: 'gold' as const, updatedAt: 1 }],
    assetValues: [value, { ...value, id: 'v2', date: day(9, 1), price: 150 }],
  };

  it('adds accounts, assets and money owed to you, and subtracts debts', () => {
    expect(netWorth(data)).toEqual({ accounts: 4700, assets: 1500, owed: 200, owe: 700, total: 5700 });
  });

  it('values the past with what was known then', () => {
    expect(netWorth(data, day(8, 15))).toMatchObject({ assets: 1000, owe: 0, total: 6000 });
    expect(worth(latestValue('gold', data.assetValues, day(7, 1)))).toBe(0);
  });

  it('measures budgets against this month only', () => {
    const spend = txn({ type: 'expense', amount: 90, categoryId: 'food', debtId: undefined });
    const old = txn({ type: 'expense', amount: 500, categoryId: 'food', date: day(8, 1) });
    const [status] = budgetStatus([{ id: 'budget-food', categoryId: 'food', amount: 60, updatedAt: 1 }], [spend, old], '1405-09');
    expect(status).toMatchObject({ spent: 90, ratio: 1.5 });
  });

  it('sums goal movements', () => {
    const entry = { id: '1', goalId: 'g', amount: 500, date: day(9, 1), updatedAt: 1 };
    expect(goalSaved('g', [entry, { ...entry, id: '2', amount: -200 }, { ...entry, id: '3', deleted: true }])).toBe(300);
  });
});

describe('sharing the new records', () => {
  it('keeps them through splitting, parsing and merging', () => {
    const data = { ...emptyData(), debts: [loan], goals: [{ id: 'g', name: 'Trip', target: 5, updatedAt: 1 }] };
    const parsed = parseData(JSON.parse(split(data).get('core.json')!));
    expect(merge(emptyData(), parsed).debts).toEqual([loan]);
    expect(parsed.goals).toHaveLength(1);
  });

  it('reads a backup made before these records existed', () => {
    expect(parseData({ members: [], accounts: [], categories: [], txns: [] }).assets).toEqual([]);
  });

  it('reads decimal quantities typed in either script', () => {
    expect(parseDecimal('12.5')).toBe(12.5);
    expect(parseDecimal('۱۲٫۲۵')).toBe(12.25);
    expect(parseDecimal('۳/۵')).toBe(3.5);
    expect(parseDecimal('1,000')).toBe(1000);
  });
});
