import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  Plus,
  Share2,
  Sliders,
  Trash2,
} from 'lucide-react';
import { WIDGET_LABELS } from '../data/uttarakhandData';
import {
  exportTripsAsCSV,
  exportTripsAsGPX,
  exportTripsAsJSON,
} from '../services/exportAndShare';
import type { DashboardWidgetId, TripLog } from '../types/geo';

interface TravelStatsViewProps {
  trips: TripLog[];
  savedPlaceCount: number;
  cachedPlaceCount: number;
  visibleWidgets: DashboardWidgetId[];
  onUpdateWidgets: (widgets: DashboardWidgetId[]) => void;
  onCreateManualTrip: (input: {
    title: string;
    originName: string;
    destinationName: string;
    distanceKm: number;
    elevationGainMeters: number;
    districtsVisited: string[];
    notes: string;
  }) => Promise<void>;
  onCompleteTrip: (tripId: string, notes: string) => Promise<void>;
  onDeleteTrip: (tripId: string) => Promise<void>;
  onShareTripMilestone: (trip: TripLog) => void;
}

const ALL_WIDGETS: DashboardWidgetId[] = [
  'distance_covered',
  'elevation_gained',
  'districts_visited',
  'completed_trips',
  'saved_places',
  'offline_readiness',
];

