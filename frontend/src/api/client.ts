import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '';

export const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

export const settingsApi = {
  get: () => api.get('/api/settings'),
  update: (data: unknown) => api.put('/api/settings', data),
  authorize: (phoneNumber: string) => api.post('/api/settings/authorize', { phoneNumber }),
  confirmAuth: (code: string, password?: string) =>
    api.post('/api/settings/authorize/confirm', { code, password }),
  getStatus: () => api.get('/api/settings/status'),
  clearAuth: () => api.post('/api/settings/authorize/clear'),
  testConnection: () => api.get('/api/settings/test-connection'),
};

export const communitiesApi = {
  getAll: () => api.get('/api/communities'),
  create: (data: unknown) => api.post('/api/communities', data),
  update: (id: string, data: unknown) => api.put(`/api/communities/${id}`, data),
  delete: (id: string) => api.delete(`/api/communities/${id}`),
  toggle: (id: string) => api.patch(`/api/communities/${id}/toggle`),
};

export type ProxyType = 'None' | 'Http' | 'Socks5' | 'MtProto';
export type MediaFilterMode = 'All' | 'Include' | 'Exclude';

export interface ParseOptions {
  forceRedownload?: boolean;
  includeHistorical?: boolean;
  dateFrom?: string | null;
  dateTo?: string | null;
  maxTracksPerSession?: number;
  delayBetweenDownloadsMs?: number;
  mediaFilter?: MediaFilterMode;
  includeExtensions?: string[];
  excludeExtensions?: string[];
}

export const parserApi = {
  getStatus: () => api.get('/api/parser/status'),
  start: (options?: ParseOptions) => api.post('/api/parser/start', options ?? {}),
  stop: () => api.post('/api/parser/stop'),
  getSessionLogs: (id: string) => api.get(`/api/parser/session/${id}/logs`),
};

export const reportsApi = {
  getSessions: (page = 1, pageSize = 20, status?: string) =>
    api.get('/api/reports/sessions', { params: { page, pageSize, status } }),
  getSession: (id: string) => api.get(`/api/reports/sessions/${id}`),
  getStats: () => api.get('/api/reports/stats'),
};

