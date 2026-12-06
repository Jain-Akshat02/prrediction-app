import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bookmark, Edit2, MapPin, Trash2, Check, X, AlertCircle } from 'lucide-react';
import { savedAreasApi } from '../api/services';
import { getApiErrorMessage } from '../api/client';
import { classifyFwi, formatCoord, formatDateTime, getFwiStyle } from '../utils/fwi';

export default function SavedAreasPage() {
  const navigate = useNavigate();
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const loadAreas = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await savedAreasApi.list();
      setAreas(res.data || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load saved areas.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAreas();
  }, []);

  const startEdit = (area) => {
    setEditingId(area._id);
    setEditTitle(area.title || '');
    setEditNotes(area.notes || '');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditTitle('');
    setEditNotes('');
  };

  const handleSaveEdit = async (id) => {
    setSavingEdit(true);
    try {
      const res = await savedAreasApi.update(id, { title: editTitle, notes: editNotes });
      setAreas((prev) => prev.map((a) => (a._id === id ? res.data : a)));
      cancelEdit();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update saved area.'));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await savedAreasApi.remove(id);
      setAreas((prev) => prev.filter((a) => a._id !== id));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete saved area.'));
    }
  };

  const handleOpenOnMap = (area) => {
    navigate('/', { state: { loadedItem: area } });
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Saved Areas</h1>
          <p>Bookmarked locations and polygon risk zones from your wildfire predictions.</p>
        </div>
      </div>

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="empty-state">Loading saved areas...</div>
      ) : areas.length === 0 ? (
        <div className="empty-state-card">
          <Bookmark size={28} />
          <h3>No saved areas yet</h3>
          <p>Run a point or polygon prediction on the India map and click Save to keep it here.</p>
          <button type="button" className="btn btn-primary" onClick={() => navigate('/')}>
            Open Prediction Map
          </button>
        </div>
      ) : (
        <div className="cards-grid">
          {areas.map((area) => {
            const isPolygon = area.type === 'polygon';
            const fwiValue = isPolygon ? area.summary?.mean_fwi : area.summary?.fwi;
            const classification = isPolygon
              ? area.summary?.overall_classification
              : fwiValue !== undefined
              ? classifyFwi(fwiValue)
              : null;
            const badgeStyle = classification ? getFwiStyle(classification) : null;
            const isEditing = editingId === area._id;

            return (
              <div key={area._id} className="saved-card">
                {isEditing ? (
                  <div className="edit-card-form">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      placeholder="Title"
                    />
                    <textarea
                      rows={3}
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      placeholder="Notes"
                    />
                    <div className="card-actions">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={savingEdit}
                        onClick={() => handleSaveEdit(area._id)}
                      >
                        <Check size={14} />
                        <span>Save</span>
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={cancelEdit}>
                        <X size={14} />
                        <span>Cancel</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="saved-card-top">
                      <div>
                        <span className="type-pill">{isPolygon ? 'Polygon' : 'Point'}</span>
                        <h3>{area.title || 'Saved Prediction Area'}</h3>
                      </div>
                      {badgeStyle && (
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
                      )}
                    </div>

                    <div className="saved-card-meta">
                      {area.latitude != null && area.longitude != null && (
                        <div>
                          Center: {formatCoord(area.latitude)}° N, {formatCoord(area.longitude)}° E
                        </div>
                      )}
                      {fwiValue != null && (
                        <div>
                          {isPolygon ? 'Mean FWI' : 'FWI'}: <strong>{Number(fwiValue).toFixed(2)}</strong>
                          {isPolygon && area.summary?.total_points
                            ? ` (${area.summary.total_points} grid points)`
                            : ''}
                        </div>
                      )}
                      <div>Saved {formatDateTime(area.savedAt)}</div>
                    </div>

                    {area.notes && <p className="saved-notes">{area.notes}</p>}

                    <div className="card-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleOpenOnMap(area)}
                      >
                        <MapPin size={14} />
                        <span>Open on Map</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => startEdit(area)}
                        title="Edit title and notes"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm text-danger"
                        onClick={() => handleDelete(area._id)}
                        title="Delete saved area"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
