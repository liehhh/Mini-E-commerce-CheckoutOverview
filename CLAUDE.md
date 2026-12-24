# Mini checkout

A small e-commerce checkout: browse products, manage a cart, see a subtotal and
total, and place orders saved in a database. It is a job application assignment,
judged on code quality, technical decisions and reliability. Every line must be
easy to explain, so prefer simple, readable code over clever code.

## Guarantees

1. Stock is never oversold, even with concurrent orders.
2. Prices and totals are always calculated on the server.
3. Retrying a checkout never creates a duplicate order.

## Stack

- npm workspaces: `apps/api`, `apps/web`, `packages/contracts`
- TypeScript in strict mode on Node.js 26 (LTS), also tested on Node.js 24
- API: Express, Zod, Drizzle, PostgreSQL 18
- Web: React, Vite, React Router, TanStack Query, CSS Modules
- Tests: Vitest and Supertest, plus one Playwright journey at the end
- Local database: the `embedded-postgres` package, no Docker

## Rules

- Routes handle HTTP, services hold business rules, repositories run queries.
  Pricing is pure functions.
- Store money as integer cents.
- Shipping is 500 cents, or free when the subtotal is 5000 cents or more.
- The browser cart stores only product IDs and quantities. Every price and total
  it shows comes from the API.
- `scripts/dev.ts` starts the whole stack. The API package does not depend on Vite.
- Node runs `.ts` files directly: use only erasable syntax (no enums, namespaces
  or parameter properties) and include `.ts` in relative imports.
- Keep TypeScript below 6.1 until typescript-eslint supports newer versions.
- Product images are local paths such as `/products/desk-lamp.svg`.
- Change the database by editing `schema.ts` and generating a new migration.
  Never edit a migration that has been applied.
- If `DATABASE_URL` is set, use that server. Otherwise use embedded PostgreSQL on
  port 5433, with its data in `.data/`.
- `npm run dev` migrates and seeds only embedded PostgreSQL. With `DATABASE_URL`
  set, it prints the commands to run instead.
- Embedded PostgreSQL has no password and is for local development only. Any real
  deployment must set `DATABASE_URL` to a server with its own login.
- npm scripts must work in PowerShell, macOS and Linux.
- Add a dependency or abstraction only when the current step needs it.
- Never commit secrets. Keep `.env.example` up to date.
- Out of scope: accounts, real payments, tax, admin screens, search, Redis,
  queues, microservices.

## Git

- One logical change per commit, in Conventional Commits format with an
  imperative subject under 72 characters. Add a short body only when the reason
  is not obvious.
- Lint, type check and related tests must pass before each commit.
- Never add Co-Authored-By, "Generated with" lines or any other AI attribution.
  AI use is disclosed in the README.
- Never amend, rebase, force or change dates on existing commits.
- Never push or sign in to GitHub. The project owner does that.

## Testing policy

Keep the suite small: about 10-15 tests in the finished project, covering only:

- the shipping price boundary
- cart quotes: mixed valid, short-stock and unknown lines, and invalid requests
- a tampered total and insufficient stock, with nothing saved
- concurrent purchases and repeated requests
- price history on saved orders, and cancelling twice
- one browser journey

Do not test framework behavior, simple getters, types, styling, config or seed
data. No snapshot tests, no coverage targets, and never mock the database. Run
only the tests related to the change, once per step, and rerun only after a fix.
Ask before adding any other test.

## Commands

```sh
npm install
npm run dev            # database, migrations, seed, API and web app,
                       # prints the shop's address, Ctrl+C stops all

# or run the steps separately
npm run db:start       # run PostgreSQL in this terminal, Ctrl+C stops it

# in a second terminal
npm run db:migrate     # apply migrations
npm run db:seed        # add the 12 products, skipping existing ones
npm run db:reset       # delete the embedded data, then migrate and seed
npm run db:generate -- --name=what_changed   # after changing schema.ts
npm start              # start only the API
npm run dev:web        # start only the web app, in another terminal
npm run build          # build the web app into apps/web/dist
npm run lint           # ESLint and Prettier check
npm run format         # fix formatting
npm run typecheck
npm test               # unit and API tests
npx playwright install chromium   # once, before the browser test
npm run test:e2e       # browser test, with its own database and ports
```
