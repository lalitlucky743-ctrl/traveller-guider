import type {
  DashboardWidgetId,
  DistrictId,
  LatLng,
  LayerCategory,
  SeasonId,
  TourismPlace,
  UttarakhandDistrict,
} from '../types/geo';

export const LAYER_META: Record<
  LayerCategory,
  {
    label: string;
    singular: string;
    color: string;
    bgSoft: string;
    border: string;
    fallbackImage: string;
    googleSearchQuery: string;
    googleTypes: string[];
  }
> = {
  attractions: {
    label: 'Tourist Attractions',
    singular: 'Attraction',
    color: '#0F766E',
    bgSoft: 'bg-teal-50 text-teal-800',
    border: 'border-teal-200',
    fallbackImage: './src/assets/images/uttarakhand_attractions_1796395199019.jpg',
    googleSearchQuery: 'famous tourist attractions in Uttarakhand India',
    googleTypes: ['tourist_attraction', 'national_park'],
  },
  lakes: {
    label: 'Lakes & Rivers',
    singular: 'Lake',
    color: '#0369A1',
    bgSoft: 'bg-sky-50 text-sky-800',
    border: 'border-sky-200',
    fallbackImage: './src/assets/images/uttarakhand_lakes_1796395199261.jpg',
    googleSearchQuery: 'famous lakes in Nainital Bhimtal Tehri Uttarakhand India',
    googleTypes: ['natural_feature', 'park'],
  },
  temples: {
    label: 'Temples & Heritage',
    singular: 'Temple',
    color: '#B45309',
    bgSoft: 'bg-amber-50 text-amber-800',
    border: 'border-amber-200',
    fallbackImage: './src/assets/images/uttarakhand_temples_1796395199101.jpg',
    googleSearchQuery: 'famous Himalayan temples Kedarnath Badrinath Haridwar Jageshwar Uttarakhand',
    googleTypes: ['hindu_temple', 'place_of_worship'],
  },
  trekking: {
    label: 'Trekking Routes',
    singular: 'Trekking Route',
    color: '#15803D',
    bgSoft: 'bg-emerald-50 text-emerald-800',
    border: 'border-emerald-200',
    fallbackImage: './src/assets/images/uttarakhand_trekking_1796395199502.jpg',
    googleSearchQuery: 'trekking trailhead Valley of Flowers Kedarkantha Tungnath Uttarakhand',
    googleTypes: ['hiking_area', 'campground'],
  },
  hotels: {
    label: 'Hotels & Stays',
    singular: 'Hotel',
    color: '#4338CA',
    bgSoft: 'bg-indigo-50 text-indigo-800',
    border: 'border-indigo-200',
    fallbackImage: './src/assets/images/uttarakhand_hotels_1796395200400.jpg',
    googleSearchQuery: 'resorts heritage hotels in Mussoorie Nainital Rishikesh Uttarakhand',
    googleTypes: ['lodging', 'hotel'],
  },
  viewpoints: {
    label: 'Viewpoints',
    singular: 'Viewpoint',
    color: '#BE123C',
    bgSoft: 'bg-rose-50 text-rose-800',
    border: 'border-rose-200',
    fallbackImage: './src/assets/images/uttarakhand_viewpoints_1796395201300.jpg',
    googleSearchQuery: 'Himalayan sunrise viewpoint Kausani Auli Chopta Uttarakhand',
    googleTypes: ['tourist_attraction', 'observation_deck'],
  },
};

export const ALL_LAYERS: LayerCategory[] = [
  'attractions',
  'lakes',
  'temples',
  'trekking',
  'hotels',
  'viewpoints',
];

export const SEASONAL_ADVISORIES: Record<
  SeasonId,
  {
    label: string;
    months: string;
    summary: string;
    recommendedDistricts: Exclude<DistrictId, 'All'>[];
    safetyTip: string;
  }
