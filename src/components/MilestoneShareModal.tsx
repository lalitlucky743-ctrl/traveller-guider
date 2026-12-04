import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, Share2, X } from 'lucide-react';
import { generateMilestoneCardDataUrl } from '../services/exportAndShare';
import type { TripLog } from '../types/geo';

interface MilestoneShareModalProps {
  trip: TripLog | null;
  travelerName: string;
  totalDistrictsCount: number;
  onClose: () => void;
}

export const MilestoneShareModal: React.FC<MilestoneShareModalProps> = ({
  trip,
  travelerName,
  totalDistrictsCount,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  const cardUrl = useMemo(() => {
    if (!trip) return '';
    return generateMilestoneCardDataUrl({
      travelerName,
      milestoneTitle: trip.title,
      subtitle: `${trip.originName} to ${trip.destinationName} (${trip.districtsVisited.join(', ')})`,
      distanceKm: trip.distanceKm,
      elevationM: trip.elevationGainMeters,
      districtsCount: Math.max(trip.districtsVisited.length, totalDistrictsCount),
    });
  }, [trip, travelerName, totalDistrictsCount]);

  if (!trip) return null;

  const shareText = `Just completed "${trip.title}" on GeoExplore Uttarakhand: ${trip.distanceKm.toFixed(1)} km, +${trip.elevationGainMeters} m elevation across ${trip.districtsVisited.join(', ')}!`;

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `GeoExplore Uttarakhand Milestone: ${trip.title}`,
          text: shareText,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await navigator.clipboard?.writeText(shareText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleDownloadCard = () => {
    if (!cardUrl) return;
    const a = document.createElement('a');
    a.href = cardUrl;
    a.download = `milestone-${trip.id}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Share Travel Milestone"
    >
      <div className="w-full max-w-xl bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Share Travel Milestone</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share modal"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {cardUrl && (
            <img
              src={cardUrl}
              alt={`Travel milestone card for ${trip.title}`}
              className="w-full rounded-lg border border-slate-200"
            />
          )}

          <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
            {shareText}
          </p>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(shareText);
                setCopied(true);
                setTimeout(() => setCopied(false), 2500);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied Summary' : 'Copy Post Text'}
            </button>

            <button
              type="button"
              onClick={handleDownloadCard}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Download className="w-3.5 h-3.5" />
              Download Card PNG
            </button>

            <button
              type="button"
              onClick={() => void handleNativeShare()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 text-white text-xs font-medium hover:bg-teal-800"
            >
              <Share2 className="w-3.5 h-3.5" />
              Share Milestone
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
