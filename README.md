# Wildfire Risk Prediction — Frontend (`prrediction-app`)

React + Vite frontend for the India Wildfire Risk (FWI) Prediction system, connecting to `Prediction-backend`.

## Features

- **Authentication**: User Login (`/login`) and Registration (`/register`) integrated with `/api/auth/login` and `/api/auth/register` with JWT session management.
- **Interactive India Map**: Google Maps interface centered and bounded on India (`VITE_GOOGLE_MAPS_API_KEY`) supporting:
  - **Single Point Mode** (`POST /api/predict`): Click anywhere on India or enter coordinates to get live OpenWeather inputs and Fire Weather Index (FWI) & sub-indices (`FFMC`, `DMC`, `DC`, `ISI`, `BUI`).
  - **Polygon Area Mode** (`POST /api/predict/polygon`): Click 3+ vertices on the India map, view geodesic area, configure grid spacing (`0.5°`, `0.25°`, `0.1°`), and inspect color-coded FWI grid markers and summary statistics.
- **Saved Areas** (`/saved-areas`): Save, rename, add notes, reload onto the map, or delete prediction locations and polygons.
- **Search History** (`/history`): View past point/polygon queries, reload them onto the map, or clear history.

## Environment Setup

Add your Google Maps JavaScript API key to `.env` (see `.env.example`):

```env
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
VITE_API_BASE_URL=http://localhost:5000
```

Enable **Maps JavaScript API** (and optionally **Places API** for the India location search bar) in your Google Cloud project.

## Running Locally

```bash
npm install
npm run dev
```

Make sure the Node.js backend (`Prediction-backend/backend/server.js`, default port `5000`) and the Python FastAPI FWI service (`Prediction-backend/wildfire-model/main.py`, port `8000`) are running.
