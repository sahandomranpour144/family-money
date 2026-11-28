import { t } from './i18n';
import { formatNumber, formatShort } from './money';
import { store } from './store.svelte';
import type { Category, Member } from './types';

export const num = (n: number) => formatNumber(n, store.prefs.lang);
export const short = (n: number) => formatShort(n, store.prefs.lang);

export const categoryName = (c: Category) => (store.prefs.lang === 'fa' ? c.nameFa : c.nameEn);

export const memberName = (m: Member) => m.name || t(m.id === store.prefs.myMemberId ? 'me' : 'partner');

export const accountIcon = { bank: '💳', cash: '💵', wallet: '👛' } as const;
