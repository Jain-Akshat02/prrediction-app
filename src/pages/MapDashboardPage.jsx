import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Crosshair,
  Pentagon,
  Play,
  RotateCcw,
  Trash2,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import IndiaMap from '../components/IndiaMap';
import PredictionResults from '../components/PredictionResults';
import { predictionApi } from '../api/services';
import { getApiErrorMessage } from '../api/client';
import { formatArea, formatCoord } from '../utils/fwi';

export default function MapDashboardPage() {
  const location = useLocation();

  const [mode, setMode] = useState('point'); // 'point' | 'polygon'
  const [pointCoord, setPointCoord] = useState({ lat: 20.5937, lng: 78.9629 });
  const [latInput, setLatInput] = useState('20.5937');
  const [lngInput, setLngInput] = useState('78.9629');

  const [polygonCoords, setPolygonCoords] = useState([]);
  const [polygonAreaSqM, setPolygonAreaSqM] = useState(0);
  const [gridSpacing, setGridSpacing] = useState(0.5);

  const [pointResult, setPointResult] = useState(null);
  const [polygonResult, setPolygonResult] = useState(null);
  const [focusedGridPoint, setFocusedGridPoint] = useState(null);
  const [focusTrigger, setFocusTrigger] = useState(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Load saved area or search history item passed via router state
  useEffect(() => {
    const item = location.state?.loadedItem;
    if (!item) return;

    setError('');
    setFocusedGridPoint(null);

    if (item.type === 'polygon' && Array.isArray(item.polygonCoordinates) && item.polygonCoordinates.length >= 3) {
      setMode('polygon');
      setPolygonCoords(item.polygonCoordinates);
      setPointResult(null);
      if (item.predictionData?.grid_results) {
        setPolygonResult(item.predictionData);
      } else {
        setPolygonResult(null);
      }
      setFocusTrigger((n) => n + 1);
    } else if (item.latitude != null && item.longitude != null) {
      const lat = Number(item.latitude);
      const lng = Number(item.longitude);
      setMode('point');
      setPointCoord({ lat, lng });
      setLatInput(String(lat));
      setLngInput(String(lng));
      setPolygonResult(null);
      if (item.predictionData?.prediction) {
        setPointResult(item.predictionData);
      } else {
        setPointResult(null);
      }
      setFocusTrigger((n) => n + 1);
    }
  }, [location.state]);

  const handleSelectPoint = useCallback(({ lat, lng }) => {
    setPointCoord({ lat, lng });
    setLatInput(String(lat));
    setLngInput(String(lng));
    setError('');
  }, []);

  const handleManualCoordApply = (e) => {
    e.preventDefault();
    const lat = Number(latInput);
    const lng = Number(lngInput);
    if (Number.isNaN(lat) || Number.isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      setError('Enter valid latitude (-90 to 90) and longitude (-180 to 180).');
      return;
    }
    setError('');
    setPointCoord({ lat, lng });
    setFocusedGridPoint(null);
    setFocusTrigger((n) => n + 1);
  };

  const handleAddPolygonVertex = useCallback((vertex) => {
    setPolygonCoords((prev) => [...prev, vertex]);
    setPolygonResult(null);
    setError('');
  }, []);

  const handleUndoVertex = () => {
    setPolygonCoords((prev) => prev.slice(0, -1));
    setPolygonResult(null);
  };

  const handleClearPolygon = () => {
    setPolygonCoords([]);
    setPolygonAreaSqM(0);
    setPolygonResult(null);
    setFocusedGridPoint(null);
    setError('');
  };

  const handleModeSwitch = (nextMode) => {
    setMode(nextMode);
    setError('');
    setFocusedGridPoint(null);
  };

  const handleRunPrediction = async () => {
    setError('');
    setFocusedGridPoint(null);

    if (mode === 'point') {
      const lat = Number(latInput);
      const lng = Number(lngInput);
      if (Number.isNaN(lat) || Number.isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
        setError('Please select a valid coordinate on the map or enter valid numbers.');
        return;
      }

      setPointCoord({ lat, lng });
      setLoading(true);
      try {
        const res = await predictionApi.predictPoint({ latitude: lat, longitude: lng });
        setPointResult(res.data);
      } catch (err) {
        setError(getApiErrorMessage(err, 'Failed to run coordinate prediction.'));
      } finally {
        setLoading(false);
      }
      return;
    }

    if (polygonCoords.length < 3) {
      setError('Click at least 3 points on the India map to form a polygon area.');
      return;
    }

    setLoading(true);
    try {
      const res = await predictionApi.predictPolygon({
        coordinates: polygonCoords,
        grid_spacing: Number(gridSpacing),
      });
      setPolygonResult(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to run polygon area prediction.'));
    } finally {
      setLoading(false);
    }
  };

  const handleFocusGridPoint = (pt) => {
    setFocusedGridPoint(pt);
    setFocusTrigger((n) => n + 1);
  };

  return (
    <div className="dashboard-layout">
      <aside className="sidebar-panel">
        <div className="panel-section">
          <div className="panel-title-row">
            <h2>Coordinate Selection</h2>
          </div>

          <div className="mode-tabs" role="tablist" aria-label="Selection mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'point'}
              className={`mode-tab ${mode === 'point' ? 'active' : ''}`}
              onClick={() => handleModeSwitch('point')}
            >
              <Crosshair size={15} />
              <span>Single Point</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'polygon'}
              className={`mode-tab ${mode === 'polygon' ? 'active' : ''}`}
              onClick={() => handleModeSwitch('polygon')}
            >
              <Pentagon size={15} />
              <span>Polygon Area</span>
            </button>
          </div>

          {mode === 'point' ? (
            <form onSubmit={handleManualCoordApply} className="coord-form">
              <div className="coord-inputs">
                <div className="form-group">
                  <label htmlFor="lat-input">Latitude</label>
                  <input
                    id="lat-input"
                    type="number"
                    step="any"
                    value={latInput}
                    onChange={(e) => setLatInput(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="lng-input">Longitude</label>
                  <input
                    id="lng-input"
                    type="number"
                    step="any"
                    value={lngInput}
                    onChange={(e) => setLngInput(e.target.value)}
                  />
                </div>
              </div>
              <div className="coord-helper-row">
                <span className="muted-text">Click map or type coordinates</span>
                <button type="submit" className="btn btn-ghost btn-xs">
                  Locate Pin
                </button>
              </div>
            </form>
          ) : (
            <div className="polygon-controls">
              <div className="polygon-stats">
                <div>
                  <span className="stat-label">Vertices</span>
                  <span className="stat-value">{polygonCoords.length}</span>
                </div>
                <div>
                  <span className="stat-label">Approx. Area</span>
                  <span className="stat-value">{formatArea(polygonAreaSqM)}</span>
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="grid-spacing">Grid Spacing (degrees)</label>
                <select
                  id="grid-spacing"
                  value={gridSpacing}
                  onChange={(e) => setGridSpacing(Number(e.target.value))}
                >
                  <option value={0.5}>0.5° (~55 km, Default)</option>
                  <option value={0.25}>0.25° (~28 km, Medium)</option>
                  <option value={0.1}>0.1° (~11 km, Fine)</option>
                </select>
              </div>

              <div className="polygon-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleUndoVertex}
                  disabled={polygonCoords.length === 0}
                >
                  <RotateCcw size={14} />
                  <span>Undo Point</span>
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={handleClearPolygon}
                  disabled={polygonCoords.length === 0}
                >
                  <Trash2 size={14} />
                  <span>Clear</span>
                </button>
              </div>

              {polygonCoords.length > 0 && (
                <div className="vertex-list">
                  {polygonCoords.map(([lat, lng], idx) => (
                    <div key={`${lat}-${lng}-${idx}`} className="vertex-chip">
                      <span>#{idx + 1}</span>
                      <span className="tabular">
                        {formatCoord(lat, 4)}, {formatCoord(lng, 4)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="alert alert-error">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            className="btn btn-primary btn-full"
            onClick={handleRunPrediction}
            disabled={loading || (mode === 'polygon' && polygonCoords.length < 3)}
          >
            {loading ? (
              <>
                <Loader2 size={16} className="spin" />
                <span>Calculating FWI...</span>
              </>
            ) : (
              <>
                <Play size={16} />
                <span>{mode === 'point' ? 'Send Coordinates & Predict' : 'Run Polygon Prediction'}</span>
              </>
            )}
          </button>
        </div>

        <PredictionResults
          mode={mode}
          pointResult={pointResult}
          polygonResult={polygonResult}
          polygonCoords={polygonCoords}
          onFocusGridPoint={handleFocusGridPoint}
        />
      </aside>

      <main className="map-stage">
        <IndiaMap
          mode={mode}
          pointCoord={pointCoord}
          onSelectPoint={handleSelectPoint}
          polygonCoords={polygonCoords}
          onAddPolygonVertex={handleAddPolygonVertex}
          onPolygonAreaChange={setPolygonAreaSqM}
          gridResults={polygonResult?.grid_results}
          focusedGridPoint={focusedGridPoint}
          focusTrigger={focusTrigger}
        />
      </main>
    </div>
  );
}
