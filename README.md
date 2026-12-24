# Mini checkout

A small shop called Stillroom: browse products, manage a cart, see the subtotal, shipping and total, place an order and cancel it. Orders are saved in PostgreSQL.

It makes three guarantees:

1. Stock is never oversold, even when orders arrive at the same time.
2. Prices and totals are always calculated on the server.
3. Retrying a checkout never creates a second order.

![The product page of the shop](docs/screenshot.png)

## Quick start

You need Node.js 24 or 26 and npm. You do not need Docker or your own PostgreSQL, because npm downloads a local PostgreSQL server.

```sh
npm install
npm run dev
```

Open <http://localhost:5173>. If that port is taken, the next free one is used, so check the address the command prints. The first start creates the database and adds 12 products. Press Ctrl+C to stop everything.

- **Versions:** tested with Node.js 26.15.1 and 24.22.3 on Windows 11. An older Node.js 24 release may show an `EBADENGINE` version warning during `npm install`.
- **Windows:** use a normal terminal, not one opened as administrator. PostgreSQL refuses to start with administrator rights.
- **Ports:** the API uses port 3000 and the database uses 5433. To move the API, copy `.env.example` to `.env` and set `PORT`.
- **Install messages:** some npm versions list packages whose install scripts were not run. Nothing needs approving.

**Reset the data:** while `npm run dev` is running, run this in a second terminal. It deletes all orders and restores the products and their stock.

```sh
npm run db:reset
```

### Use your own PostgreSQL server

Create an empty database, copy `.env.example` to `.env` and set `DATABASE_URL` there. Then run:

```sh
npm run db:migrate
npm run db:seed
npm run dev
```

With `DATABASE_URL` set, `npm run dev` does not change the database structure or add products, because the server may be shared. `npm run db:reset` refuses to run.

## Tests

```sh
npm test
```

This runs the unit and API tests against a real, temporary PostgreSQL server that is deleted afterwards. Nothing in the database is mocked. They prove that:

- **Concurrent orders never oversell.** 20 orders are sent at once for a product with 5 units. Exactly 5 succeed, 15 are refused and the stock ends at 0.
- **A repeated request creates one order.** The same request for the last unit is sent twice at once. Both answers contain the same order, and stock is reduced once.
- An idempotency key cannot be reused for a different cart.
- A wrong total or insufficient stock saves nothing.
- Cancelling twice at once returns the stock once.
- A saved order keeps its product names and prices when the products change.
- A cart quote handles valid, short-stock and unknown products, and rejects invalid carts.
- Shipping costs $5.00 at a subtotal of $49.99 and is free at $50.00.

The browser test needs a one-time download of Chromium. Running the shop does not need it.

```sh
npx playwright install chromium
npm run test:e2e
```

It adds a product, changes the quantity, checks the total, places an order and refreshes the order page. It uses the production build, its own temporary database, and ports 3100 and 5175, so it never touches your local data. A "synchronous termination notice" at the end comes from the local PostgreSQL package and is harmless.

Other checks: `npm run lint`, `npm run typecheck` and `npm run build`.

The [CI workflow](.github/workflows/ci.yml) runs lint, type check and build on Ubuntu, Windows and macOS, the unit and API tests on Ubuntu and macOS, and the browser test on Ubuntu. The tests do not run on Windows there, because GitHub runs those jobs as administrator.

## Architecture

| Folder               | Contents                                                                       |
| -------------------- | ------------------------------------------------------------------------------ |
| `apps/api`           | Express API. Routes handle HTTP, services hold rules, repositories run queries |
| `apps/api/drizzle`   | Database migrations                                                            |
| `apps/web`           | React app                                                                      |
| `packages/contracts` | Zod schemas and types shared by the API and the web app                        |
| `e2e`                | Browser test                                                                   |
| `scripts/dev.ts`     | Starts the database, API and web app together                                  |

```mermaid
flowchart LR
  browser["Browser<br/>cart: product IDs and quantities"]
  api["Express API<br/>validation, pricing, orders"]
  db[("PostgreSQL<br/>products, orders, order_items")]
  contracts["packages/contracts<br/>shared Zod schemas"]

  browser -- "quote, order, cancel" --> api
  api -- "SQL transactions" --> db
  contracts -.-> browser
  contracts -.-> api
```

**Data model**

- `products`: name, description, image, price and current stock.
- `orders`: customer name and email, status (`placed` or `cancelled`), subtotal, shipping, total, idempotency key and a hash of the request.
- `order_items`: one row for each product in an order, with a copy of its name and price at that time.

Database constraints back up the code: stock cannot be negative, totals must add up, and each idempotency key is unique.

## Key decisions and trade-offs

- **Row locks with READ COMMITTED.** An order locks its product rows, always in ID order, so two orders cannot wait for each other in a circle. The second order for a product waits, then sees the stock the first one left. READ COMMITTED matters because each query sees the latest committed data, including an order saved while this one was waiting. The cost is that orders for the same product run one at a time.
- **Idempotency.** The browser creates a key for each checkout attempt and sends it again on a retry. If an order with that key exists, the API returns it. The same key with different contents is refused. A failed attempt saves nothing, so its key stays usable.
- **Server-side quotes.** The API prices the cart. An order also sends the total the customer saw, which is only compared with the real one. If they differ, the order is refused and the customer sees the new total. The cost is a request after each cart change.
- **Integer cents.** Money is stored and calculated as whole cents, which avoids rounding errors. Only the display converts to dollars.
- **Browser cart.** The cart is kept in local storage as product IDs and quantities, so it needs no account or cart table. It does not follow the customer to another device, and it does not reserve stock.
- **Embedded PostgreSQL.** Reviewers can run the project with only Node.js, and tests use the real database engine. The cost is a larger install and a package that is still marked beta. A real deployment sets `DATABASE_URL` instead.

## Assumptions

- All prices are in US dollars.
- Shipping is $5, or free when the subtotal is $50 or more.

## Limitations

- Anyone who has an order ID can view or cancel that order. IDs are random, and the API keeps them out of its logs, but there is no login.
- If the answer to an order is lost, the shop locks the form and offers a safe retry. Reloading the page at that moment loses the key. The browser asks first, but if the customer continues, they cannot tell whether the order was placed, and ordering again could create a second one.
- There are no accounts and no payments.
- The local database has no password. It accepts connections only from the same computer and is for development only.

## What I would do next

- Protect orders with a login or a signed link sent by email.
- Keep the unfinished attempt in browser storage, so a reload can retry safely. This needs a decision about storing customer details there.
- Limit how many requests one client can send.
- Add a deployment setup, with the built web app and the API behind one address.

## Use of AI

Claude Code wrote most of the code from my prompts. I set the requirements, approved the plans and reviewed the results.

> **TODO (author):** finish this section in my own words.
