import { useEffect, useRef, useState } from 'react';
import { MapPin, Search, AlertTriangle } from 'lucide-react';
import { useGoogleMaps } from '../hooks/useGoogleMaps';
import { getFwiStyle } from '../utils/fwi';

const INDIA_CENTER = { lat: 22.5937, lng: 78.9629 };
const INDIA_BOUNDS = {
  north: 37.6,
  south: 6.0,
  west: 67.0,
  east: 98.5,
};

export default function IndiaMap({
  mode,
  pointCoord,
  onSelectPoint,
  polygonCoords,
  onAddPolygonVertex,
  onPolygonAreaChange,
  gridResults,
  focusedGridPoint,
  focusTrigger,
}) {
  const { isLoaded, loadError } = useGoogleMaps();
  const mapContainerRef = useRef(null);
  const searchInputRef = useRef(null);

  const mapRef = useRef(null);
  const pointMarkerRef = useRef(null);
  const polygonRef = useRef(null);
  const vertexMarkersRef = useRef([]);
  const gridMarkersRef = useRef([]);
  const infoWindowRef = useRef(null);

  const modeRef = useRef(mode);
  const onSelectPointRef = useRef(onSelectPoint);
  const onAddPolygonVertexRef = useRef(onAddPolygonVertex);

  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    onSelectPointRef.current = onSelectPoint;
  }, [onSelectPoint]);

  useEffect(() => {
    onAddPolygonVertexRef.current = onAddPolygonVertex;
  }, [onAddPolygonVertex]);

  // Initialize Google Map centered on India
  useEffect(() => {
    if (!isLoaded || !mapContainerRef.current || mapRef.current) return;

    const map = new window.google.maps.Map(mapContainerRef.current, {
      center: INDIA_CENTER,
      zoom: 5,
      minZoom: 4,
      maxZoom: 18,
      restriction: {
        latLngBounds: INDIA_BOUNDS,
        strictBounds: false,
      },
      mapTypeId: 'terrain',
      mapTypeControl: true,
      mapTypeControlOptions: {
        position: window.google.maps.ControlPosition.TOP_RIGHT,
      },
      streetViewControl: false,
      fullscreenControl: true,
      clickableIcons: false,
    });

    infoWindowRef.current = new window.google.maps.InfoWindow();

    const clickListener = map.addListener('click', (event) => {
      const lat = Number(event.latLng.lat().toFixed(6));
      const lng = Number(event.latLng.lng().toFixed(6));

      if (modeRef.current === 'point') {
        onSelectPointRef.current?.({ lat, lng });
      } else {
        onAddPolygonVertexRef.current?.([lat, lng]);
      }
    });

    // Optional India Places Autocomplete (degrades gracefully if Places API isn't enabled)
    let autocompleteListener = null;
    if (window.google.maps.places?.Autocomplete && searchInputRef.current) {
      try {
        const autocomplete = new window.google.maps.places.Autocomplete(searchInputRef.current, {
          componentRestrictions: { country: 'in' },
          fields: ['geometry', 'name', 'formatted_address'],
        });
        autocompleteListener = autocomplete.addListener('place_changed', () => {
          const place = autocomplete.getPlace();
          const location = place?.geometry?.location;
          if (!location) return;

          const lat = Number(location.lat().toFixed(6));
          const lng = Number(location.lng().toFixed(6));
          map.panTo({ lat, lng });
          map.setZoom(10);

          if (modeRef.current === 'point') {
            onSelectPointRef.current?.({ lat, lng });
          }
        });
      } catch {
        // Ignore if Places library is restricted on the key
      }
    }

    mapRef.current = map;

    return () => {
      window.google.maps.event.removeListener(clickListener);
      if (autocompleteListener) {
        window.google.maps.event.removeListener(autocompleteListener);
      }
    };
  }, [isLoaded]);

  // Render selected single point marker
  useEffect(() => {
    const map = mapRef.current;
    if (!isLoaded || !map) return;

    if (pointMarkerRef.current) {
      pointMarkerRef.current.setMap(null);
      pointMarkerRef.current = null;
    }

    if (mode === 'point' && pointCoord && Number.isFinite(pointCoord.lat) && Number.isFinite(pointCoord.lng)) {
      const marker = new window.google.maps.Marker({
        position: { lat: pointCoord.lat, lng: pointCoord.lng },
        map,
        title: `Selected Point (${pointCoord.lat.toFixed(4)}, ${pointCoord.lng.toFixed(4)})`,
      });
      pointMarkerRef.current = marker;
    }
  }, [isLoaded, mode, pointCoord]);

  // Render polygon & vertices and compute area
  useEffect(() => {
    const map = mapRef.current;
    if (!isLoaded || !map) return;

    if (polygonRef.current) {
      polygonRef.current.setMap(null);
      polygonRef.current = null;
    }
    vertexMarkersRef.current.forEach((m) => m.setMap(null));
    vertexMarkersRef.current = [];

    if (mode !== 'polygon' || !polygonCoords?.length) {
      onPolygonAreaChange?.(0);
      return;
    }

    const pathLatLngs = polygonCoords.map(([lat, lng]) => ({ lat, lng }));

    vertexMarkersRef.current = pathLatLngs.map(
      (pos, idx) =>
        new window.google.maps.Marker({
          position: pos,
          map,
          label: {
            text: String(idx + 1),
            color: '#ffffff',
            fontSize: '11px',
            fontWeight: '600',
          },
          icon: {
            path: window.google.maps.SymbolPath.CIRCLE,
            scale: 9,
            fillColor: '#1d4ed8',
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 2,
          },
        })
    );

    if (pathLatLngs.length >= 2) {
      const polygon = new window.google.maps.Polygon({
        paths: pathLatLngs,
        map,
        strokeColor: '#1d4ed8',
        strokeOpacity: 0.9,
        strokeWeight: 2,
        fillColor: '#3b82f6',
        fillOpacity: pathLatLngs.length >= 3 ? 0.16 : 0,
        clickable: false,
      });
      polygonRef.current = polygon;
    }

    if (pathLatLngs.length >= 3 && window.google.maps.geometry?.spherical) {
      const mvcPath = pathLatLngs.map((p) => new window.google.maps.LatLng(p.lat, p.lng));
      const areaSqMeters = window.google.maps.geometry.spherical.computeArea(mvcPath);
      onPolygonAreaChange?.(areaSqMeters);
    } else {
      onPolygonAreaChange?.(0);
    }
  }, [isLoaded, mode, polygonCoords, onPolygonAreaChange]);

  // Render FWI grid result markers for polygon prediction
  useEffect(() => {
    const map = mapRef.current;
    if (!isLoaded || !map) return;

    gridMarkersRef.current.forEach((m) => m.setMap(null));
    gridMarkersRef.current = [];
    infoWindowRef.current?.close();

    if (mode !== 'polygon' || !gridResults?.length) return;

    gridMarkersRef.current = gridResults.map((pt) => {
      const style = getFwiStyle(pt.classification || pt.fwi);
      const marker = new window.google.maps.Marker({
        position: { lat: pt.lat, lng: pt.lon },
        map,
        title: `FWI ${pt.fwi} (${pt.classification})`,
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: 7,
          fillColor: style.markerColor,
          fillOpacity: 0.92,
          strokeColor: '#ffffff',
          strokeWeight: 1.5,
        },
      });

      marker.addListener('click', () => {
        const sub = pt.sub_indices || {};
        infoWindowRef.current.setContent(`
          <div style="font-family: system-ui, sans-serif; min-width: 170px; color: #0f172a;">
            <div style="font-weight: 700; font-size: 13px; margin-bottom: 4px;">
              FWI: ${pt.fwi} — <span style="color:${style.color}">${pt.classification}</span>
            </div>
            <div style="font-size: 12px; color: #475569; margin-bottom: 6px;">
              ${pt.lat.toFixed(4)}° N, ${pt.lon.toFixed(4)}° E
            </div>
            <div style="font-size: 11px; display: grid; grid-template-columns: 1fr 1fr; gap: 2px 10px;">
              <span>FFMC: <b>${sub.ffmc ?? '—'}</b></span>
              <span>DMC: <b>${sub.dmc ?? '—'}</b></span>
              <span>DC: <b>${sub.dc ?? '—'}</b></span>
              <span>ISI: <b>${sub.isi ?? '—'}</b></span>
              <span>BUI: <b>${sub.bui ?? '—'}</b></span>
            </div>
          </div>
        `);
        infoWindowRef.current.open(map, marker);
      });

      return marker;
    });
  }, [isLoaded, mode, gridResults]);

  // Pan map when user loads a saved area/history item or clicks a grid row
  useEffect(() => {
    const map = mapRef.current;
    if (!isLoaded || !map || !focusTrigger) return;

    if (focusedGridPoint) {
      map.panTo({ lat: focusedGridPoint.lat, lng: focusedGridPoint.lon });
      if (map.getZoom() < 8) map.setZoom(8);
      return;
    }

    if (mode === 'point' && pointCoord) {
      map.panTo({ lat: pointCoord.lat, lng: pointCoord.lng });
      if (map.getZoom() < 8) map.setZoom(8);
    } else if (mode === 'polygon' && polygonCoords?.length) {
      const bounds = new window.google.maps.LatLngBounds();
      polygonCoords.forEach(([lat, lng]) => bounds.extend({ lat, lng }));
      map.fitBounds(bounds, 60);
    }
  }, [focusTrigger, isLoaded, mode, pointCoord, polygonCoords, focusedGridPoint]);

  const handleResetIndiaView = () => {
    if (!mapRef.current) return;
    mapRef.current.panTo(INDIA_CENTER);
    mapRef.current.setZoom(5);
  };

  if (loadError) {
    return (
      <div className="map-placeholder">
        <div className="map-placeholder-card">
          <AlertTriangle size={28} className="text-warning" />
          <h3>Google Maps API Key Required</h3>
          {loadError === 'missing_key' ? (
            <>
              <p>
                Add your Google Maps JavaScript API key to the frontend <code>.env</code> file so the interactive India map can load:
              </p>
              <pre className="code-snippet">VITE_GOOGLE_MAPS_API_KEY=your_api_key_here</pre>
              <p className="muted-text">
                Enable <strong>Maps JavaScript API</strong> (and optionally <strong>Places API</strong>) in Google Cloud Console, then restart the dev server.
              </p>
            </>
          ) : (
            <p>{loadError}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="map-wrapper">
      <div className="map-overlay-top">
        <div className="map-search-box">
          <Search size={15} className="map-search-icon" />
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Search a location in India..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search location in India"
          />
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={handleResetIndiaView}>
          <MapPin size={14} />
          <span>Reset India View</span>
        </button>
      </div>

      <div ref={mapContainerRef} className="map-canvas" />

      <div className="map-overlay-bottom">
        <span>
          {mode === 'point'
            ? 'Click anywhere on India to select a coordinate'
            : 'Click on India to add polygon vertices (minimum 3 points)'}
        </span>
      </div>
    </div>
  );
}
