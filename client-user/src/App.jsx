import { Routes, Route, Navigate, useLocation } from 'react-router-dom';

// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ResetPassword from './pages/auth/ResetPassword';
import VerifyAccount from './pages/auth/VerifyAccount';

// Main Pages
import About from './pages/Social/About';
import Beranda from './layout/Beranda';
import Contact from './pages/Social/Contact';
import Faq from './pages/Social/Faq';
import KebijakanPrivasi from './pages/Social/KebijakanPrivasi';
import SyaratKetentuan from './pages/Social/SyaratKetentuan';
import BannerEventDetail from './pages/content/BannerEvent/EventDetail';

// Content Pages
import Detail from './pages/content/produk/Detail-Produk';
import Checkout from './pages/content/produk/CheckoutProduk';
import DetailSeller from './pages/content/Selller/DetailSeller';
import EditProfile from './pages/auth/Edit-Profile';
import { HasilSearch } from './pages/content/Search/ResultSearch';
import { SearchPage } from './handlers/searchHandlers';
import MenuFlashSale from './pages/menu/MenuFlashSale';
import MenuKeranjang from './pages/menu/MenuKeranjang';
import ProdukKategori from './pages/content/produk/ListProdukKategori';
import Trending from './pages/menu/MenuTrending';
import StatusPesanan from './pages/menu/MenuStatusPesanan';
import RiwayatPesanan from './pages/content/StatusPesanan/RiwayatPesanan';
import OrderDetailPage from './pages/content/StatusPesanan/OrderDetailPage';
import PetaUmkm from './pages/menu/PetaUmkm';
import Wishlist from './pages/menu/Wishlist';
import LoyaltyAffiliate from './pages/menu/LoyaltyAffiliate';
import MenuDaftarToko from './pages/menu/MenuDaftarToko';
import MenuAkun from './pages/menu/MenuAkun';
import BuyerChatPage from './pages/content/Chat/BuyerChatPage';

// Components and Utilities
import Error from './layout/Error';
import Footer from './layout/Footer';
import InstallPrompt from './layout/PWA';
import MainContent from './layout/Layout';
import { CartProvider } from './handlers/keranjangCount';
import PrivateRoute from './routes/PrivateRoute';
import PublicRoute from './routes/PublicRoute';

function App() {
  const { pathname } = useLocation();
  const isChatPage = pathname === '/chat';
  const isSearchPage = pathname === '/search';
  const routes = {
    public: [
      { path: '/login', component: Login },
      { path: '/register', component: Register },
      { path: '/verify-account', component: VerifyAccount },
      { path: '/reset-password', component: ResetPassword },
    ],
    main: [
      { path: '/', element: <Navigate to="/home?sort=Semua" replace /> },
      { path: '/home', component: Beranda },
      {
        path: '/chat',
        element: (
          <PrivateRoute>
            <BuyerChatPage />
          </PrivateRoute>
        ),
      },
      { path: '/daftar-toko', component: MenuDaftarToko },
      { path: '/akun', component: MenuAkun },
      { path: '/about', component: About },
      { path: '/contact', component: Contact },
      { path: '/detail/produk/:name/:id', component: Detail },
      { path: '/checkout/:productName/:productId/:randomCode', component: Checkout },
      { path: '/checkout/all-produk/:randomCode', component: Checkout },
      { path: '/checkout', component: Checkout },
      { path: '/Trending', component: Trending },
      { path: '/kategori/:name/:category_id', component: ProdukKategori },
      { path: '/faq', component: Faq },
      { path: '/kebijakan-privasi', component: KebijakanPrivasi },
      { path: '/syarat-ketentuan', component: SyaratKetentuan },
      { path: '/hasil-search/:productName/:query', component: HasilSearch },
      { path: '/search', component: SearchPage },
      { path: '/flash-sale/:id', component: MenuFlashSale },
      { path: '/seller/:sellerName/:id', component: DetailSeller },
      { path: '/event/:eventId', component: BannerEventDetail },
      { path: '/peta-umkm', component: PetaUmkm },
      {
        path: '/wishlist',
        element: (
          <PrivateRoute>
            <Wishlist />
          </PrivateRoute>
        ),
      },
      {
        path: '/loyalty',
        element: (
          <PrivateRoute>
            <LoyaltyAffiliate />
          </PrivateRoute>
        ),
      },
      {
        path: '/keranjang',
        element: (
          <PrivateRoute>
            <MenuKeranjang />
          </PrivateRoute>
        ),
      },
      {
        path: '/edit-profile',
        element: (
          <PrivateRoute>
            <EditProfile />
          </PrivateRoute>
        ),
      },
      {
        path: '/StatusPesanan',
        element: (
          <PrivateRoute>
            <StatusPesanan />
          </PrivateRoute>
        ),
      },
      {
        path: '/RiwayatPesanan',
        element: (
          <PrivateRoute>
            <RiwayatPesanan />
          </PrivateRoute>
        ),
      },
      {
        path: '/pesanan/:orderId',
        element: (
          <PrivateRoute>
            <OrderDetailPage />
          </PrivateRoute>
        ),
      },
      {
        path: '*',
        component: Error,
        props: { message: '404 - Halaman Tidak Ditemukan' }
      },
    ],
  };

  return (
    <CartProvider>
      <div className={`min-h-screen flex flex-col bg-[#FFFDF7] text-[#24333C] ${isChatPage || isSearchPage ? '' : 'pb-24 lg:pb-0'}`}>
        <InstallPrompt />
        <Routes>
          {routes.public.map(({ path, component: Component }) => (
            <Route
              key={path}
              path={path}
              element={
                <PublicRoute>
                  <Component />
                </PublicRoute>
              }
            />
          ))}
          <Route element={<MainContent />}>
            {routes.main.map(({ path, component: Component, element, props }) => (
              <Route
                key={path}
                path={path}
                element={element || <Component {...props} />}
              />
            ))}
          </Route>
        </Routes>
        {!isChatPage && !isSearchPage && <Footer />}
      </div>
    </CartProvider>
  );
}

export default App;
