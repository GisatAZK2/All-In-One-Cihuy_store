# Cihuy Store — Professional UI/UX Redesign Reference Vault (`ui/`)

Koleksi referensi desain UI/UX yang dikurasi secara langsung di browser (`1440×900`) untuk meredesain seluruh halaman **Cihuy Store Platform** sesuai peran (**Client User**, **Seller Portal**, dan **Admin Dashboard**) tanpa mengubah fitur yang sudah ada, menggunakan sistem warna resmi Cihuy Store ([DESIGN.md](../DESIGN.md)).

---

## Global Design Tokens (Color Hunt — Cihuy Store)

| Token | Hex | Peran Visual & Aturan Pakai |
| :--- | :--- | :--- |
| `--color-paper` | `#FFFDF7` | Kanvas utama aplikasi yang cerah, bersih, dan nyaman dibaca |
| `--color-ink` | `#24333C` | Teks utama, ikon, sidebar gelap/kontras tinggi, badge superadmin |
| `--color-orange` | `#F47321` | Aksi primer (CTA button, active focus ring, tab underline, badge diskon) |
| `--color-butter` | `#FFEEB3` | Highlight promo, flash sale strip, active sidebar pill, status `Pending` |
| `--color-mint` | `#B4D7CD` | Status positif (`Verified`, `Selesai`, `Paid`, `Aktif`) & ikon sekunder |
| `--color-blue` | `#8EA8C3` | Border halus, badge informasi (`Dikirim`, `Draft`), elemen navigasi sekunder |

---

## 1. `ui/client/` — Storefront Buyer (`client-user/`)

| File Referensi | Halaman Cihuy Terkait | Sumber Referensi | Ringkasan Desain & Adaptasi Cihuy |
| :--- | :--- | :--- | :--- |
| [`login-tokopedia-style.png`](client/login-tokopedia-style.png) | `/login` | Tokopedia Login (`tokopedia.com/login`) | Kartu putih mengambang (`368px`, radius `8px`) di tengah kanvas `#FFFDF7` dengan watermark ilustrasi pastel `#B4D7CD`/`#FFEEB3`, header `Masuk` + link `Daftar` (`#F47321`), input ringkas, CTA penuh `#F47321`, pembatas `atau masuk dengan`, dan tombol **Google OAuth**. |
| [`register-tokopedia-style.png`](client/register-tokopedia-style.png) | `/register`, `/verify-account`, `/reset-password` | Tokopedia Register (`tokopedia.com/register`) | Split 2 kolom (`~920px`): kiri ilustrasi toko UMKM + headline nilai jual; kanan kartu putih `400px` dengan **Google SSO** di atas pembatas `"atau"`, input label mengambang dengan focus ring `#F47321`, tombol `Daftar`, dan link legal. |
| [`home-marketplace-beranda.png`](client/home-marketplace-beranda.png) | `/home`, `/kategori/:name/:id`, `/hasil-search/...` | Tokopedia Home (`tokopedia.com`) | Sticky 2-tier top bar (`Kategori` mega-menu, search bar, keranjang, chat, auth, selector lokasi), hero carousel `12px` radius, widget `Kategori Populer` + pill kategori horizontal. |
| [`home-product-grid.png`](client/home-product-grid.png) | `/home`, `/Trending`, `/flash-sale/:id`, `/event/:id` | Tokopedia Product Feed (`tokopedia.com`) | Tab sticky (`For You`, `Terdekat`, `Flash Sale`, `Trending`), grid produk 6 kolom rapat dengan gambar `1:1`, pita diskon `#F47321`, judul 2 baris, harga tebal, rating bintang + jumlah terjual, dan badge toko UMKM. |
| [`product-detail-pdp.png`](client/product-detail-pdp.png) | `/detail/produk/:name/:id` | Tokopedia Product Detail (`tokopedia.com/tyeso/...`) | Layout 3 kolom (`1200px`): kiri galeri `348×348` + strip thumbnail; tengah judul, rating, harga + `%` diskon `#FFEEB3`/`#F47321`, chip pilih varian, tab `Detail Produk` & `Info Penting`; kanan **Sticky Buy Box** (`- 1 +`, stok, subtotal, `+ Keranjang` solid `#F47321`, `Beli Langsung` outline, `Chat \| Wishlist \| Share`). |
| [`cart-and-checkout.png`](client/cart-and-checkout.png) | `/keranjang`, `/checkout/*` | Dribbble Checkout UX (`shots/26951224`) | Grid asimetris 60/40: kiri daftar item per toko / form `Contact`, `Delivery Details` (toggle kartu radio `Diantar` vs `Ambil di Toko`), alamat wilayah, & metode bayar; kanan kartu ringkasan kontras tinggi `#24333C` + input voucher + tombol `Bayar Sekarang` `#F47321`. |
| [`store-profile.png`](client/store-profile.png) | `/seller/:sellerName/:id` | Tokopedia Storefront (`tokopedia.com/tyeso`) | Store Header Card dengan logo bulat `64×64`, badge UMKM Terverifikasi `#B4D7CD`, kota, tombol `Follow` (`#F47321`) + `Chat Penjual`, KPI rating & produk terjual di kanan, serta tab `Beranda \| Produk \| Ulasan`. |
| [`order-tracking-timeline.png`](client/order-tracking-timeline.png) | `/StatusPesanan`, `/RiwayatPesanan`, `/finance` | Dribbble Sellora Order Tracking (`shots/25959200`) | Rincian item + breakdown biaya (`Subtotal`, `Ongkir`, `Total`) di kiri, berpasangan dengan preview rute & **vertical order stepper** 4 tahap (`Menunggu Konfirmasi` → `Dikemas` → `Dikirim` → `Selesai`) di kanan dengan node aktif `#F47321` dan selesai `#B4D7CD`. |

