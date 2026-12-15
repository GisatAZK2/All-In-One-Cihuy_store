import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Sparkles, Store } from 'lucide-react';
import { getEventList } from '../../../api/EventGet';

const DEFAULT_HERO_SLIDES = [
  {
    id: 'default-1',
    badge: 'PILIHAN HARI INI',
    chip: 'Gratis Ongkir < 3 km',
    title: 'Kopi, Batik & Kuliner Asli dari UMKM Terdekat',
    description:
      'Pesan langsung dari pelaku usaha di kota Anda dengan pengiriman lokal cepat dan pembayaran QRIS Xendit.',
    image: null,
    isDefault: true,
    target: '#katalog-utama',
  },
  {
    id: 'default-2',
    badge: 'PROMO LOKAL',
    chip: 'Diskon & Flash Sale Harian',
    title: 'Dukung Produk Segar & Kerajinan Nusantara',
    description:
      'Temukan produk terkurasi dari ratusan toko UMKM terverifikasi KYC dengan harga transparan.',
    image: null,
    isDefault: true,
    target: '/Trending',
  },
  {
    id: 'default-3',
    badge: 'BELANJA SEKITAR',
    chip: 'Radius 1 - 10 km',
    title: 'Jelajahi Peta Toko UMKM di Sekitar Lokasi Anda',
    description:
      'Filter jarak pengiriman dan nikmati serah terima pesanan terverifikasi dengan QR Code.',
    image: null,
    isDefault: true,
    target: '/peta-umkm',
  },
];

function Banner() {
  const navigate = useNavigate();
  const [banners, setBanners] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    const fetchBanners = async () => {
      try {
        setIsLoading(true);
        const response = await getEventList();
        const raw = Array.isArray(response?.data) ? response.data : [];

        if (raw.length > 0) {
          const eventSlides = raw.map((event) => ({
            id: event.id,
            badge: 'EVENT SPESIAL UMKM',
            chip: 'Periode Terbatas',
            title: event.title || 'Promo Spesial Cihuy Store',
            description:
              event.description ||
              'Nikmati penawaran spesial dari mitra UMKM pilihan selama periode kampanye berlangsung.',
            image: isMobile ? event.mobile_banner_url || event.banner_url : event.banner_url,
            isDefault: false,
            target: `/event/${event.id}`,
          }));
          setBanners([...eventSlides, ...DEFAULT_HERO_SLIDES.slice(0, Math.max(0, 3 - eventSlides.length))]);
        } else {
          setBanners(DEFAULT_HERO_SLIDES);
        }
      } catch {
        setBanners(DEFAULT_HERO_SLIDES);
      } finally {
        setIsLoading(false);
      }
    };

    fetchBanners();
    return () => clearInterval(intervalRef.current);
  }, [isMobile]);

  useEffect(() => {
    if (banners.length <= 1) return;
    intervalRef.current = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % banners.length);
    }, 6000);
    return () => clearInterval(intervalRef.current);
  }, [banners.length]);

  const goToNext = () => {
    clearInterval(intervalRef.current);
    setCurrentIndex((prev) => (prev + 1) % banners.length);
  };

  const handlePrimaryCta = (slide) => {
    if (!slide?.target) return;
    if (slide.target.startsWith('#')) {
      const el = document.querySelector(slide.target);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
      else navigate('/home?sort=Terdekat');
      return;
    }
    navigate(slide.target);
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="h-[260px] rounded-3xl bg-[#FFEEB3]/60 border border-[#DDE5EA] animate-pulse" />
      </div>
    );
  }

  const activeSlide = banners[currentIndex] || DEFAULT_HERO_SLIDES[0];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
      <div className="bg-[#FFEEB3] border border-[#24333C]/20 rounded-3xl p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left Copy & Controls */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-[#24333C] text-white text-[11px] font-extrabold uppercase tracking-wider">
              {activeSlide.badge}
            </span>
            <span className="px-3 py-1 rounded-full bg-white border border-[#24333C]/15 text-[#24333C] text-xs font-bold">
              {activeSlide.chip}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#24333C] tracking-tight leading-tight">
            {activeSlide.title}
          </h1>

          <p className="text-xs sm:text-sm text-[#24333C]/80 max-w-2xl leading-relaxed">
            {activeSlide.description}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => handlePrimaryCta(activeSlide)}
              className="px-5 py-2.5 rounded-xl bg-[#F47321] hover:bg-[#D96218] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer"
            >
              {activeSlide.isDefault ? 'Jelajahi Katalog' : 'Lihat Promo Event'}
            </button>

            <button
              type="button"
              onClick={goToNext}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-[#24333C]/25 hover:border-[#24333C] text-[#24333C] text-xs sm:text-sm font-bold transition-colors cursor-pointer"
            >
              <span>Banner Berikutnya</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            {banners.length > 1 ? (
              <div className="flex items-center gap-1.5 ml-2">
                {banners.map((b, idx) => (
                  <button
                    key={b.id || idx}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    aria-label={`Slide ${idx + 1}`}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      currentIndex === idx ? 'w-6 bg-[#24333C]' : 'w-2 bg-[#24333C]/30 hover:bg-[#24333C]/60'
                    }`}
                  />
                ))}
              </div>
            ) : null}
          </div>
        </div>

        {/* Right Showcase Visual */}
        <div className="lg:col-span-5">
          <div
            onClick={() => handlePrimaryCta(activeSlide)}
            className="h-48 sm:h-56 lg:h-60 rounded-2xl bg-white border border-[#24333C]/15 overflow-hidden cursor-pointer flex items-center justify-center p-4"
          >
            {activeSlide.image ? (
              <img
                src={activeSlide.image}
                alt={activeSlide.title}
                className="w-full h-full object-contain rounded-xl"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            ) : (
              <div className="w-full h-full rounded-xl bg-[#FFFDF7] border border-[#DDE5EA] flex flex-col items-center justify-center text-center p-4 gap-3">
                <div className="h-16 w-16 rounded-2xl bg-[#FFEEB3] border border-[#24333C]/15 p-2.5 flex items-center justify-center">
                  <img src="/Logo-Aplikasi.svg" alt="Cihuy Store" className="w-full h-full object-contain" />
                </div>
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#24333C]">
                    <Store className="w-3.5 h-3.5 text-[#F47321]" />
                    <span>Ekosistem Produk Lokal Nusantara</span>
                  </div>
                  <div className="inline-flex items-center gap-1 text-[11px] text-[#526470] mt-1">
                    <Sparkles className="w-3 h-3 text-[#0D7A52]" />
                    <span>Terhubung langsung ke toko UMKM di kota Anda</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default Banner;
