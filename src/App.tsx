import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { AccessibilityModal } from './components/AccessibilityModal';
import { ExplorerDock } from './components/ExplorerDock';
import { GisDashboardView } from './components/GisDashboardView';
import { LeafletMapViewport } from './components/LeafletMapViewport';
import { LocationDetailDrawer } from './components/LocationDetailDrawer';
import { MilestoneShareModal } from './components/MilestoneShareModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OfflinePacksModal } from './components/OfflinePacksModal';
import { OfflineVectorMap } from './components/OfflineVectorMap';
import { RouteVoicePanel } from './components/RouteVoicePanel';
import { TopBar } from './components/TopBar';
import { TravelStatsView } from './components/TravelStatsView';
import { CARTOGRAPHIC_ANCHORS } from './data/uttarakhandData';
import { useGeolocation } from './hooks/useGeolocation';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { useUttarakhandPlaces } from './hooks/useUttarakhandPlaces';
import {
  auth,
  completeCloudTrip,
  createCloudTrip,
  deleteCloudTrip,
  ensureAndSyncUserProfile,
  signInWithGoogle,
  signOutUser,
  subscribeUserProfile,
  subscribeUserTrips,
  testFirestoreConnection,
} from './services/firebase';
import {
  loadLocalPreferences,
  loadLocalTrips,
  saveLocalPreferences,
  saveLocalTrips,
} from './services/offlineCache';
import type {
  AppView,
  DashboardWidgetId,
  DistrictId,
  LayerCategory,
  RouteData,
  SeasonId,
  TourismPlace,
  TrafficCondition,
  TripLog,
  UserPreferences,
} from './types/geo';

