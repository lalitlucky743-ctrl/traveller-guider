import React from 'react';
import {
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  MapPin,
  Navigation,
  Star,
  X,
} from 'lucide-react';
import { LAYER_META, haversineKm } from '../data/uttarakhandData';
import type { LatLng, TourismPlace } from '../types/geo';

interface LocationDetailDrawerProps {
  place: TourismPlace | null;
  nearbyPlaces: TourismPlace[];
  nearbyLoading: boolean;
  isSaved: boolean;
  userLocation: LatLng | null;
  onClose: () => void;
  onToggleSave: (placeId: string) => void;
  onSetOrigin: (place: TourismPlace) => void;
  onSetDestination: (place: TourismPlace) => void;
  onSelectNearby: (place: TourismPlace) => void;
}

export const LocationDetailDrawer: React.FC<LocationDetailDrawerProps> = ({
  place,
  nearbyPlaces,
  nearbyLoading,
  isSaved,
  userLocation,
  onClose,
  onToggleSave,
  onSetOrigin,
  onSetDestination,
  onSelectNearby,
}) => {
  if (!place) return null;

  const meta = LAYER_META[place.category];
  const distanceFromUser = userLocation
    ? haversineKm(userLocation, place.coordinates)
    : null;

  const trafficLabel =
    place.trafficStatus === 'heavy'
      ? 'Heavy Traffic Corridor'
      : place.trafficStatus === 'moderate'
        ? 'Moderate Mountain Traffic'
        : 'Clear Corridor';

  return (
    <aside
      aria-label={`Details for ${place.name}`}
      className="w-full sm:w-96 shrink-0 bg-white border-l border-slate-200 h-full overflow-y-auto z-20 flex flex-col"
    >
      {/* Hero Image with zero-broken-image fallback */}
      <div className="relative h-48 w-full bg-slate-100 shrink-0 overflow-hidden">
        <img
          src={place.imageUrl || meta.fallbackImage}
          alt={`${place.name} in ${place.district}, Uttarakhand`}
          referrerPolicy="no-referrer"
          onError={(e) => {
            const img = e.currentTarget;
            const fallbackAbs = new URL(meta.fallbackImage, window.location.href).href;
            if (img.src !== fallbackAbs) {
              img.src = fallbackAbs;
            }
          }}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close location details"
          className="absolute top-3 right-3 w-8 h-8 rounded-lg bg-white/95 text-slate-900 flex items-center justify-center shadow-sm hover:bg-white focus-visible:outline-2 focus-visible:outline-teal-700"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="absolute bottom-3 left-4 right-4 text-white">
          <div className="text-xs font-medium text-teal-200">
            {meta.singular} · {place.district} District
          </div>
          <h2 className="text-lg font-bold leading-snug text-balance">
            {place.name}
          </h2>
        </div>
      </div>

      {/* Body */}
      <div className="p-5 space-y-5 flex-1">
        {/* Clean unboxed metadata row */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
          <span className="font-mono-tabular font-medium text-slate-800">
            {place.elevationMeters} m elev.
          </span>
          <span aria-hidden="true">·</span>
          <span>{trafficLabel}</span>
          {typeof place.rating === 'number' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-mono-tabular font-medium text-slate-800">
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" aria-hidden="true" />
                {place.rating.toFixed(1)}
                {place.userRatingCount ? ` (${place.userRatingCount})` : ''}
              </span>
            </>
          )}
          {distanceFromUser !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular text-blue-700 font-medium">
                {distanceFromUser.toFixed(1)} km away
              </span>
            </>
          )}
        </div>

        <p className="text-sm text-slate-700 leading-relaxed">{place.description}</p>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onSetOrigin(place)}
            className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors"
          >
            <MapPin className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
            Set as Origin
          </button>
          <button
            type="button"
            onClick={() => onSetDestination(place)}
            className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-teal-700 text-xs font-medium text-white hover:bg-teal-800 transition-colors"
          >
            <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
            Route Here
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleSave(place.id)}
            className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
              isSaved
                ? 'bg-teal-50 border-teal-300 text-teal-900'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {isSaved ? (
              <BookmarkCheck className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
            ) : (
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            {isSaved ? 'Saved to Cloud & Offline' : 'Save Bookmark'}
          </button>

          <a
            href={
              place.googleMapsURI ||
              `https://www.openstreetmap.org/?mlat=${place.coordinates.lat}&mlon=${place.coordinates.lng}#map=14/${place.coordinates.lat}/${place.coordinates.lng}`
            }
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            OSM <ExternalLink className="w-3 h-3" aria-hidden="true" />
          </a>
        </div>

        {/* Specific Details */}
        <div className="border-t border-slate-200 pt-4 space-y-2.5 text-xs">
          <h3 className="font-semibold text-slate-900">GIS & Site Specifications</h3>
          <dl className="grid grid-cols-2 gap-y-2 gap-x-3">
            <dt className="text-slate-500">Coordinates</dt>
            <dd className="font-mono-tabular text-slate-800 text-right">
              {place.coordinates.lat.toFixed(4)}° N, {place.coordinates.lng.toFixed(4)}° E
            </dd>
            <dt className="text-slate-500">Address</dt>
            <dd className="text-slate-800 text-right">{place.address}</dd>
            <dt className="text-slate-500">Best Seasons</dt>
            <dd className="text-slate-800 text-right capitalize">
              {place.seasons.join(', ')}
            </dd>
            {place.details.trekDifficulty && (
              <>
                <dt className="text-slate-500">Trek Grade</dt>
                <dd className="text-slate-800 text-right">
                  {place.details.trekDifficulty} · {place.details.trekDistanceKm} km
                </dd>
              </>
            )}
          </dl>

          {place.openingHours && place.openingHours.length > 0 && (
            <div className="pt-2">
              <div className="font-medium text-slate-700 mb-1">Opening Hours</div>
              <ul className="space-y-0.5 text-slate-600">
                {place.openingHours.slice(0, 3).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Nearby Places & Facilities */}
        <div className="border-t border-slate-200 pt-4 space-y-2.5">
          <h3 className="text-xs font-semibold text-slate-900">
            Nearby Attractions & Facilities
          </h3>
          {nearbyLoading ? (
            <div className="space-y-2">
              <div className="h-10 rounded-lg bg-slate-100 animate-pulse" />
              <div className="h-10 rounded-lg bg-slate-100 animate-pulse" />
            </div>
          ) : nearbyPlaces.length === 0 ? (
            <p className="text-xs text-slate-500">
              No cached nearby locations yet. Sync places online to populate nearby facilities.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {nearbyPlaces.map((np) => {
                const dist = haversineKm(place.coordinates, np.coordinates);
                return (
                  <li key={np.id}>
                    <button
                      type="button"
                      onClick={() => onSelectNearby(np)}
                      className="w-full py-2.5 text-left flex items-center justify-between gap-2 hover:bg-slate-50 px-2 -mx-2 rounded-lg transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-900 truncate">
                          {np.name}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {LAYER_META[np.category].singular} · {np.district}
                        </div>
                      </div>
                      <span className="font-mono-tabular text-xs text-teal-800 font-medium shrink-0">
                        {dist.toFixed(1)} km
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </aside>
  );
};
