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