export default function App() {
  const isOnline = useOnlineStatus();
  const geo = useGeolocation();

  const [activeView, setActiveView] = useState<AppView>('map');
  const [forcedOffline, setForcedOffline] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const [prefs, setPrefs] = useState<UserPreferences>(() => loadLocalPreferences());
  const [trips, setTrips] = useState<TripLog[]>(() => loadLocalTrips());
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAuthBusy, setIsAuthBusy] = useState(false);
  const [cloudProfileExists, setCloudProfileExists] = useState(false);

  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [originId, setOriginId] = useState<string>(CARTOGRAPHIC_ANCHORS[1].id); // Dehradun
  const [destinationId, setDestinationId] = useState<string>(CARTOGRAPHIC_ANCHORS[11].id); // Nainital
  const [activeRoute, setActiveRoute] = useState<RouteData | null>(null);

  const [offlinePacksOpen, setOfflinePacksOpen] = useState(false);
  const [accessibilityOpen, setAccessibilityOpen] = useState(false);
  const [sharingTrip, setSharingTrip] = useState<TripLog | null>(null);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const syncTimeoutRef = useRef<number | null>(null);
  const applyingRemotePrefsRef = useRef(false);

  const {
    places,
    isLoading: isPlacesLoading,
    nearbyPlaces,
    nearbyLoading,
    searchNearbyFacilities,
    syncAllLayersForDistrict,
  } = useUttarakhandPlaces(isOnline && !forcedOffline, prefs.selectedDistrict);

  // Validate Firestore connection on mount
  useEffect(() => {
    void testFirestoreConnection();
  }, []);

  // Apply Accessibility classes to document root
  useEffect(() => {
    document.documentElement.classList.toggle('high-contrast', prefs.highContrast);
    document.documentElement.classList.toggle('text-scale-large', prefs.textScale === 'large');
  }, [prefs.highContrast, prefs.textScale]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Cloud Firestore real-time subscriptions when authenticated
  useEffect(() => {
    if (!authReady || !user) return;
    const unsubProfile = subscribeUserProfile(
      user.uid,
      (cloudPrefs) => {
        if (cloudPrefs) {
          setCloudProfileExists(true);
          applyingRemotePrefsRef.current = true;
          setPrefs(cloudPrefs);
          void saveLocalPreferences(cloudPrefs);
          setTimeout(() => {
            applyingRemotePrefsRef.current = false;
          }, 50);
        } else {
          setCloudProfileExists(false);
          void ensureAndSyncUserProfile(user, prefs, false).then(() =>
            setCloudProfileExists(true)
          );
        }
      },
      (err) => {
        setBannerMessage(`Cloud sync paused: ${err.message.slice(0, 120)}`);
      }
    );

    const unsubTrips = subscribeUserTrips(
      user.uid,
      (cloudTrips) => {
        setTrips(cloudTrips);
        saveLocalTrips(cloudTrips);
      },
      (err) => {
        setBannerMessage(`Trip sync notice: ${err.message.slice(0, 120)}`);
      }
    );

    return () => {
      unsubProfile();
      unsubTrips();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, user?.uid]);

  // Persist preference updates locally & debounced to Firestore
  const updatePrefs = useCallback(
    (updater: (prev: UserPreferences) => UserPreferences) => {
      setPrefs((prev) => {
        const next = updater(prev);
        void saveLocalPreferences(next);
        if (user && !applyingRemotePrefsRef.current) {
          if (syncTimeoutRef.current) {
            window.clearTimeout(syncTimeoutRef.current);
          }
          syncTimeoutRef.current = window.setTimeout(() => {
            void ensureAndSyncUserProfile(user, next, cloudProfileExists);
          }, 450);
        }
        return next;
      });
    },
    [user, cloudProfileExists]
  );

  // Filter places according to district, layers, season, traffic, and search
  const filteredPlaces = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return places.filter((p) => {
      if (prefs.selectedDistrict !== 'All' && p.district !== prefs.selectedDistrict) {
        return false;
      }
      if (!prefs.activeLayers.includes(p.category)) {
        return false;
      }
      if (prefs.selectedSeason !== 'all' && !p.seasons.includes(prefs.selectedSeason)) {
        return false;
      }
      if (prefs.trafficFilter !== 'all' && p.trafficStatus !== prefs.trafficFilter) {
        return false;
      }
      if (q) {
        const hay = `${p.name} ${p.district} ${p.address} ${p.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [places, prefs, searchQuery]);

  const selectedPlace = useMemo(
    () => places.find((p) => p.id === selectedPlaceId) || null,
    [places, selectedPlaceId]
  );

  const handleSelectPlace = useCallback(
    (place: TourismPlace) => {
      setSelectedPlaceId(place.id);
      void searchNearbyFacilities(place.coordinates, place.id);
    },
    [searchNearbyFacilities]
  );

  const handleSignIn = async () => {
    setIsAuthBusy(true);
    setBannerMessage(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setBannerMessage(
        err instanceof Error ? err.message : 'Unable to complete Google Sign-In.'
      );
    } finally {
      setIsAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setIsAuthBusy(true);
    try {
      await signOutUser();
      setCloudProfileExists(false);
    } finally {
      setIsAuthBusy(false);
    }
  };

  const handleToggleLayer = (layer: LayerCategory) => {
    updatePrefs((prev) => {
      const exists = prev.activeLayers.includes(layer);
      const nextLayers = exists
        ? prev.activeLayers.filter((l) => l !== layer)
        : [...prev.activeLayers, layer];
      return { ...prev, activeLayers: nextLayers };
    });
  };

  const handleToggleBookmark = (placeId: string) => {
    updatePrefs((prev) => {
      const exists = prev.savedPlaceIds.includes(placeId);
      const nextIds = exists
        ? prev.savedPlaceIds.filter((id) => id !== placeId)
        : [placeId, ...prev.savedPlaceIds].slice(0, 50);
      return { ...prev, savedPlaceIds: nextIds };
    });
  };

  const handleLogRouteTrip = async (route: RouteData) => {
    const id = `trip_${Date.now()}`;
    const newTrip: TripLog = {
      id,
      userId: user?.uid || 'local',
      title: `${route.originName} to ${route.destinationName}`,
      originName: route.originName,
      destinationName: route.destinationName,
      distanceKm: route.distanceKm,
      elevationGainMeters: route.elevationGainMeters,
      durationMinutes: route.durationMinutes,
      districtsVisited: route.districtsCrossed,
      status: 'active',
      notes: `Mode: ${route.travelMode} (${route.source === 'osrm_osm' || route.source === 'google_routes' ? 'OSRM OpenStreetMap' : 'Offline Corridor'})`,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };

    if (user) {
      await createCloudTrip(user, prefs, newTrip);
    } else {
      setTrips((prev) => {
        const next = [newTrip, ...prev];
        saveLocalTrips(next);
        return next;
      });
    }
  };

  const handleCreateManualTrip = async (input: {
    title: string;
    originName: string;
    destinationName: string;
    distanceKm: number;
    elevationGainMeters: number;
    districtsVisited: string[];
    notes: string;
  }) => {
    const id = `trip_${Date.now()}`;
    const newTrip: TripLog = {
      id,
      userId: user?.uid || 'local',
      title: input.title,
      originName: input.originName,
      destinationName: input.destinationName,
      distanceKm: input.distanceKm,
      elevationGainMeters: input.elevationGainMeters,
      durationMinutes: Math.round(input.distanceKm * 1.8),
      districtsVisited: input.districtsVisited,
      status: 'active',
      notes: input.notes,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
    if (user) {
      await createCloudTrip(user, prefs, newTrip);
    } else {
      setTrips((prev) => {
        const next = [newTrip, ...prev];
        saveLocalTrips(next);
        return next;
      });
    }
  };

  const handleCompleteTrip = async (tripId: string, notes: string) => {
    if (user) {
      await completeCloudTrip(user.uid, tripId, notes);
    } else {
      setTrips((prev) => {
        const next = prev.map((t) =>
          t.id === tripId ? { ...t, status: 'completed' as const, updatedAtMs: Date.now() } : t
        );
        saveLocalTrips(next);
        return next;
      });
    }
  };

  const handleDeleteTrip = async (tripId: string) => {
    if (user) {
      await deleteCloudTrip(user.uid, tripId);
    } else {
      setTrips((prev) => {
        const next = prev.filter((t) => t.id !== tripId);
        saveLocalTrips(next);
        return next;
      });
    }
  };

  const uniqueVisitedDistrictsCount = useMemo(() => {
    const set = new Set<string>();
    for (const t of trips) {
      for (const d of t.districtsVisited) set.add(d);
    }
    return set.size;
  }, [trips]);

  const useOfflineRenderer = !isOnline || forcedOffline;

  return (
    <div className="h-screen flex flex-col bg-slate-50 text-slate-900 overflow-hidden">

      {bannerMessage && (
        <div className="bg-slate-900 text-white px-4 py-2 text-xs flex items-center justify-between">
          <span>{bannerMessage}</span>
          <button
            type="button"
            onClick={() => setBannerMessage(null)}
            className="underline ml-4"
          >
            Dismiss
          </button>
        </div>
      )}

      <TopBar
        activeView={activeView}
        onChangeView={setActiveView}
        user={user}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
        isAuthBusy={isAuthBusy}
      />

      {/* Main Content Area */}
      <main className="flex-1 min-h-0 flex relative overflow-hidden">
        {activeView === 'map' && (
          <div className="flex-1 flex min-h-0 w-full relative">
            <ExplorerDock
              isOpen={dockOpen}
              onToggleOpen={() => setDockOpen((o) => !o)}
              searchQuery={searchQuery}
              onChangeSearch={setSearchQuery}
              selectedDistrict={prefs.selectedDistrict}
              onSelectDistrict={(d: DistrictId) =>
                updatePrefs((p) => ({ ...p, selectedDistrict: d }))
              }
              activeLayers={prefs.activeLayers}
              onToggleLayer={handleToggleLayer}
              selectedSeason={prefs.selectedSeason}
              onSelectSeason={(s: SeasonId) =>
                updatePrefs((p) => ({ ...p, selectedSeason: s }))
              }
              trafficFilter={prefs.trafficFilter}
              onSelectTrafficFilter={(t: TrafficCondition) =>
                updatePrefs((p) => ({ ...p, trafficFilter: t }))
              }
              showTrafficLayer={prefs.showTrafficLayer}
              onToggleTrafficLayer={() =>
                updatePrefs((p) => ({ ...p, showTrafficLayer: !p.showTrafficLayer }))
              }
              forcedOffline={forcedOffline}
              onToggleForcedOffline={() => setForcedOffline((f) => !f)}
              isOnline={isOnline}
              geoEnabled={geo.enabled}
              geoLocating={geo.isLocating}
              geoError={geo.error}
              onToggleGeo={geo.toggleLocation}
              onOpenOfflinePacks={() => setOfflinePacksOpen(true)}
              onOpenAccessibility={() => setAccessibilityOpen(true)}
              allPlaces={places}
              filteredPlaces={filteredPlaces}
              isPlacesLoading={isPlacesLoading}
              onSelectPlace={handleSelectPlace}
            />

            <div className="flex-1 min-w-0 h-full relative">
              {useOfflineRenderer ? (
                <OfflineVectorMap
                  places={filteredPlaces}
                  selectedDistrict={prefs.selectedDistrict}
                  activeLayers={prefs.activeLayers}
                  selectedPlaceId={selectedPlaceId}
                  showTrafficLayer={prefs.showTrafficLayer}
                  activeRoute={activeRoute}
                  userLocation={geo.position}
                  userAccuracyMeters={geo.accuracyMeters}
                  onSelectPlace={handleSelectPlace}
                  onSelectDistrict={(d) =>
                    updatePrefs((p) => ({ ...p, selectedDistrict: d }))
                  }
                />
              ) : (
                <LeafletMapViewport
                  places={filteredPlaces}
                  selectedDistrict={prefs.selectedDistrict}
                  activeLayers={prefs.activeLayers}
                  selectedPlaceId={selectedPlaceId}
                  showTrafficLayer={prefs.showTrafficLayer}
                  activeRoute={activeRoute}
                  userLocation={geo.position}
                  userAccuracyMeters={geo.accuracyMeters}
                  onSelectPlace={handleSelectPlace}
                  onSelectDistrict={(d) =>
                    updatePrefs((p) => ({ ...p, selectedDistrict: d }))
                  }
                />
              )}
            </div>

            <LocationDetailDrawer
              place={selectedPlace}
              nearbyPlaces={nearbyPlaces}
              nearbyLoading={nearbyLoading}
              isSaved={selectedPlace ? prefs.savedPlaceIds.includes(selectedPlace.id) : false}
              userLocation={geo.position}
              onClose={() => setSelectedPlaceId(null)}
              onToggleSave={handleToggleBookmark}
              onSetOrigin={(p) => {
                setOriginId(p.id);
                setActiveView('route');
              }}
              onSetDestination={(p) => {
                setDestinationId(p.id);
                setActiveView('route');
              }}
              onSelectNearby={handleSelectPlace}
            />
          </div>
        )}

        {activeView === 'route' && (
          <div className="flex-1 overflow-y-auto bg-slate-50">
            <RouteVoicePanel
              places={places}
              originId={originId}
              destinationId={destinationId}
              onChangeOriginId={setOriginId}
              onChangeDestinationId={setDestinationId}
              userLocation={geo.position}
              isOnline={isOnline}
              forcedOffline={forcedOffline}
              voiceEnabled={prefs.voiceEnabled}
              onToggleVoice={() =>
                updatePrefs((p) => ({ ...p, voiceEnabled: !p.voiceEnabled }))
              }
              activeRoute={activeRoute}
              onRouteComputed={setActiveRoute}
              onLogTrip={handleLogRouteTrip}
              onSwitchToMap={() => setActiveView('map')}
            />
          </div>
        )}

        {activeView === 'gis' && (
          <div className="flex-1 overflow-y-auto bg-slate-50">
            <GisDashboardView
              places={places}
              selectedDistrict={prefs.selectedDistrict}
              onExploreDistrict={(d) => {
                updatePrefs((p) => ({ ...p, selectedDistrict: d }));
                setActiveView('map');
              }}
            />
          </div>
        )}

        {activeView === 'stats' && (
          <div className="flex-1 overflow-y-auto bg-slate-50">
            <TravelStatsView
              trips={trips}
              savedPlaceCount={prefs.savedPlaceIds.length}
              cachedPlaceCount={places.length}
              visibleWidgets={prefs.dashboardWidgets}
              onUpdateWidgets={(widgets: DashboardWidgetId[]) =>
                updatePrefs((p) => ({ ...p, dashboardWidgets: widgets }))
              }
              onCreateManualTrip={handleCreateManualTrip}
              onCompleteTrip={handleCompleteTrip}
              onDeleteTrip={handleDeleteTrip}
              onShareTripMilestone={(trip) => setSharingTrip(trip)}
            />
          </div>
        )}
      </main>

      <OfflineIndicator isOnline={isOnline} forcedOffline={forcedOffline} />

      <OfflinePacksModal
        isOpen={offlinePacksOpen}
        isOnline={isOnline}
        onClose={() => setOfflinePacksOpen(false)}
        onDownloadDistrict={(d) => syncAllLayersForDistrict(d)}
      />

      <AccessibilityModal
        isOpen={accessibilityOpen}
        onClose={() => setAccessibilityOpen(false)}
        highContrast={prefs.highContrast}
        onToggleHighContrast={() =>
          updatePrefs((p) => ({ ...p, highContrast: !p.highContrast }))
        }
        textScale={prefs.textScale}
        onChangeTextScale={(scale) =>
          updatePrefs((p) => ({ ...p, textScale: scale }))
        }
        voiceEnabled={prefs.voiceEnabled}
        onToggleVoice={() =>
          updatePrefs((p) => ({ ...p, voiceEnabled: !p.voiceEnabled }))
        }
      />

      <MilestoneShareModal
        trip={sharingTrip}
        travelerName={user?.displayName || 'Uttarakhand Traveler'}
        totalDistrictsCount={uniqueVisitedDistrictsCount}
        onClose={() => setSharingTrip(null)}
      />
    </div>
  );
}