---

## 2. `ui/seller/` — Seller Portal (`backend-admin/src/seller/`)

| File Referensi | Halaman Cihuy Terkait | Sumber Referensi | Ringkasan Desain & Adaptasi Cihuy |
| :--- | :--- | :--- | :--- |
| [`seller-login-register.png`](seller/seller-login-register.png) | `/seller-portal/login`, `/register-seller`, `/verify-otp`, `/forgot-password` | Dribbble Shopora Vendor Auth (`shots/27514104`) | Split 42%/58%: panel kiri `#FFEEB3` berisi ilustrasi toko UMKM + 4 poin keunggulan seller dengan ikon centang `#B4D7CD`; kanan form login/daftar di atas kanvas `#FFFDF7` dengan CTA `#F47321`. |
| [`seller-dashboard-home.png`](seller/seller-dashboard-home.png) | `/seller-portal/dashboard` | Dribbble E-Commerce Seller Dashboard (`shots/27922975`) | Sidebar kiri `240px` bersegmen + counter badge, 4 KPI card atas (Penjualan, Pesanan Hari Ini, Menunggu Diproses, Saldo Toko), bento grid 12 kolom (`Revenue Trend` area chart `#F47321`, `Order Trend` bar chart `#24333C`/`#B4D7CD`, `Performance Score` gauge), serta `Produk Terlaris` + `Quick Actions`. |
| [`seller-dashboard-indo-ref.png`](seller/seller-dashboard-indo-ref.png) | `/seller-portal/dashboard` (Copy & Status ID) | Dribbble Dashboard Seller Center (`shots/22140107`) | Referensi tambahan berbahasa Indonesia untuk kartu ringkasan pesanan *"Sedang Berjalan"* (`Perlu Dikirim`, `Dalam Pengiriman`, `Komplain`) dan hierarki navigasi Seller Center lokal. |
| [`seller-products-management.png`](seller/seller-products-management.png) | `/seller-portal/products`, `/add-product`, `/edit-product/:id`, `/product/:id` | Dribbble Biosynthesie Product Mgmt (`shots/27168055`) | 4 KPI katalog + filter tab (`Semua`, `Aktif`, `Draft`, `Habis`), switcher Grid/List, tabel SKU dengan thumbnail `40×40` & dual harga, plus **Floating Bottom Bulk Action Bar** (`#24333C`) saat baris dipilih. |
| [`seller-orders-shipping.png`](seller/seller-orders-shipping.png) | `/seller-portal/orders` | Dribbble NexaStore Order Mgmt (`shots/27808795`) | Tab pipeline status dengan counter (`Semua`, `Pesanan Baru`, `Siap Dikirim`, `Dikirim`, `Selesai`, `Dibatalkan`), kolom resi/AWB monospace `#8EA8C3`, tombol `Proses` / `Cetak Label PDF`, dan panel **Quick-Inspect Order** di sebelah kanan. |
| [`seller-promotions-flashsale.png`](seller/seller-promotions-flashsale.png) | `/seller-portal/discounts`, `/flash-sales`, `/event-global` | Dribbble Ecomiq Discount Setup (`shots/26517975`) | Form konfigurasi promo bertahap: Nilai Diskon (`%`/`Rp`), Syarat Minimum Belanja, Live Product & Variant Picker dengan thumbnail, jadwal mulai–berakhir, dan CTA `#F47321`. |
| [`seller-chat-messages.png`](seller/seller-chat-messages.png) | `/seller-portal/messages` | Dribbble Support Live Chat (`shots/27512824`) | Workspace 3-panel: daftar chat kiri dengan unread badge `#F47321`, thread tengah dengan gelembung seller `#FFEEB3` & lampiran kartu produk/stiker, serta panel kanan untuk ringkasan pesanan aktif pembeli. |
| [`seller-finance-payout.png`](seller/seller-finance-payout.png) | `/seller-portal/finance`, `/settings`, `/edit-profile` | Dribbble Merchant OS Payouts (`shots/27490606`) | 3 kartu saldo (`Saldo Tersedia`, `Dapat Ditarik`, `Total Dicairkan`) + tabel mutasi 8 kolom di kiri + panel kanan berisi rincian pencairan, tombol `Tarik Saldo` (`#F47321`), dan kartu rekening bank visual `#24333C`. |

