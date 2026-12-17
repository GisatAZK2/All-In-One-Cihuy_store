import { useState } from 'react';

function Faq() {
  const [openQuestion, setOpenQuestion] = useState(null);

  const faqs = [
    {
      question: 'Bagaimana cara memesan makanan melalui aplikasi?',
      answer:
        'Untuk memesan makanan, login ke akun Anda, cari restoran atau makanan menggunakan kolom pencarian, pilih item yang diinginkan, tambahkan ke keranjang, lalu lanjutkan ke checkout untuk memilih metode pembayaran dan mengonfirmasi pesanan.',
    },
    {
      question: 'Apa yang harus dilakukan jika pesanan saya terlambat?',
      answer:
        'Jika pesanan Anda terlambat, Anda dapat menghubungi dukungan pelanggan melalui menu "Contact" atau melacak status pesanan Anda di halaman "Pesanan Saya". Kami akan segera membantu menyelesaikan masalah Anda.',
    },
    {
      question: 'Bagaimana cara mengubah informasi profil saya?',
      answer:
        'Untuk mengubah informasi profil, klik ikon profil di header, pilih "Edit Profil", lalu perbarui informasi seperti nama, email, atau alamat. Pastikan untuk menyimpan perubahan Anda.',
    },
    {
      question: 'Apakah ada biaya tambahan untuk pengiriman?',
      answer:
        'Biaya pengiriman tergantung pada jarak dan restoran yang Anda pilih. Biaya akan ditampilkan dengan jelas saat checkout sebelum Anda mengonfirmasi pesanan.',
    },
    {
      question: 'Bagaimana cara menghapus akun saya?',
      answer:
        'Untuk menghapus akun, klik ikon profil di header, pilih "Hapus Akun", dan ikuti petunjuk konfirmasi. Harap diperhatikan bahwa tindakan ini tidak dapat dibatalkan.',
    },
  ];

  const toggleQuestion = (index) => {
    setOpenQuestion(openQuestion === index ? null : index);
  };

  return (
    <div className="bg-[#FFFDF7] min-h-screen overflow-x-hidden text-[#24333C] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header Section */}
        <section className="bg-[#FFEEB3] border border-[#24333C]/15 text-[#24333C] text-center py-10 px-6 rounded-2xl">
          <span className="inline-flex items-center px-3 py-1 rounded-[6px] bg-white border border-[#24333C]/15 text-[11px] font-bold uppercase tracking-wider text-[#F47321] mb-3">
            Pusat Bantuan
          </span>
          <h1 className="font-extrabold text-2xl sm:text-3xl tracking-tight text-[#24333C]">
            Pertanyaan Umum
          </h1>
          <p className="mt-2.5 max-w-xl mx-auto text-sm text-[#24333C]/80 leading-relaxed">
            Temukan jawaban atas pertanyaan umum tentang cara memesan produk UMKM, pembayaran QRIS/Midtrans, dan pengelolaan akun Anda.
          </p>
        </section>

        {/* FAQ Section */}
        <section className="space-y-3">
          {faqs.map((faq, index) => (
            <div
              key={index}
              className="bg-white rounded-2xl border border-[#DCE3E9] overflow-hidden"
            >
              <button
                type="button"
                className="w-full text-left px-5 py-4 flex justify-between items-center focus:outline-none cursor-pointer hover:bg-[#F8FAFC] transition-colors"
                onClick={() => toggleQuestion(index)}
              >
                <span className="text-sm sm:text-base font-bold text-[#24333C]">
                  {faq.question}
                </span>
                <svg
                  className={`w-5 h-5 text-[#526470] transform transition-transform duration-200 ${
                    openQuestion === index ? 'rotate-180' : 'rotate-0'
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              <div
                className={`px-5 pb-4 text-sm text-[#526470] border-t border-[#DCE3E9] pt-3 ${
                  openQuestion === index ? 'block' : 'hidden'
                }`}
              >
                {faq.answer}
              </div>
            </div>
          ))}
        </section>
      </div>

      {/* Custom CSS */}
      <style>{`
        @keyframes slideDown {
          from {
            transform: translateY(-50px);
            opacity: 1;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
        .animate-slideDown {
          animation: slideDown 0.8s ease-out forwards;
        }
      `}</style>
    </div>
  );
}

export default Faq;
