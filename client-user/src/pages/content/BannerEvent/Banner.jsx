import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Sparkles, Store } from 'lucide-react';
import { getEventList } from '../../../api/EventGet';

const FALLBACK_HERO_SLIDE = {
    id: 'fallback',
    badge: 'PILIHAN HARI INI',
    chip: 'Gratis Ongkir < 3 km',
    title: 'Kopi, Batik & Kuliner Asli dari UMKM Terdekat',
    description:
      'Pesan langsung dari pelaku usaha di kota Anda dengan pengiriman lokal cepat dan pembayaran QRIS Midtrans.',
    image: null,
    isDefault: true,
    target: '#katalog-utama',
};

function Banner() {
  const navigate = useNavigate();
  const [banners, setBanners] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const intervalRef = useRef(null);
  const touchStartRef = useRef(null);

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
          setBanners(eventSlides);
        } else {
          setBanners([FALLBACK_HERO_SLIDE]);
        }
      } catch {
        setBanners([FALLBACK_HERO_SLIDE]);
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
    setCurrentIndex((prev) => (prev + 1) % banners.length);
  };

  const handleTouchStart = (event) => {
    const touch = event.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (event) => {
    const start = touchStartRef.current;
    const touch = event.changedTouches[0];
    touchStartRef.current = null;
    if (!start || banners.length < 2) return;

    const deltaX = touch.clientX - start.x;
    const deltaY = touch.clientY - start.y;
    if (Math.abs(deltaX) < 44 || Math.abs(deltaX) <= Math.abs(deltaY)) return;

    event.preventDefault();
    setCurrentIndex((prev) => (prev + (deltaX < 0 ? 1 : -1) + banners.length) % banners.length);
  };

  const handlePrimaryCta = (slide) => {
    if (!slide?.target) return;
    if (slide.target.startsWith('#')) {
      const el = document.querySelector(slide.target);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
      else navigate('/home?sort=Semua');
      return;
    }
    navigate(slide.target);
  };

  if (isLoading) {
    return (
      <div className="w-full md:mx-auto md:max-w-7xl md:px-6 md:pt-6 lg:px-8">
        <div className="h-[320px] w-full animate-pulse border-y border-[#DDE5EA] bg-[#FFEEB3]/60 md:h-[260px] md:rounded-3xl md:border" />
      </div>
    );
  }

  const activeSlide = banners[currentIndex] || FALLBACK_HERO_SLIDE;

  return (
    <section className="w-full pt-0 md:mx-auto md:max-w-7xl md:px-6 md:pt-6 lg:px-8">
      <div className="hidden grid-cols-1 items-center gap-6 border border-[#24333C]/20 bg-[#FFEEB3] p-6 sm:p-8 lg:grid lg:grid-cols-12 lg:rounded-3xl lg:p-10 md:grid">
        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-[#24333C] text-white text-[11px] font-extrabold uppercase tracking-wider">
              {activeSlide.badge}
            </span>
            <span className="px-3 py-1 rounded-full bg-white border border-[#24333C]/15 text-[#24333C] text-xs font-bold">
              {activeSlide.chip}
            </span>
          </div>

          <button
            type="button"
            onClick={() => handlePrimaryCta(activeSlide)}
            aria-label={`Buka ${activeSlide.title}`}
            className="block text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321] focus-visible:ring-offset-2"
          >
            <h1 className="text-2xl font-extrabold leading-tight text-[#24333C] sm:text-3xl lg:text-4xl">
              {activeSlide.title}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#24333C]/80">
              {activeSlide.description}
            </p>
          </button>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={goToNext}
              className="hidden items-center gap-1.5 rounded-xl border border-[#24333C]/25 bg-white px-4 py-2.5 text-xs font-bold text-[#24333C] transition-colors hover:border-[#24333C] sm:text-sm md:inline-flex"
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

        <div className="lg:col-span-5">
          <button
            type="button"
            onClick={() => handlePrimaryCta(activeSlide)}
            aria-label={`Buka ${activeSlide.title}`}
            className="flex h-48 w-full items-center justify-center overflow-hidden rounded-2xl border border-[#24333C]/15 bg-white p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321] focus-visible:ring-offset-2 sm:h-56 lg:h-60"
          >
            {activeSlide.image ? (
              <img
                src={activeSlide.image}
                alt={activeSlide.title}
                className="h-full w-full rounded-xl object-contain"
                onError={(e) => {
                  setBanners([FALLBACK_HERO_SLIDE]);
                  setCurrentIndex(0);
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
          </button>
        </div>
      </div>

      <div
        className="relative h-[320px] w-full touch-pan-y overflow-hidden bg-[#24333C] md:hidden"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {activeSlide.image ? (
          <img
            src={activeSlide.image}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            onError={() => {
              setBanners([FALLBACK_HERO_SLIDE]);
              setCurrentIndex(0);
            }}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-[#FFEEB3]">
            <img src="/Logo-Aplikasi.svg" alt="Cihuy Store" className="h-24 w-24 object-contain" />
          </div>
        )}
        <button
          type="button"
          onClick={() => handlePrimaryCta(activeSlide)}
          aria-label={`Buka ${activeSlide.title}`}
          className="absolute inset-0 flex w-full flex-col justify-end text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FFEEB3]"
        >
          <span className="absolute inset-0 bg-[#24333C]/20" aria-hidden="true" />
          <span className="relative block bg-[#24333C]/90 px-4 pb-5 pt-4 text-white">
            <span className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[#F47321] px-2 py-1 text-[10px] font-extrabold uppercase text-white">
                {activeSlide.badge}
              </span>
              <span className="text-xs font-semibold text-white/85">{activeSlide.chip}</span>
            </span>
            <span className="block text-xl font-extrabold leading-tight">{activeSlide.title}</span>
            <span className="mt-2 line-clamp-2 block text-sm leading-snug text-white/90">{activeSlide.description}</span>
          </span>
        </button>
      </div>

      {banners.length > 1 && (
        <div className="flex justify-center gap-1 py-2 md:hidden" aria-label="Indikator banner">
          {banners.map((banner, index) => (
            <button
              key={banner.id || index}
              type="button"
              onClick={() => setCurrentIndex(index)}
              aria-label={`Tampilkan slide ${index + 1}`}
              aria-current={currentIndex === index ? 'true' : undefined}
              className="flex h-10 w-10 items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F47321]"
            >
              <span className={`h-2 rounded-full transition-[width,background-color] duration-150 ${currentIndex === index ? 'w-6 bg-[#24333C]' : 'w-2 bg-[#24333C]/35'}`} />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

export default Banner;
