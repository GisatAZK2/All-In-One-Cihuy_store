import React from 'react';

function SkeletonProductCard() {
  return (
    <div className="border border-gray-200 rounded-lg shadow-md p-4 bg-white animate-pulse">
      <div className="w-full h-40 bg-gray-200 rounded mb-4"></div>
      <div className="h-6 bg-gray-200 rounded w-3/4 mb-2"></div>
      <div className="h-4 bg-gray-200 rounded w-full"></div>
      <div className="h-4 bg-gray-200 rounded w-5/6 mt-1"></div>
    </div>
  );
}

export default SkeletonProductCard;