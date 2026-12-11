import axios from 'axios';

// One Axios instance for the whole app. All API calls go through here.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

// Attach the JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the token expires or is rejected, clear it and go back to login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthCall = error.config?.url?.startsWith('/auth/');
    if (error.response?.status === 401 && !isAuthCall) {
      localStorage.removeItem('token');
      if (window.location.pathname !== '/login') window.location.assign('/login');
    }
    return Promise.reject(error);
  }
);

// Turns any Axios error into a message that is safe to show the user
export const errorMessage = (error) =>
  error.response?.data?.message ||
  (error.request ? 'Cannot reach the server. Is the backend running?' : 'Something went wrong');

export default api;
