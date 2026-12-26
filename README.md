# Table Tandoor

A web-based restaurant ordering system following the **Table (QR Menu) → Reception → Kitchen** hierarchy — built with TanStack Start, React, TypeScript, Tailwind CSS, and MySQL.

## Restaurant Workflow

1. **Table QR Code (`/qr`)** — Staff generate and print scannable QR codes for each table (`/t/1`, `/t/2`, `/t/3`, ...).
2. **Customer Menu (`/t/$tableId`)** — Customer scans the QR code, browses the menu, adds dishes to the cart, places the order (or calls a waiter), and tracks live order status & bill.
3. **Reception (`/reception`)** — Sees waiter calls, incoming **New** orders (with live summary counts), sends orders to the kitchen, and marks table bills as paid.
4. **Kitchen (`/kitchen`)** — Sees only orders sent by Reception, cooks them, and marks them **Ready**.

## Local Development

Requirements: Node.js 20+ and npm.

```sh
npm install
npm run dev
```

By default, if `.env` is not configured yet, the app runs smoothly in **Demo Mode** (`localStorage`, syncing across tabs in the same browser).

## MySQL Live Setup (Multi-Device)

1. Import `db/schema.sql` into phpMyAdmin, MySQL Workbench, or via CLI:
   ```sh
   mysql -u root -p < db/schema.sql
   ```
2. Copy `.env.example` to `.env` and fill in your MySQL credentials (`MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE` or `DATABASE_URL`).
3. Restart `npm run dev`. Reception will show **`MySQL Live`** and orders will sync across real phones, Reception PC, and Kitchen screens every 3 seconds.

## Scripts

- `npm run dev` — start the development server
- `npm run build` — build the production bundle (client, SSR, Nitro)
- `npm run preview` — preview the production build
- `npm test` — run unit tests with Vitest
- `npm run lint` — run ESLint checks
- `npm run format` — format files with Prettier
- `npx tsc --noEmit` — run TypeScript type checks
