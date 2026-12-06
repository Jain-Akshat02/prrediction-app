import { useState } from 'react';
import { Bookmark, Check, CloudRain, Droplets, Flame, Thermometer, Wind } from 'lucide-react';
import { classifyFwi, formatCoord, getFwiStyle } from '../utils/fwi';
import { savedAreasApi } from '../api/services';
import { getApiErrorMessage } from '../api/client';

function RiskBadge({ classification, fwi }) {
  const label = classification || classifyFwi(fwi);
  const style = getFwiStyle(label);
  return (
    <span
      className="risk-badge"
      style={{
        color: style.color,
        backgroundColor: style.bg,
        borderColor: style.border,
      }}
    >
      {label}
    </span>
  );
}

export default function PredictionResults({
  mode,
  pointResult,
  polygonResult,
  polygonCoords,
  onFocusGridPoint,
}) {
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState('');
  const [saveError, setSaveError] = useState('');

  const hasResult = mode === 'point' ? Boolean(pointResult) : Boolean(polygonResult);
  if (!hasResult) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveError('');
    setSaveSuccess('');

    try {
      let payload;
      if (mode === 'point' && pointResult) {
        const placeName = pointResult.weather?.name || null;
        payload = {
          title: title.trim() || undefined,
          type: 'point',
          latitude: pointResult.latitude,
          longitude: pointResult.longitude,
          label: placeName,
          summary: pointResult.prediction,
          predictionData: pointResult,
          notes: notes.trim(),
        };
      } else if (mode === 'polygon' && polygonResult) {
        payload = {
          title: title.trim() || undefined,
          type: 'polygon',
          latitude: polygonResult.centroid?.lat,
          longitude: polygonResult.centroid?.lon,
          polygonCoordinates: polygonCoords,
          summary: polygonResult.summary,
          predictionData: {
            ...polygonResult,
            polygonCoordinates: polygonCoords,
          },
          notes: notes.trim(),
        };
      }

      await savedAreasApi.create(payload);
      setSaveSuccess('Saved to your Saved Areas.');
      setShowSaveForm(false);
      setTitle('');
      setNotes('');
    } catch (err) {
      setSaveError(getApiErrorMessage(err, 'Failed to save prediction area.'));
    } finally {
      setSaving(false);
    }
  };

  if (mode === 'point' && pointResult) {
    const pred = pointResult.prediction || {};
    const input = pointResult.modelInput || {};
    const weatherName = pointResult.weather?.name;
    const fwiVal = Number(pred.fwi ?? 0);
    const classification = classifyFwi(fwiVal);

    return (
      <div className="result-card">
        <div className="result-header">
          <div>
            <div className="result-eyebrow">
              Point Assessment {weatherName ? `• ${weatherName}` : ''}
            </div>
            <div className="result-score-row">
              <span className="result-score">{fwiVal.toFixed(2)}</span>
              <span className="result-score-unit">FWI</span>
              <RiskBadge classification={classification} />
            </div>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setShowSaveForm((v) => !v);
              setSaveSuccess('');
              setSaveError('');
            }}
          >
            <Bookmark size={14} />
            <span>Save</span>
          </button>
        </div>

        <div className="coords-caption">
          Coordinates: {formatCoord(pointResult.latitude)}° N, {formatCoord(pointResult.longitude)}° E
        </div>

        {saveSuccess && (
          <div className="alert alert-success">
            <Check size={15} />
            <span>{saveSuccess}</span>
          </div>
        )}

        {showSaveForm && (
          <form onSubmit={handleSave} className="save-inline-form">
            <input
              type="text"
              placeholder={weatherName ? `Title (e.g., ${weatherName} Watch)` : 'Area title (optional)'}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <textarea
              rows={2}
              placeholder="Notes (optional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            {saveError && <div className="inline-error">{saveError}</div>}
            <div className="save-inline-actions">
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                {saving ? 'Saving...' : 'Save Location'}
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setShowSaveForm(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="metrics-section">
          <h4>Live Weather Inputs</h4>
          <div className="metrics-grid">
            <div className="metric-box">
              <span className="metric-label">
                <Thermometer size={13} /> Temp
              </span>
              <span className="metric-value">
                {input.Temperature_C !== undefined ? `${Number(input.Temperature_C).toFixed(1)} °C` : '—'}
              </span>
            </div>
            <div className="metric-box">
              <span className="metric-label">
                <Droplets size={13} /> Humidity
              </span>
              <span className="metric-value">
                {input.Humidity_Fraction !== undefined
                  ? `${Math.round(Number(input.Humidity_Fraction) * 100)}%`
                  : '—'}
              </span>
            </div>
            <div className="metric-box">
              <span className="metric-label">
                <Wind size={13} /> Wind
              </span>
              <span className="metric-value">
                {input.Wind_Speed_kmh !== undefined
                  ? `${Number(input.Wind_Speed_kmh).toFixed(1)} km/h`
                  : '—'}
              </span>
            </div>
            <div className="metric-box">
              <span className="metric-label">
                <CloudRain size={13} /> Rain
              </span>
              <span className="metric-value">
                {input.Rainfall_mm !== undefined ? `${Number(input.Rainfall_mm).toFixed(1)} mm` : '0 mm'}
              </span>
            </div>
          </div>
        </div>

        <div className="metrics-section">
          <h4>FWI Sub-Indices</h4>
          <div className="subindices-row">
            <div><span>FFMC</span><strong>{Number(pred.ffmc ?? 0).toFixed(1)}</strong></div>
            <div><span>DMC</span><strong>{Number(pred.dmc ?? 0).toFixed(1)}</strong></div>
            <div><span>DC</span><strong>{Number(pred.dc ?? 0).toFixed(1)}</strong></div>
            <div><span>ISI</span><strong>{Number(pred.isi ?? 0).toFixed(1)}</strong></div>
            <div><span>BUI</span><strong>{Number(pred.bui ?? 0).toFixed(1)}</strong></div>
          </div>
        </div>
      </div>
    );
  }

  // Polygon Grid Prediction Result
  const summary = polygonResult.summary || {};
  const gridResults = polygonResult.grid_results || [];
  const weatherUsed = polygonResult.weather_used;

  return (
    <div className="result-card">
      <div className="result-header">
        <div>
          <div className="result-eyebrow">Polygon Area Assessment</div>
          <div className="result-score-row">
            <span className="result-score">{Number(summary.mean_fwi ?? 0).toFixed(2)}</span>
            <span className="result-score-unit">Mean FWI</span>
            <RiskBadge classification={summary.overall_classification} />
          </div>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            setShowSaveForm((v) => !v);
            setSaveSuccess('');
            setSaveError('');
          }}
        >
          <Bookmark size={14} />
          <span>Save</span>
        </button>
      </div>

      {saveSuccess && (
        <div className="alert alert-success">
          <Check size={15} />
          <span>{saveSuccess}</span>
        </div>
      )}

      {showSaveForm && (
        <form onSubmit={handleSave} className="save-inline-form">
          <input
            type="text"
            placeholder="Area title (e.g., Western Ghats Zone)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <textarea
            rows={2}
            placeholder="Notes (optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          {saveError && <div className="inline-error">{saveError}</div>}
          <div className="save-inline-actions">
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
              {saving ? 'Saving...' : 'Save Area'}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowSaveForm(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="metrics-grid">
        <div className="metric-box">
          <span className="metric-label">Grid Points</span>
          <span className="metric-value">{summary.total_points ?? gridResults.length}</span>
        </div>
        <div className="metric-box">
          <span className="metric-label">
            <Flame size={13} /> High Risk (≥20)
          </span>
          <span className="metric-value">{summary.high_risk_count ?? 0}</span>
        </div>
        {summary.hottest_point && (
          <div className="metric-box">
            <span className="metric-label">Peak FWI</span>
            <span className="metric-value">{summary.hottest_point.fwi}</span>
          </div>
        )}
        {summary.safest_point && (
          <div className="metric-box">
            <span className="metric-label">Lowest FWI</span>
            <span className="metric-value">{summary.safest_point.fwi}</span>
          </div>
        )}
      </div>

      {weatherUsed && (
        <div className="coords-caption">
          Centroid Weather: {Number(weatherUsed.temp).toFixed(1)}°C •{' '}
          {Math.round(Number(weatherUsed.humidity) * 100)}% RH •{' '}
          {Number(weatherUsed.wind).toFixed(1)} km/h wind •{' '}
          {Number(weatherUsed.rainfall).toFixed(1)} mm rain
        </div>
      )}

      {gridResults.length > 0 && (
        <div className="metrics-section">
          <h4>Grid Breakdown ({gridResults.length} points)</h4>
          <div className="grid-table-wrap">
            <table className="grid-table">
              <thead>
                <tr>
                  <th>Lat, Lon</th>
                  <th>FWI</th>
                  <th>Risk</th>
                </tr>
              </thead>
              <tbody>
                {gridResults.slice(0, 100).map((pt, idx) => (
                  <tr
                    key={`${pt.lat}-${pt.lon}-${idx}`}
                    onClick={() => onFocusGridPoint?.(pt)}
                    title="Click to focus on map"
                  >
                    <td>
                      {formatCoord(pt.lat, 3)}, {formatCoord(pt.lon, 3)}
                    </td>
                    <td className="tabular">{pt.fwi}</td>
                    <td>
                      <RiskBadge classification={pt.classification} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {gridResults.length > 100 && (
              <div className="table-note">
                Showing first 100 of {gridResults.length} points. Click any marker on the map for details.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
