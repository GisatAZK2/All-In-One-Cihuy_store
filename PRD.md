# PRD — Cihuy Store Platform

## Status dan dasar fakta

PRD ini mendeskripsikan lima source project yang diaudit dan integrasi root yang kini dibuat. Integrasi runtime dasar tersedia; parity seluruh route dan kelayakan production masih harus divalidasi. Jangan menyamakan route yang disalin dengan fitur yang sudah terverifikasi berjalan.

Source project: `Cihuy-Store` (storefront React/Vite), `Seller-Cihuy-Store` (seller React/Vite), `AdminWeb` (Next App Router), `BackEnd_Market` (Express API), dan `Service-Chat` (Go WebSocket service). Root telah menyiapkan satu Next.js app, satu manifest, wrapper storefront/seller, komponen admin global, entrypoint Express+Next, dan implementasi chat Node.js.

## Product overview dan problem

Marketplace ini melayani pembeli, penjual, dan admin. Sebelumnya tiga UI dan dua service dijalankan dari folder/config terpisah. Root project menyatukan titik start dan frontend, sekaligus mempertahankan API bisnis lama dan mengganti runtime chat Go dengan JavaScript.

## Tujuan

- Satu perintah dari root menyalakan frontend Next, API Express, dan WebSocket chat pada server HTTP yang sama.
- Storefront, seller portal, dan AdminWeb berada pada satu Next app dan satu sistem komponen UI global.
- Mempertahankan kontrak path API yang digunakan aplikasi asal.
- Memakai palet lampiran: butter `#FFEEB3`, mint `#B4D7CD`, blue `#8EA8C3`, orange `#F47321`, dengan netral ink/paper.
- Menghindari perubahan database/provider bisnis yang tidak diperlukan.

## Non-goals

- Mengubah database produksi atau menggabungkan schema service.
- Mengganti provider pembayaran, email, penyimpanan, atau platform auth.
- Menganggap seluruh source legacy telah dihapus atau seluruh alur sudah lulus validasi.
- Menjalankan full security audit atau penetration test pada production tanpa izin eksplisit.

## Functional requirements

### Storefront / pembeli

UI sumber mencakup autentikasi, Google OAuth, profil, kategori, pencarian, detail produk/seller, keranjang, checkout, event/trending, order status/history, rating, finance, dan chat. Wrapper Next menghidupkan app React Router pada root. Kontrak API yang digunakan UI harus tetap pada path lama.

### Seller

UI sumber mencakup landing/login/register/verifikasi, dashboard, produk, order, event/discount/flash sale, review, chat, finance, settings, dan edit profile. Wrapper berjalan di bawah `/seller-portal` dengan React Router basename yang sesuai.

### Admin

Route Next sumber mencakup dashboard, sellers, requests, reports, categories, events, analytics, admins, dan settings. Login berada pada `/admin-login`; route dashboard dan API handler tetap tersedia. Admin account tidak dibuat otomatis dengan kredensial default.

### API dan realtime chat

- Express tetap menangani path API bisnis asal, termasuk `/auth`, `/seller/V1`, pembayaran dan resource lain yang terdaftar.
- Chat JavaScript menangani endpoint lama `/chats/...`, alias seller `/seller/V1/chats/...`, `/seller/V1/messages/...`, `/ws-customer`, `/ws-seller`, dan health endpoint.
- REST chat memakai bearer JWT serta pemetaan identitas dari database. Chat hanya dapat dibaca/dihapus/dikirimi pesan oleh peserta yang berhak.
- WebSocket memakai tiket acak sekali pakai berumur pendek yang diminta dengan JWT, memverifikasi origin, lalu memeriksa kepemilikan chat.
- History memperkaya entitas pesan secara batch dan retensi/cleanup mengikuti implementasi JS yang dipindahkan.
- Upload gambar dibatasi ukuran dan tipe aktual, lalu disimpan pada Supabase Storage bucket yang dikonfigurasi.

## Role dan permissions

- **Pembeli:** melihat katalog dan resource akun/order milik sendiri; chat sebagai participant user.
- **Seller:** mengelola resource toko dan data seller yang berhak; route finance sensitif mengikat JWT ke seller dan memerlukan PIN untuk withdrawal.
- **Admin:** dashboard operasi platform via akun tabel `superadmin`; route API admin memakai bearer token sesuai implementasi sumber.
- **Pengunjung:** halaman publik dan auth yang disediakan tiap frontend.

Ini ringkasan batas dari source code; matriks izin lengkap per route masih memerlukan validasi endpoint positif/negatif sebelum rilis.

