import React, { useMemo } from 'react';
import {
  ALL_LAYERS,
  LAYER_META,
  UTTARAKHAND_DISTRICTS,
} from '../data/uttarakhandData';
import type { DistrictId, TourismPlace } from '../types/geo';

interface GisDashboardViewProps {
  places: TourismPlace[];
  selectedDistrict: DistrictId;
  onExploreDistrict: (district: DistrictId) => void;
}

export const GisDashboardView: React.FC<GisDashboardViewProps> = ({
  places,
  selectedDistrict,
  onExploreDistrict,
}) => {
  const stats = useMemo(() => {
    const livePlaces = places.filter((p) => p.source === 'google_places').length;
    const avgElev =
      places.length > 0
        ? Math.round(places.reduce((acc, p) => acc + p.elevationMeters, 0) / places.length)
        : 0;

    const byDistrict = UTTARAKHAND_DISTRICTS.map((d) => {
      const items = places.filter((p) => p.district === d.id);
      return {
        district: d,
        total: items.length,
        liveCount: items.filter((p) => p.source === 'google_places').length,
      };
    }).sort((a, b) => b.total - a.total);

    const maxDistrictCount = Math.max(1, ...byDistrict.map((d) => d.total));

    const byCategory = ALL_LAYERS.map((cat) => {
      const count = places.filter(
        (p) =>
          p.category === cat &&
          (selectedDistrict === 'All' || p.district === selectedDistrict)
      ).length;
      return {
        category: cat,
        meta: LAYER_META[cat],
        count,
      };
    });

    const maxCategoryCount = Math.max(1, ...byCategory.map((c) => c.count));

    return {
      totalPlaces: places.length,
      livePlaces,
      avgElev,
      byDistrict,
      maxDistrictCount,
      byCategory,
      maxCategoryCount,
    };
  }, [places, selectedDistrict]);

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Uttarakhand GIS Spatial Analytics
          </h1>
          <p className="text-sm text-slate-600">
            Real-time and cached geospatial breakdown across all 13 districts and 6 tourism layers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="gis-district-filter" className="text-xs font-medium text-slate-600">
            Scope
          </label>
          <select
            id="gis-district-filter"
            value={selectedDistrict}
            onChange={(e) => onExploreDistrict(e.target.value as DistrictId)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-800"
          >
            <option value="All">All 13 Districts</option>
            {UTTARAKHAND_DISTRICTS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Total Mapped Places</div>
          <div className="mt-1 text-2xl font-bold font-mono-tabular text-slate-900">
            {stats.totalPlaces}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {stats.livePlaces} synced from Places API
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">District Coverage</div>
          <div className="mt-1 text-2xl font-bold font-mono-tabular text-slate-900">
            13 / 13
          </div>
          <div className="mt-1 text-xs text-slate-500">Garhwal & Kumaon Divisions</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Active GIS Layers</div>
          <div className="mt-1 text-2xl font-bold font-mono-tabular text-slate-900">
            {ALL_LAYERS.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">Attractions, Lakes, Temples, Treks, Stays, Views</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Mean Elevation</div>
          <div className="mt-1 text-2xl font-bold font-mono-tabular text-slate-900">
            {stats.avgElev} m
          </div>
          <div className="mt-1 text-xs text-slate-500">Across active coordinates</div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* District-wise Attractions */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              District-Wise Mapped Attractions (13 Districts)
            </h2>
            <span className="text-xs text-slate-500">Click any district to inspect on map</span>
          </div>

          <div className="space-y-2.5">
            {stats.byDistrict.map(({ district, total }) => {
              const pct = Math.round((total / stats.maxDistrictCount) * 100);
              const isSelected = selectedDistrict === district.id;
              return (
                <button
                  key={district.id}
                  type="button"
                  onClick={() => onExploreDistrict(district.id)}
                  className={`w-full text-left p-2 -mx-2 rounded-lg transition-colors ${
                    isSelected ? 'bg-teal-50' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-slate-900">
                      {district.name}{' '}
                      <span className="text-slate-400 font-normal">· {district.division}</span>
                    </span>
                    <span className="font-mono-tabular font-semibold text-slate-800">
                      {total}
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.max(4, pct)}%`,
                        backgroundColor: isSelected ? '#0F766E' : '#0284C7',
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Category-wise Locations */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Category-Wise Locations
          </h2>
          <p className="text-xs text-slate-500">
            Distribution across the 6 GIS tourism layers
            {selectedDistrict !== 'All' ? ` in ${selectedDistrict}` : ''}.
          </p>

          <div className="space-y-3.5 pt-1">
            {stats.byCategory.map(({ category, meta, count }) => {
              const pct = Math.round((count / stats.maxCategoryCount) * 100);
              return (
                <div key={category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">{meta.label}</span>
                    <span className="font-mono-tabular font-semibold text-slate-900">
                      {count}
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${count === 0 ? 0 : Math.max(6, pct)}%`,
                        backgroundColor: meta.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="border-t border-slate-200 pt-4 text-xs text-slate-600 space-y-1.5">
            <div className="font-semibold text-slate-800">District Traffic Advisory Summary</div>
            <div className="flex justify-between font-mono-tabular">
              <span>Clear corridors</span>
              <span>
                {UTTARAKHAND_DISTRICTS.filter((d) => d.trafficCorridorStatus === 'clear').length} districts
              </span>
            </div>
            <div className="flex justify-between font-mono-tabular">
              <span>Moderate corridors</span>
              <span>
                {UTTARAKHAND_DISTRICTS.filter((d) => d.trafficCorridorStatus === 'moderate').length} districts
              </span>
            </div>
            <div className="flex justify-between font-mono-tabular">
              <span>Heavy corridors</span>
              <span>
                {UTTARAKHAND_DISTRICTS.filter((d) => d.trafficCorridorStatus === 'heavy').length} districts
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
