import React, { useEffect, useState } from 'react';
import { Check, HardDriveDownload, Trash2, X } from 'lucide-react';
import { UTTARAKHAND_DISTRICTS } from '../data/uttarakhandData';
import {
  deleteOfflinePackMeta,
  getAllOfflinePacks,
  saveOfflinePackMeta,
} from '../services/offlineCache';
import type { DistrictId, OfflinePackMeta } from '../types/geo';

interface OfflinePacksModalProps {
  isOpen: boolean;
  isOnline: boolean;
  onClose: () => void;
  onDownloadDistrict: (district: Exclude<DistrictId, 'All'>) => Promise<number>;
}

export const OfflinePacksModal: React.FC<OfflinePacksModalProps> = ({
  isOpen,
  isOnline,
  onClose,
  onDownloadDistrict,
}) => {
  const [packs, setPacks] = useState<OfflinePackMeta[]>([]);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    void getAllOfflinePacks().then(setPacks);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleDownload = async (districtId: Exclude<DistrictId, 'All'>) => {
    setDownloadingId(districtId);
    const count = await onDownloadDistrict(districtId);
    const meta: OfflinePackMeta = {
      districtId,
      downloadedAt: Date.now(),
      placeCount: count,
    };
    await saveOfflinePackMeta(meta);
    const updated = await getAllOfflinePacks();
    setPacks(updated);
    setDownloadingId(null);
  };

  const handleRemove = async (districtId: Exclude<DistrictId, 'All'>) => {
    await deleteOfflinePackMeta(districtId);
    const updated = await getAllOfflinePacks();
    setPacks(updated);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Offline Uttarakhand Map Packs"
    >
      <div className="w-full max-w-2xl bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Offline District Map & Place Packs
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Pre-cache district places, coordinates, and trail data into local device storage for zero-signal Himalayan routes.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close offline packs modal"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto divide-y divide-slate-100">
          {UTTARAKHAND_DISTRICTS.map((d) => {
            const existing = packs.find((p) => p.districtId === d.id);
            const busy = downloadingId === d.id;
            return (
              <div key={d.id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    {d.name}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      · {d.division} · {d.elevationRange}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500">
                    {existing
                      ? `Cached on ${new Date(existing.downloadedAt).toLocaleDateString()} · ${existing.placeCount} locations`
                      : 'Vector boundary ready · Tap to cache live places'}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {existing && (
                    <button
                      type="button"
                      onClick={() => void handleRemove(d.id)}
                      aria-label={`Remove ${d.name} offline pack`}
                      className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!isOnline || busy}
                    onClick={() => void handleDownload(d.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      existing
                        ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                        : 'bg-teal-700 text-white hover:bg-teal-800 disabled:opacity-50'
                    }`}
                  >
                    {busy ? (
                      'Caching...'
                    ) : existing ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Synced
                      </>
                    ) : (
                      <>
                        <HardDriveDownload className="w-3.5 h-3.5" /> Download
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
