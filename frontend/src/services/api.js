import axios from 'axios';

const BASE_URL = import.meta.env.DEV
  ? 'http://localhost:5000'
  : 'https://pdf2quiz-ai-backend.onrender.com';

const api = axios.create({
  baseURL: `${BASE_URL}/api`,
  timeout: 60000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('pdf2quiz_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname;
      const isAuthRoute = ['/login', '/register', '/forgot-password', '/reset-password', '/'].includes(
        currentPath
      );
      localStorage.removeItem('pdf2quiz_token');
      if (!isAuthRoute) {
        window.dispatchEvent(new Event('pdf2quiz:unauthorized'));
      }
    }
    const message =
      error.response?.data?.message ||
      error.message ||
      'An unexpected error occurred. Please try again.';
    return Promise.reject(new Error(message));
  }
);

export default api;
