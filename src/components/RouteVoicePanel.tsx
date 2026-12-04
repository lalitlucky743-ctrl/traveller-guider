import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Navigation,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { haversineKm, inferDistrictFromCoords } from '../data/uttarakhandData';
import { cacheRoute } from '../services/offlineCache';
import { speakInstruction, stopSpeaking } from '../services/voiceNav';
import type {
  LatLng,
  RouteData,
  RouteStep,
  TourismPlace,
} from '../types/geo';

interface RouteVoicePanelProps {
  places: TourismPlace[];
  originId: string;
  destinationId: string;
  onChangeOriginId: (id: string) => void;
  onChangeDestinationId: (id: string) => void;
  userLocation: LatLng | null;
  isOnline: boolean;
  forcedOffline: boolean;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
  activeRoute: RouteData | null;
  onRouteComputed: (route: RouteData | null) => void;
  onLogTrip: (route: RouteData) => Promise<void>;
  onSwitchToMap: () => void;
}

interface OsrmManeuver {
  type?: string;
  modifier?: string;
  location?: [number, number];
}

interface OsrmStep {
  name?: string;
  distance: number;
  duration: number;
  maneuver?: OsrmManeuver;
}

interface OsrmResponse {
  code?: string;
  routes?: Array<{
    distance: number;
    duration: number;
    geometry?: {
      coordinates: Array<[number, number]>;
    };
    legs?: Array<{
      steps?: OsrmStep[];
    }>;
  }>;
}

function formatOsrmStepInstruction(step: OsrmStep, originName: string, destName: string): string {
  const mType = step.maneuver?.type || 'continue';
  const modifier = step.maneuver?.modifier ? ` ${step.maneuver.modifier}` : '';
  const road = step.name && step.name.trim().length > 0 ? ` onto ${step.name.trim()}` : '';

  if (mType === 'depart') {
    return `Depart from ${originName}${road}.`;
  }
  if (mType === 'arrive') {
    return `Arrive at ${destName}.`;
  }
  if (mType === 'roundabout' || mType === 'rotary') {
    return `Enter roundabout and continue${road}.`;
  }
  if (mType === 'turn' || mType === 'fork' || mType === 'end of road') {
    return `Turn${modifier}${road}.`;
  }
  return `Continue${modifier}${road || ' along mountain highway'}.`;
}

