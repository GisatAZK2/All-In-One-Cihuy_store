
function SyaratKetentuan() {
  return (
    <div className="min-h-screen bg-[#FFFDF7] text-[#24333C] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto bg-white border border-[#DCE3E9] rounded-2xl p-6 sm:p-10 text-justify leading-relaxed">
        <div className="text-center mb-6 pb-5 border-b border-[#DCE3E9]">
          <span className="inline-flex items-center px-3 py-1 rounded-[6px] bg-[#FFEEB3] border border-[#24333C]/15 text-[11px] font-bold uppercase tracking-wider text-[#24333C] mb-2">
            Dokumen Legal
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#24333C]">Syarat dan Ketentuan</h1>
        </div>

      <p>
        Dengan mengakses dan menggunakan layanan <strong>CIHUY STORE</strong>, Anda menyetujui untuk terikat dengan syarat dan ketentuan berikut.
        Jika Anda tidak setuju dengan bagian manapun dari syarat ini, mohon untuk tidak menggunakan layanan kami.
      </p>

      <h2 className="text-xl font-semibold mt-6 mb-2">1. Penggunaan Layanan</h2>
      <p>
        CIHUY STORE menyediakan platform digital untuk memesan makanan secara online.
        Anda setuju untuk menggunakan layanan hanya untuk tujuan yang sah dan sesuai hukum.
      </p>

      <h2 className="text-xl font-semibold mt-6 mb-2">2. Akun Pengguna</h2>
      <p>
        Untuk menggunakan fitur tertentu, Anda mungkin diminta untuk membuat akun.
        Anda bertanggung jawab untuk menjaga kerahasiaan informasi akun dan aktivitas yang terjadi di dalamnya.
      </p>

      <h2 className="text-xl font-semibold mt-6 mb-2">3. Ketentuan Pemesanan</h2>
      <p>
        Pemesanan makanan dilakukan melalui sistem kami dan tunduk pada ketersediaan stok.
        Pembayaran harus dilakukan sesuai instruksi yang tersedia dalam aplikasi.
      </p>

      <h2 className="text-xl font-semibold mt-6 mb-2">4. Pengembalian dan Pembatalan</h2>
      <p>
        Kami hanya menerima pengembalian atau pembatalan sesuai kebijakan pengembalian yang berlaku dan harus dikomunikasikan dalam waktu yang ditentukan.
      </p>

      <h2 className="text-xl font-semibold mt-6 mb-2">5. Tanggung Jawab</h2>
      <p>
        Kami tidak bertanggung jawab atas keterlambatan pengiriman, kesalahan informasi yang diberikan pengguna, atau kerugian akibat penyalahgunaan akun.
      </p>

      <h2 className="text-xl font-semibold mt-6 mb-2">6. Perubahan Ketentuan</h2>
      <p>
        Kami dapat memperbarui syarat dan ketentuan ini dari waktu ke waktu. Setiap perubahan akan ditampilkan di situs resmi kami.
        Anda bertanggung jawab untuk meninjau halaman ini secara berkala.
      </p>

      <h2 className="text-xl font-semibold mt-6 mb-2">7. Hukum yang Berlaku</h2>
      <p>
        Syarat dan ketentuan ini diatur oleh hukum yang berlaku di Indonesia.
        Segala sengketa yang timbul akan diselesaikan melalui jalur hukum yang sesuai.
      </p>

        <p className="mt-6 text-xs text-[#526470] text-center">
          © {new Date().getFullYear()} CIHUY STORE – Semua Hak Dilindungi
        </p>
      </div>
    </div>
  );
}

export default SyaratKetentuan;
