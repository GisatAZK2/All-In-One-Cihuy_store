import {
  ShoppingCart,
  Package,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { translations } from '../../../translations/DashboardTranslate';
import { getStatusColor, getStatusText, rangeOptions } from '../../../utils/DashboardUtils';
import ImagePopupZoom from '../../../ui/ImagePopupZoom';
import useDashboard from '../../../hooks/Home/useHome';
import TypingAnimation from '../../../ui/TypingAnimationDashboard';

// Utility function for consistent button styles
const getButtonStyles = (theme, disabled = false) => {
  const baseStyles = 'flex items-center justify-center gap-2 px-6 py-3 rounded-lg text-sm font-medium transition-all duration-200 hover:scale-105 focus:ring-2 focus:ring-yellow-400';
  return `${baseStyles} ${
    theme === 'dark'
      ? 'bg-yellow-400 text-gray-900 hover:bg-yellow-500'
      : 'bg-yellow-500 text-white hover:bg-yellow-600'
  } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`;
};

// NoData Component for no orders/products
const NoData = ({ message, icon: Icon, theme, language }) => (
  <div
    className={`flex flex-col items-center justify-center gap-4 rounded-lg shadow-sm border p-6 text-center min-h-[200px] ${
      theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
    }`}
    aria-live="polite"
  >
    <Icon size={48} className={`mx-auto ${theme === 'dark' ? 'text-gray-600' : 'text-gray-400'} animate-pulse`} />
    <p className={`text-lg font-semibold ${theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
      {message}
    </p>
  </div>
);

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
    currentTheme,
    currentLanguage,
    handleProductClick,
    handleImageClick,
  } = useDashboard(translations);

  /* Main Content */
  return (
    <div className={`min-h-screen ${currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'}`}>
      <div className="flex-1 flex flex-col overflow-hidden">
        <main className="flex-1 overflow-x-hidden overflow-y-auto">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {/* Header */}
            <div className="mb-8">
              <TypingAnimation
                staticText={translations[currentLanguage].welcome.split(' di ')[0] + ' di'}
                words={['Dashboard', 'Cihuy Store']}
                theme={currentTheme}
              />
              <p
                className={`text-sm ${
                  currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                }`}
              >
                {translations[currentLanguage].dashboardDescription}
              </p>
            </div>

            {loading ? (
              /* Loading State */
              <div className="flex justify-center py-12">
                <div
                  className={`animate-spin h-10 w-10 border-4 ${
                    currentTheme === 'dark'
                      ? 'border-yellow-400 border-t-transparent'
                      : 'border-yellow-500 border-t-transparent'
                  } rounded-full`}
                ></div>
              </div>
            ) : error ? (
              /* Error State */
              <div
                className={`p-4 rounded-lg text-center ${
                  currentTheme === 'dark' ? 'bg-red-800 text-red-100' : 'bg-red-100 text-red-800'
                }`}
              >
                <h3
                  className={`text-lg font-semibold ${
                    currentTheme === 'dark' ? 'text-red-100' : 'text-red-800'
                  } mb-2`}
                >
                  {translations[currentLanguage].error}
                </h3>
                <p>{error}</p>
                <button
                  onClick={() => window.location.reload()}
                  className={`mt-4 inline-flex items-center gap-2 px-6 py-2 rounded-lg font-medium transition-colors ${
                    currentTheme === 'dark'
                      ? 'bg-gray-700 border-gray-600 text-gray-300 hover:bg-gray-600'
                      : 'bg-gray-500 text-white hover:bg-gray-600'
                  }`}
                >
                  {translations[currentLanguage].retry}
                </button>
              </div>
            ) : (
              /* Dashboard Content */
              <>
                <div className="mb-8">
                  {/* Range Filter */}
                  <div className="flex justify-end mb-4">
                    <div className="relative">
                      <button
                        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                        className={`flex items-center space-x-2 ${
                          currentTheme === 'dark'
                            ? 'bg-gray-800 border-gray-700 text-gray-200'
                            : 'bg-white border-gray-300 text-gray-900'
                        } px-4 py-2 rounded-lg border hover:${
                          currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-100'
                        } transition-colors`}
                        aria-label={translations[currentLanguage].rangeSelect}
                        aria-expanded={isDropdownOpen}
                      >
                        <Calendar
                          className={`h-5 w-5 ${
                            currentTheme === 'dark' ? 'text-yellow-400' : 'text-yellow-600'
                          }`}
                        />
                        <span>
                          {rangeOptions(currentLanguage).find((opt) => opt.value === selectedRange)
                            ?.label || translations[currentLanguage].rangeSelect}
                        </span>
                        <ChevronDown
                          className={`h-5 w-5 ${
                            currentTheme === 'dark' ? 'text-yellow-400' : 'text-yellow-600'
                          }`}
                        />
                      </button>
                      {isDropdownOpen && (
                        <div
                          className={`absolute right-0 mt-2 w-48 ${
                            currentTheme === 'dark'
                              ? 'bg-gray-800 border-gray-700'
                              : 'bg-white border-gray-300'
                          } rounded-lg shadow-lg border z-10`}
                        >
                          {rangeOptions(currentLanguage).map((option) => (
                            <button
                              key={option.value}
                              onClick={() => {
                                setSelectedRange(option.value);
                                setIsDropdownOpen(false);
                              }}
                              className={`block w-full text-left px-4 py-2 text-sm ${
                                currentTheme === 'dark'
                                  ? 'text-gray-200 hover:bg-gray-700'
                                  : 'text-gray-700 hover:bg-gray-100'
                              } transition-colors`}
                              aria-label={option.label}
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  {/* Stats Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {stats.map((stat, index) => {
                      const Icon = stat.icon;
                      return (
                        <div
                          key={index}
                          className={`${
                            currentTheme === 'dark'
                              ? 'bg-gray-800 border-gray-700'
                              : 'bg-white border-gray-200'
                          } p-6 sm:p-8 rounded-xl shadow-sm border hover:shadow-md transition-shadow flex flex-col items-start min-w-fit w-auto`}
                        >
                          <div className="flex items-center w-full mb-4">
                            <div
                              className={`${
                                currentTheme === 'dark' ? 'bg-yellow-900' : 'bg-yellow-100'
                              } p-3 rounded-lg shrink-0 mr-4`}
                            >
                              <Icon
                                className={`h-6 w-6 ${
                                  currentTheme === 'dark' ? 'text-yellow-400' : 'text-yellow-600'
                                }`}
                              />
                            </div>
                            <p
                              className={`text-sm font-medium ${
                                currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                              }`}
                            >
                              {stat.title}
                            </p>
                          </div>
                          <p
                            className={`text-xl sm:text-2xl font-bold ${
                              currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'
                              } mb-2`}
                          >
                            {stat.value}
                          </p>
                          {stat.changeType !== 'none' && (
                            <div className="flex items-center">
                              {stat.changeType === 'positive' ? (
                                <ArrowUpRight className="h-4 w-4 text-green-500 mr-1" />
                              ) : (
                                <ArrowDownRight className="h-4 w-4 text-red-500 mr-1" />
                              )}
                              <span
                                className={`text-xs font-medium ${
                                  stat.changeType === 'positive' ? 'text-green-600' : 'text-red-600'
                                }`}
                              >
                                {stat.change}
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-8">
                  {/* Recent Orders */}
                  <div
                    className={`${
                      currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
                    } rounded-xl shadow-sm border`}
                  >
                    <div
                      className={`p-6 border-b ${
                        currentTheme === 'dark' ? 'border-gray-700' : 'border-gray-200'
                      }`}
                    >
                      <h2
                        className={`text-lg font-semibold ${
                          currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'
                        }`}
                      >
                        {translations[currentLanguage].recentOrders}
                      </h2>
                    </div>
                    <div
                      className={`divide-y ${
                        currentTheme === 'dark' ? 'divide-gray-700' : 'divide-gray-200'
                      }`}
                    >
                      {(showAllOrders ? allOrders : recentOrders).map((order) => (
                        <div
                          key={order.id}
                          className={`p-6 hover:${
                            currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-100'
                          } flex items-center space-x-4 transition-colors`}
                        >
                          <img
                            src={order.image}
                            alt={order.product}
                            className="w-12 h-12 rounded-lg object-cover cursor-pointer"
                            onClick={(e) => handleImageClick(e, order.image, order.product)}
                            onError={(e) => {
                              e.currentTarget.src = 'https://via.placeholder.com/100';
                            }}
                          />
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center space-x-3">
                                <div
                                  className={`font-medium ${
                                    currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'
                                  }`}
                                >
                                  {order.id}
                                </div>
                                <span
                                  className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(
                                    order.status,
                                    currentTheme
                                  )}`}
                                >
                                  {getStatusText(order.status, currentLanguage)}
                                </span>
                              </div>
                              <div
                                className={`text-lg font-semibold ${
                                  currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'
                                }`}
                              >
                                {order.amount}
                              </div>
                            </div>
                            <div
                              className={`text-sm ${
                                currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                              } mb-1`}
                            >
                              {order.customer} • {order.product}
                              {order.variant ? ` • ${order.variant}` : ''}
                            </div>
                            <div
                              className={`text-xs ${
                                currentTheme === 'dark' ? 'text-gray-500' : 'text-gray-500'
                              }`}
                            >
                              {order.time}
                            </div>
                          </div>
                        </div>
                      ))}
                      {allOrders.length === 0 ? (
                        <NoData
                          message={translations[currentLanguage].noRecentOrders}
                          icon={ShoppingCart}
                          theme={currentTheme}
                          language={currentLanguage}
                        />
                      ) : (
                        allOrders.length > 5 && (
                          <div className="p-6 text-center">
                            <button
                              onClick={() => setShowAllOrders(!showAllOrders)}
                              className={getButtonStyles(currentTheme)}
                              aria-label={
                                showAllOrders
                                  ? translations[currentLanguage].hideOrders
                                  : translations[currentLanguage].viewAllOrders
                              }
                              title={
                                showAllOrders
                                  ? translations[currentLanguage].hideOrders
                                  : translations[currentLanguage].viewAllOrders
                              }
                            >
                              {showAllOrders ? (
                                <>
                                  <ChevronUp className="h-5 w-5" />
                                  <span>{translations[currentLanguage].hide}</span>
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="h-5 w-5" />
                                  <span>{translations[currentLanguage].viewAll}</span>
                                </>
                              )}
                            </button>
                          </div>
                        )
                      )}
                    </div>
                  </div>

                  {/* Top Products */}
                  <div
                    className={`${
                      currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
                    } rounded-xl shadow-sm border`}
                  >
                    <div
                      className={`p-6 border-b ${
                        currentTheme === 'dark' ? 'border-gray-700' : 'border-gray-200'
                      }`}
                    >
                      <h2
                        className={`text-lg font-semibold ${
                          currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'
                        }`}
                      >
                        {translations[currentLanguage].topProducts}
                      </h2>
                    </div>
                    <div
                      className={`divide-y ${
                        currentTheme === 'dark' ? 'divide-gray-700' : 'divide-gray-200'
                      }`}
                    >
                      {(showAllProducts ? allProducts : topProducts).map((product, index) => (
                        <div
                          key={index}
                          onClick={() => handleProductClick(product.id)}
                          className={`p-6 hover:${
                            currentTheme === 'dark' ? 'bg-gray-700' : 'bg-gray-100'
                          } transition-colors cursor-pointer`}
                        >
                          <div className="flex items-center space-x-4">
                            <img
                              src={product.image}
                              alt={product.name}
                              className="w-12 h-12 rounded-lg object-cover cursor-pointer"
                              onClick={(e) => handleImageClick(e, product.image, product.name)}
                              onError={(e) => {
                                e.currentTarget.src = 'https://via.placeholder.com/100';
                              }}
                            />
                            <div className="flex-1">
                              <h3
                                className={`font-medium ${
                                  currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'
                                } mb-1`}
                              >
                                {product.name}
                              </h3>
                              <div className="flex items-center justify-between">
                                <span
                                  className={`text-sm ${
                                    currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                                  }`}
                                >
                                  {translations[currentLanguage].sold.replace('{count}', product.sold)}
                                </span>
                                <span
                                  className={`font-semibold ${
                                    currentTheme === 'dark' ? 'text-gray-100' : 'text-gray-900'
                                  }`}
                                >
                                  {product.revenue}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                      {allProducts.length === 0 ? (
                        <NoData
                          message={translations[currentLanguage].noTopProducts}
                          icon={Package}
                          theme={currentTheme}
                          language={currentLanguage}
                        />
                      ) : (
                        allProducts.length > 5 && (
                          <div className="p-6 text-center">
                            <button
                              onClick={() => setShowAllProducts(!showAllProducts)}
                              className={getButtonStyles(currentTheme)}
                              aria-label={
                                showAllProducts
                                  ? translations[currentLanguage].hideProducts
                                  : translations[currentLanguage].viewAllProducts
                              }
                              title={
                                showAllProducts
                                  ? translations[currentLanguage].hideProducts
                                  : translations[currentLanguage].viewAllProducts
                              }
                            >
                              {showAllProducts ? (
                                <>
                                  <ChevronUp className="h-5 w-5" />
                                  <span>{translations[currentLanguage].hide}</span>
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="h-5 w-5" />
                                  <span>{translations[currentLanguage].viewAll}</span>
                                </>
                              )}
                            </button>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
            {selectedImage && (
              <ImagePopupZoom
                imageUrl={selectedImage.url}
                title={selectedImage.title}
                theme={currentTheme}
                onClose={() => setSelectedImage(null)}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Dashboard;