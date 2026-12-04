import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ALL_LAYERS,
  CARTOGRAPHIC_ANCHORS,
  LAYER_META,
  UTTARAKHAND_DISTRICTS,
  haversineKm,
  inferDistrictFromCoords,
} from '../data/uttarakhandData';
import { UTTARAKHAND_CATALOG } from '../data/uttarakhandPlacesCatalog';
import { cachePlaces, getAllCachedPlaces } from '../services/offlineCache';
import type { DistrictId, LatLng, LayerCategory, TourismPlace } from '../types/geo';

function buildSeededPlaces(): TourismPlace[] {
  const byId: Record<string, TourismPlace> = {};
  for (const anchor of CARTOGRAPHIC_ANCHORS) {
    byId[anchor.id] = anchor;
  }
  for (const item of UTTARAKHAND_CATALOG) {
    byId[item.id] = {
      ...item,
      source: 'uttarakhand_catalog',
    };
  }
  return Object.values(byId);
}

const SEEDED_PLACES = buildSeededPlaces();

interface NominatimResult {
  place_id: number;
  lat: string;
  lon: string;
  display_name: string;
  name?: string;
  class?: string;
  type?: string;
}

function inferCategoryFromOsm(
  osmClass: string | undefined,
  osmType: string | undefined,
  fallback: LayerCategory
): LayerCategory {
  if (osmType === 'hotel' || osmType === 'guest_house' || osmType === 'hostel' || osmType === 'resort') {
    return 'hotels';
  }
  if (osmType === 'place_of_worship' || osmType === 'temple') {
    return 'temples';
  }
  if (osmType === 'viewpoint' || osmType === 'peak') {
    return 'viewpoints';
  }
  if (osmClass === 'water' || osmType === 'water' || osmType === 'waterfall' || osmType === 'lake') {
    return 'lakes';
  }
  if (osmType === 'trailhead' || osmType === 'camp_site' || osmType === 'alpine_hut') {
    return 'trekking';
  }
  return fallback;
}

