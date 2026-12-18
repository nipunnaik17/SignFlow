import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('flowsign_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Turns any failed request into a readable message.
export const errorMessage = (err) => err.response?.data?.message || 'Could not reach the server. Is the backend running?';

export default api;
