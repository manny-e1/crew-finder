import axios from 'axios';
import { useAtom } from 'jotai';
import { CurrentUser, currentUserAtom } from './atoms/localStorageAtoms';
const instance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
});
instance.interceptors.request.use(function (config) {
  const currentUser: CurrentUser | null =
    localStorage.getItem('currentUser') !== null
      ? JSON.parse(localStorage.getItem('currentUser')!)
      : null;

  const token = currentUser?.token;
  if (config.headers && token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else if (config.headers) {
    delete config.headers.Authorization;
  }

  return config;
});
export default instance;
