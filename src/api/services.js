import apiClient from './client';

export const authApi = {
  async login({ email, password }) {
    const { data } = await apiClient.post('/api/auth/login', { email, password });
    return data;
  },

  async register(payload) {
    const { data } = await apiClient.post('/api/auth/register', payload);
    return data;
  },
};

export const predictionApi = {
  async predictPoint({ latitude, longitude }) {
    const { data } = await apiClient.post('/api/predict', { latitude, longitude });
    return data;
  },

  async predictPolygon({ coordinates, grid_spacing = 0.5 }) {
    const { data } = await apiClient.post('/api/predict/polygon', {
      coordinates,
      grid_spacing,
    });
    return data;
  },
};

export const savedAreasApi = {
  async list() {
    const { data } = await apiClient.get('/api/saved-areas');
    return data;
  },

  async getById(id) {
    const { data } = await apiClient.get(`/api/saved-areas/${id}`);
    return data;
  },

  async create(payload) {
    const { data } = await apiClient.post('/api/saved-areas', payload);
    return data;
  },

  async update(id, { title, notes }) {
    const { data } = await apiClient.patch(`/api/saved-areas/${id}`, { title, notes });
    return data;
  },

  async remove(id) {
    const { data } = await apiClient.delete(`/api/saved-areas/${id}`);
    return data;
  },
};

export const searchHistoryApi = {
  async list(limit = 30) {
    const { data } = await apiClient.get('/api/search-history', { params: { limit } });
    return data;
  },

  async clearAll() {
    const { data } = await apiClient.delete('/api/search-history');
    return data;
  },

  async removeById(id) {
    const { data } = await apiClient.delete(`/api/search-history/${id}`);
    return data;
  },
};