> = {
  all: {
    label: 'All Seasons',
    months: 'Year-Round',
    summary: 'Display all mapped Uttarakhand destinations across Garhwal and Kumaon.',
    recommendedDistricts: ['Dehradun', 'Nainital', 'Haridwar', 'Chamoli', 'Almora'],
    safetyTip: 'Verify mountain pass status before departing above 2,500 meters.',
  },
  spring: {
    label: 'Spring & Summer',
    months: 'Mar – Jun',
    summary: 'Ideal for Char Dham corridors, hill stations, rafting in Rishikesh, and rhododendron ridges.',
    recommendedDistricts: ['Chamoli', 'Rudraprayag', 'Uttarkashi', 'Nainital', 'Dehradun', 'Tehri Garhwal'],
    safetyTip: 'Expect high pilgrim traffic on NH-7 Rishikesh–Badrinath and NH-107 corridors.',
  },
  monsoon: {
    label: 'Monsoon Greens',
    months: 'Jul – Sep',
    summary: 'Peak bloom in Valley of Flowers, misty lower lakes, and waterfall circuits with landslide watch.',
    recommendedDistricts: ['Chamoli', 'Haridwar', 'Udham Singh Nagar', 'Dehradun', 'Nainital'],
    safetyTip: 'Check live traffic and landslide advisories on steep Garhwal & Pithoragarh highways.',
  },
  autumn: {
    label: 'Autumn Clear Peaks',
    months: 'Oct – Nov',
    summary: 'Crystal-clear Nanda Devi and Trishul vistas, high-altitude treks, and pleasant lakeside weather.',
    recommendedDistricts: ['Bageshwar', 'Pithoragarh', 'Almora', 'Chamoli', 'Uttarkashi', 'Champawat'],
    safetyTip: 'Best visibility window for photography viewpoints; carry warm layers after sunset.',
  },
  winter: {
    label: 'Winter Snow & Wildlife',
    months: 'Dec – Feb',
    summary: 'Snow treks in Auli and Kedarkantha, Jim Corbett safaris, and tranquil Terai heritage.',
    recommendedDistricts: ['Chamoli', 'Uttarkashi', 'Nainital', 'Pauri Garhwal', 'Dehradun', 'Udham Singh Nagar'],
    safetyTip: 'High passes may require snow chains or 4x4 transit; start drives early.',
  },
};

