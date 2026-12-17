<div align="center">
  <img src="client-user/public/Logo-Aplikasi.svg" alt="Cihuy Store Logo" width="140" />

  <h1>Cihuy Store Platform</h1>
  <p>
    Modular fullstack marketplace platform with a standalone <strong>React JS</strong> Buyer Storefront,
    <strong>TypeScript</strong> Fullstack Backend + Admin &amp; Seller Portals, and automated <strong>Supabase / PostgreSQL</strong> database migrations &amp; seeders.
  </p>

  <p>
    <img src="https://img.shields.io/badge/node-%3E%3D22.14.0-339933?logo=node.js&logoColor=white" alt="Node.js >= 22.14.0" />
    <img src="https://img.shields.io/badge/typescript-5.8-3178C6?logo=typescript&logoColor=white" alt="TypeScript 5.8" />
    <img src="https://img.shields.io/badge/next.js-16-000000?logo=next.js&logoColor=white" alt="Next.js 16" />
    <img src="https://img.shields.io/badge/react-19-61DAFB?logo=react&logoColor=black" alt="React 19" />
    <img src="https://img.shields.io/badge/vite-6-646CFF?logo=vite&logoColor=white" alt="Vite 6" />
    <img src="https://img.shields.io/badge/express-5-000000?logo=express&logoColor=white" alt="Express 5" />
    <img src="https://img.shields.io/badge/database-MySQL-4479A1?logo=mysql&logoColor=white" alt="MySQL database" />
  </p>
</div>

---

**Cihuy Store Platform** is structured into three completely self-contained packages—each with its own `package.json`, `node_modules`, and scoped `.env` configuration—coordinated from a zero-dependency cross-platform runner (`setup.mjs`) that works identically on **Windows, Linux, and macOS**.

## Features

| Area | Capabilities |
| :--- | :--- |
| **Buyer Storefront (`client-user`)** | Standalone **React JS + Vite + Tailwind CSS 4** storefront featuring product discovery, category browsing, search, flash sales, events, cart, checkout, order tracking, ratings, buyer wallet, and realtime chat. |
| **Admin Dashboard (`backend-admin/src/admin`)** | Full **TypeScript + Next.js 16** control panel with Google OAuth & credential login (role-verified `admin`/`superadmin`), seller management, seller deletion approvals, category & event CRUD, analytics, and Railway log monitoring. |
| **Seller Portal (`backend-admin/src/seller`)** | Integrated **TypeScript** seller center for product & variant management, discounts, flash sales, global events, order processing & AWB labels, customer reviews, realtime chat, and balance tracking. |
| **Backend API & Realtime Chat (`backend-admin/api`)** | Dedicated **TypeScript Express 5 + WebSocket (`ws`)** API layer outside `src/` with MVC models, Zod request validation, API key guard, rate limiting, automated order/flash-sale cron jobs, Midtrans Snap payment webhooks, and ticket-authenticated WebSocket chat. |
| **Database Migrations & Seeders (`database`)** | 7 idempotent versioned PostgreSQL/Supabase SQL migrations (tracked via `_migrations`) and 4 idempotent TypeScript seeders (`categories`, `system_flags`, `stickers`, and optional env-driven `superadmin`). |
| **Cross-Platform Installer (`setup.mjs`)** | Pure Node.js setup & development runner supporting `.env` scaffolding, per-folder dependency installation, DB migration/seeding, tests, builds, and concurrent dev servers across Windows, Linux, and macOS. |

---

## Service URLs & Ports (Development)

| Service | Package | Default URL | Description |
| :--- | :--- | :--- | :--- |
| **Client User (Storefront)** | `client-user/` | `http://localhost:5173/` | Buyer Storefront UI (proxies API & WebSocket to port `4000`) |
| **Backend API Health** | `backend-admin/api/` | `http://localhost:4000/health` | Express 5 REST API & WebSocket Chat server |
| **Admin Login** | `backend-admin/src/admin/` | `http://localhost:4000/admin-login` | Admin portal authentication (Username/Password & Google OAuth) |
| **Admin Panel** | `backend-admin/src/admin/` | `http://localhost:4000/dashboard` | Marketplace administration & analytics |
| **Seller Portal** | `backend-admin/src/seller/` | `http://localhost:4000/seller-portal` | Seller center for products, orders, promotions, and payouts |

---

## Quick Start (Windows / Linux / macOS)

