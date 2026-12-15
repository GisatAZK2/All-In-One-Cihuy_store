import ListSeller from '../content/Selller/ListSeller';

export default function MenuDaftarToko() {
  return (
    <div className="min-h-screen bg-[#FFFDF7] pb-12 text-[#24333C]">
      <header className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Daftar Toko</h1>
        <p className="mt-2 max-w-2xl text-sm text-[#526470]">
          Temukan toko UMKM dan jelajahi produk lokal yang mereka tawarkan.
        </p>
      </header>
      <ListSeller title="Daftar Toko UMKM" />
    </div>
  );
}
