import axios from 'axios';

const API_URL =
  import.meta.env.VITE_API_URL ||
  (typeof window !== 'undefined' &&
  window.location.hostname !== 'localhost' &&
  window.location.hostname !== '127.0.0.1'
    ? '/api'
    : 'http://localhost:5000/api');

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  timeout: 65000, // Accommodates Render free-tier cold starts
});

let accessToken = null;
let onWakeupChange = null;

export const setAccessToken = (token) => {
  accessToken = token;
};

export const getAccessToken = () => accessToken;

export const registerWakeupListener = (listener) => {
  onWakeupChange = listener;
};

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    if (onWakeupChange) onWakeupChange(false);
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    if (!error.response && error.code === 'ECONNABORTED' && onWakeupChange) {
      onWakeupChange(true);
    }

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/login') &&
      !originalRequest.url?.includes('/auth/refresh')
    ) {
      originalRequest._retry = true;
      try {
        const { data } = await api.post('/auth/refresh');
        if (data?.data?.accessToken) {
          setAccessToken(data.data.accessToken);
          originalRequest.headers.Authorization = `Bearer ${data.data.accessToken}`;
          return api(originalRequest);
        }
      } catch (_refreshError) {
        setAccessToken(null);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
