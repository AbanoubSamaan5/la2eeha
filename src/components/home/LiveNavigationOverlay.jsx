import { Navigation, RotateCcw, CheckCircle2, X } from 'lucide-react';
import { formatDistance } from './geoUtils';

export default function LiveNavigationOverlay({
  isNavigating,
  navStatus,
  routeInfo,
  isAutoFollow,
  onRecenter,
  onStopLiveNav,
}) {
  if (!isNavigating || !routeInfo) return null;

  const isArrived = navStatus === 'arrived';
  const isRerouting = navStatus === 'rerouting';

  return (
    <>
      {/* Re-routing banner */}
      {isRerouting && (
        <div
          dir="rtl"
          className="absolute top-3 left-1/2 -translate-x-1/2 z-[600] px-4 py-2 rounded-full text-[12px] font-bold shadow-lg flex items-center gap-2 animate-pulse"
          style={{
            backgroundColor: '#FAF8F4',
            color: '#FF4D29',
            border: '1.5px solid #FF4D29',
          }}
        >
          <RotateCcw size={14} className="animate-spin" />
          <span>جاري إعادة توجيه المسار...</span>
        </div>
      )}

      {/* Floating Recenter button when user drags the map */}
      {!isAutoFollow && !isArrived && (
        <button
          type="button"
          onClick={onRecenter}
          dir="rtl"
          className="absolute bottom-24 right-4 z-[600] px-4 py-2.5 rounded-full text-[12.5px] font-extrabold shadow-lg flex items-center gap-2 cursor-pointer transition-transform active:scale-95"
          style={{
            backgroundColor: '#FAF8F4',
            color: '#111827',
            border: '2px solid #FF4D29',
          }}
        >
          <Navigation size={15} color="#FF4D29" fill="#FF4D29" />
          <span>إعادة التمركز</span>
        </button>
      )}

      {/* Bottom Live Navigation Bar */}
      <div
        dir="rtl"
        className="absolute bottom-3 right-3 left-3 z-[600] rounded-2xl p-3.5 shadow-xl border flex flex-wrap items-center justify-between gap-3"
        style={{
          backgroundColor: '#FAF8F4',
          borderColor: isArrived ? '#D2F865' : 'rgba(17, 24, 39, 0.12)',
        }}
      >
        {isArrived ? (
          <div className="flex items-center gap-2.5">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
              style={{ backgroundColor: '#D2F865', color: '#111827' }}
            >
              <CheckCircle2 size={22} />
            </div>
            <div>
              <p className="text-[14px] font-extrabold text-gray-900">
                لقد وصلت إلى وجهتك!
              </p>
              <p className="text-[11.5px] font-semibold text-gray-600">
                {routeInfo.placeName}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
              style={{ backgroundColor: '#FF4D29', color: '#FFFFFF' }}
            >
              <Navigation size={18} fill="#FFFFFF" />
            </div>
            <div>
              <p className="text-[14px] font-extrabold text-gray-900 tabular-nums">
                {formatDistance(routeInfo.distanceM)}{' '}
                <span className="text-gray-400 mx-1">•</span>{' '}
                <span style={{ color: '#FF4D29' }}>
                  {routeInfo.durationMin} دقيقة
                </span>
              </p>
              <p className="text-[11.5px] font-semibold text-gray-600 truncate max-w-[200px] sm:max-w-[320px]">
                إلى: {routeInfo.placeName}
              </p>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onStopLiveNav}
          className="px-4 py-2 rounded-full text-[12px] font-extrabold cursor-pointer flex items-center gap-1.5 transition-transform active:scale-95"
          style={{
            backgroundColor: '#FF4D29',
            color: '#FFFFFF',
          }}
        >
          <X size={15} />
          <span>إنهاء الرحلة</span>
        </button>
      </div>
    </>
  );
}