## User journeys dan business workflow

- Pembeli membuka katalog, mencari produk, menambah ke cart, checkout, memantau order, memberi rating, atau menghubungi seller.
- Seller masuk, memantau dashboard/order, memperbarui produk/promosi, menjawab percakapan, dan mengelola payout/finance.
- Admin masuk melalui halaman login lalu mengelola area dashboard yang tersedia.
- Workflow detail/status bisnis tetap bersumber pada API lama dan tidak didefinisikan ulang oleh wrapper Next.

## Database requirements

- Mempertahankan Supabase/PostgreSQL pada API/Admin serta database PostgreSQL untuk chat; tidak mengasumsikan semua memakai satu schema.
- Fondasi MVC menyediakan provider query Knex untuk PostgreSQL, MySQL, dan SQLite, sementara Supabase tetap tersedia untuk route lama. Saat ini model kategori telah memakai lapisan tersebut; mayoritas fitur masih menggunakan Supabase langsung dan chat memakai PostgreSQL. Mengaktifkan MySQL/SQLite untuk seluruh produk memerlukan migrasi model, query khusus, dan schema yang sesuai.
- Nama entity yang nyata di source chat mencakup `users`, `sellers`, `chats`, `messages`, `products`, `product_variants`, `orders`, `order_items`, dan `order_details_items`; perubahan schema perlu bukti/migration terpisah.
- Query pengayaan pesan menggunakan lookup per tipe berbasis kumpulan ID dan order dirakit dari hasil join untuk menghindari lookup N+1.
- Seluruh perubahan schema/query harus memakai `database-optimizer` dan `optimizing-queries`; pertimbangkan index, pagination, retensi, transaksi, serta migration kompatibel.

## API requirements

- Pertahankan method, path, payload/response, API key header, dan bearer auth kompatibel dengan konsumen sumber.
- Root server menyediakan `/` dan `/seller-portal` untuk UI; API Express dilayani sebelum fallback Next. Next API handler admin tersedia di `/api/*`.
- Chat WS berada dalam server HTTP yang sama, tiket upgrade membawa otorisasi tanpa menaruh JWT di query string.
- Perubahan kontrak harus mencatat konsumen, transisi, dan fallback/rollback.

## Security requirements

- JWT, HMAC secret withdrawal, Supabase service role, payment credentials, API provider, dan Railway token tidak boleh terekspos ke browser atau log.
- Seller finance harus memverifikasi identitas JWT ke seller account; withdrawal harus memverifikasi signature fresh/timing-safe, batas saldo, dan seller PIN.
- Upload dibatasi berdasarkan MIME signature serta ukuran; otorisasi percakapan dicek saat semua operasi chat/WS.
- Provision administrator tanpa akun/password default.
- Gunakan `security-audit` untuk perubahan auth/API/middleware/session/upload. Review terfokus tidak setara dengan audit penuh; pentest production memerlukan izin.

## Non-functional: performance dan scale

- Server satu proses memakai HTTP port bersama; endpoint lama/API server dan WS dapat dijalankan bersama Next custom server.
- Pertahankan cache, cron, Redis, websocket semantics, pagination, serta transaction behavior yang ada sampai dampak perubahannya dipahami.
- Hindari N+1; gunakan query plan/indeks dan data non-production untuk performance review.
- UI harus dapat digunakan pada viewport mobile dan menjaga loading/error/empty/success state yang sudah ada.

## Acceptance criteria

- `npm run dev` pada root menjadi satu perintah untuk UI, Express API, dan WS; config yang hilang menghasilkan masalah yang jelas tanpa mencetak secret.
- Storefront, seller, admin route berada pada origin dan manifest yang sama.
- UI memakai root `components/ui` untuk primitives admin/shared, root Tailwind config, dan token palette bersama.
- Path API bisnis yang existing tetap tersedia pada satu process; chat endpoint dan WS berjalan pada JavaScript.
- Tidak ada secret withdrawal di bundle seller; server memverifikasi JWT, PIN, signature, dan pemilikan seller.
- Route utama per role, akses positif/negatif, API, upload, realtime chat, dan build production divalidasi sebelum migrasi disebut production-ready.

## Testing requirements

- Jangan tambah/jalankan test tanpa permintaan user.
- Sebelum rilis, jalankan validasi route/role, akses positif/negatif, upload, finance mock/non-production, real-time chat, viewport/keyboard, dan Next production build.
- Jangan lakukan payout, perubahan DB live, full audit, atau penetration test production selama validasi.
- Catat hasil dan status “belum dijalankan” secara eksplisit.
