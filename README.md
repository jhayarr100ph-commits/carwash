# carwash

Phone app for a sari-sari store and car wash: store debts per person, cash sales with printable invoices, a car wash log per boy, daily pay with debt deduction, and reports. Runs on a Cloudflare Worker with a D1 database.

- `src/` – the app (English). `src/worker.js` is the server, `src/app.js` the screens.
- `src-bisaya/` – the same app in Bisaya, and the version to edit. Copy `app.js`, `worker.js` and `index.html` to `src/`, then run `python3 tools/translate.py src/app.js src/worker.js src/index.html` to make the English one. Add new phrases to that script. `style.css` is the same in both.
- `schema.sql`, `seed.sql`, `migrations/` – database tables, starting lists, and later changes, applied in order.
- `test/e2e.cjs` – browser test for a fresh local database (needs Playwright).

## Run locally

```sh
npm install
printf 'INIT_PIN=123456\nPEPPER=any-local-text\n' > .dev.vars
npx wrangler d1 execute lola-negosyo --local --file schema.sql
npx wrangler d1 execute lola-negosyo --local --file seed.sql
for f in migrations/*.sql; do npx wrangler d1 execute lola-negosyo --local --file $f; done
npm run dev
node test/e2e.cjs /tmp   # in a second terminal; saves screenshots to /tmp
```

## Deploy

`npm run deploy`, signed in to the Cloudflare account that owns the app.
`INIT_PIN` (the first PIN) and `PEPPER` are Worker secrets and are never stored in this repository.
Do not change `PEPPER`: a PIN set in the app stops working if it changes.
