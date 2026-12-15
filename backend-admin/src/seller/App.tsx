import { useState } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

// Layout Components
import Layout from './Layout/Layout';
import LandingPage from './Layout/LandingPage';
import Pwa from './Layout/Pwa';
import NotFound from './Layout/NotFoundPage';

// Authentication Pages
import ForgotPassword from './pages/auth/ForgotPassword';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import SendPassEmail from './pages/auth/SendPassEmail';
import EditProfile from './pages/auth/EditProfile';
import VerifyOtp from './pages/auth/VerifyOtp';

// Dashboard Pages
import AddDiscount from './pages/dashboard/Event/Discount/AddDiscount';
import EditDiscount from './pages/dashboard/Event/Discount/EditDiscount';
import Events from './pages/dashboard/Event/Discount/DiscountList';
import AddEventGlobal from './pages/dashboard/Event/EventGloblal/AddEventGlobal';
import DetailEventGlobal from './pages/dashboard/Event/EventGloblal/DetailEventGlobal';
import EditEventGlobal from './pages/dashboard/Event/EventGloblal/EditEventGlobal';
import EventGlobalList from './pages/dashboard/Event/EventGloblal/EventGlobalList';
import AddFlashSale from './pages/dashboard/Event/FlashSale/AddFlashSale';
import EditFlashSale from './pages/dashboard/Event/FlashSale/EditFlashSale';
import FlashSale from './pages/dashboard/Event/FlashSale/FlashSaleList';
import Dashboard from './pages/dashboard/Home/Home';
import Messages from './pages/dashboard/Chat/Messages';
import Finance from './pages/dashboard/finance/Finance';
import Orders from './pages/dashboard/Order/Orders';
import AddProduct from './pages/dashboard/Product/AddProduct';
import EditProduct from './pages/dashboard/Product/EditProduct';
import ProductDetail from './pages/dashboard/Product/ProductDetail';
import Products from './pages/dashboard/Product/Products';
import Reviews from './pages/dashboard/Reviews_product/Reviews';
import Settings from './pages/dashboard/settings/Settings';
import SellerDisputes from './pages/dashboard/Disputes/Disputes';
import SellerVouchers from './pages/dashboard/Vouchers/Vouchers';
import KycVerification from './pages/dashboard/Kyc/KycVerification';

// Route Protection
import PrivateRoute from './routes/PrivateRoute';
import PublicRoute from './routes/PublicRoute';
import { NotificationProvider } from './ui/notification';
import ErrorBoundary from './ui/error';

function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  return (
    <NotificationProvider>
      <ErrorBoundary>
        <Router basename="/seller-portal">
          <Pwa />
          <Routes>
            {/* Public Routes */}
            <Route element={<PublicRoute />}>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register-seller" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/send-pass-email" element={<SendPassEmail />} />
              <Route path="/verify-otp" element={<VerifyOtp />} />
            </Route>

            {/* Private Routes */}
            <Route element={<PrivateRoute />}>
              <Route element={<Layout isSidebarOpen={isSidebarOpen} toggleSidebar={toggleSidebar} />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/orders" element={<Orders />} />
                <Route path="/products" element={<Products />} />
                <Route path="/product/:id" element={<ProductDetail />} />
                <Route path="/add-product" element={<AddProduct />} />
                <Route path="/edit-product/:id" element={<EditProduct />} />
                <Route path="/discounts" element={<Events />} />
                <Route path="/add-discount" element={<AddDiscount />} />
                <Route path="/edit-discount/:id" element={<EditDiscount />} />
                <Route path="/flash-sales" element={<FlashSale />} />
                <Route path="/add-event-flash-sale" element={<AddFlashSale />} />
                <Route path="/edit-flash-sale/:id" element={<EditFlashSale />} />
                <Route path="/event-global" element={<EventGlobalList />} />
                <Route path="/add-event-global" element={<AddEventGlobal />} />
                <Route path="/edit-event-global/:eventId/product/:productId" element={<EditEventGlobal />} />
                <Route path="/edit-event-global/:eventId/product/:productId/variant/:variantId" element={<EditEventGlobal />} />
                <Route path="/detail-event-global/:eventId" element={<DetailEventGlobal />} />
                <Route path="/reviews" element={<Reviews />} />
                <Route path="/messages" element={<Messages />} />
                <Route path="/vouchers" element={<SellerVouchers />} />
                <Route path="/kyc" element={<KycVerification />} />
                <Route path="/finance" element={<Finance />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/edit-profile" element={<EditProfile />} />
              </Route>
            </Route>

            {/* Catch-all Route for 404 */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Router>
      </ErrorBoundary>
    </NotificationProvider>
  );
}

export default App;