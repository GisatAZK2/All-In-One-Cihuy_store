# DELEGASI.md — Tanggung Jawab dan Integrasi

## Peran

| Agent | Fokus | Area kerja utama |
|---|---|---|
| Backend | Business logic, API, auth middleware, controller dan integrasi provider | `Apps/controllers/`, `Apps/routes/`, `server.js`, fallback API Next yang ditugaskan |
| Database | Model/query, provider PostgreSQL/MySQL/SQLite, schema, index, transaction, migration | `Apps/models/`, `Apps/database/`, query SQL dan service chat; gunakan dua skill database wajib |
| Security | Authn/authz, API, token/session, upload, vulnerability review terfokus | Review lintas area; perubahan file dengan owner terkait |
| Frontend | UI/UX, route Next, accessibility, komponen bersama | `app/`, `components/`, `features/`, `hooks/`, `lib/`, `DESIGN.md` |
| QA | Validasi, regression, reproduksi, laporan hasil | Pemeriksaan lintas pembeli/seller/admin; jangan edit implementasi tanpa koordinasi |

Tabel menetapkan tanggung jawab, tidak menyatakan agent tertentu sedang berjalan.

## Pemilik file dan batas kerja

- `server.js`, `package.json`, `next.config.js`, `postcss.config.js`, `tailwind.config.js`, root `.env.example`, dan `app/globals.css` adalah file integrasi bersama; satu koordinator menggabungkan perubahan berurutan.
- `Apps/routes/chatRoutes.js` dimiliki Backend; perubahan query perlu review Database, auth/upload perlu review Security, konsumen UI diberi tahu.
- `Apps/database/provider.js` dan `Apps/models/` adalah kontrak data bersama; perubahan provider/query dimiliki Database dan perlu review Backend sebelum model dipakai controller.
- `Apps/routes/seller/finance.js` dan `features/seller/api/FinanceGet.js` terkait langsung. Backend mengubah kontrak server, Frontend menyesuaikan klien, Security mengecek ownership dan secret; koordinasikan agar signing dan batch selalu sinkron.
- Route/wrapper `app/[[...storefront]]`, `app/seller-portal/[[...path]]`, serta `features/*/App.jsx` perlu satu pemilik selama perubahan basename/route.
- `components/ui` dan token CSS memakai satu pemilik desain/integrasi untuk mencegah konflik antar role.
- Source project lama dipertahankan selama migrasi; jangan menghapusnya atau membuat salinan yang mengubah konfigurasi tanpa mencatat pemilik.

## Urutan dependensi

1. Frontend memetakan kontrak API/UI dari source sebelum mengubah route atau payload.
2. Backend dan Database menyepakati schema/query/transaction saat persistensi disentuh.
3. Security meninjau jalur server lengkap sebelum integrasi auth/session/upload.
4. Frontend memakai kontrak yang disepakati dan menyertakan state serta aksesibilitas.
5. QA melakukan validasi setelah kontrak stabil; finansial memakai mock/non-production.
6. Koordinator menyatukan hasil, menginventaris konflik dan mencatat validasi aktual/belum.

## Komunikasi dan konflik

- Tetapkan satu penulis per file untuk satu rangkaian kerja. Jangan dua agent mengedit file bersamaan.
- Kirim temuan sebagai lokasi file, kontrak terdampak, dependensi, dan rekomendasi yang dapat ditinjau.
- Perubahan lintas API/UI harus menyebut owner konsumen, bentuk request/response, deployment order, dan dampak kompatibilitas.
- Untuk query/schema, sertakan bukti tabel/kolom, rencana query, indeks, risiko deploy dan rollback.
- Untuk security, bedakan review terfokus dengan audit menyeluruh. Tidak melakukan full audit atau pentest production tanpa persetujuan eksplisit.
- Saat file berubah bersamaan, hentikan edit pada file tersebut; gabungkan intent dengan pemilik file. Jangan overwrite perubahan lokal yang belum diklaim.
- Laporkan blocker dan validasi yang belum dilakukan. Klaim selesai hanya sesuai hasil nyata.
