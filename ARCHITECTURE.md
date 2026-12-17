# Arsitektur Cihuy Store

## Runtime

`server.js` membuat satu HTTP server. Express menerima API bisnis dan chat WebSocket; request UI diteruskan ke Next.js. Route UI saat ini adalah storefront `/`, seller `/seller-portal`, dan admin `/admin-login` serta `/dashboard`.

## Pola MVC backend

```text
HTTP request
  -> routes/       URL, middleware route, validasi bentuk request sederhana
  -> controllers/  alur request, status HTTP, bentuk response
  -> models/       query dan akses data
  -> database/     koneksi/provider database
```

Query baru ditempatkan di model. Controller mengatur alur HTTP dan tidak membangun SQL. Route menghubungkan endpoint dengan controller. Seluruh query menggunakan parameter terikat atau query builder; jangan menyisipkan nilai request langsung ke SQL.

## Provider database

`app/database/provider.js` memilih provider SQL Knex melalui `DB_PROVIDER`:

| `DB_PROVIDER` | Driver | Konfigurasi |
|---|---|---|
| `mysql` (default) | Knex + `mysql2` | MySQL `DATABASE_URL` |
| `postgres` | Knex + `pg` | `DATABASE_URL` |
| `sqlite` | Knex + `better-sqlite3` | `SQLITE_DATABASE_PATH` (default `./data/cihuy.sqlite`) |
| `supabase` | Supabase JS REST | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` |

Koneksi Knex dibuat secara lazy dan menyediakan `closeDatabase()` untuk shutdown teratur. SQL lintas provider harus menghindari fitur khusus dialect. Jika fitur khusus diperlukan, letakkan di adapter yang sesuai dan dokumentasikan perbedaannya.

## Status migrasi

`CategoryModel` adalah contoh aktif pola MVC dan mendukung Supabase, PostgreSQL, MySQL, serta SQLite untuk operasi kategori. Backend kini memilih MySQL secara default melalui `DB_PROVIDER=mysql`. Upload gambar masih menggunakan Supabase Storage.

Sebagian besar route API dan seluruh Admin API masih memakai Supabase langsung. Chat JavaScript masih memakai `pg` dan fitur PostgreSQL seperti `jsonb`/`pg_notify`. Karena schema SQL lintas provider dan migrasi database sumber tidak tersedia di repository, memilih MySQL atau SQLite belum menjadikan seluruh aplikasi berjalan pada provider itu. Migrasikan model dan query per domain setelah schema aktual didokumentasikan; jangan menebak kolom atau memindahkan data tanpa migration plan.

## React

`react` dan `react-dom` berada di versi `19.3.1`, versi stabil terbaru yang terverifikasi pada 14 Desember 2026. Next.js 16 App Router kompatibel dengan React 19. Pertahankan versi React dan React DOM tetap sejajar.
