import React, { useState, useEffect, useRef } from 'react';
import { X, ZoomIn, ZoomOut } from 'lucide-react';

const ImagePopupZoom = ({ imageUrl, title, theme, onClose }: any) => {
  const [zoomLevel, setZoomLevel] = useState(1); 
  const imageModalRef = useRef<any>(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (imageModalRef.current && !imageModalRef.current.contains(event.target)) {
        setZoomLevel(1);
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  const handleZoomIn = () => {
    setZoomLevel((prev) => Math.min(prev + 0.2, 3)); 
  };

  const handleZoomOut = () => {
    setZoomLevel((prev) => Math.max(prev - 0.2, 0.5));
  };

  return (
    <div className="fixed inset-0 backdrop-blur flex items-center justify-center z-50">
      <div
        ref={imageModalRef}
        className={`relative rounded-xl shadow-2xl p-6 max-w-3xl w-full ${theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'} transition-all duration-300 animate-fade-in`}
      >
        <div className="flex justify-between items-center mb-4">
          <h3 className={`text-lg font-semibold ${theme === 'dark' ? 'text-white' : 'text-gray-900'}`}>
            {title || 'Image Preview'}
          </h3>
          <button
            onClick={() => {
              setZoomLevel(1);
              onClose();
            }}
            className={`p-1 rounded-full ${theme === 'dark' ? 'hover:bg-red-900 hover:text-red-400' : 'hover:bg-red-100 hover:text-red-500'} transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500`}
            aria-label="Close image modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="relative w-full h-[60vh] overflow-auto">
          <img
            src={imageUrl}
            alt={title || 'Image'}
            className="w-full h-full object-contain transition-transform duration-200"
            style={{ transform: `scale(${zoomLevel})` }}
          />
        </div>
        <div className="flex justify-center gap-4 mt-4">
          <button
            onClick={handleZoomIn}
            className={`p-2 rounded-full ${theme === 'dark' ? 'bg-gray-700 hover:bg-gray-600 text-gray-300' : 'bg-gray-200 hover:bg-gray-300 text-gray-600'} transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500`}
            aria-label="Zoom in"
          >
            <ZoomIn className="h-5 w-5" />
          </button>
          <button
            onClick={handleZoomOut}
            className={`p-2 rounded-full ${theme === 'dark' ? 'bg-gray-700 hover:bg-gray-600 text-gray-300' : 'bg-gray-200 hover:bg-gray-300 text-gray-600'} transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500`}
            aria-label="Zoom out"
          >
            <ZoomOut className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ImagePopupZoom;