export function useUttarakhandPlaces(isOnline: boolean, selectedDistrict: DistrictId) {
  const [places, setPlaces] = useState<TourismPlace[]>(SEEDED_PLACES);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nearbyPlaces, setNearbyPlaces] = useState<TourismPlace[]>([]);
  const [nearbyLoading, setNearbyLoading] = useState(false);

  const fetchedKeysRef = useRef<Record<string, boolean>>({});
  const inFlightRef = useRef<Record<string, Promise<void> | undefined>>({});

  // Load cached places from IndexedDB and seed catalog on mount
  useEffect(() => {
    let active = true;
    void getAllCachedPlaces().then(async (cached) => {
      if (!active) return;
      const merged: Record<string, TourismPlace> = {};
      for (const s of SEEDED_PLACES) merged[s.id] = s;
      for (const c of cached) merged[c.id] = c;
      const all = Object.values(merged);
      setPlaces(all);

      if (cached.length < UTTARAKHAND_CATALOG.length) {
        await cachePlaces(SEEDED_PLACES.map((p) => ({ ...p, cachedAt: Date.now() })));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const mergeAndCachePlaces = useCallback(async (newItems: TourismPlace[]) => {
    if (!newItems.length) return;
    await cachePlaces(newItems);
    setPlaces((prev) => {
      const byId: Record<string, TourismPlace> = {};
      for (const p of prev) byId[p.id] = p;
      for (const n of newItems) byId[n.id] = n;
      return Object.values(byId);
    });
  }, []);

  const fetchCategoryPlaces = useCallback(
    async (category: LayerCategory, district: DistrictId) => {
      if (!isOnline) return;
      const key = `${district}::${category}`;
      if (fetchedKeysRef.current[key]) return;
      const pending = inFlightRef.current[key];
      if (pending) {
        await pending;
        return;
      }

      const task = (async () => {
        setIsLoading(true);
        setError(null);
        try {
          const meta = LAYER_META[category];
          const districtLabel = district === 'All' ? 'Uttarakhand' : `${district} Uttarakhand`;
          const queryTerm =
            category === 'lakes'
              ? `lake waterfall in ${districtLabel} India`
              : category === 'temples'
                ? `temple in ${districtLabel} India`
                : category === 'hotels'
                  ? `hotel resort in ${districtLabel} India`
                  : category === 'viewpoints'
                    ? `viewpoint peak in ${districtLabel} India`
                    : category === 'trekking'
                      ? `trekking trail in ${districtLabel} India`
                      : `tourist attraction in ${districtLabel} India`;

          const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
            queryTerm
          )}&limit=8&countrycodes=in&viewbox=77.4,31.6,81.2,28.5&bounded=1`;

          const controller = new AbortController();
          const timeoutId = window.setTimeout(() => controller.abort(), 5000);
          const resp = await fetch(url, {
            signal: controller.signal,
            headers: {
              Accept: 'application/json',
            },
          });
          window.clearTimeout(timeoutId);

          if (resp.ok) {
            const raw = (await resp.json()) as NominatimResult[];
            const mapped: TourismPlace[] = [];
            for (const item of raw) {
              const lat = Number(item.lat);
              const lng = Number(item.lon);
              if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
              if (lat < 28.5 || lat > 31.7 || lng < 77.3 || lng > 81.2) continue;

              const inferredDistrict =
                district === 'All' ? inferDistrictFromCoords({ lat, lng }) : district;
              const districtMeta = UTTARAKHAND_DISTRICTS.find((d) => d.id === inferredDistrict);
              const resolvedCat = inferCategoryFromOsm(item.class, item.type, category);
              const resolvedMeta = LAYER_META[resolvedCat];
              const cleanName =
                item.name?.trim() || item.display_name.split(',')[0]?.trim() || `${inferredDistrict} ${resolvedMeta.singular}`;

              // Avoid duplicating a place with identical name or within 300m of an existing catalog entry
              const tooClose = SEEDED_PLACES.some(
                (existing) =>
                  existing.name.toLowerCase() === cleanName.toLowerCase() ||
                  haversineKm(existing.coordinates, { lat, lng }) < 0.35
              );
              if (tooClose) continue;

              mapped.push({
                id: `osm-${item.place_id}`,
                placeId: String(item.place_id),
                name: cleanName,
                district: inferredDistrict,
                category: resolvedCat,
                coordinates: { lat, lng },
                elevationMeters:
                  inferredDistrict === 'Haridwar' || inferredDistrict === 'Udham Singh Nagar'
                    ? 310
                    : 1750,
                address: item.display_name,
                description: `${resolvedMeta.singular} mapped via OpenStreetMap in ${inferredDistrict} District (${districtMeta?.division || 'Uttarakhand'}). ${districtMeta?.advisoryNote || ''}`,
                seasons: districtMeta?.bestSeasons || ['spring', 'autumn'],
                trafficStatus: districtMeta?.trafficCorridorStatus || 'clear',
                imageUrl: resolvedMeta.fallbackImage,
                details: {
                  highlight: `${resolvedMeta.singular} · ${inferredDistrict} District`,
                  trekDifficulty: resolvedCat === 'trekking' ? 'Moderate' : undefined,
                  trekDistanceKm: resolvedCat === 'trekking' ? 10 : undefined,
                },
                source: 'osm_nominatim',
                cachedAt: Date.now(),
              });
            }
            fetchedKeysRef.current[key] = true;
            await mergeAndCachePlaces(mapped);
          } else {
            fetchedKeysRef.current[key] = true;
          }
          void meta;
        } catch {
          fetchedKeysRef.current[key] = true;
        } finally {
          setIsLoading(false);
          delete inFlightRef.current[key];
        }
      })();

      inFlightRef.current[key] = task;
      await task;
    },
    [isOnline, mergeAndCachePlaces]
  );

  // District sync for offline packs modal
  const syncAllLayersForDistrict = useCallback(
    async (district: DistrictId) => {
      const districtCatalog = SEEDED_PLACES.filter(
        (p) => district === 'All' || p.district === district
      ).map((p) => ({ ...p, cachedAt: Date.now() }));
      await mergeAndCachePlaces(districtCatalog);

      if (isOnline && district !== 'All') {
        for (const layer of ALL_LAYERS.slice(0, 3)) {
          delete fetchedKeysRef.current[`${district}::${layer}`];
          await fetchCategoryPlaces(layer, district);
        }
      }

      const cachedAfter = await getAllCachedPlaces();
      if (district === 'All') return cachedAfter.length;
      return cachedAfter.filter((p) => p.district === district).length || districtCatalog.length;
    },
    [isOnline, fetchCategoryPlaces, mergeAndCachePlaces]
  );

  // Automatically fetch extra OSM POIs when selecting a sparse district online
  useEffect(() => {
    if (!isOnline || selectedDistrict === 'All') return;
    const existingCount = places.filter((p) => p.district === selectedDistrict).length;
    if (existingCount < 4) {
      void fetchCategoryPlaces('attractions', selectedDistrict);
    }
  }, [isOnline, selectedDistrict, places, fetchCategoryPlaces]);

  const searchNearbyFacilities = useCallback(
    async (center: LatLng, excludeId?: string) => {
      setNearbyLoading(true);
      const sorted = places
        .filter((p) => p.id !== excludeId)
        .map((p) => ({
          place: p,
          dist: haversineKm(center, p.coordinates),
        }))
        .sort((a, b) => a.dist - b.dist)
        .slice(0, 6)
        .map((x) => x.place);
      setNearbyPlaces(sorted);
      setNearbyLoading(false);
    },
    [places]
  );

  return {
    places,
    isLoading,
    error,
    nearbyPlaces,
    nearbyLoading,
    searchNearbyFacilities,
    syncAllLayersForDistrict,
    fetchCategoryPlaces,
  };
}
