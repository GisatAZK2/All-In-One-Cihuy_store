import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, TrendingUp, Shield, ArrowRight, Star, CheckCircle, Smartphone, Headphones, Truck, CreditCard } from 'lucide-react';

const LandingPage = () => {
  const [email, setEmail] = useState('');

  const features = [
    {
      icon: <Users className="h-8 w-8" />,
      title: "Komunitas Besar",
      description: "Bergabung dengan jutaan penjual dan pembeli di platform kami"
    },
    {
      icon: <TrendingUp className="h-8 w-8" />,
      title: "Penjualan Meningkat",
      description: "Tools analitik canggih untuk optimasi penjualan"
    },
    {
      icon: <Shield className="h-8 w-8" />,
      title: "100% Aman",
      description: "Transaksi terjamin dengan sistem keamanan berlapis"
    },
    {
      icon: <Truck className="h-8 w-8" />,
      title: "Logistik Terintegrasi",
      description: "Dukungan pengiriman ke seluruh Indonesia"
    }
  ];

  const stats = [
    { number: "10Jt+", label: "Produk Terdaftar" },
    { number: "2Jt+", label: "Penjual Aktif" },
    { number: "50Jt+", label: "Pengguna" },
    { number: "99%", label: "Kepuasan Pelanggan" }
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white border-b border-[#DCE3E9] sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <div className="bg-[#FFEEB3] border border-[#24333C] rounded-lg p-1.5">
                <img src="/Logo-Aplikasi.svg" alt="Cihuy Store Logo" className="h-7 w-7" />
              </div>
              <span className="text-xl font-extrabold text-[#24333C]">CIHUY SELLER</span>
            </div>
            
            <nav className="hidden md:flex space-x-8">
              <a href="#features" className="text-[#526470] hover:text-[#24333C] text-sm font-semibold">Fitur</a>
              <a href="#benefits" className="text-[#526470] hover:text-[#24333C] text-sm font-semibold">Keuntungan</a>
              <a href="#testimonials" className="text-[#526470] hover:text-[#24333C] text-sm font-semibold">Testimoni</a>
            </nav>

            <div className="flex items-center space-x-3">
              <Link
                to="/login"
                className="text-[#24333C] border border-[#DCE3E9] bg-white hover:border-[#24333C] px-4 py-2 rounded-[8px] transition-colors text-xs font-bold"
              >
                Masuk
              </Link>
              <Link
                to="/register-seller"
                className="bg-[#F47321] hover:bg-[#D96218] text-white px-5 py-2 rounded-[8px] transition-colors text-xs font-bold"
              >
                Daftar Sekarang
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section (Solid #FEF9E3 Canvas matching Figma) */}
      <section className="bg-[#FEF9E3] border-b border-[#DCE3E9] py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="text-[#24333C]">
              <span className="inline-flex items-center px-3 py-1 rounded-[6px] bg-[#FFEEB3] border border-[#24333C] text-[11px] font-bold uppercase tracking-wider text-[#24333C] mb-4">
                Seller Center Ekosistem UMKM
              </span>
              <h1 className="text-4xl md:text-5xl font-extrabold mb-5 leading-tight tracking-tight">
                Jualan Produk UMKM
                <span className="block text-[#F47321]">Semakin Terstruktur</span>
              </h1>
              <p className="text-base mb-8 text-[#526470] leading-relaxed">
                Kelola katalog, flash sale, pesanan harian, QR serah terima, hingga pencairan dana dengan pembayaran Xendit &amp; QRIS.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-3 mb-8">
                <Link
                  to="/register-seller"
                  className="bg-[#F47321] text-white hover:bg-[#D96218] px-7 py-3.5 rounded-[10px] font-bold text-sm transition-colors inline-flex items-center justify-center"
                >
                  Mulai Berjualan Gratis
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </div>

              <div className="flex items-center space-x-6">
                <div className="flex -space-x-2">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="w-10 h-10 bg-white rounded-full border-2 border-yellow-400"></div>
                  ))}
                </div>
                <div className="text-yellow-100">
                  <p className="font-semibold">2Jt+ Penjual Telah Bergabung</p>
                  <div className="flex items-center">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star key={star} className="h-4 w-4 fill-current text-yellow-200" />
                    ))}
                    <span className="ml-2">4.9/5 rating</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="relative">
              <div className="bg-white rounded-2xl shadow-2xl p-8 transform rotate-3">
                <div className="bg-gray-50 rounded-lg p-6 transform -rotate-3">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-[#FFEEB3] border border-[#24333C]/15 rounded-xl flex items-center justify-center">
                        <Smartphone className="h-6 w-6 text-[#F47321]" />
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900">Dashboard Mobile</h3>
                        <p className="text-sm text-gray-500">Kelola toko dimanapun</p>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                      <span className="text-gray-700">Penjualan Hari Ini</span>
                      <span className="font-bold text-yellow-600">Rp 2.5 Juta</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                      <span className="text-gray-700">Produk Terjual</span>
                      <span className="font-bold text-yellow-600">45 Items</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-yellow-500 mb-2">
                  {stat.number}
                </div>
                <div className="text-gray-600 font-medium">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Mengapa Pilih CihuyStore?
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Platform lengkap dengan segala yang Anda butuhkan untuk sukses berjualan online
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div key={index} className="bg-white p-8 rounded-xl shadow-lg border border-gray-100 hover:shadow-xl transition-shadow">
                <div className="bg-yellow-100 w-16 h-16 rounded-2xl flex items-center justify-center mb-6 text-yellow-600">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">
                  {feature.title}
                </h3>
                <p className="text-gray-600 leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section id="benefits" className="py-20 bg-yellow-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6">
                Semua Dalam Satu Platform
              </h2>
              <p className="text-lg text-gray-600 mb-8">
                Kelola semua aspek bisnis online Anda dari satu dashboard yang powerful dan mudah digunakan.
              </p>
              
              <div className="space-y-4">
                {[
                  "Gratis biaya pendaftaran dan setup",
                  "Komisi terjangkau mulai dari 1%",
                  "Dukungan pembayaran lengkap",
                  "Integrasi dengan kurir terpercaya",
                  "Analitik penjualan real-time",
                  "Support 24/7 untuk penjual"
                ].map((benefit, index) => (
                  <div key={index} className="flex items-center space-x-3">
                    <CheckCircle className="h-6 w-6 text-green-500" />
                    <span className="text-gray-700">{benefit}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-xl p-8">
              <div className="space-y-6">
                <div className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg">
                  <CreditCard className="h-8 w-8 text-yellow-500" />
                  <div>
                    <h4 className="font-bold text-gray-900">Multi Payment</h4>
                    <p className="text-sm text-gray-600">Transfer, E-wallet, QRIS</p>
                  </div>
                </div>
                <div className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg">
                  <Truck className="h-8 w-8 text-yellow-500" />
                  <div>
                    <h4 className="font-bold text-gray-900">Pengiriman Cepat</h4>
                    <p className="text-sm text-gray-600">Integrasi 10+ ekspedisi</p>
                  </div>
                </div>
                <div className="flex items-center space-x-4 p-4 bg-gray-50 rounded-lg">
                  <Headphones className="h-8 w-8 text-yellow-500" />
                  <div>
                    <h4 className="font-bold text-gray-900">Support 24/7</h4>
                    <p className="text-sm text-gray-600">Bantuan kapan saja</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-[#FFEEB3] border-t border-b border-[#DCE3E9]">
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-extrabold text-[#24333C] mb-4">
            Siap Memulai Bisnis UMKM Anda?
          </h2>
          <p className="text-base text-[#526470] mb-8">
            Bergabung dengan pelaku UMKM lokal dan mulai terima pesanan dengan pembayaran QRIS &amp; Xendit.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
            <Link
              to="/register-seller"
              className="bg-[#F47321] text-white hover:bg-[#D96218] px-7 py-3.5 rounded-[10px] font-bold text-sm transition-colors inline-flex items-center"
            >
              Daftar Sekarang Gratis
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
            <Link
              to="/login"
              className="border border-[#24333C] bg-white text-[#24333C] hover:bg-[#F8FAFC] px-7 py-3.5 rounded-[10px] font-bold text-sm transition-colors"
            >
              Masuk Akun
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#24333C] text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-3 mb-4">
                <div className="bg-[#FFEEB3] border border-white/20 rounded-lg p-1.5">
                  <img src="/Logo-Aplikasi.svg" alt="Cihuy Store Logo" className="h-6 w-6" />
                </div>
                <span className="text-lg font-extrabold text-[#FFEEB3]">CihuyStore</span>
              </div>
              <p className="text-gray-400 text-sm">
                Platform e-commerce terpercaya untuk mengembangkan bisnis online Anda.
              </p>
            </div>
            
            <div>
              <h4 className="font-bold mb-4">Perusahaan</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-yellow-400">Tentang Kami</a></li>
                <li><a href="#" className="hover:text-yellow-400">Karir</a></li>
                <li><a href="#" className="hover:text-yellow-400">Blog</a></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-bold mb-4">Bantuan</h4>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-yellow-400">Pusat Bantuan</a></li>
                <li><a href="#" className="hover:text-yellow-400">Syarat & Ketentuan</a></li>
                <li><a href="#" className="hover:text-yellow-400">Kebijakan Privasi</a></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-bold mb-4">Kontak</h4>
              <ul className="space-y-2 text-gray-400">
                <li>Email: support@cihuystore.com</li>
                <li>Telepon: (021) 1234-5678</li>
                <li>Jam Operasional: 24/7</li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>© {new Date().getFullYear()} Cihuy Store. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;