import Banner from '../pages/content/BannerEvent/Banner';
import MenuKategori from './MenuKategori';
import HasilShort from '../pages/content/produk/ProdukShort';
import ListSeller from '../pages/content/Selller/ListSeller';

export default function Beranda() {
  return (
    <div className="bg-[#FFFDF7] min-h-screen text-[#24333C] pb-12">
      <Banner />
      <MenuKategori />

      <div id="katalog-utama" className="pt-2">
        <HasilShort />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ListSeller title="Daftar Toko UMKM Pilihan" />
      </div>
    </div>
  );
}
