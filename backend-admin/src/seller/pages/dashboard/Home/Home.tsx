import {
  ShoppingCart,
  Package,
  Calendar,
  ChevronDown,
  ChevronUp,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import { translations } from '../../../translations/DashboardTranslate';
import { getStatusText, rangeOptions } from '../../../utils/DashboardUtils';
import ImagePopupZoom from '../../../ui/ImagePopupZoom';
import useDashboard from '../../../hooks/Home/useHome';
import {
  KpiStrip,
  PageHeader,
  StatusBadge,
  enterpriseSecondaryButtonClass,
} from '@/components/ui/enterprise-kit';

const getEnterpriseBadgeVariant = (status: string) => {
  const s = String(status || '').toLowerCase();
  if (['selesai', 'completed', 'paid', 'dibayar', 'diterima'].some((k) => s.includes(k))) {
    return 'success' as const;
  }
  if (['dibatalkan', 'cancelled', 'gagal', 'ditolak'].some((k) => s.includes(k))) {
    return 'danger' as const;
  }
  if (['dikirim', 'diproses', 'shipped', 'processing'].some((k) => s.includes(k))) {
    return 'info' as const;
  }
  return 'warning' as const;
};

const Dashboard = () => {
  const {
    stats,
    recentOrders,
    allOrders,
    topProducts,
    allProducts,
    loading,
    error,
    selectedRange,
    setSelectedRange,
    isDropdownOpen,
    setIsDropdownOpen,
    showAllOrders,
    setShowAllOrders,
    showAllProducts,
    setShowAllProducts,
    selectedImage,
    setSelectedImage,
    currentLanguage,
    handleProductClick,
    handleImageClick,
  } = useDashboard(translations);

  const visibleOrders = showAllOrders ? allOrders : recentOrders;
  const visibleProducts = showAllProducts ? allProducts : topProducts;

  return (
    <div className="space-y-6">
      <PageHeader
        badge="SELLER CENTER"
        title="Ringkasan Toko UMKM"
        subtitle={translations[currentLanguage].dashboardDescription}
        actions={
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className={enterpriseSecondaryButtonClass}
              aria-label={translations[currentLanguage].rangeSelect}
              aria-expanded={isDropdownOpen}
            >
              <Calendar className="w-4 h-4 text-[#F47321]" />
              <span>
                {rangeOptions(currentLanguage).find((opt) => opt.value === selectedRange)?.label ||
                  translations[currentLanguage].rangeSelect}
              </span>
              <ChevronDown className="w-4 h-4 text-[#526470]" />
            </button>

            {isDropdownOpen ? (
              <div className="absolute right-0 mt-2 w-48 bg-white border border-[#DDE5EA] rounded-2xl shadow-xl py-1.5 z-20">
                {rangeOptions(currentLanguage).map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => {
                      setSelectedRange(option.value);
                      setIsDropdownOpen(false);
                    }}
                    className={`block w-full text-left px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      selectedRange === option.value
                        ? 'bg-[#FFEEB3] text-[#24333C]'
                        : 'text-[#526470] hover:bg-[#F8FAFC] hover:text-[#24333C]'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        }
      />

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-32 rounded-2xl bg-white border border-[#DDE5EA] animate-pulse"
            />
          ))}
        </div>
      ) : error ? (
        <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#C82828] rounded-2xl p-6 text-center space-y-3">
          <h3 className="text-base font-bold">{translations[currentLanguage].error}</h3>
          <p className="text-xs">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className={enterpriseSecondaryButtonClass}
          >
            {translations[currentLanguage].retry}
          </button>
        </div>
      ) : (
        <>
          <KpiStrip
            items={stats.map((stat: any, index: number) => {
              const Icon = stat.icon;
              const tones = ['orange', 'blue', 'mint', 'butter'] as const;
              return {
                label: stat.title,
                value: stat.value,
                hint:
                  stat.changeType !== 'none' ? (
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        stat.changeType === 'positive' ? 'text-[#0D7A52]' : 'text-[#C82828]'
                      }`}
                    >
                      {stat.changeType === 'positive' ? (
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowDownRight className="w-3.5 h-3.5" />
                      )}
                      <span>{stat.change}</span>
                    </span>
                  ) : (
                    'Periode terpilih'
                  ),
                icon: Icon ? <Icon className="w-4 h-4" /> : undefined,
                tone: tones[index % tones.length],
              };
            }) as any}
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Orders */}
            <section className="bg-white border border-[#DDE5EA] rounded-2xl overflow-hidden flex flex-col">
              <div className="px-5 py-4 border-b border-[#DDE5EA] bg-[#F8FAFC] flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-[#24333C]">
                    {translations[currentLanguage].recentOrders}
                  </h2>
                  <p className="text-xs text-[#526470]">Pesanan pembeli yang perlu segera diproses.</p>
                </div>
                <ShoppingCart className="w-4 h-4 text-[#F47321]" />
              </div>

              {allOrders.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <ShoppingCart className="w-8 h-8 text-[#8EA8C3] mx-auto" />
                  <p className="text-sm font-bold text-[#24333C]">
                    {translations[currentLanguage].noRecentOrders}
                  </p>
                </div>
              ) : (
                <>
                  <div className="divide-y divide-[#DDE5EA]">
                    {visibleOrders.map((order: any) => (
                      <div
                        key={order.id}
                        className="p-4 flex items-center gap-3.5 hover:bg-[#FFFDF7] transition-colors"
                      >
                        <img
                          src={order.image}
                          alt={order.product}
                          className="w-12 h-12 rounded-xl object-cover border border-[#DDE5EA] bg-[#F8FAFC] cursor-pointer shrink-0"
                          onClick={(e) => handleImageClick(e, order.image, order.product)}
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-bold text-[#24333C] truncate">
                              #{String(order.id).slice(0, 10)}
                            </span>
                            <StatusBadge variant={getEnterpriseBadgeVariant(order.status)}>
                              {getStatusText(order.status, currentLanguage)}
                            </StatusBadge>
                          </div>
                          <div className="text-xs font-semibold text-[#24333C] truncate mt-1">
                            {order.customer} • {order.product}
                            {order.variant ? ` (${order.variant})` : ''}
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-[#526470] mt-1">
                            <span>{order.time}</span>
                            <span className="font-bold text-[#F47321]">{order.amount}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {allOrders.length > 5 ? (
                    <div className="p-4 border-t border-[#DDE5EA] bg-[#F8FAFC] text-center">
                      <button
                        type="button"
                        onClick={() => setShowAllOrders(!showAllOrders)}
                        className={enterpriseSecondaryButtonClass}
                      >
                        {showAllOrders ? (
                          <>
                            <ChevronUp className="w-4 h-4" />
                            <span>{translations[currentLanguage].hide}</span>
                          </>
                        ) : (
                          <>
                            <ChevronDown className="w-4 h-4" />
                            <span>{translations[currentLanguage].viewAll}</span>
                          </>
                        )}
                      </button>
                    </div>
                  ) : null}
                </>
              )}
            </section>

            {/* Top Products */}
            <section className="bg-white border border-[#DDE5EA] rounded-2xl overflow-hidden flex flex-col">
              <div className="px-5 py-4 border-b border-[#DDE5EA] bg-[#F8FAFC] flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-[#24333C]">
                    {translations[currentLanguage].topProducts}
                  </h2>
                  <p className="text-xs text-[#526470]">Produk dengan penjualan terbaik di toko Anda.</p>
                </div>
                <Package className="w-4 h-4 text-[#0D7A52]" />
              </div>

              {allProducts.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <Package className="w-8 h-8 text-[#8EA8C3] mx-auto" />
                  <p className="text-sm font-bold text-[#24333C]">
                    {translations[currentLanguage].noTopProducts}
                  </p>
                </div>
              ) : (
                <>
                  <div className="divide-y divide-[#DDE5EA]">
                    {visibleProducts.map((product: any, index: number) => (
                      <div
                        key={product.id || index}
                        onClick={() => handleProductClick(product.id)}
                        className="p-4 flex items-center gap-3.5 hover:bg-[#FFFDF7] transition-colors cursor-pointer"
                      >
                        <img
                          src={product.image}
                          alt={product.name}
                          className="w-12 h-12 rounded-xl object-cover border border-[#DDE5EA] bg-[#F8FAFC] shrink-0"
                          onClick={(e) => handleImageClick(e, product.image, product.name)}
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                        <div className="flex-1 min-w-0">
                          <h3 className="text-xs font-bold text-[#24333C] truncate">{product.name}</h3>
                          <div className="flex items-center justify-between text-xs mt-1">
                            <span className="text-[#526470]">
                              {translations[currentLanguage].sold.replace('{count}', product.sold)}
                            </span>
                            <span className="font-bold text-[#0D7A52]">{product.revenue}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {allProducts.length > 5 ? (
                    <div className="p-4 border-t border-[#DDE5EA] bg-[#F8FAFC] text-center">
                      <button
                        type="button"
                        onClick={() => setShowAllProducts(!showAllProducts)}
                        className={enterpriseSecondaryButtonClass}
                      >
                        {showAllProducts ? (
                          <>
                            <ChevronUp className="w-4 h-4" />
                            <span>{translations[currentLanguage].hide}</span>
                          </>
                        ) : (
                          <>
                            <ChevronDown className="w-4 h-4" />
                            <span>{translations[currentLanguage].viewAll}</span>
                          </>
                        )}
                      </button>
                    </div>
                  ) : null}
                </>
              )}
            </section>
          </div>
        </>
      )}

      {selectedImage ? (
        <ImagePopupZoom
          imageUrl={selectedImage.url}
          title={selectedImage.title}
          theme="light"
          onClose={() => setSelectedImage(null)}
        />
      ) : null}
    </div>
  );
};

export default Dashboard;