### Prerequisites

- **Node.js** `>= 22.14.0`
- **npm** `>= 10`
- A **Supabase** project (PostgreSQL connection URI + Service Role Key)

### 1. Clone & run universal setup

```bash
git clone https://github.com/GisatAZK2/All-In-One-Cihuy_store.git
cd All-In-One-Cihuy_store

# Creates missing .env files from .env.example and installs node_modules inside each folder
node setup.mjs
```

### 2. Configure scoped environment files

Each package only stores the variables it needs (browser secrets are never placed in `client-user/.env`):

| File | Scope | Key Variables |
| :--- | :--- | :--- |
| `backend-admin/.env` | Server API + Admin/Seller UI | `PORT=4000`, `DB_PROVIDER=mysql`, MySQL `DATABASE_URL`, `JWT_SECRET`, `WITHDRAW_SECRET`, `SUPABASE_URL`/storage keys, `GOOGLE_CLIENT_ID`, `NEXT_PUBLIC_API_KEY`, `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION` |
| `client-user/.env` | Public browser variables only (`VITE_*`) | `VITE_BACKEND_URL=http://localhost:4000`, `VITE_API_KEY`, `VITE_GOOGLE_CLIENT_ID`, `VITE_RECAPTCHA_SITE_KEY` |
| `database/.env` | Migrations & seeders only | `DB_PROVIDER=mysql`, MySQL `DATABASE_URL`, optional `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` |

### File storage

When `DB_PROVIDER` is `mysql`, `postgres`/`postgresql`, or `sqlite`, uploaded files are stored on the backend host. By default, public files go to `storage/public/<bucket>/` and are served from `/uploads/<bucket>/...`; private files go to `storage/private/<bucket>/`. The `kyc` bucket is private by default and its URLs require an authenticated admin session. Supabase mode continues to use Supabase Storage.

Set `STORAGE_PUBLIC_DIR` and `STORAGE_PRIVATE_DIR` in `backend-admin/.env` to move either directory (relative paths use the project root; absolute paths are accepted). For example, to store public assets directly in the root `public` folder, set `STORAGE_PUBLIC_DIR=public/uploads`. To expose the default public storage directory through a root `public` symlink, set `STORAGE_PUBLIC_SYMLINK=public/storage`; the backend creates that symlink only when the path does not already exist. Private storage should stay outside any web server's public document root. `STORAGE_PRIVATE_BUCKETS` is a comma-separated list and defaults to `kyc`.

> **Google OAuth Note:** Add `http://localhost:5173` (and `http://localhost:4000` for Admin/Seller Google Login) under **Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client ID → Authorized JavaScript origins**.

### 3. Run MySQL database migrations & seeders

```bash
node setup.mjs --db
```

### 4. Start development servers

```bash
npm run dev
```

This starts `backend-admin` and `client-user` together. The storefront is fixed to port `5173`.

---

## CLI Usage (`setup.mjs`)

```bash
# Install dependencies & scaffold .env files in database/, backend-admin/, client-user/
node setup.mjs

# Force reinstall node_modules across all three folders
node setup.mjs --force

# Run automated SQL migrations + seeders to Supabase
node setup.mjs --db

# Start backend-admin (port 4000) and client-user (port 5173) concurrently
npm run dev

# Run TypeScript typechecks & all automated unit/integration tests
node setup.mjs --test

# Run production builds for backend-admin and client-user
node setup.mjs --build

# Display all available commands
node setup.mjs --help
```

---

## Manual Per-Folder Commands

<details>
<summary><strong>1. database/</strong> — Supabase / PostgreSQL Migrations &amp; Seeders</summary>

```bash
cd database
npm install
npm run setup           # Run migrations + seeders
npm run migrate         # Apply 7 SQL migrations to Supabase
npm run migrate:status  # Inspect applied vs pending migrations
npm run seed            # Run idempotent seeders
npm run typecheck       # TypeScript check
npm run test            # Run migration & seeder unit tests
```
</details>

<details>
<summary><strong>2. backend-admin/</strong> — TypeScript Fullstack (Port 4000)</summary>

```bash
cd backend-admin
npm install
npm run dev             # Development server (Express 5 + WS + Next.js 16)
npm run typecheck       # Check Next.js + API TypeScript projects
npm run test            # Run API integration & validation tests
npm run build           # Production Next.js build + TypeScript server compile
npm start               # Start compiled production server
```
</details>

