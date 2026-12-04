import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Layers, LocateFixed, Minus, Plus, RotateCcw } from 'lucide-react';
import {
  LAYER_META,
  TREKKING_CORRIDORS,
  UTTARAKHAND_DISTRICTS,
} from '../data/uttarakhandData';
import { TRAFFIC_CORRIDORS } from '../data/uttarakhandPlacesCatalog';
import type {
  DistrictId,
  LatLng,
  LayerCategory,
  RouteData,
  TourismPlace,
} from '../types/geo';

interface LeafletMapViewportProps {
  places: TourismPlace[];
  selectedDistrict: DistrictId;
  activeLayers: LayerCategory[];
  selectedPlaceId: string | null;
  showTrafficLayer: boolean;
  activeRoute: RouteData | null;
  userLocation: LatLng | null;
  userAccuracyMeters: number | null;
  onSelectPlace: (place: TourismPlace) => void;
  onSelectDistrict: (district: DistrictId) => void;
}

const UTTARAKHAND_CENTER: [number, number] = [30.0668, 79.0193];
const DEFAULT_ZOOM = 8;

type BasemapMode = 'osm' | 'topo';

export const LeafletMapViewport: React.FC<LeafletMapViewportProps> = ({
  places,
  selectedDistrict,
  activeLayers,
  selectedPlaceId,
  showTrafficLayer,
  activeRoute,
  userLocation,
  userAccuracyMeters,
  onSelectPlace,
  onSelectDistrict,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const basemapLayerRef = useRef<L.TileLayer | null>(null);
  const districtLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const trekLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const trafficLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const routeLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const markerLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const userLayerGroupRef = useRef<L.LayerGroup | null>(null);

  const [basemap, setBasemap] = useState<BasemapMode>('osm');
  const [currentZoom, setCurrentZoom] = useState<number>(DEFAULT_ZOOM);

  const onSelectPlaceRef = useRef(onSelectPlace);
  onSelectPlaceRef.current = onSelectPlace;
  const onSelectDistrictRef = useRef(onSelectDistrict);
  onSelectDistrictRef.current = onSelectDistrict;

  // Initialize Leaflet Map once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: UTTARAKHAND_CENTER,
      zoom: DEFAULT_ZOOM,
      minZoom: 6,
      maxZoom: 18,
      zoomControl: false,
      attributionControl: true,
    });

    districtLayerGroupRef.current = L.layerGroup().addTo(map);
    trekLayerGroupRef.current = L.layerGroup().addTo(map);
    trafficLayerGroupRef.current = L.layerGroup().addTo(map);
    routeLayerGroupRef.current = L.layerGroup().addTo(map);
    markerLayerGroupRef.current = L.layerGroup().addTo(map);
    userLayerGroupRef.current = L.layerGroup().addTo(map);

    map.on('zoomend', () => {
      setCurrentZoom(map.getZoom());
    });

    mapRef.current = map;

    const ro = new ResizeObserver(() => {
      map.invalidateSize();
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Switch between OpenStreetMap Standard and OpenTopoMap Terrain tiles (zero API keys)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (basemapLayerRef.current) {
      map.removeLayer(basemapLayerRef.current);
    }

    const tileUrl =
      basemap === 'topo'
        ? 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png'
        : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

    const attribution =
      basemap === 'topo'
        ? 'Map data: &copy; OpenStreetMap contributors, SRTM | Style: &copy; OpenTopoMap'
        : '&copy; OpenStreetMap contributors';

    const layer = L.tileLayer(tileUrl, {
      attribution,
      maxZoom: basemap === 'topo' ? 17 : 19,
      crossOrigin: true,
    }).addTo(map);

    layer.bringToBack();
    basemapLayerRef.current = layer;
  }, [basemap]);

  // Pan/zoom when district filter changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (selectedDistrict === 'All') {
      map.flyTo(UTTARAKHAND_CENTER, DEFAULT_ZOOM, { duration: 0.6 });
    } else {
      const dist = UTTARAKHAND_DISTRICTS.find((d) => d.id === selectedDistrict);
      if (dist) {
        map.flyTo([dist.center.lat, dist.center.lng], dist.defaultZoom, { duration: 0.6 });
      }
    }
  }, [selectedDistrict]);

  // Render 13 Interactive District Boundaries
  useEffect(() => {
    const group = districtLayerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    for (const dist of UTTARAKHAND_DISTRICTS) {
      const isSelected = selectedDistrict === dist.id;
      const poly = L.polygon(
        dist.polygon.map((pt) => [pt.lat, pt.lng] as [number, number]),
        {
          color: isSelected ? '#0F766E' : '#475569',
          weight: isSelected ? 2.5 : 1,
          dashArray: isSelected ? undefined : '4 4',
          opacity: isSelected ? 0.9 : 0.45,
          fillColor: isSelected ? '#0F766E' : '#64748B',
          fillOpacity: isSelected ? 0.12 : 0.03,
        }
      );

      poly.bindTooltip(`${dist.name} (${dist.division})`, {
        sticky: true,
        direction: 'top',
      });

      poly.on('click', () => {
        onSelectDistrictRef.current(isSelected ? 'All' : dist.id);
      });

      poly.addTo(group);
    }
  }, [selectedDistrict]);

  // Render Trekking Corridors when trekking layer is active
  const showTrekking = activeLayers.includes('trekking');
  useEffect(() => {
    const group = trekLayerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (!showTrekking) return;

    const corridors = TREKKING_CORRIDORS.filter(
      (c) => selectedDistrict === 'All' || c.district === selectedDistrict
    );

    for (const corridor of corridors) {
      const line = L.polyline(
        corridor.path.map((pt) => [pt.lat, pt.lng] as [number, number]),
        {
          color: '#15803D',
          weight: 3.5,
          opacity: 0.88,
          dashArray: '7 5',
        }
      );
      line.bindTooltip(`${corridor.name} (${corridor.district})`, { sticky: true });
      line.addTo(group);
    }
  }, [showTrekking, selectedDistrict]);

  // Render Uttarakhand Traffic Corridor Advisories
  useEffect(() => {
    const group = trafficLayerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (!showTrafficLayer) return;

    for (const corridor of TRAFFIC_CORRIDORS) {
      const color =
        corridor.status === 'heavy'
          ? '#DC2626'
          : corridor.status === 'moderate'
            ? '#D97706'
            : '#16A34A';

      const line = L.polyline(
        corridor.path.map((pt) => [pt.lat, pt.lng] as [number, number]),
        {
          color,
          weight: 5,
          opacity: 0.8,
        }
      );

      line.bindPopup(
        `<div style="font-family: system-ui, sans-serif; min-width: 190px;">
          <div style="font-weight: 700; font-size: 12px; color: #0F172A;">${corridor.name}</div>
          <div style="font-size: 11px; color: ${color}; font-weight: 600; margin-top: 2px; text-transform: uppercase;">${corridor.highway} · ${corridor.status} traffic</div>
          <div style="font-size: 11px; color: #475569; margin-top: 4px;">${corridor.advisory}</div>
        </div>`
      );
      line.addTo(group);
    }
  }, [showTrafficLayer]);

  // Render Computed Route Polyline
  useEffect(() => {
    const map = mapRef.current;
    const group = routeLayerGroupRef.current;
    if (!map || !group) return;
    group.clearLayers();

    if (!activeRoute || activeRoute.path.length < 2) return;

    const latlngs = activeRoute.path.map((pt) => [pt.lat, pt.lng] as [number, number]);

    L.polyline(latlngs, {
      color: '#0F172A',
      weight: 7,
      opacity: 0.2,
    }).addTo(group);

    L.polyline(latlngs, {
      color: '#0F766E',
      weight: 4.5,
      opacity: 0.95,
    }).addTo(group);

    const startPt = latlngs[0];
    const endPt = latlngs[latlngs.length - 1];

    L.circleMarker(startPt, {
      radius: 7,
      color: '#FFFFFF',
      weight: 2,
      fillColor: '#0F766E',
      fillOpacity: 1,
    })
      .bindTooltip(`Origin: ${activeRoute.originName}`)
      .addTo(group);

    L.circleMarker(endPt, {
      radius: 7,
      color: '#FFFFFF',
      weight: 2,
      fillColor: '#BE123C',
      fillOpacity: 1,
    })
      .bindTooltip(`Destination: ${activeRoute.destinationName}`)
      .addTo(group);

    const bounds = L.latLngBounds(latlngs);
    map.fitBounds(bounds, { padding: [56, 56] });
  }, [activeRoute]);

  // Render Place Markers
  useEffect(() => {
    const group = markerLayerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    for (const place of places) {
      const meta = LAYER_META[place.category];
      const isSelected = selectedPlaceId === place.id;
      const size = isSelected ? 22 : 15;

      const icon = L.divIcon({
        className: 'geoexplore-marker-wrapper',
        html: `<div style="
          width: ${size}px;
          height: ${size}px;
          border-radius: 9999px;
          background-color: ${meta.color};
          border: 2.5px solid #FFFFFF;
          box-shadow: ${
            isSelected
              ? `0 0 0 3px #0F172A, 0 4px 10px rgba(15,23,42,0.35)`
              : `0 2px 6px rgba(15,23,42,0.3)`
          };
          cursor: pointer;
          transition: transform 0.15s ease;
        "></div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });

      const marker = L.marker([place.coordinates.lat, place.coordinates.lng], {
        icon,
        zIndexOffset: isSelected ? 500 : 0,
      });

      marker.bindTooltip(`${place.name} · ${place.district}`, {
        direction: 'top',
        offset: [0, -8],
      });

      marker.on('click', () => {
        onSelectPlaceRef.current(place);
      });

      marker.addTo(group);
    }
  }, [places, selectedPlaceId]);

  // Pan smoothly to selected place when chosen from sidebar or nearby list
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedPlaceId) return;
    const place = places.find((p) => p.id === selectedPlaceId);
    if (!place) return;
    const targetZoom = Math.max(map.getZoom(), 11);
    map.flyTo([place.coordinates.lat, place.coordinates.lng], targetZoom, { duration: 0.45 });
  }, [selectedPlaceId, places]);

  // Render User Geolocation Marker
  useEffect(() => {
    const group = userLayerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (!userLocation) return;

    L.circle([userLocation.lat, userLocation.lng], {
      radius: Math.max(80, Math.min(1200, userAccuracyMeters || 150)),
      color: '#2563EB',
      weight: 1,
      opacity: 0.35,
      fillColor: '#3B82F6',
      fillOpacity: 0.14,
    }).addTo(group);

    const userIcon = L.divIcon({
      className: 'geoexplore-user-gps',
      html: `<div style="
        width: 16px;
        height: 16px;
        border-radius: 9999px;
        background-color: #2563EB;
        border: 2.5px solid #FFFFFF;
        box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.28);
      "></div>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    });

    L.marker([userLocation.lat, userLocation.lng], {
      icon: userIcon,
      zIndexOffset: 600,
    })
      .bindTooltip('Your Current GPS Position')
      .addTo(group);
  }, [userLocation, userAccuracyMeters]);

  const handleZoomIn = () => mapRef.current?.zoomIn();
  const handleZoomOut = () => mapRef.current?.zoomOut();
  const handleReset = () => {
    mapRef.current?.flyTo(UTTARAKHAND_CENTER, DEFAULT_ZOOM, { duration: 0.5 });
  };
  const handleCenterUser = () => {
    if (!userLocation || !mapRef.current) return;
    mapRef.current.flyTo([userLocation.lat, userLocation.lng], 12, { duration: 0.5 });
  };

  return (
    <div
      className="relative w-full h-full min-h-[420px] bg-slate-100"
      role="region"
      aria-label="Interactive OpenStreetMap of Uttarakhand"
    >
      <div ref={containerRef} className="w-full h-full z-0" />

      {/* Top-Right Basemap & Zoom Controls */}
      <div className="absolute top-4 right-4 z-[400] flex flex-col items-end gap-2">
        <div className="bg-white border border-slate-200 rounded-lg shadow-sm p-1 flex items-center gap-1 text-xs">
          <Layers className="w-3.5 h-3.5 text-slate-500 ml-1.5 mr-0.5" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setBasemap('osm')}
            className={`px-2.5 py-1 rounded font-medium transition-colors ${
              basemap === 'osm'
                ? 'bg-teal-700 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            OSM Street
          </button>
          <button
            type="button"
            onClick={() => setBasemap('topo')}
            className={`px-2.5 py-1 rounded font-medium transition-colors ${
              basemap === 'topo'
                ? 'bg-teal-700 text-white'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            Himalayan Topo
          </button>
        </div>

        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Zoom in map"
            className="w-9 h-9 rounded-lg bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-teal-700"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Zoom out map"
            className="w-9 h-9 rounded-lg bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-teal-700"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset Uttarakhand map view"
            className="w-9 h-9 rounded-lg bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-teal-700"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          {userLocation && (
            <button
              type="button"
              onClick={handleCenterUser}
              aria-label="Center map on my GPS position"
              className="w-9 h-9 rounded-lg bg-white border border-slate-200 shadow-sm flex items-center justify-center text-blue-600 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-teal-700"
            >
              <LocateFixed className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Traffic Corridor Legend when enabled */}
      {showTrafficLayer && (
        <div className="absolute bottom-14 left-4 z-[400] bg-white/95 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-700 shadow-sm flex items-center gap-3">
          <span className="font-semibold text-slate-900">Corridor Traffic:</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-green-600" /> Clear
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-600" /> Moderate
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600" /> Heavy
          </span>
        </div>
      )}

      {/* Map Status Footer */}
      <div className="absolute bottom-4 left-4 z-[400] bg-white/95 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-700 shadow-sm flex items-center gap-3">
        <span className="font-medium">
          {basemap === 'topo' ? 'OpenTopoMap Terrain' : 'OpenStreetMap'} · Leaflet
        </span>
        <span className="text-slate-400" aria-hidden="true">·</span>
        <span className="font-mono-tabular">Z{currentZoom}</span>
        <span className="text-slate-400" aria-hidden="true">·</span>
        <span className="font-mono-tabular">{places.length} markers</span>
      </div>
    </div>
  );
};
