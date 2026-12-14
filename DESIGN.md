# Arah Visual — Cihuy Store

## Arah yang diminta

Gunakan palet lampiran Color Hunt sebagai identitas visual marketplace Cihuy. Rasanya cerah dan ramah, dengan warna dingin lembut untuk permukaan dan warna jeruk sebagai aksen aksi. Pertahankan perbedaan visual antara storefront, seller portal, dan admin melalui tata letak serta kepadatan konten, sambil memakai token warna dan komponen dasar yang sama.

## Token warna

| Token | Nilai | Penggunaan |
|---|---|---|
| `--color-butter` | `#FFEEB3` | bidang hangat, highlight promosi, penanda pilihan ringan |
| `--color-mint` | `#B4D7CD` | latar sekunder, status positif yang tetap diberi label/ikon |
| `--color-blue` | `#8EA8C3` | navigasi/elemen sekunder dan informasi |
| `--color-orange` | `#F47321` | aksi utama atau penekanan yang jarang dan konsisten |
| `--color-ink` | `#24333C` | teks utama dan ikon pada latar terang |
| `--color-paper` | `#FFFDF7` | permukaan dasar yang terang |

Warna ink/paper adalah pasangan netral untuk keterbacaan, bukan bagian dari empat warna pada gambar. Pastikan rasio kontras teks dan kontrol memenuhi aksesibilitas sebelum memilih kombinasi. Jangan memakai warna sebagai satu-satunya pembawa status.

## Aturan penggunaan

- Tetapkan token di satu file stylesheet global dan referensikan dari komponen; jangan menyalin nilai warna mentah ke halaman.
- Orange adalah aksen tindakan, bukan latar besar yang terus-menerus. Blue dan mint membagi konteks tanpa memberi status palsu.
- Variasikan kepadatan sesuai tugas: katalog mendukung penemuan produk; seller/admin mengutamakan pemindaian data dan aksi operasional.
- Gunakan komponen global untuk button, field, select, badge/status, dialog, toast, tabel, pagination, skeleton, empty/error state, serta navigasi yang berulang. Tambahkan varian saat kebutuhan peran berbeda, bukan duplikasi komponen.
- Jaga urutan fokus, label formulir, feedback aksi, ukuran target sentuh, dan tampilan mobile.
- Tinjau setiap keputusan terhadap layar dan data yang ada. Jangan mengubah seluruh produk menjadi susunan kartu seragam.

## Referensi implementasi

Lampiran pengguna: palet Color Hunt `#FFEEB3`, `#B4D7CD`, `#8EA8C3`, `#F47321`. Komponen UI global yang tersedia setelah konsolidasi berada di root `components/ui` (50 primitive/layout components). Wrapper dan admin menggunakannya; penerapan ulang seluruh kontrol legacy buyer/seller dilakukan bertahap agar perilaku tidak berubah sekaligus.