export const UTTARAKHAND_DISTRICTS: UttarakhandDistrict[] = [
  {
    id: 'Uttarkashi',
    name: 'Uttarkashi',
    division: 'Garhwal',
    headquarters: 'Uttarkashi',
    elevationRange: '1,150 – 7,000+ m',
    center: { lat: 30.88, lng: 78.52 },
    defaultZoom: 9,
    polygon: [
      { lat: 31.45, lng: 77.95 },
      { lat: 31.42, lng: 78.65 },
      { lat: 31.18, lng: 79.35 },
      { lat: 30.72, lng: 79.15 },
      { lat: 30.58, lng: 78.42 },
      { lat: 30.75, lng: 77.98 },
      { lat: 31.15, lng: 77.82 },
    ],
    bestSeasons: ['spring', 'autumn', 'winter'],
    trafficCorridorStatus: 'moderate',
    advisoryNote: 'NH-34 Gangotri corridor active; winter snow near Harsil.',
  },
  {
    id: 'Dehradun',
    name: 'Dehradun',
    division: 'Garhwal',
    headquarters: 'Dehradun',
    elevationRange: '450 – 2,286 m',
    center: { lat: 30.34, lng: 78.03 },
    defaultZoom: 10,
    polygon: [
      { lat: 30.92, lng: 77.62 },
      { lat: 30.75, lng: 77.98 },
      { lat: 30.58, lng: 78.42 },
      { lat: 30.12, lng: 78.32 },
      { lat: 29.98, lng: 77.98 },
      { lat: 30.32, lng: 77.58 },
    ],
    bestSeasons: ['spring', 'monsoon', 'autumn', 'winter'],
    trafficCorridorStatus: 'moderate',
    advisoryNote: 'Mussoorie–Dehradun Rajpur climb sees weekend peak traffic.',
  },
  {
    id: 'Haridwar',
    name: 'Haridwar',
    division: 'Garhwal',
    headquarters: 'Haridwar',
    elevationRange: '249 – 550 m',
    center: { lat: 29.94, lng: 78.16 },
    defaultZoom: 10,
    polygon: [
      { lat: 30.12, lng: 77.82 },
      { lat: 30.12, lng: 78.32 },
      { lat: 29.75, lng: 78.42 },
      { lat: 29.62, lng: 77.92 },
      { lat: 29.92, lng: 77.72 },
    ],
    bestSeasons: ['spring', 'monsoon', 'autumn', 'winter'],
    trafficCorridorStatus: 'heavy',
    advisoryNote: 'High pilgrim movement around Har Ki Pauri and NH-334.',
  },
  {
    id: 'Tehri Garhwal',
    name: 'Tehri Garhwal',
    division: 'Garhwal',
    headquarters: 'New Tehri',
    elevationRange: '500 – 3,300 m',
    center: { lat: 30.38, lng: 78.48 },
    defaultZoom: 10,
    polygon: [
      { lat: 30.68, lng: 78.32 },
      { lat: 30.72, lng: 78.92 },
      { lat: 30.28, lng: 78.88 },
      { lat: 30.12, lng: 78.32 },
      { lat: 30.48, lng: 78.18 },
    ],
    bestSeasons: ['spring', 'autumn', 'winter'],
    trafficCorridorStatus: 'clear',
    advisoryNote: 'Smooth lakefront driving around Tehri Reservoir & Chamba ridge.',
  },
  {
    id: 'Rudraprayag',
    name: 'Rudraprayag',
    division: 'Garhwal',
    headquarters: 'Rudraprayag',
    elevationRange: '610 – 6,940 m',
    center: { lat: 30.52, lng: 79.02 },
    defaultZoom: 10,
    polygon: [
      { lat: 30.82, lng: 78.92 },
      { lat: 30.82, lng: 79.32 },
      { lat: 30.28, lng: 79.22 },
      { lat: 30.24, lng: 78.86 },
    ],
    bestSeasons: ['spring', 'autumn'],
    trafficCorridorStatus: 'moderate',
    advisoryNote: 'NH-107 Mandakini valley route towards Sonprayag & Chopta.',
  },
  {
    id: 'Chamoli',
    name: 'Chamoli',
    division: 'Garhwal',
    headquarters: 'Gopeshwar',
    elevationRange: '900 – 7,816 m',
    center: { lat: 30.48, lng: 79.56 },
    defaultZoom: 9,
    polygon: [
      { lat: 31.18, lng: 79.35 },
      { lat: 31.02, lng: 80.12 },
      { lat: 30.22, lng: 80.02 },
      { lat: 30.04, lng: 79.42 },
      { lat: 30.28, lng: 79.22 },
      { lat: 30.82, lng: 79.32 },
    ],
    bestSeasons: ['spring', 'monsoon', 'autumn', 'winter'],
    trafficCorridorStatus: 'moderate',
    advisoryNote: 'Joshimath–Auli and Badrinath NH-7 regulated in peak hours.',
  },
  {
    id: 'Pauri Garhwal',
    name: 'Pauri Garhwal',
    division: 'Garhwal',
    headquarters: 'Pauri',
    elevationRange: '350 – 3,100 m',
    center: { lat: 29.95, lng: 78.78 },
    defaultZoom: 9,
    polygon: [
      { lat: 30.28, lng: 78.36 },
      { lat: 30.24, lng: 79.15 },
      { lat: 29.68, lng: 79.05 },
      { lat: 29.55, lng: 78.42 },
      { lat: 29.92, lng: 78.32 },
    ],
    bestSeasons: ['spring', 'autumn', 'winter'],
    trafficCorridorStatus: 'clear',
    advisoryNote: 'Lansdowne and Khirsu hill roads open with light traffic.',
  },
  {
    id: 'Bageshwar',
    name: 'Bageshwar',
    division: 'Kumaon',
    headquarters: 'Bageshwar',
    elevationRange: '950 – 6,861 m',
    center: { lat: 29.98, lng: 79.82 },
    defaultZoom: 10,
    polygon: [
      { lat: 30.25, lng: 79.58 },
      { lat: 30.26, lng: 80.12 },
      { lat: 29.78, lng: 80.02 },
      { lat: 29.74, lng: 79.56 },
    ],
    bestSeasons: ['spring', 'autumn'],
    trafficCorridorStatus: 'clear',
    advisoryNote: 'Scenic Kausani–Bageshwar–Pindari valley roads mostly clear.',
  },
  {
    id: 'Pithoragarh',
    name: 'Pithoragarh',
    division: 'Kumaon',
    headquarters: 'Pithoragarh',
    elevationRange: '600 – 7,434 m',
    center: { lat: 30.08, lng: 80.36 },
    defaultZoom: 9,
    polygon: [
      { lat: 30.88, lng: 80.12 },
      { lat: 30.65, lng: 80.98 },
      { lat: 29.52, lng: 80.42 },
      { lat: 29.55, lng: 80.02 },
      { lat: 30.26, lng: 80.12 },
    ],
    bestSeasons: ['spring', 'autumn'],
    trafficCorridorStatus: 'moderate',
    advisoryNote: 'Munsiyari & Dharchula border highways subject to weather advisories.',
  },
  {
    id: 'Almora',
    name: 'Almora',
    division: 'Kumaon',
    headquarters: 'Almora',
    elevationRange: '800 – 2,800 m',
    center: { lat: 29.62, lng: 79.58 },
    defaultZoom: 10,
    polygon: [
      { lat: 29.96, lng: 79.15 },
      { lat: 29.88, lng: 79.96 },
      { lat: 29.42, lng: 79.92 },
      { lat: 29.45, lng: 79.12 },
    ],
    bestSeasons: ['spring', 'autumn', 'winter'],
    trafficCorridorStatus: 'clear',
    advisoryNote: 'Jageshwar and Kasar Devi heritage roads running smoothly.',
  },
  {
    id: 'Champawat',
    name: 'Champawat',
    division: 'Kumaon',
    headquarters: 'Champawat',
    elevationRange: '400 – 2,200 m',
    center: { lat: 29.34, lng: 80.08 },
    defaultZoom: 10,
    polygon: [
      { lat: 29.55, lng: 79.92 },
      { lat: 29.52, lng: 80.32 },
      { lat: 29.06, lng: 80.22 },
      { lat: 29.08, lng: 79.88 },
    ],
    bestSeasons: ['spring', 'autumn', 'winter'],
    trafficCorridorStatus: 'clear',
    advisoryNote: 'NH-9 Tanakpur–Champawat–Lohaghat all-weather road clear.',
  },
  {
    id: 'Nainital',
    name: 'Nainital',
    division: 'Kumaon',
    headquarters: 'Nainital',
    elevationRange: '350 – 2,611 m',
    center: { lat: 29.38, lng: 79.45 },
    defaultZoom: 10,
    polygon: [
      { lat: 29.58, lng: 79.05 },
      { lat: 29.52, lng: 79.88 },
      { lat: 29.15, lng: 79.82 },
      { lat: 29.18, lng: 78.98 },
    ],
    bestSeasons: ['spring', 'monsoon', 'autumn', 'winter'],
    trafficCorridorStatus: 'heavy',
    advisoryNote: 'Mallital parking & Kathgodam–Nainital approach busy on weekends.',
  },
  {
    id: 'Udham Singh Nagar',
    name: 'Udham Singh Nagar',
    division: 'Kumaon',
    headquarters: 'Rudrapur',
    elevationRange: '190 – 320 m',
    center: { lat: 29.02, lng: 79.48 },
    defaultZoom: 10,
    polygon: [
      { lat: 29.24, lng: 78.88 },
      { lat: 29.16, lng: 80.08 },
      { lat: 28.78, lng: 79.98 },
      { lat: 28.88, lng: 78.85 },
    ],
    bestSeasons: ['autumn', 'winter'],
    trafficCorridorStatus: 'clear',
    advisoryNote: 'Terai plain highways (NH-9 & NH-109) open and fast-moving.',
  },
];

