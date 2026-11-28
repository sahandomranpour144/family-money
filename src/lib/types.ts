/** Every synced record: stable id, last-edit time, and a tombstone instead of removal. */
export interface Base {
  id: string;
  updatedAt: number;
  deleted?: boolean;
}

export interface Member extends Base {
  name: string;
}

export type AccountKind = 'bank' | 'cash' | 'wallet';

export interface Account extends Base {
  name: string;
  kind: AccountKind;
  openingBalance: number;
  order: number;
  archived?: boolean;
}

export type CategoryType = 'expense' | 'income';

export interface Category extends Base {
  type: CategoryType;
  nameEn: string;
  nameFa: string;
  icon: string;
  order: number;
  archived?: boolean;
}

/** 'adjust', 'debt' and 'asset' carry a signed amount: positive means money into the account. */
export type TxnType = 'expense' | 'income' | 'transfer' | 'adjust' | 'debt' | 'asset';

export interface Txn extends Base {
  type: TxnType;
  /** Whole Toman. */
  amount: number;
  accountId: string;
  toAccountId?: string;
  categoryId?: string;
  debtId?: string;
  /** On a 'debt' entry: the money first borrowed or lent, not a repayment. */
  opening?: boolean;
  assetId?: string;
  memberId: string;
  /** Gregorian YYYY-MM-DD in local time; shown as Jalali. */
  date: string;
  note?: string;
  createdAt: number;
}

/** Monthly spending limit. The id is derived from the category so two phones cannot create two. */
export interface Budget extends Base {
  categoryId: string;
  amount: number;
}

export interface Goal extends Base {
  name: string;
  target: number;
}

/** Money set aside for a goal (negative to take it back). It stays in your accounts. */
export interface GoalEntry extends Base {
  goalId: string;
  amount: number;
  date: string;
}

export interface Debt extends Base {
  name: string;
  /** 'owe': you pay. 'owed': someone pays you. */
  direction: 'owe' | 'owed';
  /** Total still to be repaid when the record was created. */
  total: number;
  /** Monthly installment; 0 for a single payment (e.g. a cheque). */
  installment: number;
  /** First (or only) due date; empty when there is none. */
  firstDue: string;
  startDate: string;
}

export type AssetKind = 'gold' | 'currency' | 'property' | 'car' | 'other';

export interface Asset extends Base {
  name: string;
  kind: AssetKind;
}

/** One valuation. The newest one is the asset's value; older ones draw the trend. */
export interface AssetValue extends Base {
  assetId: string;
  date: string;
  quantity: number;
  /** Toman per unit. */
  price: number;
}

export interface Data {
  members: Member[];
  accounts: Account[];
  categories: Category[];
  txns: Txn[];
  budgets: Budget[];
  goals: Goal[];
  goalEntries: GoalEntry[];
  debts: Debt[];
  assets: Asset[];
  assetValues: AssetValue[];
}

export type Lang = 'en' | 'fa';
export type Theme = 'auto' | 'light' | 'dark';

/** Per-phone settings; never synced. */
export interface Prefs {
  lang: Lang;
  theme: Theme;
  myMemberId: string;
  lastAccountId: string;
  setupDone: boolean;
}
