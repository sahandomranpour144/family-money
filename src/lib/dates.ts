import { jalaaliMonthLength, toGregorian, toJalaali } from 'jalaali-js';
import { formatNumber } from './money';
import type { Lang } from './types';

export interface JDate {
  jy: number;
  jm: number;
  jd: number;
}

export const MONTHS: Record<Lang, string[]> = {
  en: ['Farvardin', 'Ordibehesht', 'Khordad', 'Tir', 'Mordad', 'Shahrivar', 'Mehr', 'Aban', 'Azar', 'Dey', 'Bahman', 'Esfand'],
  fa: ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'],
};

const WEEKDAYS: Record<Lang, string[]> = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  fa: ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'],
};

const pad = (n: number) => String(n).padStart(2, '0');

export function toIso(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function today(): string {
  return toIso(new Date());
}

export function addDays(iso: string, days: number): string {
  const d = fromIso(iso);
  d.setDate(d.getDate() + days);
  return toIso(d);
}

export function jalali(iso: string): JDate {
  const [y, m, d] = iso.split('-').map(Number);
  return toJalaali(y, m, d);
}

export function fromJalali({ jy, jm, jd }: JDate): string {
  const { gy, gm, gd } = toGregorian(jy, jm, jd);
  return `${gy}-${pad(gm)}-${pad(gd)}`;
}

export function monthLength(jy: number, jm: number): number {
  return jalaaliMonthLength(jy, jm);
}

/** Sortable Jalali month key, e.g. "1405-09". */
export function monthKey(iso: string): string {
  const { jy, jm } = jalali(iso);
  return `${jy}-${pad(jm)}`;
}

export function shiftMonth(key: string, delta: number): string {
  const [y, m] = key.split('-').map(Number);
  const index = y * 12 + (m - 1) + delta;
  return `${Math.floor(index / 12)}-${pad((index % 12) + 1)}`;
}

export function monthName(key: string, lang: Lang): string {
  return MONTHS[lang][Number(key.split('-')[1]) - 1];
}

/** Same Jalali day `months` later, pulled back to the month's last day when it does not exist. */
export function addJalaliMonths(iso: string, months: number): string {
  const { jy, jm, jd } = jalali(iso);
  const [y, m] = shiftMonth(`${jy}-${pad(jm)}`, months).split('-').map(Number);
  return fromJalali({ jy: y, jm: m, jd: Math.min(jd, monthLength(y, m)) });
}

/** Last Gregorian day of a Jalali month. */
export function monthEnd(key: string): string {
  const [jy, jm] = key.split('-').map(Number);
  return fromJalali({ jy, jm, jd: monthLength(jy, jm) });
}

export function formatYear(jy: number, lang: Lang): string {
  return formatNumber(jy, lang).replace(/[,٬]/g, '');
}

/** "Saturday 7 Azar" / "شنبه ۷ آذر" (year added when it is not the current one). */
export function formatDay(iso: string, lang: Lang, now = today()): string {
  const { jy, jm, jd } = jalali(iso);
  const year = jy === jalali(now).jy ? '' : ` ${formatYear(jy, lang)}`;
  return `${WEEKDAYS[lang][fromIso(iso).getDay()]} ${formatNumber(jd, lang)} ${MONTHS[lang][jm - 1]}${year}`;
}