// Major Himalayan rivers for offline cartographic rendering
export const UTTARAKHAND_RIVERS: { name: string; path: LatLng[] }[] = [
  {
    name: 'Bhagirathi – Ganga',
    path: [
      { lat: 30.99, lng: 78.94 },
      { lat: 30.73, lng: 78.44 },
      { lat: 30.38, lng: 78.48 },
      { lat: 30.14, lng: 78.59 },
      { lat: 30.11, lng: 78.32 },
      { lat: 29.95, lng: 78.17 },
      { lat: 29.65, lng: 78.08 },
    ],
  },
  {
    name: 'Alaknanda',
    path: [
      { lat: 30.74, lng: 79.49 },
      { lat: 30.55, lng: 79.56 },
      { lat: 30.40, lng: 79.32 },
      { lat: 30.28, lng: 78.98 },
      { lat: 30.14, lng: 78.59 },
    ],
  },
  {
    name: 'Kali / Sharda',
    path: [
      { lat: 30.22, lng: 80.65 },
      { lat: 29.85, lng: 80.54 },
      { lat: 29.45, lng: 80.28 },
      { lat: 29.06, lng: 80.12 },
      { lat: 28.85, lng: 80.02 },
    ],
  },
];

// Trekking corridor polylines rendered on both Online and Offline maps
export const TREKKING_CORRIDORS: {
  id: string;
  name: string;
  district: Exclude<DistrictId, 'All'>;
  path: LatLng[];
}[] = [
  {
    id: 'corridor-vof',
    name: 'Govindghat – Valley of Flowers Trail',
    district: 'Chamoli',
    path: [
      { lat: 30.618, lng: 79.561 },
      { lat: 30.695, lng: 79.596 },
      { lat: 30.728, lng: 79.605 },
    ],
  },
  {
    id: 'corridor-kedarkantha',
    name: 'Sankri – Kedarkantha Ridge',
    district: 'Uttarkashi',
    path: [
      { lat: 31.076, lng: 78.183 },
      { lat: 31.045, lng: 78.176 },
      { lat: 31.023, lng: 78.171 },
    ],
  },
  {
    id: 'corridor-tungnath',
    name: 'Chopta – Tungnath – Chandrashila',
    district: 'Rudraprayag',
    path: [
      { lat: 30.478, lng: 79.198 },
      { lat: 30.488, lng: 79.217 },
      { lat: 30.491, lng: 79.222 },
    ],
  },
  {
    id: 'corridor-pindari',
    name: 'Khati – Pindari Zero Point',
    district: 'Bageshwar',
    path: [
      { lat: 30.124, lng: 79.928 },
      { lat: 30.195, lng: 79.985 },
      { lat: 30.258, lng: 80.014 },
    ],
  },
];

