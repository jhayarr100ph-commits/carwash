# carwash

Phone app for a sari-sari store and car wash: store debts per person, a car wash log per boy, daily pay with debt deduction, and reports. Runs on a Cloudflare Worker with a D1 database.

- `src/` – the app (English). `src/worker.js` is the server, `src/app.js` the screens.
- `src-bisaya/` – the same app in Bisaya. To switch, copy its files over `src/`.
- `schema.sql`, `seed.sql` – database tables and the starting vehicle and item lists.
- `test/e2e.cjs` – browser test for a fresh local database (needs Playwright).

## Run locally

```sh
npm install
printf 'INIT_PIN=123456\nPEPPER=any-local-text\n' > .dev.vars
npx wrangler d1 execute lola-negosyo --local --file schema.sql
npx wrangler d1 execute lola-negosyo --local --file seed.sql
npm run dev
node test/e2e.cjs /tmp   # in a second terminal; saves screenshots to /tmp
```

## Deploy

`npm run deploy`, signed in to the Cloudflare account that owns the app.
`INIT_PIN` (the first PIN) and `PEPPER` are Worker secrets and are never stored in this repository.
Do not change `PEPPER`: a PIN set in the app stops working if it changes.
