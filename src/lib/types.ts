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

export type TxnType = 'expense' | 'income' | 'transfer' | 'adjust';

export interface Txn extends Base {
  type: TxnType;
  /** Whole Toman. Positive, except 'adjust' which is signed. */
  amount: number;
  accountId: string;
  toAccountId?: string;
  categoryId?: string;
  memberId: string;
  /** Gregorian YYYY-MM-DD in local time; shown as Jalali. */
  date: string;
  note?: string;
  createdAt: number;
}

export interface Data {
  members: Member[];
  accounts: Account[];
  categories: Category[];
  txns: Txn[];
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