export const TravelStatsView: React.FC<TravelStatsViewProps> = ({
  trips,
  savedPlaceCount,
  cachedPlaceCount,
  visibleWidgets,
  onUpdateWidgets,
  onCreateManualTrip,
  onCompleteTrip,
  onDeleteTrip,
  onShareTripMilestone,
}) => {
  const [customizing, setCustomizing] = useState(false);
  const [showNewForm, setShowNewForm] = useState(false);
  const [title, setTitle] = useState('');
  const [originName, setOriginName] = useState('Dehradun');
  const [destinationName, setDestinationName] = useState('Mussoorie');
  const [distanceKm, setDistanceKm] = useState('34');
  const [elevationGain, setElevationGain] = useState('1350');
  const [districtInput, setDistrictInput] = useState('Dehradun');
  const [notes, setNotes] = useState('');

  const metrics = useMemo(() => {
    const totalDist = trips.reduce((sum, t) => sum + t.distanceKm, 0);
    const totalElev = trips.reduce((sum, t) => sum + t.elevationGainMeters, 0);
    const uniqueDistricts = new Set<string>();
    for (const t of trips) {
      for (const d of t.districtsVisited) uniqueDistricts.add(d);
    }
    const completedCount = trips.filter((t) => t.status === 'completed').length;

    const values: Record<DashboardWidgetId, string> = {
      distance_covered: totalDist.toFixed(1),
      elevation_gained: `+${Math.round(totalElev)}`,
      districts_visited: `${uniqueDistricts.size}`,
      completed_trips: `${completedCount}`,
      saved_places: `${savedPlaceCount}`,
      offline_readiness: `${cachedPlaceCount}`,
    };
    return values;
  }, [trips, savedPlaceCount, cachedPlaceCount]);

  const toggleWidget = (id: DashboardWidgetId) => {
    if (visibleWidgets.includes(id)) {
      if (visibleWidgets.length === 1) return; // Keep at least 1 widget
      onUpdateWidgets(visibleWidgets.filter((w) => w !== id));
    } else {
      onUpdateWidgets([...visibleWidgets, id]);
    }
  };

  const moveWidget = (id: DashboardWidgetId, dir: -1 | 1) => {
    const idx = visibleWidgets.indexOf(id);
    if (idx < 0) return;
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= visibleWidgets.length) return;
    const copy = [...visibleWidgets];
    const [item] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, item);
    onUpdateWidgets(copy);
  };

  const handleSubmitNew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await onCreateManualTrip({
      title: title.trim(),
      originName: originName.trim() || 'Origin',
      destinationName: destinationName.trim() || 'Destination',
      distanceKm: Math.max(0, Number(distanceKm) || 0),
      elevationGainMeters: Math.max(0, Number(elevationGain) || 0),
      districtsVisited: [districtInput],
      notes: notes.trim(),
    });
    setTitle('');
    setNotes('');
    setShowNewForm(false);
  };

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Customizable Travel Statistics & Trip Logs
          </h1>
          <p className="text-sm text-slate-600">
            Track real-time Uttarakhand journey metrics, share milestone cards, and export structured trip logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCustomizing((c) => !c)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors ${
              customizing
                ? 'bg-teal-700 border-teal-700 text-white'
                : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" aria-hidden="true" />
            {customizing ? 'Done Customizing' : 'Customize Widgets'}
          </button>

          <button
            type="button"
            onClick={() => setShowNewForm((s) => !s)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Log New Trip
          </button>
        </div>
      </div>

      {/* Widget Customizer Panel */}
      {customizing && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="text-xs font-semibold text-slate-800">
            Toggle & Reorder Dashboard Metric Widgets (Synced across devices)
          </div>
          <div className="flex flex-wrap gap-2">
            {ALL_WIDGETS.map((id) => {
              const active = visibleWidgets.includes(id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => toggleWidget(id)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                    active
                      ? 'bg-white border-teal-700 text-teal-900'
                      : 'bg-white border-slate-200 text-slate-500'
                  }`}
                >
                  {active ? '✓ ' : '+ '}
                  {WIDGET_LABELS[id].title}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Customizable Stat Widgets Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {visibleWidgets.map((id, idx) => {
          const label = WIDGET_LABELS[id];
          return (
            <div
              key={id}
              className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500">{label.title}</span>
                {customizing && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveWidget(id, -1)}
                      disabled={idx === 0}
                      aria-label={`Move ${label.title} earlier`}
                      className="p-1 rounded border border-slate-200 text-slate-600 disabled:opacity-30"
                    >
                      <ArrowLeft className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveWidget(id, 1)}
                      disabled={idx === visibleWidgets.length - 1}
                      aria-label={`Move ${label.title} later`}
                      className="p-1 rounded border border-slate-200 text-slate-600 disabled:opacity-30"
                    >
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold font-mono-tabular text-slate-900">
                  {metrics[id]}
                </span>
                <span className="text-xs text-slate-500">{label.unit}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* New Trip Form */}
      {showNewForm && (
        <form
          onSubmit={(e) => void handleSubmitNew(e)}
          className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <h2 className="text-sm font-semibold text-slate-900">Record a Uttarakhand Trip</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="trip-title" className="block text-xs font-medium text-slate-700 mb-1">
                Trip Title
              </label>
              <input
                id="trip-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Dehradun to Mussoorie Ridge"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="trip-origin" className="block text-xs font-medium text-slate-700 mb-1">
                Origin
              </label>
              <input
                id="trip-origin"
                required
                value={originName}
                onChange={(e) => setOriginName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="trip-dest" className="block text-xs font-medium text-slate-700 mb-1">
                Destination
              </label>
              <input
                id="trip-dest"
                required
                value={destinationName}
                onChange={(e) => setDestinationName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="trip-dist" className="block text-xs font-medium text-slate-700 mb-1">
                Distance (km)
              </label>
              <input
                id="trip-dist"
                type="number"
                min="0"
                step="0.1"
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-tabular"
              />
            </div>
            <div>
              <label htmlFor="trip-elev" className="block text-xs font-medium text-slate-700 mb-1">
                Elevation Gain (m)
              </label>
              <input
                id="trip-elev"
                type="number"
                min="0"
                value={elevationGain}
                onChange={(e) => setElevationGain(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-tabular"
              />
            </div>
            <div>
              <label htmlFor="trip-dist-name" className="block text-xs font-medium text-slate-700 mb-1">
                Primary District
              </label>
              <input
                id="trip-dist-name"
                value={districtInput}
                onChange={(e) => setDistrictInput(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
          </div>
          <div>
            <label htmlFor="trip-notes" className="block text-xs font-medium text-slate-700 mb-1">
              Notes
            </label>
            <input
              id="trip-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Road conditions, viewpoints visited, weather..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800"
            >
              Save Trip Log
            </button>
          </div>
        </form>
      )}

      {/* Trip Logs Table & Exports */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Trip Logs ({trips.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={trips.length === 0}
              onClick={() => exportTripsAsCSV(trips)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" /> Export CSV
            </button>
            <button
              type="button"
              disabled={trips.length === 0}
              onClick={() => exportTripsAsJSON(trips)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" /> Export JSON
            </button>
            <button
              type="button"
              disabled={trips.length === 0}
              onClick={() => exportTripsAsGPX(trips)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" /> Export GPX
            </button>
          </div>
        </div>

        {trips.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <p className="text-sm font-medium text-slate-800">No trips logged yet</p>
            <p className="text-xs text-slate-500">
              Compute a route in Route & Voice or click &ldquo;Log New Trip&rdquo; to start tracking your Uttarakhand travel statistics.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                  <th className="py-2.5 px-4 font-semibold">Journey</th>
                  <th className="py-2.5 px-4 font-semibold">Districts</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Distance</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Elevation</th>
                  <th className="py-2.5 px-4 font-semibold">Status</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {trips.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{t.title}</div>
                      <div className="text-xs text-slate-500">
                        {t.originName} → {t.destinationName}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">
                      {t.districtsVisited.join(', ')}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-xs text-slate-800">
                      {t.distanceKm.toFixed(1)} km
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular text-xs text-slate-800">
                      +{t.elevationGainMeters} m
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <span
                        className={
                          t.status === 'completed'
                            ? 'text-emerald-700 font-medium'
                            : 'text-amber-700 font-medium'
                        }
                      >
                        {t.status === 'completed' ? 'Completed' : 'In Progress'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {t.status === 'active' && (
                          <button
                            type="button"
                            onClick={() => void onCompleteTrip(t.id, t.notes)}
                            title="Mark trip completed"
                            className="p-1.5 rounded-lg border border-slate-200 text-emerald-700 hover:bg-emerald-50"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onShareTripMilestone(t)}
                          title="Share milestone card"
                          className="p-1.5 rounded-lg border border-slate-200 text-teal-700 hover:bg-teal-50"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteTrip(t.id)}
                          title="Delete trip"
                          className="p-1.5 rounded-lg border border-slate-200 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
