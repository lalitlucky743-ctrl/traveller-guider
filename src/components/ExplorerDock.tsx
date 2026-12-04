import React from 'react';
import {
  Accessibility,
  Compass,
  HardDriveDownload,
  Layers,
  LocateFixed,
  Search,
  SlidersHorizontal,
  TrafficCone,
  WifiOff,
  X,
} from 'lucide-react';
import {
  ALL_LAYERS,
  LAYER_META,
  SEASONAL_ADVISORIES,
  UTTARAKHAND_DISTRICTS,
} from '../data/uttarakhandData';
import type {
  DistrictId,
  LayerCategory,
  SeasonId,
  TourismPlace,
  TrafficCondition,
} from '../types/geo';
import { PWAInstallButton } from './PWAInstallButton';

interface ExplorerDockProps {
  isOpen: boolean;
  onToggleOpen: () => void;
  searchQuery: string;
  onChangeSearch: (q: string) => void;
  selectedDistrict: DistrictId;
  onSelectDistrict: (d: DistrictId) => void;
  activeLayers: LayerCategory[];
  onToggleLayer: (layer: LayerCategory) => void;
  selectedSeason: SeasonId;
  onSelectSeason: (s: SeasonId) => void;
  trafficFilter: TrafficCondition;
  onSelectTrafficFilter: (t: TrafficCondition) => void;
  showTrafficLayer: boolean;
  onToggleTrafficLayer: () => void;
  forcedOffline: boolean;
  onToggleForcedOffline: () => void;
  isOnline: boolean;
  geoEnabled: boolean;
  geoLocating: boolean;
  geoError: string | null;
  onToggleGeo: () => void;
  onOpenOfflinePacks: () => void;
  onOpenAccessibility: () => void;
  allPlaces: TourismPlace[];
  filteredPlaces: TourismPlace[];
  isPlacesLoading: boolean;
  onSelectPlace: (place: TourismPlace) => void;
}

