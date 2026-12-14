# AGENTS.md — Cihuy Store Platform

## Identitas dan tujuan

Cihuy Store adalah marketplace dengan antarmuka pembeli, seller, dan admin. Tujuan repo ini adalah menjalankan tiga frontend, API bisnis, dan chat realtime dari satu project root dengan Next.js sebagai frontend serta satu proses Node.js untuk Express dan WebSocket.

## Kondisi implementasi

- Storefront React/Vite telah disalin ke `features/storefront`; Seller React/Vite ke `features/seller`.
- Admin Next App Router dan direktori `components/ui`, `hooks`, serta `lib` berada pada root.
- `server.js` memuat Express dari `BackEnd_Market/index.js`, lalu meneruskan route frontend ke Next handler pada HTTP server yang sama.
- Chat Go di `Service-Chat` telah digantikan pada runtime gabungan oleh `BackEnd_Market/routes/chatRoutes.js` berbasis Node.js, PostgreSQL, dan WebSocket. Sumber Go lama tetap tersimpan untuk referensi migrasi; tidak dijalankan oleh root entrypoint.
- Path API bisnis lama (`/auth`, `/seller/V1`, `/chats`, dan path lain yang terdaftar) dipertahankan. Seller portal berada di `/seller-portal`; admin login di `/admin-login`; storefront di `/`.
- Komponen shadcn/Radix global yang tersedia di root `components/ui` menjadi sumber komponen lintas peran. Tailwind, alias `@/`, dan token warna bersama ada di root.
- Struktur ini merupakan integrasi tahap awal. Lakukan pemetaan route dan pemeriksaan kompatibilitas lanjutan sebelum menyatakan semua fitur sudah setara dengan aplikasi asal.

## Stack dan arsitektur

- Next.js App Router, React 19, Tailwind CSS 4.
- Express 5 sebagai API bisnis pada HTTP server kustom.
- PostgreSQL (`pg`) untuk chat realtime; Supabase/PostgreSQL, Redis, provider pembayaran/email, dan job yang digunakan API tetap mengikuti konfigurasi backend aktual.
- Buyer dan seller legacy berjalan melalui wrapper client-side React Router. Seller memakai basename `/seller-portal`.
- Route handler Next admin tetap tersedia di `app/api`; route API Express dievaluasi sebelum fallback Next.
- Satu proses lokal dijalankan dari root dengan `npm run dev`; produksi memakai `npm run build` lalu `npm start`.
- Backend mengikuti MVC: `routes/` memetakan URL, `controllers/` memvalidasi request dan menyusun response, `models/` memiliki query/data access. `database/provider.js` memilih provider untuk model baru (`supabase`, PostgreSQL, MySQL, atau SQLite) menggunakan Knex untuk SQL.
- Migrasi controller/model berlangsung bertahap. Sebagian route lama dan Admin API masih mengakses Supabase langsung; chat masih memakai driver PostgreSQL dan query khusus PostgreSQL. Jangan menyatakan seluruh aplikasi sudah bisa berpindah ke MySQL/SQLite sebelum semua model, chat, schema, dan query lama dimigrasikan.

## Standar kode

- Pertahankan path API, bentuk payload/response, route pengguna, dan hak akses yang telah ada kecuali ada keputusan migrasi yang tercatat.
- Simpan UI per domain di `features/`; komponen lintas domain di `components/`; elemen primitive bersama di `components/ui/`.
- Gunakan token `--color-butter` `#FFEEB3`, `--color-mint` `#B4D7CD`, `--color-blue` `#8EA8C3`, `--color-orange` `#F47321`, `--color-ink` `#24333C`, dan `--color-paper` `#FFFDF7` dari stylesheet global.
- Pertahankan akses keyboard, label, state loading/error/empty, serta layout mobile ketika menyentuh UI. Ikuti `DESIGN.md`; untuk sesi ini Anti-Slop mode **DURING**.
- Backend dan frontend menggunakan konvensi bahasa sesuai file: backend CommonJS JavaScript; UI JSX/ES modules.
- Query baru wajib berada pada model, bukan di route/controller. Gunakan Knex dengan query builder terparameterisasi agar SQL dapat dipakai lintas provider; untuk SQL khusus dialect, pisahkan ke adapter/provider dan dokumentasikan batas kompatibilitas.
- Jangan menambah rahasia ke source, bundle browser, log, dokumentasi, atau screenshot. Variabel `NEXT_PUBLIC_*` dianggap publik.

## Struktur direktori root

