import axios from 'axios';
import { authStore } from '@/modules/auth/store/auth.store';
import { env } from '@/shared/config/env';

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 30_000,
});
apiClient.interceptors.request.use((config) => {
  const token = authStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

apiClient.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = String(err?.config?.url ?? '');
    const isAuthCall = url.includes('/auth/login') || url.includes('/auth/azure');
    if (err?.response?.status === 401 && !isAuthCall) {
      authStore.getState().logout();
    }
    return Promise.reject(err);
  },
);
