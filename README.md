# Family Money

Accounting app for two iPhones. Installable web app, works offline, English and Persian, Toman, Jalali months.

## Run

```powershell
npm run dev
```

Other commands: `npm test`, `npm run check`, `npm run build`, `npm run preview` (the built app, with offline support).

## Status

| Step | State |
|---|---|
| Accounts, quick add, history, home charts, both languages, offline | Done |
| Phone connection check | Passed on one iPhone |
| Sharing between phones, encryption, backup file | Built and unit tested; not yet run against real GitHub ([setup](docs/sharing-setup.md)) |
| Budgets, savings goals, loans, assets, insights | Done |
| User guide (in the app: Settings → How to use) | Done |

Do not enter real data until sharing or a backup file has been tried on the phones.

## Publish an update

Run `bash scripts/publish.sh` in Git Bash. It tests, builds and updates the live app.