---

## 3. `ui/admin/` — Admin Dashboard (`backend-admin/src/admin/`)

| File Referensi | Halaman Cihuy Terkait | Sumber Referensi | Ringkasan Desain & Adaptasi Cihuy |
| :--- | :--- | :--- | :--- |
| [`admin-login-tokopedia-style.png`](admin/admin-login-tokopedia-style.png) | `/admin-login` | Dribbble Sellora Login (`shots/25878160`) | Split 50/50 profesional: kiri kanvas `#FFFDF7` dengan badge `Admin Console • RBAC Protected` (`#FFEEB3`), form Username/Kata Sandi, tombol `MASUK` (`#F47321`), dan **Google OAuth**; kanan panel `#24333C` menampilkan pratinjau analitik admin. |
| [`admin-dashboard-overview.png`](admin/admin-dashboard-overview.png) | `/dashboard` | Dribbble Ecommerce Super Admin (`shots/27613168`) | Sidebar gelap `#24333C` dengan badge antrean moderasi, 5 KPI card pastel (`Total Sellers`, `Total Users`, `GMV`, `Active Events`, `Categories`), grafik pertumbuhan dual-series `#F47321` + `#B4D7CD`, dan tabel transaksi/aktivitas terbaru. |
| [`admin-analytics-reports.png`](admin/admin-analytics-reports.png) & [`admin-analytics-charts-ref.png`](admin/admin-analytics-charts-ref.png) | `/dashboard/analytics`, `/dashboard/reports` | Dribbble AI Model Logs (`shots/27723804`) & Merivo Analytics | Tab analitik + pemilih rentang waktu (`7d`, `30d`, `90d`, `1y`), strip kesehatan sistem (`Total Requests`, `Success Rate`, `Avg Latency`, `Errors`), chart funnel & kategori, serta tabel **Railway / Audit Logs** dengan badge status `200 OK` (`#B4D7CD`), `429` (`#FFEEB3`), `500` (coral). |
| [`admin-sellers-and-moderation.png`](admin/admin-sellers-and-moderation.png) & [`admin-moderation-actions-ref.png`](admin/admin-moderation-actions-ref.png) | `/dashboard/sellers`, `/dashboard/seller-deletion-requests` | Dribbble Devze Mart User Mgmt (`shots/27058922`) & Ticky Table | 4 KPI moderasi (`Total Sellers`, `Verified`, `Pending`, `Deletion Requests`), tabel seller dengan dual status pill (`Aktif`/`Suspended` + `Verified`/`Pending`), serta kolom aksi cepat & slide-over drawer **Approve / Reject**. |
| [`admin-categories-and-events.png`](admin/admin-categories-and-events.png) & [`admin-events-campaigns-ref.png`](admin/admin-events-campaigns-ref.png) | `/dashboard/categories`, `/dashboard/events` | Dribbble Vendora Category Mgmt (`shots/26971288`) & Marketing Campaigns | Toolbar bersih + tombol `+ Tambah Kategori` / `+ Buat Event` (`#F47321`), tabel `#CAT-ID` dengan jumlah produk & menu aksi kontekstual, plus tab `Aktif / Draft / Arsip` dan aturan Event Global (`min_stock`, `min_discount`, banner 16:9). |
| [`admin-team-and-settings.png`](admin/admin-team-and-settings.png) | `/dashboard/admins`, `/dashboard/settings` | Dribbble Proof Permissions UI (`shots/27696196`) | Header gelap `#24333C` + counter admin aktif (`#FFEEB3`), daftar admin RBAC dengan dropdown role (`Superadmin`, `Admin`) di kiri, dan panel toggle kebijakan sistem berbasis radio card berpenjelasan di kanan. |

---

## Aturan Implementasi Lanjutan (Saat Mulai Redesign Kode)

1. Gunakan komponen global di `backend-admin/src/shared/components/ui/` untuk Admin & Seller; hindari duplikasi primitif UI.
2. Pertahankan seluruh kontrak API, state loading/error/empty, dan aksesibilitas keyboard (`DESIGN.md` + `anti-slop`).
3. Terapkan `tokens` CSS secara konsisten — gunakan `#F47321` sebagai aksen tindakan utama (bukan blok latar besar permanen).