export const ExplorerDock: React.FC<ExplorerDockProps> = ({
  isOpen,
  onToggleOpen,
  searchQuery,
  onChangeSearch,
  selectedDistrict,
  onSelectDistrict,
  activeLayers,
  onToggleLayer,
  selectedSeason,
  onSelectSeason,
  trafficFilter,
  onSelectTrafficFilter,
  showTrafficLayer,
  onToggleTrafficLayer,
  forcedOffline,
  onToggleForcedOffline,
  isOnline,
  geoEnabled,
  geoLocating,
  geoError,
  onToggleGeo,
  onOpenOfflinePacks,
  onOpenAccessibility,
  allPlaces,
  filteredPlaces,
  isPlacesLoading,
  onSelectPlace,
}) => {
  const seasonMeta = SEASONAL_ADVISORIES[selectedSeason];

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={onToggleOpen}
        aria-label="Open explorer filters panel"
        className="absolute top-4 left-4 z-20 inline-flex items-center gap-2 rounded-lg bg-white border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-sm hover:bg-slate-50 transition-colors focus-visible:outline-2 focus-visible:outline-teal-700"
      >
        <SlidersHorizontal className="w-4 h-4 text-teal-700" aria-hidden="true" />
        Filters & Layers ({filteredPlaces.length})
      </button>
    );
  }

  return (
    <aside
      aria-label="Map filters, layers, and sensors"
      className="w-full sm:w-80 lg:w-[340px] shrink-0 bg-white border-r border-slate-200 flex flex-col h-full overflow-y-auto z-20"
    >
      <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Uttarakhand Explorer</h2>
          <p className="text-xs text-slate-500 font-mono-tabular">
            {filteredPlaces.length} visible · {allPlaces.length} cached
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleOpen}
          aria-label="Collapse explorer panel"
          className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 sm:hidden"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Search */}
      <div className="p-4 border-b border-slate-200 space-y-3">
        <div className="relative">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onChangeSearch(e.target.value)}
            placeholder="Search places, peaks, temples..."
            aria-label="Search Uttarakhand places"
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-700 focus:bg-white"
          />
        </div>

        {/* District Filter (All 13 Districts) */}
        <div>
          <label
            htmlFor="district-select"
            className="block text-xs font-medium text-slate-700 mb-1"
          >
            District Filter (13 Districts)
          </label>
          <select
            id="district-select"
            value={selectedDistrict}
            onChange={(e) => onSelectDistrict(e.target.value as DistrictId)}
            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-teal-700"
          >
            <option value="All">All 13 Uttarakhand Districts</option>
            {UTTARAKHAND_DISTRICTS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.division})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Quick Sensors & Offline Controls */}
      <div className="p-4 border-b border-slate-200 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onToggleGeo}
            aria-pressed={geoEnabled}
            className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
              geoEnabled
                ? 'bg-blue-50 border-blue-300 text-blue-800'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <LocateFixed className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {geoLocating ? 'Locating...' : geoEnabled ? 'Location On' : 'My Location'}
          </button>

          <button
            type="button"
            onClick={onToggleForcedOffline}
            aria-pressed={forcedOffline || !isOnline}
            className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
              forcedOffline || !isOnline
                ? 'bg-amber-50 border-amber-300 text-amber-900'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {forcedOffline || !isOnline ? 'Offline Map' : 'Go Offline'}
          </button>
        </div>

        {geoError && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-2.5 py-1.5">
            {geoError}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onOpenOfflinePacks}
            className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <HardDriveDownload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            Offline Packs
          </button>

          <button
            type="button"
            onClick={onOpenAccessibility}
            className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <Accessibility className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            Accessibility
          </button>
        </div>

        <PWAInstallButton />
      </div>

      {/* Map Layers */}
      <div className="p-4 border-b border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
            Map Layers
          </span>
          {isPlacesLoading && (
            <span className="text-xs text-teal-700">Syncing live data...</span>
          )}
        </div>

        <div className="space-y-1.5">
          {ALL_LAYERS.map((layer) => {
            const meta = LAYER_META[layer];
            const active = activeLayers.includes(layer);
            const count = allPlaces.filter(
              (p) =>
                p.category === layer &&
                (selectedDistrict === 'All' || p.district === selectedDistrict)
            ).length;

            return (
              <button
                key={layer}
                type="button"
                onClick={() => onToggleLayer(layer)}
                aria-pressed={active}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                  active
                    ? 'bg-slate-50 border-slate-300 text-slate-900'
                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{
                      backgroundColor: active ? meta.color : '#CBD5E1',
                    }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{meta.label}</span>
                </span>
                <span className="font-mono-tabular text-slate-500 shrink-0">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Real-Time Traffic Filter */}
      <div className="p-4 border-b border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
            <TrafficCone className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
            Real-Time Traffic
          </span>
          <button
            type="button"
            onClick={onToggleTrafficLayer}
            aria-pressed={showTrafficLayer}
            className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
              showTrafficLayer
                ? 'bg-teal-700 border-teal-700 text-white'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {showTrafficLayer ? 'Overlay On' : 'Show Overlay'}
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg">
          {(['all', 'clear', 'moderate', 'heavy'] as TrafficCondition[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => onSelectTrafficFilter(t)}
              className={`py-1.5 text-xs font-medium rounded-md capitalize transition-colors ${
                trafficFilter === t
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Seasonal Recommendations Filter */}
      <div className="p-4 border-b border-slate-200 space-y-2.5">
        <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
          <Compass className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
          Seasonal Recommendations
        </span>

        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
          {(['all', 'spring', 'monsoon', 'autumn', 'winter'] as SeasonId[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onSelectSeason(s)}
              className={`py-1.5 px-1 text-xs font-medium rounded-md capitalize transition-colors truncate ${
                selectedSeason === s
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {s === 'all' ? 'All' : s}
            </button>
          ))}
        </div>

        <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1">
          <div className="font-semibold text-slate-800">
            {seasonMeta.label} · {seasonMeta.months}
          </div>
          <p>{seasonMeta.summary}</p>
          <p className="text-slate-500 pt-1">{seasonMeta.safetyTip}</p>
        </div>
      </div>

      {/* Filtered Place Results Preview */}
      <div className="p-4 space-y-2">
        <h3 className="text-xs font-semibold text-slate-800">
          Matching Locations ({filteredPlaces.length})
        </h3>
        {filteredPlaces.length === 0 ? (
          <p className="text-xs text-slate-500 py-2">
            No locations match your active filters. Try clearing the season or traffic filter.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filteredPlaces.slice(0, 18).map((place) => (
              <li key={place.id}>
                <button
                  type="button"
                  onClick={() => onSelectPlace(place)}
                  className="w-full text-left py-2.5 px-2 -mx-2 rounded-lg hover:bg-slate-50 transition-colors flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {place.name}
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {place.district} · {LAYER_META[place.category].singular}
                    </div>
                  </div>
                  <span className="font-mono-tabular text-[11px] text-slate-500 shrink-0">
                    {place.elevationMeters} m
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
};
