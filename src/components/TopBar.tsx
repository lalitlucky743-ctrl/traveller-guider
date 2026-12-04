import React from 'react';
import { LogOut } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AppView } from '../types/geo';

interface TopBarProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  user: User | null;
  onSignIn: () => void;
  onSignOut: () => void;
  isAuthBusy: boolean;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'map', label: 'Explore Map' },
  { id: 'route', label: 'Route & Voice' },
  { id: 'gis', label: 'GIS Dashboard' },
  { id: 'stats', label: 'Trip Stats' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onChangeView,
  user,
  onSignIn,
  onSignOut,
  isAuthBusy,
}) => {
  return (
    <header className="h-14 shrink-0 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-8 z-30">
      {/* Zone 1: Single-line Brand Wordmark */}
      <button
        type="button"
        onClick={() => onChangeView('map')}
        className="text-base lg:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
      >
        GeoExplore Uttarakhand
      </button>

      {/* Zone 2: 4 Clean Single-Line Navigation Links */}
      <nav
        aria-label="Primary sections"
        className="flex items-center gap-4 lg:gap-6 overflow-x-auto no-scrollbar"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeView(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`py-1 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700 ${
                isActive
                  ? 'border-teal-700 text-teal-800'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: 1 Primary Action */}
      <div className="flex items-center shrink-0">
        {user ? (
          <button
            type="button"
            onClick={onSignOut}
            disabled={isAuthBusy}
            title={`Signed in as ${user.displayName || 'Traveler'}. Click to sign out.`}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            <span className="max-w-[120px] truncate">{user.displayName || 'Synced'}</span>
            <LogOut className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onSignIn}
            disabled={isAuthBusy}
            className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            {isAuthBusy ? 'Connecting...' : 'Sign In & Sync'}
          </button>
        )}
      </div>
    </header>
  );
};
