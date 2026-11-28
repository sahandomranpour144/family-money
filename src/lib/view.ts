import { INSTALLMENTS } from './calc';
import { t } from './i18n';
import { formatNumber, formatShort } from './money';
import { store } from './store.svelte';
import type { Category, Member } from './types';

export const num = (n: number) => formatNumber(n, store.prefs.lang);
export const short = (n: number) => formatShort(n, store.prefs.lang);

export const categoryName = (c: Category) => (store.prefs.lang === 'fa' ? c.nameFa : c.nameEn);

export const memberName = (m: Member) => m.name || t(m.id === store.prefs.myMemberId ? 'me' : 'partner');

/** Icon and name for a spending category id, including the built-in installments group. */
export function categoryLabel(id: string): string {
  if (id === INSTALLMENTS) return `🏦 ${t('installmentsCat')}`;
  const c = store.data.categories.find((x) => x.id === id);
  return c ? `${c.icon} ${categoryName(c)}` : t('otherCats');
}

export const percent = (v: number) => num(v) + (store.prefs.lang === 'fa' ? '٪' : '%');

export const assetIcon = { gold: '🪙', currency: '💱', property: '🏠', car: '🚗', other: '📦' } as const;

export const accountIcon = { bank: '💳', cash: '💵', wallet: '👛' } as const;
