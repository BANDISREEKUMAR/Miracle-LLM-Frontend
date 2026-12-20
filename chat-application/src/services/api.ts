import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import { ApiRequestError, isApiErrorResponse, isApiMessageError } from '@/types/api.types';
import { storage } from '@/utils/storage';

const baseURL = import.meta.env.VITE_API_BASE_URL?.trim() || 'http://localhost:8085';

export const api: AxiosInstance = axios.create({
  baseURL,
  headers: {
    Accept: 'application/json',
  },
  timeout: 120000, // AI responses can take a while
});

export const publicApi: AxiosInstance = axios.create({
  baseURL,
  headers: {
    Accept: 'application/json',
  },
  timeout: 30000,
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = storage.getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  const isFormData = typeof FormData !== 'undefined' && config.data instanceof FormData;
  if (isFormData) {
    // Let Axios/browser set the correct multipart boundary for FormData uploads.
    delete config.headers['Content-Type'];
    const headers = config.headers as unknown as { delete?: (name: string) => void };
    if (typeof headers.delete === 'function') {
      headers.delete('Content-Type');
      headers.delete('content-type');
    }
  } else if (config.data !== undefined && config.data !== null) {
    // Preserve JSON behavior for normal API requests.
    if (!config.headers['Content-Type'] && !config.headers['content-type']) {
      config.headers['Content-Type'] = 'application/json';
    }
  }

  return config;
});

function normalizeError(error: unknown): ApiRequestError {
  if (axios.isAxiosError(error)) {
    const err = error as AxiosError<unknown>;
    const status = err.response?.status;
    const data = err.response?.data;

    if (isApiErrorResponse(data)) {
      return new ApiRequestError({
        message: data.message || 'Request failed.',
        status: data.status,
        code: data.code,
        path: data.path,
        timestamp: data.timestamp,
        details: data,
      });
    }

    if (isApiMessageError(data)) {
      return new ApiRequestError({
        message: data.message,
        status: status ?? 0,
        details: data,
      });
    }

    if (status === 401) {
      return new ApiRequestError({
        message: 'Your session has expired. Please sign in again.',
        status: 401,
        code: 'UNAUTHORIZED',
      });
    }

    if (status === 403) {
      return new ApiRequestError({
        message: 'You do not have permission to perform this action.',
        status: 403,
        code: 'FORBIDDEN',
      });
    }

    if (status === 404) {
      return new ApiRequestError({
        message: 'The requested resource was not found.',
        status: 404,
        code: 'NOT_FOUND',
      });
    }

    if (status && status >= 500) {
      return new ApiRequestError({
        message: 'The server encountered an error. Please try again.',
        status,
        code: 'SERVER_ERROR',
      });
    }

    if (err.code === 'ECONNABORTED') {
      return new ApiRequestError({
        message: 'The request took too long. Please try again.',
        status: 0,
        code: 'NETWORK_TIMEOUT',
      });
    }

    if (err.request && !err.response) {
      return new ApiRequestError({
        message: 'Unable to reach the server. Please make sure the backend is running.',
        status: 0,
        code: 'NETWORK_ERROR',
      });
    }

    return new ApiRequestError({
      message: err.message || 'Request failed.',
      status: status ?? 0,
    });
  }

  if (error instanceof Error) {
    return new ApiRequestError({ message: error.message, status: 0 });
  }

  return new ApiRequestError({ message: 'An unexpected error occurred.', status: 0 });
}

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const normalized = normalizeError(error);

    // If we get a 401 on a protected request, clear stale auth.
    // The AuthContext/route guards will handle redirect.
    if (normalized.status === 401) {
      const hadToken = Boolean(storage.getToken());
      if (hadToken) {
        storage.clearAuth();
        // Dispatch a custom event so AuthContext can react.
        window.dispatchEvent(new CustomEvent('auth:unauthorized'));
      }
    }

    return Promise.reject(normalized);
  },
);

publicApi.interceptors.response.use(
  (response) => response,
  (error: unknown) => Promise.reject(normalizeError(error)),
);

export { normalizeError };



