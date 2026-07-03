# Architecture Decision Record (ADR): Family Finance System 2026

## 1. Context and Problem Statement
The objective is to migrate the family financial control logic from the legacy **PRESUPUESTO 2026** spreadsheet into a dedicated web application. The core requirement is to deliver a Minimum Viable Product (MVP) as fast as possible. 

The application must support high-density data input with zero friction for daily manual tracking, absolute historical data integrity (locking past months permanently), and on-the-fly analytical projections (Virtual Reserve Fund and Year-End Savings) without hardcoding values or storing static balances in the database.

Furthermore, the application must adhere to a strict **Mobile-First** design system due to the frequent usage pattern on smartphones, while gracefully scaling to a professional grid layout on desktop screens.

---

## 2. Decision Log

### ADR 001: Architectural Pattern — Modular Monolith
* **Status:** Approved
* **Context:** Need for rapid time-to-market, simple deployment, and guaranteed ACID transactional integrity for locking fiscal months.
* **Decision:** We will implement a **Modular Monolith** over a Microservices architecture. The application code will be decoupled logically by domain boundaries (`catalog`, `budget`, `execution`, `analytics`) inside a single repository.
* **Consequences:** * *Pros:* Maximum development speed, zero network overhead between services, simplified CI/CD pipeline, and native relational transactions.
    * *Cons:* Requires disciplined code review to prevent tight coupling between modules over time.

### ADR 002: Technology Stack Selection
* **Status:** Approved
* **Context:** Minimizing context switching for a fast MVP delivery while enforcing type-safety across database models, business logic, and UI elements to prevent financial calculation bugs.
* **Decision:** We adopt a unified **TypeScript Full-Stack Ecosystem**:
    * **Full-Stack Framework:** **Next.js (App Router)**. Chosen for its ability to handle Server-Side Rendering (SSR) for instant analytical dashboard loading and Next.js Server Actions for a unified, secure API boundary without writing boilerplate fetch code.
    * **Database & BaaS:** **PostgreSQL hosted via Supabase**. Provides a robust relational foundation required for financial data integrity, alongside built-in Authentication and Row-Level Security (RLS) to accelerate development.
    * **ORM / Query Builder:** **Prisma or Drizzle ORM**. Enforces strict compile-time types from the database schema up to the client inputs, ensuring currency and decimal mutations are safely managed.
* **Consequences:** * *Pros:* Single language across the stack, rapid database schema migrations, instant UI updates through React state, and high rendering performance on mobile browsers via SSR.
    * *Cons:* Bundling full-stack operations inside Next.js requires careful management of environment variables and server/client component boundaries.

### ADR 003: UI/UX Strategy — Mobile-First Data-Dense Component System
* **Status:** Approved
* **Context:** Traditional spread-grid components fail on mobile devices due to horizontal space constraints. Material Design adds excessive visual padding, slowing down heavy keyboard/touch interaction.
* **Decision:** We adopt a **Data-Dense UI Style** using **TailwindCSS + shadcn/ui** following a **Mobile-First responsive philosophy**.
    * On mobile devices, rows morph into standalone vertical cards stacked inside collapsible Accordions by category. Inputs will utilize `inputMode="decimal"` to force numeric-only mobile keypads.
    * On desktop devices (`md:` breakpoint), layouts responsively expand into unified, highly efficient table-row matrices optimizing keyboard grid navigation via standard tab indexes.
* **Consequences:** Optimal experience on small touchscreens without sacrificing the productivity capabilities of desktop spreadsheets.

### ADR 004: Persistence Design — Relational Schema and Historical Immutability
* **Status:** Approved
* **Context:** Complete isolation of annual financial rules and the requirement that frozen months can never be altered by client mutations.
* **Decision:** A strict normalized relational database structure. A monthly status column (`month_status` enum: `DRAFT`, `LOCKED`) will act as a state machine. Application layers must execute an active integrity guard block before accepting data modifications.
* **Consequences:** Guarantees auditability and projection reliability based on immutable historical records.

---

## 3. Technical Implementation Blueprints

### Technology Stack & Data Flow Diagram
```mermaid
graph LR
    subgraph Client_Side [Client Side - Mobile/Desktop]
        UI[TailwindCSS + shadcn/ui Component] -- inputMode='decimal' --> Input[User Capture]
    end

    subgraph Server_Side [Server Side - Next.js Monolith]
        SA[Next.js Server Actions / API] --> Guard[Historical Integrity Guard]
        Guard --> Analytics[On-the-fly Projection Engine]
        Analytics --> ORM[Prisma / Drizzle ORM]
    end

    subgraph Persistence_Layer [Cloud Infrastructure]
        ORM --> DB[(PostgreSQL on Supabase)]
    end

    Input -->|Secure Type-safe Request| SA
    DB -->|Relational Stream| ORM