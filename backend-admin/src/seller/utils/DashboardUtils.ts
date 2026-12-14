import { getSellerStats, getDailyOrders, getPreviousPeriodStats } from '../api/HomeGet';
import { getAllProducts } from '../api/ProductGet';
import {
  TrendingUp,
  ShoppingCart,
  Package,
  Users,
} from 'lucide-react';
import { translations } from '../translations/DashboardTranslate';

const parseImageUrls = (imageData) => {
  if (!imageData) return 'https://via.placeholder.com/100';
  if (Array.isArray(imageData)) {
    const validUrl = imageData.find(url => url && url.startsWith('http')) || 'https://via.placeholder.com/100';
    return validUrl;
  }
  if (typeof imageData === 'string') {
    try {
      const parsed = JSON.parse(imageData);
      return Array.isArray(parsed)
        ? parsed.find(url => url && url.startsWith('http')) || 'https://via.placeholder.com/100'
        : imageData && imageData.startsWith('http')
        ? imageData
        : 'https://via.placeholder.com/100';
    } catch {
      return imageData && imageData.startsWith('http') ? imageData : 'https://via.placeholder.com/100';
    }
  }
  return 'https://via.placeholder.com/100';
};

export const fetchSettings = async () => {
  return {
    settings: {
      theme: localStorage.getItem('theme') || 'light',
      language: localStorage.getItem('language') || 'id',
    },
  };
};

export const updateSettings = async (settings) => {
  localStorage.setItem('theme', settings.theme);
  localStorage.setItem('language', settings.language);
  return Promise.resolve();
};

export const formatPrice = (price, language) => {
  return new Intl.NumberFormat(language === 'id' ? 'id-ID' : 'en-US', {
    style: 'currency',
    currency: language === 'id' ? 'IDR' : 'USD',
    minimumFractionDigits: 0,
  }).format(price || 0);
};

export const formatTimeAgo = (createdAt, language) => {
  try {
    const now = new Date();
    const date = new Date(createdAt);
    const diffInMinutes = Math.round((now.getTime() - date.getTime()) / (1000 * 60));
    if (diffInMinutes < 60) {
      return translations[language].timeMinutesAgo.replace('{minutes}', diffInMinutes);
    }
    const diffInHours = Math.round(diffInMinutes / 60);
    return translations[language].timeHoursAgo.replace('{hours}', diffInHours);
  } catch {
    return translations[language].timeJustNow;
  }
};

export const getPreviousRange = (currentRange) => {
  switch (currentRange) {
    case 'today':
      return { range: 'yesterday' };
    case 'yesterday':
      return { days: '1' };
    case '7days':
      return { range: '14days' };
    case '2weeks':
      return { range: '4weeks' };
    case '1month':
      return { range: '2months' };
    case '1year':
      return { range: '2years' };
    default:
      return { range: '14days' };
  }
};

export const getStatusColor = (status, theme) => {
  switch (status?.toLowerCase()) {
    case 'pending':
      return 'bg-yellow-100 text-yellow-800';
    case 'sedang di kemas':
    case 'processing':
      return 'bg-blue-100 text-blue-800';
    case 'shipped':
      return 'bg-green-100 text-green-800';
    case 'diterima oleh pembeli':
      return 'bg-emerald-100 text-emerald-800';
    default:
      return theme === 'dark' ? 'bg-gray-700 text-gray-200' : 'bg-gray-100 text-gray-800';
  }
};

export const getStatusText = (status, language) => {
  switch (status?.toLowerCase()) {
    case 'pending':
      return translations[language].statusPending;
    case 'sedang di kemas':
      return translations[language].statusPacking;
    case 'processing':
      return translations[language].statusProcessing;
    case 'shipped':
      return translations[language].statusShipped;
    case 'diterima oleh pembeli':
      return translations[language].statusDelivered;
    default:
      return status || translations[language].statusUnknown;
  }
};

export const rangeOptions = (language) => [
  { value: 'today', label: translations[language].rangeToday },
  { value: 'yesterday', label: translations[language].rangeYesterday },
  { value: '7days', label: translations[language].range7Days },
  { value: '2weeks', label: translations[language].range2Weeks },
  { value: '1month', label: translations[language].range1Month },
  { value: '1year', label: translations[language].range1Year },
];

