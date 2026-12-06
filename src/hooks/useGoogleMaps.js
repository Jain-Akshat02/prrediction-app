import { useEffect, useState } from 'react';

let googleMapsPromise = null;

function loadGoogleMapsScript(apiKey) {
  if (window.google?.maps?.geometry) {
    return Promise.resolve(window.google);
  }

  if (googleMapsPromise) {
    return googleMapsPromise;
  }

  googleMapsPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector('script[data-google-maps-sdk="true"]');
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(window.google));
      existingScript.addEventListener('error', () => reject(new Error('Failed to load Google Maps script.')));
      return;
    }

    const script = document.createElement('script');
    script.dataset.googleMapsSdk = 'true';
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      apiKey
    )}&libraries=geometry,places&region=IN`;
    script.async = true;
    script.defer = true;

    script.onload = () => {
      if (window.google?.maps) {
        resolve(window.google);
      } else {
        googleMapsPromise = null;
        reject(new Error('Google Maps SDK loaded, but window.google.maps is unavailable.'));
      }
    };

    script.onerror = () => {
      googleMapsPromise = null;
      reject(new Error('Failed to load Google Maps JavaScript API. Check your API key and network connection.'));
    };

    document.head.appendChild(script);
  });

  return googleMapsPromise;
}

export function useGoogleMaps() {
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
  const hasValidKey = Boolean(apiKey && apiKey !== 'your_google_maps_api_key_here');

  const [isLoaded, setIsLoaded] = useState(() => Boolean(window.google?.maps?.geometry));
  const [loadError, setLoadError] = useState(() => (hasValidKey ? null : 'missing_key'));

  useEffect(() => {
    if (!hasValidKey) {
      setLoadError('missing_key');
      setIsLoaded(false);
      return;
    }

    let cancelled = false;
    const prevAuthFailure = window.gm_authFailure;
    window.gm_authFailure = () => {
      if (!cancelled) {
        setLoadError('Google Maps API authentication failed. Please verify VITE_GOOGLE_MAPS_API_KEY in .env.');
        setIsLoaded(false);
      }
      if (typeof prevAuthFailure === 'function') {
        prevAuthFailure();
      }
    };

    loadGoogleMapsScript(apiKey)
      .then(() => {
        if (!cancelled) {
          setIsLoaded(true);
          setLoadError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(err.message || 'Unable to load Google Maps.');
          setIsLoaded(false);
        }
      });

    return () => {
      cancelled = true;
      window.gm_authFailure = prevAuthFailure;
    };
  }, [apiKey, hasValidKey]);

  return { isLoaded, loadError };
}
