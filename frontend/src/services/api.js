import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - return data directly for convenience, but preserve errors
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    // Normalize error message from backend: { error } or { message }
    const backendError = error.response?.data?.error || error.response?.data?.message;
    if (backendError) {
      error.message = backendError;
    }
    return Promise.reject(error);
  }
);

export default api;
