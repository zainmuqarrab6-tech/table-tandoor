# Table Tandoor

A table-ordering web app for customers, reception, and kitchen staff — built with TanStack Start, React, TypeScript, and Tailwind CSS.

## Local Development

Requirements: Node.js 20+ and npm.

```sh
npm install
npm run dev
```

## Scripts

- `npm run dev` — start the development server
- `npm run build` — build the production bundle
- `npm run preview` — preview the production build
- `npm test` — run unit tests with Vitest
- `npm run lint` — run ESLint checks

## Routes

- `/` — Home launcher (Customer tables, Reception, Kitchen)
- `/t/$tableId` — Customer table ordering & bill view
- `/reception` — Staff dashboard for orders, waiter calls, and bills
- `/kitchen` — Kitchen display for orders ready to cook