export const fetchDashboardData = async (
  selectedRange,
  currentLanguage,
  setStats,
  setRecentOrders,
  setAllOrders,
  setTopProducts,
  setAllProducts,
  setLoading,
  setError
) => {
  setLoading(true);
  try {
    const [productData, statsData, ordersData, prevStatsData] = await Promise.all([
      getAllProducts(),
      getSellerStats({ range: selectedRange }),
      getDailyOrders(),
      getPreviousPeriodStats(getPreviousRange(selectedRange)),
    ]);

    const products = Array.isArray(productData.products) ? productData.products : [];
    const statsSummary = statsData.summary || {};
    const prevStatsSummary = prevStatsData.summary || {};
    const orders = Array.isArray(ordersData.orders) ? ordersData.orders : [];
    const perDayData = Array.isArray(statsData.per_day) ? statsData.per_day : [];

    const totalSales = statsSummary.total_sales || 0;
    const salesChange = prevStatsSummary.total_sales && prevStatsSummary.total_sales !== 0
      ? Number(((totalSales - prevStatsSummary.total_sales) / prevStatsSummary.total_sales * 100).toFixed(1))
      : 0;

    const totalOrders = statsSummary.total_orders || 0;
    const ordersChange = prevStatsSummary.total_orders && prevStatsSummary.total_orders !== 0
      ? Number(((totalOrders - prevStatsSummary.total_orders) / prevStatsSummary.total_orders * 100).toFixed(1))
      : 0;

    const totalNewCustomers = perDayData.reduce((sum, day) => sum + (day.new_customers_count || 0), 0);
    const prevTotalNewCustomers = prevStatsData.per_day?.reduce((sum, day) => sum + (day.new_customers_count || 0), 0) || 0;
    const customersChange = prevTotalNewCustomers && prevTotalNewCustomers !== 0
      ? Number(((totalNewCustomers - prevTotalNewCustomers) / prevTotalNewCustomers * 100).toFixed(1))
      : 0;

    setStats([
      {
        title: translations[currentLanguage].statsTotalSales,
        value: formatPrice(totalSales, currentLanguage),
        change: `${salesChange >= 0 ? '+' : ''}${salesChange}%`,
        changeType: salesChange >= 0 ? 'positive' : 'negative',
        icon: TrendingUp,
      },
      {
        title: translations[currentLanguage].statsDailyOrders,
        value: orders.length.toString(),
        change: `${ordersChange >= 0 ? '+' : ''}${ordersChange}%`,
        changeType: ordersChange >= 0 ? 'positive' : 'negative',
        icon: ShoppingCart,
      },
      {
        title: translations[currentLanguage].statsTotalProducts,
        value: products.length.toString(),
        changeType: 'none',
        icon: Package,
      },
      {
        title: translations[currentLanguage].statsNewCustomers,
        value: totalNewCustomers.toString(),
        change: `${customersChange >= 0 ? '+' : ''}${customersChange}%`,
        changeType: customersChange >= 0 ? 'positive' : 'negative',
        icon: Users,
      },
    ]);

    const formattedOrders = orders.map((order, index) => {
      const orderItem = Array.isArray(order.order_items) && order.order_items[0] ? order.order_items[0] : {};

      const totalAmount = Array.isArray(order.order_items)
        ? order.order_items.reduce(
            (sum, item) => {
              const price = item.variant?.variant_final_price || item.price_per_item || 0;
              const quantity = item.quantity > 0 ? item.quantity : 1;
              const discount = item.discount_percentage || item.variant?.variant_discount_percentage || 0;
              return sum + price * quantity * (1 - (discount / 100));
            },
            0
          )
        : 0;

      const imageUrl = parseImageUrls(
        orderItem.variant?.variant_image_url || orderItem.product_image_url || ''
      );

      return {
        id: order.id ? order.id.slice(0, 8) : `order-${index}`,
        customer: order.buyer_info?.username || translations[currentLanguage].customerFallback.replace('{index}', index + 1),
        product: orderItem.product_name || translations[currentLanguage].productUnknown,
        variant: orderItem.variant?.variant_name || null,
        image: imageUrl,
        amount: formatPrice(totalAmount, currentLanguage),
        status: order.status || 'unknown',
        time: formatTimeAgo(order.created_at, currentLanguage),
      };
    });

    setRecentOrders(formattedOrders.slice(0, 5));
    setAllOrders(formattedOrders);

    const sortedProducts = products
      .filter((product) => product.product_name && product.finalPrice && product.id && (product.terjual || 0) > 0)
      .sort((a, b) => (b.terjual || 0) - (a.terjual || 0))
      .map((product) => ({
        id: product.id,
        name: product.product_name,
        sold: product.terjual || 0,
        revenue: formatPrice((product.terjual || 0) * (product.finalPrice || 0), currentLanguage),
        image: parseImageUrls(product.product_image_url || ''),
      }));

    setTopProducts(sortedProducts.slice(0, 5));
    setAllProducts(sortedProducts);

  } catch (err) {
    setError(err.message || translations[currentLanguage].errorMessage);
  } finally {
    setLoading(false);
  }
};