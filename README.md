# Cihuy Store Platform

Platform marketplace **Cihuy Store** dengan arsitektur modular yang terpisah rapi ke dalam 3 folder mandiri (masing-masing memiliki `package.json`, `node_modules`, dan konfigurasi sendiri):

```text
All-In-One-Cihuy_store/
├── backend-admin/              # Fullstack TypeScript (Port 3000)
│   ├── api/                    # Dedicated Backend API (di luar src/: Express 5, Seller V1, Admin API, WebSocket, MVC)
│   └── src/                    # Frontend Admin & Seller (Next.js 16)
│       ├── admin/              # Frontend khusus Admin (pages/, layout/, components/)
│       ├── seller/             # Frontend khusus Seller (pages/, Layout/, hooks/, api/, ui/)
│       ├── shared/             # Komponen UI bersama (components/ui/, hooks/, lib/, types/)
│       └── app/                # Entrypoint tipis Next.js App Router
├── client-user/                # React JS (Vite + Tailwind CSS 4, Port 5173): Storefront Buyer
├── database/                   # 7 migrasi SQL berversi + 4 seeder TypeScript otomatis ke Supabase
└── README.md                   # Panduan setup & menjalankan proyek
```

---

## Prasyarat

- **Node.js** `>= 22.14.0`
- **npm** `>= 10`
- Akun/project **Supabase** (isi `.env` di dalam `backend-admin/.env`)

---

## 1. Setup Environment (Terpisah per Folder)

Masing-masing folder memiliki `.env.example` khusus sesuai kebutuhannya agar secret server tidak pernah tercampur ke frontend client:

```bash
cp backend-admin/.env.example backend-admin/.env   # Server API, Admin/Seller UI, JWT, Supabase, Xendit, Railway
cp client-user/.env.example client-user/.env       # Khusus variabel publik VITE_* (tanpa secret server)
cp database/.env.example database/.env             # Khusus DATABASE_URL, Supabase Admin, & opsional SEED_ADMIN_*
```

---

## 2. Setup & Jalankan Database (Migrasi + Seeder)

Pastikan `DATABASE_URL` (Supabase PostgreSQL Connection String dari *Supabase Dashboard → Settings → Database → Connection string → URI*) sudah diisi di `backend-admin/.env` (atau `database/.env`).

```bash
cd database
npm install

# Jalankan migrasi SQL + seeder sekaligus ke Supabase
npm run setup

# Atau jalankan terpisah:
npm run migrate         # Menjalankan 7 migrasi SQL idempotent ke Supabase
npm run migrate:status  # Cek status migrasi
npm run seed            # Menjalankan seeder idempotent (kategori, system_flags, stickers, opsional superadmin)
npm run test            # Menjalankan unit test migrasi & seeder
```

---

## 3. Setup & Jalankan `backend-admin` (TypeScript Fullstack — Port `3000`)

Berisi:
- **Admin Dashboard**: `http://localhost:3000/admin-login` & `http://localhost:3000/dashboard`
- **Seller Portal**: `http://localhost:3000/seller-portal`
- **REST API & WebSocket Chat**: `http://localhost:3000/*` (`/auth`, `/product`, `/categories`, `/order`, `/cart`, `/seller/V1/*`, `/chats`, `/ws-customer`, `/ws-seller`, `/health`)

```bash
cd backend-admin
npm install

# Development
npm run dev

# Validasi & Production
npm run typecheck
npm run test
npm run build
npm start
```

---

## 4. Setup & Jalankan `client-user` (React JS — Port `5173`)

Berisi **Storefront Buyer** (`http://localhost:5173/`) yang seluruh request API & WebSocket-nya terhubung ke `backend-admin` (`http://localhost:3000`).

```bash
cd client-user
npm install

# Development (jalankan setelah backend-admin aktif di port 3000)
npm run dev

# Test & Production build
npm run test
npm run build
npm run preview
```
