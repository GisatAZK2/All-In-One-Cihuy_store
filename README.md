# Cihuy Store Platform

Satu aplikasi Next.js untuk storefront, seller portal, dan AdminWeb, dengan API Express serta chat WebSocket pada server HTTP yang sama.

## Jalankan lokal

1. Gunakan Node.js 22.14 atau lebih baru.
2. Salin `.env.example` menjadi `.env`, lalu isi konfigurasi dari lingkungan pengembangan yang sudah dipakai proyek. Nilai `.env` tidak masuk Git.
3. Jalankan `npm install` satu kali.
4. Jalankan `npm run dev` dari root ini.

Route frontend utama: `/` (storefront), `/seller-portal` (seller), `/admin-login` dan `/dashboard` (admin). Endpoint API Express tetap pada path asal seperti `/auth`, `/seller/V1`, dan `/chats`. WebSocket chat berada pada `/ws-customer` dan `/ws-seller`.

Aplikasi memakai Supabase/PostgreSQL, konfigurasi OAuth/CAPTCHA, dan kredensial provider yang ada. `server.js` membaca hanya `.env` root; file `.env` di folder sumber tidak dimuat otomatis karena bisa menunjuk ke production. `WITHDRAW_SECRET` harus dibuat sebagai secret server baru; jangan salin `VITE_WITHDRAW_SECRET` dari frontend lama.

## MVC dan database

Backend baru mengikuti alur `routes → controllers → models → database provider`. Model kategori adalah route pertama yang dimigrasikan ke pola tersebut. Provider SQL memakai Knex dan dapat dipilih dengan `DB_PROVIDER=postgres`, `mysql`, atau `sqlite`; default `supabase` mempertahankan perilaku saat ini. Pengaturan provider SQL belum mengganti semua query aplikasi: route lama, Admin API, penyimpanan gambar kategori, dan chat masih bergantung pada Supabase/PostgreSQL. Detail dan batas migrasi ada di `ARCHITECTURE.md`.

React dan React DOM sudah menggunakan versi stabil terbaru yang tersedia, `19.3.1`.

Admin tidak dibuat otomatis dengan password default. Provision akun admin di Supabase menggunakan proses yang disetujui.

Untuk status migrasi, skill, serta aturan keamanan dan query, baca `AGENTS.md`, `DELEGASI.md`, `PRD.md`, dan `DESIGN.md`.
