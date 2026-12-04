import React, { useMemo, useRef, useState } from 'react';
import { LocateFixed, Minus, Plus, RotateCcw } from 'lucide-react';
import {
  LAYER_META,
  TREKKING_CORRIDORS,
  UTTARAKHAND_DISTRICTS,
  UTTARAKHAND_RIVERS,
} from '../data/uttarakhandData';
import { TRAFFIC_CORRIDORS } from '../data/uttarakhandPlacesCatalog';
import type {
  DistrictId,
  LatLng,
  LayerCategory,
  RouteData,
  TourismPlace,
} from '../types/geo';

interface OfflineVectorMapProps {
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

// Uttarakhand geographic projection bounds
const MIN_LAT = 28.65;
const MAX_LAT = 31.55;
const MIN_LNG = 77.45;
const MAX_LNG = 81.10;
const SVG_W = 1000;
const SVG_H = 760;

function project(coord: LatLng): { x: number; y: number } {
  const x = ((coord.lng - MIN_LNG) / (MAX_LNG - MIN_LNG)) * SVG_W;
  const y = ((MAX_LAT - coord.lat) / (MAX_LAT - MIN_LAT)) * SVG_H;
  return { x, y };
}

export const OfflineVectorMap: React.FC<OfflineVectorMapProps> = ({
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
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.15 : 0.87;
    setZoom((z) => Math.max(0.85, Math.min(5, Number((z * factor).toFixed(2)))));
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if ((e.target as HTMLElement).dataset?.interactive === 'true') return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPan({
      x: dragRef.current.origX + dx / zoom,
      y: dragRef.current.origY + dy / zoom,
    });
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const centerOnUser = () => {
    if (!userLocation) return;
    const p = project(userLocation);
    setZoom(2.2);
    setPan({ x: SVG_W / 2 - p.x, y: SVG_H / 2 - p.y });
  };

  const routePoints = useMemo(() => {
    if (!activeRoute || activeRoute.path.length === 0) return '';
    return activeRoute.path
      .map((pt) => {
        const { x, y } = project(pt);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [activeRoute]);

  const showTrekCorridors = activeLayers.includes('trekking');

  return (
    <div
      className="relative w-full h-full bg-[#EEF2F0] overflow-hidden select-none"
      role="region"
      aria-label="Interactive Offline Vector Map of Uttarakhand"
    >
      {/* Offline Topographic Grid & Vector SVG */}
      <svg
        viewBox={`0 0 ${SVG_W} ${SVG_H}`}
        className="w-full h-full cursor-grab active:cursor-grabbing touch-none"
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <defs>
          <pattern id="topoGrid" width="50" height="50" patternUnits="userSpaceOnUse">
            <path
              d="M 50 0 L 0 0 0 50"
              fill="none"
              stroke="#CBD5E1"
              strokeWidth="0.6"
              strokeDasharray="2 4"
            />
          </pattern>
        </defs>

        <rect width={SVG_W} height={SVG_H} fill="url(#topoGrid)" />

        <g
          transform={`translate(${SVG_W / 2}, ${SVG_H / 2}) scale(${zoom}) translate(${-SVG_W / 2 + pan.x}, ${-SVG_H / 2 + pan.y})`}
        >
          {/* Subtle Himalayan Elevation Contour Rings */}
          <ellipse
            cx="530"
            cy="240"
            rx="420"
            ry="230"
            fill="none"
            stroke="#CBD5E1"
            strokeWidth="0.9"
            strokeDasharray="6 6"
          />
          <ellipse
            cx="560"
            cy="210"
            rx="310"
            ry="165"
            fill="none"
            stroke="#CBD5E1"
            strokeWidth="0.9"
            strokeDasharray="4 6"
          />
          <ellipse
            cx="590"
            cy="185"
            rx="190"
            ry="105"
            fill="none"
            stroke="#94A3B8"
            strokeWidth="0.8"
            strokeDasharray="3 5"
          />

          {/* 13 District Polygons */}
          {UTTARAKHAND_DISTRICTS.map((dist) => {
            const pts = dist.polygon
              .map((pt) => {
                const { x, y } = project(pt);
                return `${x.toFixed(1)},${y.toFixed(1)}`;
              })
              .join(' ');
            const isSelected = selectedDistrict === dist.id;
            const isDimmed = selectedDistrict !== 'All' && !isSelected;

            let fill = isSelected ? '#CCFBF1' : '#F8FAFC';
            let stroke = isSelected ? '#0F766E' : '#94A3B8';
            if (showTrafficLayer) {
              if (dist.trafficCorridorStatus === 'heavy') stroke = '#DC2626';
              else if (dist.trafficCorridorStatus === 'moderate') stroke = '#D97706';
              else stroke = '#16A34A';
            }

            const labelPos = project(dist.center);

            return (
              <g key={dist.id}>
                <polygon
                  points={pts}
                  fill={fill}
                  fillOpacity={isDimmed ? 0.45 : 0.88}
                  stroke={stroke}
                  strokeWidth={isSelected ? 2.4 / Math.sqrt(zoom) : 1.2 / Math.sqrt(zoom)}
                  data-interactive="true"
                  className="cursor-pointer transition-colors"
                  onClick={() => onSelectDistrict(isSelected ? 'All' : dist.id)}
                />
                <text
                  x={labelPos.x}
                  y={labelPos.y - 10 / Math.sqrt(zoom)}
                  textAnchor="middle"
                  fontSize={11 / Math.sqrt(zoom)}
                  fontWeight={isSelected ? 700 : 600}
                  fill={isSelected ? '#0F766E' : '#475569'}
                  className="pointer-events-none"
                >
                  {dist.name}
                </text>
              </g>
            );
          })}

          {/* Major Himalayan Rivers */}
          {UTTARAKHAND_RIVERS.map((river) => {
            const pts = river.path
              .map((pt) => {
                const { x, y } = project(pt);
                return `${x.toFixed(1)},${y.toFixed(1)}`;
              })
              .join(' ');
            return (
              <polyline
                key={river.name}
                points={pts}
                fill="none"
                stroke="#38BDF8"
                strokeWidth={2.2 / Math.sqrt(zoom)}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.75}
              />
            );
          })}

          {/* Traffic Corridors */}
          {showTrafficLayer &&
            TRAFFIC_CORRIDORS.map((tc) => {
              const pts = tc.path
                .map((pt) => {
                  const { x, y } = project(pt);
                  return `${x.toFixed(1)},${y.toFixed(1)}`;
                })
                .join(' ');
              const color =
                tc.status === 'heavy'
                  ? '#DC2626'
                  : tc.status === 'moderate'
                    ? '#D97706'
                    : '#16A34A';
              return (
                <polyline
                  key={tc.id}
                  points={pts}
                  fill="none"
                  stroke={color}
                  strokeWidth={3.5 / Math.sqrt(zoom)}
                  strokeLinecap="round"
                  opacity={0.85}
                />
              );
            })}

          {/* Trekking Corridors */}
          {showTrekCorridors &&
            TREKKING_CORRIDORS.filter(
              (c) => selectedDistrict === 'All' || c.district === selectedDistrict
            ).map((corridor) => {
              const pts = corridor.path
                .map((pt) => {
                  const { x, y } = project(pt);
                  return `${x.toFixed(1)},${y.toFixed(1)}`;
                })
                .join(' ');
              return (
                <polyline
                  key={corridor.id}
                  points={pts}
                  fill="none"
                  stroke="#15803D"
                  strokeWidth={2.5 / Math.sqrt(zoom)}
                  strokeDasharray="6 4"
                  strokeLinecap="round"
                />
              );
            })}

          {/* Computed Route Polyline */}
          {routePoints && (
            <>
              <polyline
                points={routePoints}
                fill="none"
                stroke="#0F172A"
                strokeWidth={5 / Math.sqrt(zoom)}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.22}
              />
              <polyline
                points={routePoints}
                fill="none"
                stroke="#0F766E"
                strokeWidth={3.2 / Math.sqrt(zoom)}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}

          {/* Location Markers */}
          {places.map((place) => {
            const { x, y } = project(place.coordinates);
            const meta = LAYER_META[place.category];
            const isSelected = selectedPlaceId === place.id;
            const radius = (isSelected ? 8.5 : 5.5) / Math.sqrt(zoom);

            return (
              <g
                key={place.id}
                transform={`translate(${x}, ${y})`}
                data-interactive="true"
                className="cursor-pointer"
                onClick={() => onSelectPlace(place)}
                role="button"
                tabIndex={0}
                aria-label={`${place.name}, ${place.district}, ${meta.singular}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectPlace(place);
                  }
                }}
              >
                {isSelected && (
                  <circle
                    r={radius * 1.9}
                    fill={meta.color}
                    fillOpacity={0.22}
                    stroke={meta.color}
                    strokeWidth={1.2 / Math.sqrt(zoom)}
                  />
                )}
                <circle
                  r={radius}
                  fill={meta.color}
                  stroke="#FFFFFF"
                  strokeWidth={1.6 / Math.sqrt(zoom)}
                />
                {(zoom >= 1.6 || isSelected) && (
                  <text
                    x={radius + 4 / Math.sqrt(zoom)}
                    y={3 / Math.sqrt(zoom)}
                    fontSize={10 / Math.sqrt(zoom)}
                    fontWeight={600}
                    fill="#0F172A"
                    className="pointer-events-none"
                  >
                    {place.name}
                  </text>
                )}
              </g>
            );
          })}

          {/* User GPS Position */}
          {userLocation && (
            <g
              transform={`translate(${project(userLocation).x}, ${project(userLocation).y})`}
            >
              <circle
                r={Math.min(36, Math.max(12, (userAccuracyMeters || 100) / 30)) / Math.sqrt(zoom)}
                fill="#2563EB"
                fillOpacity={0.18}
              />
              <circle
                r={6.5 / Math.sqrt(zoom)}
                fill="#2563EB"
                stroke="#FFFFFF"
                strokeWidth={2 / Math.sqrt(zoom)}
              />
            </g>
          )}
        </g>
      </svg>

      {/* Map Controls */}
      <div className="absolute top-4 right-4 flex flex-col gap-1.5 z-10">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(5, Number((z * 1.25).toFixed(2))))}
          aria-label="Zoom in offline map"
          className="w-9 h-9 rounded-lg bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-teal-700"
        >
          <Plus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.85, Number((z * 0.8).toFixed(2))))}
          aria-label="Zoom out offline map"
          className="w-9 h-9 rounded-lg bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-teal-700"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={resetView}
          aria-label="Reset Uttarakhand map view"
          className="w-9 h-9 rounded-lg bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-teal-700"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
        {userLocation && (
          <button
            type="button"
            onClick={centerOnUser}
            aria-label="Center offline map on my location"
            className="w-9 h-9 rounded-lg bg-white border border-slate-200 shadow-sm flex items-center justify-center text-blue-600 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-teal-700"
          >
            <LocateFixed className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Cartographic Scale & Legend Footer */}
      <div className="absolute bottom-4 right-4 bg-white/95 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-700 shadow-sm flex items-center gap-4">
        <span className="font-medium">Offline Topographic Vector Map</span>
        <span className="text-slate-400" aria-hidden="true">·</span>
        <span className="font-mono-tabular">Zoom {zoom.toFixed(1)}x</span>
        <span className="text-slate-400" aria-hidden="true">·</span>
        <span className="font-mono-tabular">{places.length} markers</span>
      </div>
    </div>
  );
};
