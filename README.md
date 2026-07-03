# FinanzasHogar

Family financial management web app — migrating the **PRESUPUESTO 2026** spreadsheet into a proper system with zero-friction daily entry, absolute historical integrity, and on-the-fly analytics.

## Stack

| Layer | Choice | Reason |
|---|---|---|
| Framework | Next.js 15 (App Router) | Server Components + Server Actions with no fetch boilerplate |
| Language | TypeScript 5 | End-to-end type safety from DB schema to UI |
| ORM | Drizzle ORM 0.36 | Edge-runtime compatible, no generate step, ~30KB bundle |
| Database | PostgreSQL via Supabase | RLS, built-in auth, ACID transactions |
| Auth | @supabase/ssr | Cookie-based session in Server Actions |
| UI | TailwindCSS 4 + shadcn/ui | Mobile-first, data-dense, keyboard-optimized |
| Forms | React Hook Form + Zod | Type-safe validation with minimal re-renders |
| Tests | Vitest + Testing Library | Unit, component, and acceptance tests |

## Architecture

Modular Monolith (ADR 001) — single repository, logical domain boundaries:

```
src/
├── app/                    # Next.js App Router pages
│   └── (app)/
│       └── catalog/[year]/ # UC1 — Catalog page (RSC)
├── catalog/                # Catalog domain
│   ├── actions/            # Server Actions (write boundary)
│   ├── components/         # Client components + tests
│   ├── db/schema.ts        # Drizzle schema
│   ├── lib/                # auth guard, immutability guard, errors
│   └── types.ts            # Domain types
├── components/ui/          # shadcn primitives
├── db/index.ts             # Drizzle singleton
└── lib/utils.ts            # cn() helper
```

**Domain boundaries:** `catalog` · `budget` · `execution` · `analytics`

Cross-domain rule: `fiscal_months` is **owned by execution** — catalog only reads it for the immutability guard.

## Key Invariants

- **Historical immutability** — `assertYearIsEditable()` blocks all writes when any month in the year has `status = LOCKED`.
- **Auth guard** — `assertAuthenticated()` is called first in every write Server Action; throws `UNAUTHORIZED` if no valid Supabase session.
- **Soft-delete** — concepts are never hard-deleted; `status: ACTIVO | INACTIVO` per fiscal year.
- **Unique constraint** — `(fiscal_year_id, category_id, name)` on concepts; caught as `DUPLICATE_CONCEPT`.
- **TOCTOU-safe clone** — year-exists check runs inside the Drizzle transaction with a `23505` violation catch.

## Data Model

```
fiscal_years ──< categories ──< concepts
      │
      └──< fiscal_months  (execution-domain owned)
```

Concept attributes: `name`, `type (B|L|A)`, `frequency (MENSUAL|ANUAL)`, `status (ACTIVO|INACTIVO)`

## Getting Started

```bash
# Install dependencies
npm install

# Set environment variables
cp .env.example .env.local
# Fill in NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, DATABASE_URL

# Run DB migrations
npm run db:generate
npm run db:migrate

# Start dev server
npm run dev
```

## Scripts

```bash
npm run dev          # Start Next.js dev server
npm run build        # Production build
npm run typecheck    # Type-check without emitting
npm run test         # Run all tests (Vitest)
npm run test:watch   # Vitest in watch mode
npm run db:generate  # Generate Drizzle migration files
npm run db:migrate   # Apply migrations to the database
npm run db:studio    # Open Drizzle Studio
```

## Testing

```bash
npm run test
```

112 tests across three layers:

| Layer | Count | Location |
|---|---|---|
| Unit (actions + guards) | 32 | `src/catalog/__tests__/` |
| Component | 42 | `src/catalog/components/__tests__/` |
| Acceptance (UC1) | 36 | `src/catalog/__tests__/acceptance.test.tsx` |

**jsdom quirk** — every test file importing a Server Action must mock the DB client to prevent `DATABASE_URL` resolution at import time:

```ts
vi.mock('@/db/index', () => ({ db: {} }))
```

**Radix accordion in jsdom** — accordion content is unmounted when closed; click the trigger before asserting content.

## Use Cases

| # | Name | Status |
|---|---|---|
| UC1 | Gestión del Catálogo de Conceptos y Categorías | Done |
| UC2 | Formulación del Presupuesto Base | Planned |
| UC3 | Registro de Ejecución Mensual | Planned |
| UC4 | Tablero Analítico y Proyecciones | Planned |

## Conventions

- **Source code in English, UI strings in Spanish** — applies project-wide, no exceptions.
- Server Actions use `'use server'` at the top; never called from other Server Actions.
- All mutations call `assertAuthenticated()` first, then `assertYearIsEditable()` if the year is involved.
- `router.refresh()` runs inside `startTransition` after every successful mutation to revalidate RSC data.
- `useOptimistic` wraps list state in `CatalogView` for instant UI feedback before the server round-trip completes.
