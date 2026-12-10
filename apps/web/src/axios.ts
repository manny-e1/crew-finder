import axios from 'axios';
import type { CurrentUser } from './atoms/localStorageAtoms';

const instance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
});

function storedUser(): CurrentUser | null {
  const raw = localStorage.getItem('currentUser');
  return raw ? JSON.parse(raw) : null;
}

instance.interceptors.request.use(function (config) {
  const token = storedUser()?.token;
  if (config.headers && token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else if (config.headers) {
    delete config.headers.Authorization;
  }
  return config;
});

instance.interceptors.response.use(undefined, function (error) {
  const sentToken = Boolean(error.config?.headers?.Authorization);
  if (error.response?.status === 401 && sentToken && storedUser()) {
    localStorage.removeItem('currentUser');
    const { pathname } = window.location;
    window.location.assign(/^\/(login|signup|public)/.test(pathname) ? pathname : '/login');
  }
  return Promise.reject(error);
});

export default instance;
