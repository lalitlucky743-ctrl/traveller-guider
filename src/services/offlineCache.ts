import type {
  DistrictId,
  OfflinePackMeta,
  RouteData,
  TourismPlace,
  TripLog,
  UserPreferences,
} from '../types/geo';
import { DEFAULT_DASHBOARD_WIDGETS, ALL_LAYERS } from '../data/uttarakhandData';

const DB_NAME = 'geoexplore_uttarakhand_db';
const DB_VERSION = 1;

const STORES = {
  places: 'places',
  routes: 'routes',
  packs: 'packs',
  kv: 'kv',
} as const;

export const DEFAULT_PREFERENCES: UserPreferences = {
  selectedDistrict: 'All',
  activeLayers: [...ALL_LAYERS],
  selectedSeason: 'all',
  trafficFilter: 'all',
  showTrafficLayer: false,
  highContrast: false,
  textScale: 'normal',
  voiceEnabled: true,
  savedPlaceIds: [],
  dashboardWidgets: [...DEFAULT_DASHBOARD_WIDGETS],
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB not available'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORES.places)) {
        const placeStore = db.createObjectStore(STORES.places, { keyPath: 'id' });
        placeStore.createIndex('district', 'district', { unique: false });
        placeStore.createIndex('category', 'category', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.routes)) {
        db.createObjectStore(STORES.routes, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.packs)) {
        db.createObjectStore(STORES.packs, { keyPath: 'districtId' });
      }
      if (!db.objectStoreNames.contains(STORES.kv)) {
        db.createObjectStore(STORES.kv, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function cachePlaces(places: TourismPlace[]): Promise<void> {
  if (!places.length) return;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORES.places, 'readwrite');
      const store = tx.objectStore(STORES.places);
      for (const p of places) {
        store.put(p);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Graceful degradation if IndexedDB is blocked
  }
}

export async function getAllCachedPlaces(): Promise<TourismPlace[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.places, 'readonly');
      const req = tx.objectStore(STORES.places).getAll();
      req.onsuccess = () => resolve((req.result as TourismPlace[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function cacheRoute(route: RouteData): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORES.routes, 'readwrite');
      tx.objectStore(STORES.routes).put(route);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore cache failure
  }
}

export async function getAllCachedRoutes(): Promise<RouteData[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.routes, 'readonly');
      const req = tx.objectStore(STORES.routes).getAll();
      req.onsuccess = () => resolve((req.result as RouteData[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveOfflinePackMeta(meta: OfflinePackMeta): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORES.packs, 'readwrite');
      tx.objectStore(STORES.packs).put(meta);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore
  }
}

export async function getAllOfflinePacks(): Promise<OfflinePackMeta[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.packs, 'readonly');
      const req = tx.objectStore(STORES.packs).getAll();
      req.onsuccess = () => resolve((req.result as OfflinePackMeta[]) || []);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function deleteOfflinePackMeta(districtId: Exclude<DistrictId, 'All'>): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORES.packs, 'readwrite');
      tx.objectStore(STORES.packs).delete(districtId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore
  }
}

export async function saveLocalPreferences(prefs: UserPreferences): Promise<void> {
  try {
    localStorage.setItem('geoexplore_prefs', JSON.stringify(prefs));
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORES.kv, 'readwrite');
      tx.objectStore(STORES.kv).put({ key: 'prefs', value: prefs });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Ignore
  }
}

export function loadLocalPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem('geoexplore_prefs');
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
      activeLayers: Array.isArray(parsed.activeLayers)
        ? parsed.activeLayers
        : DEFAULT_PREFERENCES.activeLayers,
      savedPlaceIds: Array.isArray(parsed.savedPlaceIds)
        ? parsed.savedPlaceIds
        : DEFAULT_PREFERENCES.savedPlaceIds,
      dashboardWidgets: Array.isArray(parsed.dashboardWidgets) && parsed.dashboardWidgets.length > 0
        ? parsed.dashboardWidgets
        : DEFAULT_PREFERENCES.dashboardWidgets,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function saveLocalTrips(trips: TripLog[]): void {
  try {
    localStorage.setItem('geoexplore_trips', JSON.stringify(trips));
  } catch {
    // Ignore
  }
}

export function loadLocalTrips(): TripLog[] {
  try {
    const raw = localStorage.getItem('geoexplore_trips');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TripLog[]) : [];
  } catch {
    return [];
  }
}
