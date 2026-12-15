import { useState } from 'react';

export default function KebijakanPrivasi() {
  return (
    <div className="min-h-screen bg-[#FFFDF7] text-[#24333C] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto bg-white border border-[#DCE3E9] rounded-2xl p-6 sm:p-10 text-justify leading-relaxed">
        <div className="text-center mb-6 pb-5 border-b border-[#DCE3E9]">
          <span className="inline-flex items-center px-3 py-1 rounded-[6px] bg-[#FFEEB3] border border-[#24333C]/15 text-[11px] font-bold uppercase tracking-wider text-[#24333C] mb-2">
            Dokumen Legal
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#24333C]">Kebijakan Privasi</h1>
        </div>

      <p>
        Selamat datang di <strong>CIHUY STORE</strong>! Kami menghargai privasi Anda dan berkomitmen untuk melindungi data pribadi Anda.
        Halaman ini menjelaskan bagaimana kami mengumpulkan, menggunakan, dan menjaga informasi pengguna dalam platform kami.
      </p>

      <h2 className="text-xl font-semibold mt-6 mb-2">1. Informasi yang Kami Kumpulkan</h2>
      <p>
        Kami dapat mengumpulkan data pribadi seperti nama, alamat email, nomor telepon, alamat pengiriman, dan informasi pembayaran saat Anda menggunakan layanan kami atau melakukan pemesanan makanan.
      </p>

      <h2 className="text-xl font-semibold mt-6 mb-2">2. Penggunaan Informasi</h2>
      <p>
        Informasi yang Anda berikan digunakan untuk:
      </p>
      <ul className="list-disc ml-6 mt-2">
        <li>Memproses dan mengirimkan pesanan</li>
        <li>Meningkatkan layanan dan pengalaman pengguna</li>
        <li>Menghubungi Anda terkait pesanan atau promo</li>
        <li>Menjaga keamanan akun Anda</li>
      </ul>

      <h2 className="text-xl font-semibold mt-6 mb-2">3. Perlindungan Data</h2>
      <p>
        Kami berkomitmen untuk menjaga keamanan data pengguna dengan menerapkan berbagai langkah teknis dan administratif guna mencegah akses yang tidak sah atau penyalahgunaan informasi.
      </p>

      <h2 className="text-xl font-semibold mt-6 mb-2">4. Pembagian Informasi</h2>
      <p>
        Kami tidak membagikan informasi pribadi Anda kepada pihak ketiga tanpa persetujuan Anda, kecuali jika diwajibkan oleh hukum atau untuk menyelesaikan proses pemesanan.
      </p>

      <h2 className="text-xl font-semibold mt-6 mb-2">5. Cookie</h2>
      <p>
        Situs kami menggunakan cookie untuk menyimpan preferensi pengguna, mengingat sesi login, dan meningkatkan performa layanan.
        Anda dapat menonaktifkan cookie melalui pengaturan browser Anda.
      </p>

      <h2 className="text-xl font-semibold mt-6 mb-2">6. Perubahan Kebijakan</h2>
      <p>
        Kami dapat memperbarui kebijakan privasi ini dari waktu ke waktu. Perubahan akan diumumkan melalui situs <a href="https://cihuy.sytes.net" className="text-blue-600 underline">CIHUY STORE</a>.
        Anda disarankan untuk memeriksa halaman ini secara berkala.
      </p>

      <h2 className="text-xl font-semibold mt-6 mb-2">7. Kontak Kami</h2>
      <p>
        Jika Anda memiliki pertanyaan seputar kebijakan privasi ini, silakan hubungi tim kami melalui email atau kontak yang tersedia di halaman utama.
      </p>

        <p className="mt-6 text-xs text-[#526470] text-center">
          © {new Date().getFullYear()} CIHUY STORE – Platform Ekosistem UMKM Lokal
        </p>
      </div>
    </div>
  );
}