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
    <div className="bg-white mt-10 min-h-screen overflow-x-hidden text-gray-800 font-inter">
      <div className="max-w-8xl mx-auto rounded-b-[40px] sm:rounded-b-[50px]">
        {/* Header Section */}
        <section className="bg-gradient-to-r from-cihuy-butter to-cihuy-orange text-cihuy-ink text-center py-10 sm:py-12 px-4 sm:px-6 rounded-b-[30px] sm:rounded-b-[40px] animate-slideDown">
          <h1 className="font-poppins font-extrabold text-2xl sm:text-3xl md:text-4xl tracking-wide">
            Pertanyaan Umum
          </h1>
          <p className="mt-3 max-w-md sm:max-w-lg md:max-w-xl mx-auto text-xs sm:text-sm md:text-base font-normal leading-relaxed opacity-90">
            Temukan jawaban atas pertanyaan umum tentang penggunaan aplikasi kami, mulai dari cara memesan hingga mengelola akun Anda.
          </p>
        </section>

        {/* FAQ Section */}
        <section className="px-4 sm:px-6 md:px-12 py-10 sm:py-12">
          <div className="max-w-3xl mx-auto">
            <div className="space-y-4 sm:space-y-5 md:space-y-6">
              {faqs.map((faq, index) => (
                <div
                  key={index}
                  className="bg-white rounded-md sm:rounded-lg md:rounded-xl shadow-md overflow-hidden transition-all duration-200 ease-in-out"
                >
                  <button
                    className="w-full text-left px-4 sm:px-5 md:px-6 py-4 sm:py-3 md:py-3.5 flex justify-between items-center focus:outline-none"
                    onClick={() => toggleQuestion(index)}
                  >
                    <span className="text-base sm:text-sm md:text-lg font-medium text-gray-800">
                      {faq.question}
                    </span>
                    <svg
                      className={`w-5 h-5 sm:w-4 sm:h-4 md:w-5 md:h-5 text-gray-600 transform transition-transform duration-200 ease-in-out ${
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
                    className={`px-4 sm:px-5 md:px-6 pb-4 sm:pb-3 md:pb-3.5 text-sm sm:text-sm md:text-base text-gray-600 transition-all duration-200 ease-in-out ${
                      openQuestion === index ? 'block' : 'hidden'
                    }`}
                  >
                    {faq.answer}
                  </div>
                </div>
              ))}
            </div>
          </div>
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