<details>
<summary><strong>3. client-user/</strong> — React JS Storefront (Port 5173)</summary>

```bash
cd client-user
npm install
npm run dev             # Vite dev server (proxies API & WS to backend-admin)
npm run test            # Run storefront config & design token tests
npm run build           # Production Vite bundle
npm run preview         # Preview production build
```
</details>

---

## Project Structure

```text
All-In-One-Cihuy_store/
├── backend-admin/                  # Fullstack TypeScript (Port 4000)
│   ├── api/                        # Dedicated Backend API (outside src/)
│   │   ├── server.ts               # Unified Express + WebSocket + Next.js entrypoint
│   │   ├── app.ts                  # Express 5 app, CORS, API key, rate limit, crons
│   │   ├── admin/                  # Admin REST & Railway GraphQL handlers
│   │   ├── config/                 # Environment & Supabase client
│   │   ├── controllers/            # Buyer/shared & seller/ HTTP controllers
│   │   ├── database/               # Runtime SQL provider, schema, sqlUtils
│   │   ├── middleware/             # Auth, API key, Zod validation, spam, captcha
│   │   ├── models/                 # 15 MVC data models
│   │   ├── routes/                 # Buyer/shared, Chat WebSocket, & Seller V1 routes
│   │   ├── services/               # ChatHub, payment, storage, wilayah
│   │   ├── types/                  # Express TypeScript augmentations
│   │   └── utils/                  # Cron jobs, helpers, webhook, wilayah
│   ├── src/                        # Frontend Admin & Seller (Next.js 16)
│   │   ├── admin/                  # Admin-only UI (pages/, layout/, components/)
│   │   ├── seller/                 # Seller-only UI (App.tsx, pages/, Layout/, hooks/, api/, ui/)
│   │   ├── shared/                 # Shared UI primitives (components/ui/, hooks/, lib/, types/)
│   │   └── app/                    # Thin Next.js App Router entrypoints
│   ├── tests/                      # API & validation integration tests
│   └── .env.example                # Scoped backend-admin environment template
│
├── client-user/                    # Standalone React JS Storefront (Port 5173)
│   ├── src/
│   │   ├── api/                    # 10 API client modules consuming backend-admin
│   │   ├── components/             # Google OAuth, reCAPTCHA, head manager
│   │   ├── config/                 # Centralized Vite public env reader
│   │   ├── handlers/               # Cart context & state handlers
│   │   ├── hooks/                  # Storefront custom hooks
│   │   ├── layout/                 # Beranda, Header, Footer, Splash, Sidebar
│   │   ├── pages/                  # Auth, Product, Checkout, Order, Finance, Search
│   │   ├── routes/                 # PublicRoute & PrivateRoute guards
│   │   └── Ui/                     # Storefront UI components
│   ├── public/                     # Static assets & manifest.webmanifest
│   ├── tests/                      # Storefront config & design token tests
│   └── .env.example                # Public-only VITE_* environment template
│
├── database/                       # Automated Supabase Migrations & Seeders
│   ├── migrations/                 # 001–007 versioned idempotent SQL migrations
│   ├── seeds/                      # 001–004 idempotent TypeScript seeders
│   ├── src/                        # PostgreSQL/Supabase migration & seed runners
│   ├── tests/                      # Migration & seeder integrity tests
│   └── .env.example                # Scoped database environment template
│
├── setup.mjs                       # Cross-platform setup, test, build & dev runner
├── ARCHITECTURE.md                 # System architecture overview
├── DESIGN.md                       # Design tokens & UI guidelines
├── PRD.md                          # Product requirements
└── README.md                       # This file
```

## Documentation

- [Architecture](ARCHITECTURE.md) — system boundaries, runtime flow, and API integration overview.
- [Design System](DESIGN.md) — Cihuy Store palette (`#FFEEB3`, `#B4D7CD`, `#8EA8C3`, `#F47321`, `#24333C`, `#FFFDF7`) and UI standards.
- [Product Requirements](PRD.md) — buyer, seller, and admin domain requirements.

## Development & Verification

```bash
node setup.mjs --test    # Typecheck + run all 10 automated tests (database, backend-admin, client-user)
node setup.mjs --build   # Verify full production builds (Next.js + TS server + Vite bundle)
npm run dev              # Launch client-user (5173) & backend-admin (4000)
```
