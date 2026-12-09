import axios from 'axios';
import { firebaseAuth, isFirebaseConfigured } from './firebase';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';
const TOKEN_STORAGE_KEY = 'lostlink_auth_token';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

apiClient.interceptors.request.use(async (config) => {
  let token = localStorage.getItem(TOKEN_STORAGE_KEY);
  if (isFirebaseConfigured && firebaseAuth?.currentUser) {
    token = await firebaseAuth.currentUser.getIdToken();
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  }
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function getStoredToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export function resolveImageUrl(path) {
  if (!path) return null;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}

export async function fetchApiHealth() {
  const { data } = await apiClient.get('/api/health');
  return data;
}

export async function demoLogin(payload) {
  const { data } = await apiClient.post('/api/auth/demo-login', payload);
  return data;
}

export async function registerUser(payload) {
  const { data } = await apiClient.post('/api/auth/register', payload);
  return data;
}

export async function loginUser(payload) {
  const { data } = await apiClient.post('/api/auth/login', payload);
  return data;
}

export async function fetchCurrentUser() {
  const { data } = await apiClient.get('/api/auth/me');
  return data;
}

export async function syncFirebaseUser(payload, tokenOverride = null) {
  const headers = tokenOverride ? { Authorization: `Bearer ${tokenOverride}` } : undefined;
  const { data } = await apiClient.post('/api/auth/firebase-sync', payload, { headers });
  return data;
}

export async function fetchCategories() {
  const { data } = await apiClient.get('/api/reports/categories');
  return data;
}

export async function fetchReports(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined && v !== false)
  );
  const { data } = await apiClient.get('/api/reports', { params: cleanParams });
  return data;
}

export async function fetchReportById(reportId) {
  const { data } = await apiClient.get(`/api/reports/${reportId}`);
  return data;
}

export async function createReport(type, formData) {
  const endpoint = type === 'found' ? '/api/reports/found' : '/api/reports/lost';
  const { data } = await apiClient.post(endpoint, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function updateReportStatus(reportId, status, note) {
  const { data } = await apiClient.patch(`/api/reports/${reportId}/status`, { status, note });
  return data;
}

export async function fetchNotifications() {
  const { data } = await apiClient.get('/api/notifications');
  return data;
}

export async function markNotificationRead(notificationId) {
  const { data } = await apiClient.patch(`/api/notifications/${notificationId}/read`);
  return data;
}

export async function fetchAdminReports() {
  const { data } = await apiClient.get('/api/admin/reports');
  return data;
}

export async function moderateAdminReport(reportId, status, note) {
  const { data } = await apiClient.patch(`/api/admin/reports/${reportId}/moderate`, { status, note });
  return data;
}

export async function fetchMatches(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  );
  const { data } = await apiClient.get('/api/matches', { params: cleanParams });
  return data;
}

export async function fetchMatchById(matchId) {
  const { data } = await apiClient.get(`/api/matches/${matchId}`);
  return data;
}

export async function runMatching(reportId = null) {
  const { data } = await apiClient.post('/api/matches/run', reportId ? { reportId } : {});
  return data;
}

export async function fetchVerification(matchId) {
  const { data } = await apiClient.get(`/api/matches/${matchId}/verification`);
  return data;
}

export async function submitVerification(matchId, answers) {
  const { data } = await apiClient.post(`/api/matches/${matchId}/verify`, { answers });
  return data;
}

export async function confirmHandover(matchId) {
  const { data } = await apiClient.post(`/api/matches/${matchId}/handover/confirm`);
  return data;
}

export async function fetchAdminVerifications() {
  const { data } = await apiClient.get('/api/admin/verifications');
  return data;
}

export async function decideAdminVerification(verificationId, payload) {
  const { data } = await apiClient.post(`/api/admin/verifications/${verificationId}/decision`, payload);
  return data;
}

export async function fetchAgentRuns(reportId = null) {
  const { data } = await apiClient.get('/api/agents/runs', {
    params: reportId ? { reportId } : undefined,
  });
  return data;
}

export { API_BASE_URL };
