import { useCallback, useEffect, useRef, useState } from 'react';
import type { LatLng } from '../types/geo';

export interface GeolocationState {
  enabled: boolean;
  position: LatLng | null;
  accuracyMeters: number | null;
  error: string | null;
  isLocating: boolean;
  toggleLocation: () => void;
}

export function useGeolocation(): GeolocationState {
  const [enabled, setEnabled] = useState(false);
  const [position, setPosition] = useState<LatLng | null>(null);
  const [accuracyMeters, setAccuracyMeters] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const watchIdRef = useRef<number | null>(null);

  const stopWatching = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setIsLocating(false);
  }, []);

  useEffect(() => {
    if (!enabled) {
      stopWatching();
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      setEnabled(false);
      return;
    }

    setIsLocating(true);
    setError(null);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setPosition({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setAccuracyMeters(Math.round(pos.coords.accuracy));
        setIsLocating(false);
        setError(null);
      },
      (err) => {
        setIsLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setError('Location access denied. Please enable location permissions in your browser.');
          setEnabled(false);
        } else {
          setError('Unable to determine live GPS coordinates.');
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 15000,
        timeout: 12000,
      }
    );

    return () => {
      stopWatching();
    };
  }, [enabled, stopWatching]);

  const toggleLocation = useCallback(() => {
    setEnabled((prev) => !prev);
  }, []);

  return {
    enabled,
    position,
    accuracyMeters,
    error,
    isLocating,
    toggleLocation,
  };
}
