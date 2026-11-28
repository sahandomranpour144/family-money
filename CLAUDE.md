# Family Money

Svelte 5 + TypeScript + Vite PWA. No server. The app must work fully offline.

## Rules
- Amounts are whole Toman integers. Dates are stored as Gregorian `YYYY-MM-DD` and shown as Jalali; months are Jalali.
- Records are never removed: set `deleted: true`. Every save sets `updatedAt` (needed for sync merge).
- Default categories and the two members have fixed ids so two phones never duplicate them.
- Every UI string goes in `src/lib/i18n.ts` with English and Persian. Use CSS logical properties; check both directions.
- Charts: blue = income, orange = spending (tokens in `src/app.css`). Time runs left to right in both languages.
- No third-party scripts or CDNs. Add a dependency only when clearly needed.
- Never commit real financial data, tokens or passphrases.

## Planning records
- Installment payments are `debt` entries and count as spending; borrowed or lent money (`opening`) and `asset` buys and sales count as neither income nor spending.
- Goal money stays in the accounts; goal entries only mark it.
- Adding a store means raising the IndexedDB version in `src/lib/db.ts` and adding it to `COLLECTIONS`.

## Layout
`src/lib` data and logic · `src/screens` · `src/components` · `tests` (Vitest)

## Sharing
- `src/lib/sync/`: `merge` (newest edit wins, deletions win ties), `crypto` (everything leaving the phone is encrypted), `engine` (works against the `Remote` interface), `github` (the only implementation).
- A second phone joins existing data (`screens/Join.svelte`); it must never run first-time setup.
- Merged records are stored as received; only local saves bump `updatedAt`.
