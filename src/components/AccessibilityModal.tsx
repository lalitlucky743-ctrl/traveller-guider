import React from 'react';
import { X } from 'lucide-react';

interface AccessibilityModalProps {
  isOpen: boolean;
  onClose: () => void;
  highContrast: boolean;
  onToggleHighContrast: () => void;
  textScale: 'normal' | 'large';
  onChangeTextScale: (scale: 'normal' | 'large') => void;
  voiceEnabled: boolean;
  onToggleVoice: () => void;
}

export const AccessibilityModal: React.FC<AccessibilityModalProps> = ({
  isOpen,
  onClose,
  highContrast,
  onToggleHighContrast,
  textScale,
  onChangeTextScale,
  voiceEnabled,
  onToggleVoice,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Accessibility Preferences"
    >
      <div className="w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h2 className="text-base font-bold text-slate-900">
            Accessibility & Navigation Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close accessibility settings"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4 text-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="font-medium text-slate-900">High-Contrast Mode</div>
              <div className="text-xs text-slate-500">
                Strengthens borders and text contrast across maps and panels.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={highContrast}
              onClick={onToggleHighContrast}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                highContrast
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-white border-slate-300 text-slate-700'
              }`}
            >
              {highContrast ? 'On' : 'Off'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="font-medium text-slate-900">Text Size</div>
              <div className="text-xs text-slate-500">
                Enlarge UI typography for easier outdoor readability.
              </div>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => onChangeTextScale('normal')}
                className={`px-2.5 py-1 rounded text-xs font-medium ${
                  textScale === 'normal' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Standard
              </button>
              <button
                type="button"
                onClick={() => onChangeTextScale('large')}
                className={`px-2.5 py-1 rounded text-xs font-medium ${
                  textScale === 'large' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Large
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="font-medium text-slate-900">Voice-Guided Turn Audio</div>
              <div className="text-xs text-slate-500">
                Speak route maneuvers aloud during active navigation.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={voiceEnabled}
              onClick={onToggleVoice}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                voiceEnabled
                  ? 'bg-teal-700 border-teal-700 text-white'
                  : 'bg-white border-slate-300 text-slate-700'
              }`}
            >
              {voiceEnabled ? 'Enabled' : 'Muted'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
