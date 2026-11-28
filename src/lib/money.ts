import type { Lang } from './types';

const FA = '۰۱۲۳۴۵۶۷۸۹';
const AR = '٠١٢٣٤٥٦٧٨٩';

/** Accepts Persian, Arabic or Latin digits with any separators. */
export function parseAmount(input: string): number {
  const digits = [...input]
    .map((c) => {
      const fa = FA.indexOf(c);
      if (fa >= 0) return String(fa);
      const ar = AR.indexOf(c);
      return ar >= 0 ? String(ar) : c;
    })
    .join('')
    .replace(/[^0-9]/g, '');
  const n = parseInt(digits, 10);
  return Number.isSafeInteger(n) ? n : 0;
}

/** A quantity such as 12.5 grams; accepts the Persian decimal mark and slash. */
export function parseDecimal(input: string): number {
  const [whole = '', ...rest] = input.replace(/[٫/]/g, '.').split('.');
  const fraction = rest.join('').replace(/[^0-9۰-۹٠-٩]/g, '');
  if (!fraction) return parseAmount(whole);
  return parseAmount(whole) + parseAmount(fraction) / 10 ** fraction.length;
}

export function formatNumber(n: number, lang: Lang, maxFraction = 0): string {
  return new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-US', { maximumFractionDigits: maxFraction }).format(n);
}

const UNITS: [number, string, string][] = [
  [1e9, 'B', 'میلیارد'],
  [1e6, 'M', 'میلیون'],
  [1e3, 'K', 'هزار'],
];

/** Short form for tiles and charts: 12.5M / ۱۲٫۵ میلیون */
export function formatShort(n: number, lang: Lang): string {
  const abs = Math.abs(n);
  const unit = UNITS.find(([size]) => abs >= size);
  if (!unit) return formatNumber(n, lang);
  const [size, en, fa] = unit;
  const value = formatNumber(n / size, lang, abs / size >= 100 ? 0 : 1);
  return lang === 'fa' ? `${value} ${fa}` : `${value}${en}`;
}
