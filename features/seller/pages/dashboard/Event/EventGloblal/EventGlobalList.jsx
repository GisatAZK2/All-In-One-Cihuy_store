import { Link } from 'react-router-dom';
import { Info, Loader2, RefreshCw, X, Calendar, Layers, Plus } from 'lucide-react';
import ImagePopupZoom from '../../../../ui/ImagePopupZoom';
import { translations } from '../../../../translations/EventGlobalTranslate';
import {
  formatDate,
  getStatusTag,
  getStatusColor,
  parseCategories,
} from '../../../../utils/EventGlobalUtils';
import useEventGlobalList from '../../../../hooks/EventGlobal/useEventGlobalList';

const EventGlobalList = () => {
  const {
    events,
    loading,
    detailLoading,
    showInfoModal,
    setShowInfoModal,
    currentTheme,
    currentLanguage,
    errorMessage,
    selectedImage,
    setSelectedImage,
    infoModalRef,
    handleRefresh,
    handleCardClick,
    handleImageClick,
  } = useEventGlobalList();

  /* Main Content */
  return (
    <div className={`min-h-screen ${currentTheme === 'dark' ? 'bg-gray-900' : 'bg-gray-100'} p-4 sm:p-6 lg:p-8 transition-colors duration-300`}>
      <div className={`rounded-2xl ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} border shadow-lg overflow-hidden`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <h1 className={`text-2xl sm:text-3xl font-bold ${currentTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                {translations[currentLanguage].title}
              </h1>
              <button
                onClick={() => setShowInfoModal(!showInfoModal)}
                className={`p-2 rounded-full ${currentTheme === 'dark' ? 'bg-gray-700 hover:bg-gray-600 text-gray-300' : 'bg-gray-200 hover:bg-gray-300 text-gray-600'} transition-all duration-200 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500`}
                aria-label={translations[currentLanguage].infoAriaLabel}
              >
                <Info className="h-5 w-5" />
              </button>
              {/* Info Modal */}
              {showInfoModal && (
                <div
                  ref={infoModalRef}
                  className={`fixed top-16 sm:top-4 right-4 max-w-sm rounded-xl shadow-2xl border p-6 z-50 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} transition-all duration-300 animate-fade-in`}
                >
                  <div className="flex justify-between items-center mb-4">
                    <h3 className={`text-lg font-semibold ${currentTheme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
                      {translations[currentLanguage].infoModalTitle}
                    </h3>
                    <button
                      onClick={() => setShowInfoModal(false)}
                      className={`p-1 rounded-full ${currentTheme === 'dark' ? 'hover:bg-red-900 hover:text-red-400' : 'hover:bg-red-100 hover:text-red-500'} transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500`}
                      aria-label="Close modal"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  <ol className={`list-decimal pl-5 text-sm ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'} space-y-2`}>
                    {translations[currentLanguage].infoModalContent.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ol>
                  <div className={`absolute -top-3 right-10 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-b-[10px] ${currentTheme === 'dark' ? 'border-b-gray-700' : 'border-b-gray-200'}`}></div>
                </div>
              )}
            </div>
            {/* Actions */}
            <div className="flex items-center gap-3">
              <button
                onClick={handleRefresh}
                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg shadow-md hover:shadow-xl transition-all duration-200 ${currentTheme === 'dark' ? 'bg-blue-600 hover:bg-blue-700 text-white' : 'bg-blue-500 hover:bg-blue-600 text-white'} focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500`}
                title={translations[currentLanguage].refreshEvents || 'Refresh Events'}
              >
                <RefreshCw className="h-5 w-5" />
                {translations[currentLanguage].refreshEvents || 'Refresh'}
              </button>
              <Link
                to="/add-event-global"
                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg shadow-md hover:shadow-xl transition-all duration-200 ${currentTheme === 'dark' ? 'bg-yellow-600 hover:bg-yellow-700 text-white' : 'bg-yellow-500 hover:bg-yellow-600 text-white'} focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500`}
              >
                <Plus className="h-5 w-5" />
                {translations[currentLanguage].addEvent}
              </Link>
            </div>
          </div>
          {/* Error Message */}
          {errorMessage && (
            <div className={`mt-4 p-4 rounded-lg border ${currentTheme === 'dark' ? 'border-red-700 bg-red-900/30 text-red-300' : 'border-red-200 bg-red-50 text-red-700'} transition-all duration-200`}>
              <p className="text-sm">{errorMessage}</p>
            </div>
          )}
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Loading State */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(3)].map((_, index) => (
              <div
                key={index}
                className={`rounded-xl border p-6 shadow-sm animate-pulse ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="h-6 w-3/4 bg-gray-300 rounded"></div>
                  <div className="h-5 w-16 bg-gray-300 rounded-full"></div>
                </div>
                <div className="space-y-3">
                  <div className="h-4 w-full bg-gray-300 rounded"></div>
                  <div className="h-4 w-3/4 bg-gray-300 rounded"></div>
                </div>
              </div>
            ))}
          </div>
        ) : events.length > 0 ? (
          /* Event List */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((event) => (
              <div
                key={event.id}
                className={`rounded-xl border p-6 shadow-md hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} cursor-pointer`}
                onClick={() => handleCardClick(event.id)}
              >
                {detailLoading[event.id] ? (
                  /* Detail Loading */
                  <div className="flex justify-center items-center h-48">
                    <Loader2 className={`h-8 w-8 animate-spin ${currentTheme === 'dark' ? 'text-yellow-400' : 'text-yellow-500'}`} />
                  </div>
                ) : (
                  /* Event Card */
                  <>
                    <div className="mb-4">
                      <img
                        src={event.banner_url || 'https://via.placeholder.com/300x150?text=No+Image'}
                        alt={event.title || 'Event Banner'}
                        className="w-full h-40 object-cover rounded-lg mb-3 transition-all duration-300 hover:opacity-90 cursor-zoom-in"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleImageClick(event.banner_url || 'https://via.placeholder.com/300x150?text=No+Image', event.title || 'Event Banner');
                        }}
                      />
                      <h3 className={`text-lg font-semibold ${currentTheme === 'dark' ? 'text-white' : 'text-gray-900'} line-clamp-2`}>
                        {event.title || translations[currentLanguage].noData}
                      </h3>
                      <p className={`text-sm ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'} mt-1 line-clamp-2`}>
                        {event.description || translations[currentLanguage].noData}
                      </p>
                      <div className="flex items-center gap-2 mt-3 flex-wrap">
                        <span className={`px-3 py-1 text-xs font-medium rounded-full ${getStatusColor(event.start_time, event.end_time, currentTheme)}`}>
                          {getStatusTag(event.start_time, event.end_time, currentLanguage)}
                        </span>
                        <span className={`text-xs ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
                          {translations[currentLanguage].sellerCount}: {event.seller_count || 0}
                        </span>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div className={`flex items-center text-sm ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
                        <Calendar className={`h-5 w-5 mr-2 ${currentTheme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`} />
                        <span>
                          {formatDate(event.start_time, currentLanguage)} - {formatDate(event.end_time, currentLanguage)}
                        </span>
                      </div>
                      {parseCategories(event.categories, currentLanguage) && (
                        <div className={`flex items-center text-sm ${currentTheme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
                          <Layers className={`h-5 w-5 mr-2 ${currentTheme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`} />
                          <span>
                            {translations[currentLanguage].selectedCategories}: {parseCategories(event.categories, currentLanguage)}
                          </span>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        ) : (
          /* No Events */
          <div
            className={`rounded-xl border border-dashed p-8 text-center shadow-md hover:shadow-xl transform hover:-translate-y-1 transition-all duration-300 ${currentTheme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}
          >
            <div className={`mx-auto flex items-center justify-center h-16 w-16 rounded-full mb-4 animate-pulse ${currentTheme === 'dark' ? 'bg-blue-900' : 'bg-blue-50'}`}>
              <Calendar className={`h-8 w-8 ${currentTheme === 'dark' ? 'text-blue-400' : 'text-blue-500'}`} />
            </div>
            <h3 className={`text-xl font-bold ${currentTheme === 'dark' ? 'text-white' : 'text-gray-900'} mb-3`}>
              {translations[currentLanguage].noEvents}
            </h3>
            <p className={`text-sm ${currentTheme === 'dark' ? 'text-gray-400' : 'text-gray-500'} mb-6 max-w-md mx-auto`}>
              {translations[currentLanguage].noEventsDescription}
            </p>
            <Link
              to="/add-event-global"
              className={`inline-flex items-center gap-2 px-6 py-3 text-sm font-medium rounded-lg shadow-md hover:shadow-xl transition-all duration-200 ${currentTheme === 'dark' ? 'bg-green-600 hover:bg-green-700 text-white' : 'bg-green-500 hover:bg-green-600 text-white'} focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500`}
            >
              <Plus className="h-5 w-5" />
              {translations[currentLanguage].addEvent}
            </Link>
          </div>
        )}
      </div>
      {/* Image Modal */}
      {selectedImage && (
        <ImagePopupZoom
          imageUrl={selectedImage.url}
          title={selectedImage.title}
          theme={currentTheme}
          onClose={() => setSelectedImage(null)}
        />
      )}
    </div>
  );
};

export default EventGlobalList;