```text
app/                 Next App Router: storefront wrapper, seller wrapper, admin, API
components/ui/       Komponen global UI yang disalin dari AdminWeb
features/storefront/ UI pembeli
features/seller/     UI seller
hooks/, lib/         Hook dan utilitas AdminWeb/shared
BackEnd_Market/      API Express, route chat JavaScript, middleware, config
  controllers/       Controller HTTP per domain
  models/            Query dan akses data per domain
  database/          Pemilihan SQL provider dan koneksi Knex
  routes/            Deklarasi endpoint/controller
Service-Chat/        Sumber Go lama, tidak dijalankan pada root runtime
.agents/skills/      Skills proyek untuk Codex dan Antigravity
server.js            Satu entrypoint Express + Next + WebSocket
package.json         Dependencies dan scripts terpadu
```

Folder project asal tetap disimpan selama masa migrasi; jangan menghapus atau meresetnya sebelum parity dan integrasi diverifikasi.

## Skills wajib

Skills proyek tersedia di `.agents/skills/<installation-name>/SKILL.md`. Baca skill dan referensi yang ditunjuk sebelum mengerjakan bagiannya. Codex dan Antigravity harus menemukan instruksi di `.agents/skills`; bila discovery otomatis tidak bekerja, buka `SKILL.md` langsung.

- UI/frontend: `frontend-design`, `frontend-craft`, `anti-slop`, `grounding-before-designing`, `designing-states-not-screens`, `visual-hierarchy-and-type`, `interaction-craft`, `anti-slop-audit`, dan `no-slop-ui`.
- Query/database: `database-optimizer` dan `optimizing-queries` saat membuat/mengubah query, schema, index, atau menganalisis performa.
- Auth/API/session/upload/security review: `security-audit`. Gunakan pemeriksaan terfokus; jangan jalankan audit penuh atau penetration test production tanpa persetujuan eksplisit.
- Prioritas konflik: instruksi user → keamanan dan integritas data → instruksi proyek → detail skill yang kompatibel.

## Database optimization guidelines

- Buktikan nama tabel/kolom dan hubungan dari query, SQL, atau migrations; jangan mengarang schema.
- Periksa pola N+1, jumlah query, kolom seleksi, pagination, cache, dan kebutuhan transaksi.
- Tinjau `EXPLAIN`/indeks sebelum mengusulkan index; catat biaya storage/tulis dan kompatibilitas rollout.
- Tidak menjalankan query tulis atau migration terhadap layanan eksternal tanpa target dan instruksi yang jelas.

## Security guidelines

- Otorisasi dan kepemilikan resource harus diperiksa di server, bukan bergantung pada `localStorage`, cookie identitas, atau route UI.
- Chat memakai JWT bearer untuk REST, tiket sekali pakai untuk upgrade WebSocket, pengecekan peserta chat, pembatasan format/ukuran upload, dan URL storage yang dibatasi.
- CORS API mengizinkan semua origin (`*`) tanpa credential/cookie lintas situs. CORS bukan kontrol autentikasi; setiap endpoint tetap wajib memeriksa API key/JWT/otorisasi resource sesuai kebutuhan. WebSocket chat menerima Origin apa pun dan mengandalkan tiket sekali pakai serta pemeriksaan peserta.
- Withdrawal memakai secret HMAC server-side dan PIN seller. `VITE_WITHDRAW_SECRET` tidak boleh dipakai di browser; set `WITHDRAW_SECRET` server yang baru.
- Jangan memasukkan Supabase service role, JWT secret, API/provider secret, atau Railway token dalam `NEXT_PUBLIC_*`. Provision admin tanpa kredensial default.
- Jangan tampilkan isi `.env`, API key, data payout, atau secret dalam output. Peninjauan ini bukan audit produksi menyeluruh.

## Environment dan start

1. Pakai Node.js `>=22.14.0`.
2. Salin `.env.example` sebagai `.env` dan lengkapi nilai konfigurasi dari environment pengembangan. `server.js` dan proses build hanya membaca `.env` root; file `.env` sumber tidak diimpor otomatis agar dev tidak tanpa sengaja memakai kredensial production.
3. `npm install`, lalu `npm run dev`.
4. API dan WebSocket tersedia pada port yang sama (default `3000`). API key publik yang memang diminta middleware tetap dikirim sebagai header; token dan provider secret tetap server/client sesuai scope.

Jangan menganggap start berhasil sebelum konfigurasi database/Supabase, API key lama, JWT, dan provider wajib tersedia. Build/tes tambahan mengikuti instruksi user dan keterbatasan environment; jangan menyatakan lolos bila belum dijalankan.

## Validasi dan kerja agent

- Jangan menambah/menjalankan test tanpa permintaan user.
- Sebelum menyebut migrasi selesai, petakan route dan role, lalu validasi buyer, seller, admin, auth, API, upload, dan WebSocket serta build produksi.
- Catat file, kontrak, risiko, perubahan DB, dan validasi yang dilakukan/belum dilakukan.
- Hindari dua penulis mengedit file integrasi yang sama. Lihat `DELEGASI.md`; koordinasikan hasil berurutan.
- Pertahankan perubahan lokal; jangan menghapus source project, data, atau konfigurasi yang belum diklaim.
