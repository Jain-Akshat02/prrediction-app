/**
 * Shared Fire Weather Index (FWI) classification and formatting helpers.
 * Thresholds mirror wildfire-model/model.py classify_fwi().
 */

export const FWI_LEVELS = {
  'Very Low': {
    label: 'Very Low',
    color: '#15803d',
    bg: '#dcfce7',
    border: '#86efac',
    markerColor: '#16a34a',
  },
  Low: {
    label: 'Low',
    color: '#4d7c0f',
    bg: '#ecfccb',
    border: '#bef264',
    markerColor: '#65a30d',
  },
  Moderate: {
    label: 'Moderate',
    color: '#b45309',
    bg: '#fef3c7',
    border: '#fcd34d',
    markerColor: '#d97706',
  },
  High: {
    label: 'High',
    color: '#c2410c',
    bg: '#ffedd5',
    border: '#fdba74',
    markerColor: '#ea580c',
  },
  Extreme: {
    label: 'Extreme',
    color: '#b91c1c',
    bg: '#fee2e2',
    border: '#fca5a5',
    markerColor: '#dc2626',
  },
};

export function classifyFwi(fwi) {
  const value = Number(fwi);
  if (Number.isNaN(value)) return 'Very Low';
  if (value < 5) return 'Very Low';
  if (value < 10) return 'Low';
  if (value < 20) return 'Moderate';
  if (value < 30) return 'High';
  return 'Extreme';
}

export function getFwiStyle(classificationOrValue) {
  const key =
    typeof classificationOrValue === 'number'
      ? classifyFwi(classificationOrValue)
      : classificationOrValue || 'Very Low';
  return FWI_LEVELS[key] || FWI_LEVELS['Very Low'];
}

export function formatCoord(val, digits = 4) {
  const num = Number(val);
  if (Number.isNaN(num)) return '—';
  return num.toFixed(digits);
}

export function formatArea(sqMeters) {
  if (!sqMeters || sqMeters <= 0) return '0 sq km';
  if (sqMeters < 1_000_000) {
    return `${(sqMeters / 10_000).toFixed(2)} ha (${Math.round(sqMeters).toLocaleString()} m²)`;
  }
  return `${(sqMeters / 1_000_000).toFixed(2)} sq km`;
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  try {
    return new Date(isoString).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return isoString;
  }
}