// Minimal cartographic district headquarters anchors used strictly for offline map framing & district selection
export const CARTOGRAPHIC_ANCHORS: TourismPlace[] = UTTARAKHAND_DISTRICTS.map((d) => ({
  id: `anchor-${d.id.toLowerCase().replace(/\s+/g, '-')}`,
  name: `${d.headquarters} District Hub`,
  district: d.id,
  category: 'attractions',
  coordinates: d.center,
  elevationMeters: d.id === 'Haridwar' || d.id === 'Udham Singh Nagar' ? 280 : 1650,
  address: `${d.headquarters}, ${d.id} District, Uttarakhand, India`,
  description: `District administrative gateway for ${d.name} (${d.division} Division). Elevation band ${d.elevationRange}. ${d.advisoryNote}`,
  seasons: d.bestSeasons,
  trafficStatus: d.trafficCorridorStatus,
  imageUrl: LAYER_META.attractions.fallbackImage,
  details: {
    highlight: `${d.division} Division · ${d.elevationRange}`,
    facilities: ['District Tourism Office', 'Fuel & EV Hub', 'Emergency Medical Center'],
  },
  source: 'cartographic_anchor',
  cachedAt: 0,
}));

export const DEFAULT_DASHBOARD_WIDGETS: DashboardWidgetId[] = [
  'distance_covered',
  'elevation_gained',
  'districts_visited',
  'completed_trips',
  'saved_places',
  'offline_readiness',
];

export const WIDGET_LABELS: Record<DashboardWidgetId, { title: string; unit: string }> = {
  distance_covered: { title: 'Distance Traveled', unit: 'km' },
  elevation_gained: { title: 'Elevation Gained', unit: 'm' },
  districts_visited: { title: 'Districts Explored', unit: '/ 13' },
  completed_trips: { title: 'Completed Journeys', unit: 'trips' },
  saved_places: { title: 'Saved Bookmarks', unit: 'places' },
  offline_readiness: { title: 'Offline Map Cache', unit: 'places' },
};

export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const c =
    sinDLat * sinDLat +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      sinDLng * sinDLng;
  return R * 2 * Math.atan2(Math.sqrt(c), Math.sqrt(1 - c));
}

export function inferDistrictFromCoords(coords: LatLng): Exclude<DistrictId, 'All'> {
  let closest: UttarakhandDistrict = UTTARAKHAND_DISTRICTS[0];
  let bestDist = Infinity;
  for (const d of UTTARAKHAND_DISTRICTS) {
    const dist = haversineKm(coords, d.center);
    if (dist < bestDist) {
      bestDist = dist;
      closest = d;
    }
  }
  return closest.id;
}
