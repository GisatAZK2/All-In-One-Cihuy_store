import Banner from '../pages/content/BannerEvent/Banner';
import FlashSaleSection from '../pages/content/FlashSaleSection';
import MenuKategori from './MenuKategori';
import HasilShort from '../pages/content/produk/ProdukShort';

export default function Beranda() {
  return (
    <div className="bg-[#FFFDF7] min-h-screen text-[#24333C] pb-12">
      <Banner />
      <MenuKategori />
      <FlashSaleSection />

      <div id="katalog-utama" className="pt-2">
        <HasilShort />
      </div>
    </div>
  );
}