export const RouteVoicePanel: React.FC<RouteVoicePanelProps> = ({
  places,
  originId,
  destinationId,
  onChangeOriginId,
  onChangeDestinationId,
  userLocation,
  isOnline,
  forcedOffline,
  voiceEnabled,
  onToggleVoice,
  activeRoute,
  onRouteComputed,
  onLogTrip,
  onSwitchToMap,
}) => {
  const [travelMode, setTravelMode] = useState<'DRIVING' | 'WALKING' | 'TWO_WHEELER'>('DRIVING');
  const [computing, setComputing] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [isNavigating, setIsNavigating] = useState(false);
  const [speechRate, setSpeechRate] = useState(1.0);
  const [tripLoggedToast, setTripLoggedToast] = useState(false);

  const lastRouteKeyRef = useRef<string>('');

  const resolveEndpoint = (
    id: string
  ): { name: string; coords: LatLng; district: string; elevation: number } | null => {
    if (id === '__MY_LOCATION__') {
      if (!userLocation) return null;
      return {
        name: 'My Current Position',
        coords: userLocation,
        district: inferDistrictFromCoords(userLocation),
        elevation: 950,
      };
    }
    const found = places.find((p) => p.id === id);
    if (!found) return null;
    return {
      name: found.name,
      coords: found.coordinates,
      district: found.district,
      elevation: found.elevationMeters,
    };
  };

  const computeRoute = async () => {
    const origin = resolveEndpoint(originId);
    const dest = resolveEndpoint(destinationId);
    if (!origin || !dest) {
      setRouteError('Please select valid origin and destination locations.');
      return;
    }
    if (originId === destinationId) {
      setRouteError('Origin and destination must be different locations.');
      return;
    }

    const requestKey = `${originId}__${destinationId}__${travelMode}__${isOnline && !forcedOffline}`;
    if (lastRouteKeyRef.current === requestKey && activeRoute) {
      return;
    }

    setComputing(true);
    setRouteError(null);

    try {
      if (isOnline && !forcedOffline) {
        const coordsPair = `${origin.coords.lng},${origin.coords.lat};${dest.coords.lng},${dest.coords.lat}`;
        const osrmUrl =
          travelMode === 'WALKING'
            ? `https://routing.openstreetmap.de/routed-foot/route/v1/foot/${coordsPair}?overview=full&geometries=geojson&steps=true`
            : `https://router.project-osrm.org/route/v1/driving/${coordsPair}?overview=full&geometries=geojson&steps=true`;

        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 7000);
        const resp = await fetch(osrmUrl, { signal: controller.signal });
        window.clearTimeout(timeoutId);

        if (resp.ok) {
          const data = (await resp.json()) as OsrmResponse;
          const primary = data.routes?.[0];
          if (primary) {
            const pathCoords: LatLng[] = (primary.geometry?.coordinates || []).map(
              ([lng, lat]) => ({ lat, lng })
            );

            const steps: RouteStep[] = [];
            for (const leg of primary.legs || []) {
              for (const st of leg.steps || []) {
                const loc = st.maneuver?.location;
                steps.push({
                  instruction: formatOsrmStepInstruction(st, origin.name, dest.name),
                  distanceMeters: Math.round(st.distance || 0),
                  durationSeconds: Math.round(st.duration || 0),
                  startLocation: loc ? { lat: loc[1], lng: loc[0] } : origin.coords,
                });
              }
            }

            if (steps.length === 0) {
              steps.push({
                instruction: `Depart from ${origin.name} toward ${dest.name}`,
                distanceMeters: Math.round(primary.distance || 1000),
                durationSeconds: Math.round(primary.duration || 600),
                startLocation: origin.coords,
              });
            }

            const rawMinutes = Math.max(1, Math.round((primary.duration || 0) / 60));
            const adjustedMinutes =
              travelMode === 'TWO_WHEELER' ? Math.max(1, Math.round(rawMinutes * 0.9)) : rawMinutes;

            const routeData: RouteData = {
              id: `${originId}_${destinationId}_${travelMode}`,
              originName: origin.name,
              destinationName: dest.name,
              originCoords: origin.coords,
              destinationCoords: dest.coords,
              travelMode,
              distanceKm: Math.round(((primary.distance || 0) / 1000) * 10) / 10,
              durationMinutes: adjustedMinutes,
              elevationGainMeters: Math.max(120, Math.abs(dest.elevation - origin.elevation)),
              trafficStatus: 'moderate',
              path: pathCoords.length >= 2 ? pathCoords : [origin.coords, dest.coords],
              steps,
              districtsCrossed: Array.from(
                new Set([
                  inferDistrictFromCoords(origin.coords),
                  inferDistrictFromCoords(dest.coords),
                ])
              ),
              cachedAt: Date.now(),
              source: 'osrm_osm',
            };

            lastRouteKeyRef.current = requestKey;
            await cacheRoute(routeData);
            onRouteComputed(routeData);
            setActiveStepIdx(0);
            setComputing(false);
            return;
          }
        }
      }
    } catch {
      // Fall through cleanly to offline Himalayan corridor router
    }

    // Offline Corridor Fallback Route Calculation
    const straightKm = haversineKm(origin.coords, dest.coords);
    const mountainFactor = travelMode === 'WALKING' ? 1.45 : 1.38;
    const roadKm = Math.max(1.2, Math.round(straightKm * mountainFactor * 10) / 10);
    const avgSpeedKmh =
      travelMode === 'WALKING' ? 3.5 : travelMode === 'TWO_WHEELER' ? 32 : 36;
    const durationMinutes = Math.max(5, Math.round((roadKm / avgSpeedKmh) * 60));

    const mid1: LatLng = {
      lat: origin.coords.lat + (dest.coords.lat - origin.coords.lat) * 0.33 + 0.015,
      lng: origin.coords.lng + (dest.coords.lng - origin.coords.lng) * 0.33 - 0.012,
    };
    const mid2: LatLng = {
      lat: origin.coords.lat + (dest.coords.lat - origin.coords.lat) * 0.66 - 0.012,
      lng: origin.coords.lng + (dest.coords.lng - origin.coords.lng) * 0.66 + 0.015,
    };

    const offlineSteps: RouteStep[] = [
      {
        instruction: `Head out from ${origin.name} (${origin.district} corridor).`,
        distanceMeters: Math.round(roadKm * 300),
        durationSeconds: Math.round(durationMinutes * 18),
        startLocation: origin.coords,
      },
      {
        instruction: `Continue along the Himalayan ridge corridor for ${(roadKm * 0.45).toFixed(1)} km.`,
        distanceMeters: Math.round(roadKm * 450),
        durationSeconds: Math.round(durationMinutes * 27),
        startLocation: mid1,
      },
      {
        instruction: `Approach ${dest.district} valley junction and arrive at ${dest.name}.`,
        distanceMeters: Math.round(roadKm * 250),
        durationSeconds: Math.round(durationMinutes * 15),
        startLocation: mid2,
      },
    ];

    const fallbackRoute: RouteData = {
      id: `${originId}_${destinationId}_${travelMode}`,
      originName: origin.name,
      destinationName: dest.name,
      originCoords: origin.coords,
      destinationCoords: dest.coords,
      travelMode,
      distanceKm: roadKm,
      durationMinutes,
      elevationGainMeters: Math.max(150, Math.abs(dest.elevation - origin.elevation)),
      trafficStatus: 'clear',
      path: [origin.coords, mid1, mid2, dest.coords],
      steps: offlineSteps,
      districtsCrossed: Array.from(
        new Set([
          inferDistrictFromCoords(origin.coords),
          inferDistrictFromCoords(dest.coords),
        ])
      ),
      cachedAt: Date.now(),
      source: 'offline_corridor',
    };

    lastRouteKeyRef.current = requestKey;
    await cacheRoute(fallbackRoute);
    onRouteComputed(fallbackRoute);
    setActiveStepIdx(0);
    setComputing(false);
  };

  useEffect(() => {
    if (!isNavigating || !activeRoute) return;
    const step = activeRoute.steps[activeStepIdx];
    if (step && voiceEnabled) {
      speakInstruction(step.instruction, { rate: speechRate, muted: !voiceEnabled });
    }
  }, [isNavigating, activeStepIdx, activeRoute, voiceEnabled, speechRate]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const handleToggleNav = () => {
    if (!activeRoute) return;
    if (isNavigating) {
      setIsNavigating(false);
      stopSpeaking();
    } else {
      setIsNavigating(true);
      const step = activeRoute.steps[activeStepIdx];
      if (step && voiceEnabled) {
        speakInstruction(step.instruction, { rate: speechRate });
      }
    }
  };

  const handleSaveLog = async () => {
    if (!activeRoute) return;
    await onLogTrip(activeRoute);
    setTripLoggedToast(true);
    setTimeout(() => setTripLoggedToast(false), 3000);
  };

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Route Visualization & Voice-Guided Navigation
          </h1>
          <p className="text-sm text-slate-600">
            Compute mountain corridors between any two Uttarakhand locations with live turn-by-turn audio guidance.
          </p>
        </div>

        <button
          type="button"
          onClick={onSwitchToMap}
          className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
        >
          View Route on Map
        </button>
      </div>

      {/* Route Planner Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="route-origin" className="block text-xs font-medium text-slate-700 mb-1">
              Origin Location
            </label>
            <select
              id="route-origin"
              value={originId}
              onChange={(e) => onChangeOriginId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900"
            >
              {userLocation && (
                <option value="__MY_LOCATION__">My Current Position (GPS)</option>
              )}
              {places.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.district})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="route-dest" className="block text-xs font-medium text-slate-700 mb-1">
              Destination Location
            </label>
            <select
              id="route-dest"
              value={destinationId}
              onChange={(e) => onChangeDestinationId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900"
            >
              {places.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.district})
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 mb-1">Travel Mode</span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
              {(['DRIVING', 'TWO_WHEELER', 'WALKING'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTravelMode(mode)}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                    travelMode === mode
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {mode === 'TWO_WHEELER' ? 'Bike' : mode === 'DRIVING' ? 'Drive' : 'Trek'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={() => void computeRoute()}
            disabled={computing}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 disabled:opacity-60 transition-colors"
          >
            <Navigation className="w-4 h-4" aria-hidden="true" />
            {computing ? 'Computing Route...' : 'Visualize Route'}
          </button>

          {routeError && (
            <span className="text-xs text-red-700">{routeError}</span>
          )}
        </div>
      </div>

      {/* Active Route & Voice HUD */}
      {activeRoute && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Metrics & Voice HUD */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-teal-800">
                {activeRoute.source === 'osrm_osm' || activeRoute.source === 'google_routes'
                  ? 'OSRM OpenStreetMap Route'
                  : 'Offline Corridor Geometry'}
              </span>
              <button
                type="button"
                onClick={onToggleVoice}
                aria-label={voiceEnabled ? 'Mute voice guidance' : 'Enable voice guidance'}
                className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 border-y border-slate-100 py-3">
              <div>
                <div className="text-xs text-slate-500">Distance</div>
                <div className="text-lg font-bold font-mono-tabular text-slate-900">
                  {activeRoute.distanceKm} km
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Est. Time</div>
                <div className="text-lg font-bold font-mono-tabular text-slate-900">
                  {activeRoute.durationMinutes} min
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Elev. Delta</div>
                <div className="text-lg font-bold font-mono-tabular text-slate-900">
                  +{activeRoute.elevationGainMeters} m
                </div>
              </div>
            </div>

            {/* Active Voice Step Box */}
            <div
              className="bg-slate-900 text-white rounded-xl p-4 space-y-3"
              aria-live="polite"
            >
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>
                  Step {activeStepIdx + 1} of {activeRoute.steps.length}
                </span>
                <label className="flex items-center gap-1.5">
                  <span>Speed</span>
                  <select
                    value={speechRate}
                    onChange={(e) => setSpeechRate(Number(e.target.value))}
                    className="bg-slate-800 text-white rounded px-1.5 py-0.5 text-xs"
                  >
                    <option value={0.85}>0.85x</option>
                    <option value={1.0}>1.0x</option>
                    <option value={1.2}>1.2x</option>
                  </select>
                </label>
              </div>

              <p className="text-sm font-medium leading-relaxed">
                {activeRoute.steps[activeStepIdx]?.instruction}
              </p>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => setActiveStepIdx((i) => Math.max(0, i - 1))}
                  disabled={activeStepIdx === 0}
                  aria-label="Previous turn instruction"
                  className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={handleToggleNav}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-xs font-semibold"
                >
                  {isNavigating ? (
                    <>
                      <Pause className="w-4 h-4" /> Pause Voice Guide
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" /> Start Voice Guide
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setActiveStepIdx((i) => Math.min(activeRoute.steps.length - 1, i + 1))
                  }
                  disabled={activeStepIdx >= activeRoute.steps.length - 1}
                  aria-label="Next turn instruction"
                  className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleSaveLog()}
              className="w-full py-2.5 rounded-lg border border-teal-700 text-teal-800 text-xs font-semibold hover:bg-teal-50 transition-colors flex items-center justify-center gap-1.5"
            >
              {tripLoggedToast ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Journey Logged to Trip Stats
                </>
              ) : (
                'Log Journey to Trip Stats'
              )}
            </button>
          </div>

          {/* Turn-by-Turn Steps List */}
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-slate-900 mb-3">
              Turn-by-Turn Route Maneuvers
            </h2>
            <ol className="divide-y divide-slate-100">
              {activeRoute.steps.map((step, idx) => {
                const isCurrent = idx === activeStepIdx;
                return (
                  <li key={`${idx}-${step.instruction.slice(0, 12)}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveStepIdx(idx);
                        if (voiceEnabled) {
                          speakInstruction(step.instruction, { rate: speechRate });
                        }
                      }}
                      className={`w-full text-left py-3 px-3 rounded-lg flex items-center justify-between gap-4 transition-colors ${
                        isCurrent ? 'bg-teal-50 text-teal-950' : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`w-6 h-6 rounded-full text-xs font-mono-tabular flex items-center justify-center shrink-0 ${
                            isCurrent
                              ? 'bg-teal-700 text-white'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <span className="text-sm">{step.instruction}</span>
                      </div>
                      <span className="font-mono-tabular text-xs text-slate-500 shrink-0">
                        {(step.distanceMeters / 1000).toFixed(1)} km
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
};
