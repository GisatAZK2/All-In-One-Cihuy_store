import React, { useState } from 'react';

export default function Contact() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: '',
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
   
    if (errors[name]) {
      setErrors({ ...errors, [name]: '' });
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Nama diperlukan';
    if (!formData.email.trim()) {
      newErrors.email = 'Email diperlukan';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      newErrors.email = 'Email tidak valid';
    }
    if (!formData.message.trim()) newErrors.message = 'Pesan diperlukan';
    return newErrors;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    setIsSubmitting(true);
    setTimeout(() => {
      console.log('Form submitted:', formData);
      setFormData({ name: '', email: '', message: '' });
      setIsSubmitting(false);
      alert('Pesan berhasil dikirim!');
    }, 1000);
  };

  return (
    <div className="bg-[#FFFDF7] min-h-screen overflow-x-hidden text-[#24333C] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header Section */}
        <section className="bg-[#FFEEB3] border border-[#24333C]/15 text-[#24333C] text-center py-10 px-6 rounded-2xl">
          <span className="inline-flex items-center px-3 py-1 rounded-[6px] bg-white border border-[#24333C]/15 text-[11px] font-bold uppercase tracking-wider text-[#F47321] mb-3">
            Layanan Pelanggan
          </span>
          <h1 className="font-extrabold text-2xl sm:text-3xl tracking-tight">
            Hubungi Kami
          </h1>
          <p className="mt-2.5 max-w-xl mx-auto text-sm text-[#24333C]/80 leading-relaxed">
            Kami siap membantu Anda! Kirim pesan atau hubungi kami melalui informasi kontak di bawah ini untuk pertanyaan atau dukungan.
          </p>
        </section>

        {/* Contact Form and Information Section */}
        <section>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Contact Form */}
            <div className="bg-white rounded-2xl border border-[#DCE3E9] p-6 sm:p-8">
              <h2 className="text-lg sm:text-xl font-extrabold text-[#24333C] mb-5">
                Kirim Pesan
              </h2>
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label
                    htmlFor="name"
                    className="block text-sm sm:text-base font-inter font-medium text-gray-600 mb-2"
                  >
                    Nama
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    className={`w-full p-3 rounded-lg border ${
                      errors.name ? 'border-red-500' : 'border-gray-300'
                    } focus:ring-2 focus:ring-yellow-400 focus:outline-none transition-all duration-300 font-inter text-sm sm:text-base placeholder-gray-400`}
                    placeholder="Masukkan nama Anda"
                    disabled={isSubmitting}
                  />
                  {errors.name && (
                    <p className="text-red-500 text-xs sm:text-sm mt-1 font-inter">
                      {errors.name}
                    </p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="email"
                    className="block text-sm sm:text-base font-inter font-medium text-gray-600 mb-2"
                  >
                    Email
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    className={`w-full p-3 rounded-lg border ${
                      errors.email ? 'border-red-500' : 'border-gray-300'
                    } focus:ring-2 focus:ring-yellow-400 focus:outline-none transition-all duration-300 font-inter text-sm sm:text-base placeholder-gray-400`}
                    placeholder="Masukkan email Anda"
                    disabled={isSubmitting}
                  />
                  {errors.email && (
                    <p className="text-red-500 text-xs sm:text-sm mt-1 font-inter">
                      {errors.email}
                    </p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor="message"
                    className="block text-sm sm:text-base font-inter font-medium text-gray-600 mb-2"
                  >
                    Pesan
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    value={formData.message}
                    onChange={handleChange}
                    rows={5}
                    className={`w-full p-3 rounded-lg border ${
                      errors.message ? 'border-red-500' : 'border-gray-300'
                    } focus:ring-2 focus:ring-yellow-400 focus:outline-none transition-all duration-300 font-inter text-sm sm:text-base placeholder-gray-400`}
                    placeholder="Tulis pesan Anda di sini"
                    disabled={isSubmitting}
                  />
                  {errors.message && (
                    <p className="text-red-500 text-xs sm:text-sm mt-1 font-inter">
                      {errors.message}
                    </p>
                  )}
                </div>
                <button
                  type="submit"
                  className={`w-full bg-[#F47321] hover:bg-[#D96218] text-white font-bold py-3 rounded-[8px] transition-colors text-sm cursor-pointer ${
                    isSubmitting ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Mengirim...' : 'Kirim Pesan'}
                </button>
              </form>
            </div>

            {/* Contact Information */}
            <div className="bg-white rounded-2xl border border-[#DCE3E9] p-6 sm:p-8">
              <h2 className="text-lg sm:text-xl font-extrabold text-[#24333C] mb-5">
                Informasi Kontak
              </h2>
              <div className="space-y-6">
                <div className="flex items-start space-x-4">
                  <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
                    <svg
                      className="w-6 h-6 text-yellow-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-inter font-semibold text-gray-800">
                      Email
                    </h3>
                    <p className="text-sm sm:text-base font-inter text-gray-600">
                      support@company.com
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-4">
                  <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
                    <svg
                      className="w-6 h-6 text-yellow-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-inter font-semibold text-gray-800">
                      Telepon
                    </h3>
                    <p className="text-sm sm:text-base font-inter text-gray-600">
                      +62 123 456 7890
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-4">
                  <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
                    <svg
                      className="w-6 h-6 text-yellow-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-inter font-semibold text-gray-800">
                      Alamat
                    </h3>
                    <p className="text-sm sm:text-base font-inter text-gray-600">
                      Jl. Contoh No. 123, Jakarta, Indonesia
                    </p>
                  </div>
                </div>
              </div>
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