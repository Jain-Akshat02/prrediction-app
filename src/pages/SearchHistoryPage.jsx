import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { History, MapPin, Trash2, AlertCircle } from 'lucide-react';
import { searchHistoryApi } from '../api/services';
import { getApiErrorMessage } from '../api/client';
import { classifyFwi, formatCoord, formatDateTime, getFwiStyle } from '../utils/fwi';

export default function SearchHistoryPage() {
  const navigate = useNavigate();
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await searchHistoryApi.list(50);
      setEntries(res.data || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load search history.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleDeleteEntry = async (id) => {
    try {
      await searchHistoryApi.removeById(id);
      setEntries((prev) => prev.filter((item) => item._id !== id));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to remove history entry.'));
    }
  };

  const handleClearAll = async () => {
    try {
      await searchHistoryApi.clearAll();
      setEntries([]);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to clear search history.'));
    }
  };

  const handleOpenOnMap = (entry) => {
    navigate('/', { state: { loadedItem: entry } });
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Search History</h1>
          <p>Recent coordinate and polygon prediction queries run from your account.</p>
        </div>
        {entries.length > 0 && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleClearAll}>
            <Trash2 size={14} />
            <span>Clear All History</span>
          </button>
        )}
      </div>

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="empty-state">Loading search history...</div>
      ) : entries.length === 0 ? (
        <div className="empty-state-card">
          <History size={28} />
          <h3>No prediction history yet</h3>
          <p>Your point and polygon coordinate predictions will automatically appear here.</p>
          <button type="button" className="btn btn-primary" onClick={() => navigate('/')}>
            Open Prediction Map
          </button>
        </div>
      ) : (
        <div className="history-table-card">
          <table className="history-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Location / Coordinates</th>
                <th>FWI & Risk</th>
                <th>Searched At</th>
                <th className="align-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => {
                const isPolygon = entry.type === 'polygon';
                const fwiValue = isPolygon ? entry.summary?.mean_fwi : entry.summary?.fwi;
                const classification = isPolygon
                  ? entry.summary?.overall_classification
                  : fwiValue !== undefined
                  ? classifyFwi(fwiValue)
                  : null;
                const badgeStyle = classification ? getFwiStyle(classification) : null;

                return (
                  <tr key={entry._id}>
                    <td>
                      <span className="type-pill">{isPolygon ? 'Polygon' : 'Point'}</span>
                    </td>
                    <td>
                      <div className="history-loc">
                        {entry.label && <strong>{entry.label}</strong>}
                        <span className="tabular">
                          {entry.latitude != null && entry.longitude != null
                            ? `${formatCoord(entry.latitude)}° N, ${formatCoord(entry.longitude)}° E`
                            : '—'}
                          {isPolygon && entry.polygonCoordinates?.length
                            ? ` (${entry.polygonCoordinates.length} vertices)`
                            : ''}
                        </span>
                      </div>
                    </td>
                    <td>
                      {fwiValue != null && badgeStyle ? (
                        <div className="history-risk">
                          <span className="tabular">{Number(fwiValue).toFixed(2)}</span>
                          <span
                            className="risk-badge"
                            style={{
                              color: badgeStyle.color,
                              backgroundColor: badgeStyle.bg,
                              borderColor: badgeStyle.border,
                            }}
                          >
                            {classification}
                          </span>
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>{formatDateTime(entry.searchedAt)}</td>
                    <td className="align-right">
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-xs"
                          onClick={() => handleOpenOnMap(entry)}
                        >
                          <MapPin size={13} />
                          <span>Load</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs text-danger"
                          onClick={() => handleDeleteEntry(entry._id)}
                          title="Delete entry"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
