
const SkeletonProductCard = ({ compact = false }) => {
  if (typeof window === 'undefined') return null;

  return (
    <div
      className={`w-full overflow-hidden animate-pulse bg-white shadow-none rounded-none md:rounded-2xl md:shadow-lg md:border md:border-[#DDE5EA] flex flex-col ${
        compact ? 'min-h-[200px]' : 'min-h-[300px]'
      }`}
    >
      <div className="w-full aspect-square bg-gray-200 rounded-none md:rounded-2xl" />
      <div className={`p-4 ${compact ? 'space-y-1' : 'space-y-2'} ${compact ? 'min-h-[100px]' : 'min-h-[140px]'} flex flex-col justify-between`}>
        <div>
          <div className={`h-4 bg-gray-200 rounded w-3/4 mx-auto`} />
          <div className={`h-4 bg-gray-200 rounded w-1/2 mx-auto mt-2`} />
          {!compact && (
            <>
              <div className="h-3 bg-gray-200 rounded w-1/3 mx-auto mt-2" />
              <div className="h-3 bg-gray-200 rounded w-2/3 mx-auto mt-2" />
            </>
          )}
        </div>
        <div>
          <div className="h-6 bg-gray-200 rounded w-16 mt-2 mx-auto" />
        </div>
      </div>
    </div>
  );
};

export default SkeletonProductCard;