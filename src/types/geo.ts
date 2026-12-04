export type DistrictId =
  | 'All'
  | 'Almora'
  | 'Bageshwar'
  | 'Chamoli'
  | 'Champawat'
  | 'Dehradun'
  | 'Haridwar'
  | 'Nainital'
  | 'Pauri Garhwal'
  | 'Pithoragarh'
  | 'Rudraprayag'
  | 'Tehri Garhwal'
  | 'Udham Singh Nagar'
  | 'Uttarkashi';

export type LayerCategory =
  | 'attractions'
  | 'lakes'
  | 'temples'
  | 'trekking'
  | 'hotels'
  | 'viewpoints';

export type SeasonId = 'all' | 'spring' | 'monsoon' | 'autumn' | 'winter';

export type TrafficCondition = 'all' | 'clear' | 'moderate' | 'heavy';

export type AppView = 'map' | 'route' | 'gis' | 'stats';

export type DashboardWidgetId =
  | 'distance_covered'
  | 'elevation_gained'
  | 'districts_visited'
  | 'completed_trips'
  | 'saved_places'
  | 'offline_readiness';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface UttarakhandDistrict {
  id: Exclude<DistrictId, 'All'>;
  name: string;
  division: 'Garhwal' | 'Kumaon';
  headquarters: string;
  elevationRange: string;
  center: LatLng;
  defaultZoom: number;
  polygon: LatLng[];
  bestSeasons: Exclude<SeasonId, 'all'>[];
  trafficCorridorStatus: Exclude<TrafficCondition, 'all'>;
  advisoryNote: string;
}

export interface TourismPlace {
  id: string;
  placeId?: string;
  name: string;
  district: Exclude<DistrictId, 'All'>;
  category: LayerCategory;
  coordinates: LatLng;
  elevationMeters: number;
  address: string;
  description: string;
  rating?: number;
  userRatingCount?: number;
  openNow?: boolean;
  openingHours?: string[];
  seasons: Exclude<SeasonId, 'all'>[];
  trafficStatus: Exclude<TrafficCondition, 'all'>;
  imageUrl: string;
  googleMapsURI?: string;
  details: {
    highlight: string;
    trekDistanceKm?: number;
    trekDifficulty?: 'Easy' | 'Moderate' | 'Challenging';
    facilities?: string[];
  };
  source: 'uttarakhand_catalog' | 'osm_nominatim' | 'cartographic_anchor' | 'google_places';
  cachedAt: number;
}

export interface RouteStep {
  instruction: string;
  distanceMeters: number;
  durationSeconds: number;
  startLocation: LatLng;
}

export interface RouteData {
  id: string;
  originName: string;
  destinationName: string;
  originCoords: LatLng;
  destinationCoords: LatLng;
  travelMode: 'DRIVING' | 'WALKING' | 'TWO_WHEELER';
  distanceKm: number;
  durationMinutes: number;
  elevationGainMeters: number;
  trafficStatus: Exclude<TrafficCondition, 'all'>;
  path: LatLng[];
  steps: RouteStep[];
  districtsCrossed: Exclude<DistrictId, 'All'>[];
  cachedAt: number;
  source: 'osrm_osm' | 'offline_corridor' | 'google_routes';
}

export interface TripLog {
  id: string;
  userId: string;
  title: string;
  originName: string;
  destinationName: string;
  distanceKm: number;
  elevationGainMeters: number;
  durationMinutes: number;
  districtsVisited: string[];
  status: 'active' | 'completed';
  notes: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface UserPreferences {
  selectedDistrict: DistrictId;
  activeLayers: LayerCategory[];
  selectedSeason: SeasonId;
  trafficFilter: TrafficCondition;
  showTrafficLayer: boolean;
  highContrast: boolean;
  textScale: 'normal' | 'large';
  voiceEnabled: boolean;
  savedPlaceIds: string[];
  dashboardWidgets: DashboardWidgetId[];
}

export interface OfflinePackMeta {
  districtId: Exclude<DistrictId, 'All'>;
  downloadedAt: number;
  placeCount: number;
}
