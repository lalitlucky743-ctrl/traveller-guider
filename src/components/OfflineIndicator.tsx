import React from 'react';
import { WifiOff } from 'lucide-react';

interface OfflineIndicatorProps {
  isOnline: boolean;
  forcedOffline: boolean;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({
  isOnline,
  forcedOffline,
}) => {
  if (isOnline && !forcedOffline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-40 flex items-center gap-2 rounded-lg bg-amber-900 text-amber-50 px-3.5 py-2 text-xs font-medium shadow-md border border-amber-700"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>
        {!isOnline
          ? 'Offline Mode — Rendering cached Uttarakhand vector map'
          : 'Offline Map Preview Active — Cached data in use'}
      </span>
    </div>
  );
};
