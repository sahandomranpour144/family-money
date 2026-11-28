import type { Category, CategoryType, Member } from './types';

// Fixed ids and updatedAt 0 so two phones never create duplicates when they sync.
const make = (type: CategoryType, rows: [string, string, string, string][]): Category[] =>
  rows.map(([id, icon, nameEn, nameFa], order) => ({ id: `cat-${id}`, type, icon, nameEn, nameFa, order, updatedAt: 0 }));

export const DEFAULT_CATEGORIES: Category[] = [
  ...make('expense', [
    ['grocery', '🛒', 'Groceries', 'خرید خانه'],
    ['dining', '🍽️', 'Dining out', 'رستوران و کافه'],
    ['transport', '🚕', 'Transport', 'رفت و آمد'],
    ['car', '🚗', 'Car', 'خودرو'],
    ['home', '🏠', 'Rent & home', 'اجاره و خانه'],
    ['bills', '🧾', 'Bills', 'قبض‌ها'],
    ['health', '💊', 'Health', 'درمان'],
    ['clothes', '👕', 'Clothing', 'پوشاک'],
    ['fun', '🎬', 'Fun', 'تفریح'],
    ['travel', '✈️', 'Travel', 'سفر'],
    ['gifts', '🎁', 'Gifts', 'هدیه'],
    ['education', '📚', 'Education', 'آموزش'],
    ['other', '📦', 'Other', 'سایر'],
  ]),
  ...make('income', [
    ['salary', '💼', 'Salary', 'حقوق'],
    ['freelance', '🧑‍💻', 'Project work', 'پروژه'],
    ['interest', '🏦', 'Bank profit', 'سود بانکی'],
    ['present', '🎉', 'Gift received', 'هدیه دریافتی'],
    ['income-other', '➕', 'Other income', 'سایر درآمدها'],
  ]),
];

export const DEFAULT_MEMBERS: Member[] = [
  { id: 'm1', name: '', updatedAt: 0 },
  { id: 'm2', name: '', updatedAt: 0 },
];
