const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const TOKEN_KEY = 'campusride_token';
const USER_KEY = 'campusride_user';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

async function apiRequest(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || 'Request failed. Please try again.');
    error.status = response.status;
    throw error;
  }
  return data;
}

// Auth
export const registerUser = (payload) =>
  apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(payload) });

export const loginUser = (payload) =>
  apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(payload) });

export const fetchCurrentUser = () => apiRequest('/auth/me');

// Rides
export const createRide = (payload) =>
  apiRequest('/rides', { method: 'POST', body: JSON.stringify(payload) });

export const searchRides = (params = {}) => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      query.set(key, String(value).trim());
    }
  });
  const qs = query.toString();
  return apiRequest(`/rides/search${qs ? `?${qs}` : ''}`);
};

export const fetchMyRides = () => apiRequest('/rides/my');

export const updateRideStatus = (rideId, rideStatus) =>
  apiRequest(`/rides/${rideId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ rideStatus }),
  });

// Seat Requests
export const createSeatRequest = (payload) =>
  apiRequest('/requests', { method: 'POST', body: JSON.stringify(payload) });

export const fetchMyRequests = () => apiRequest('/requests/my');

export const respondToRequest = (requestId, status) =>
  apiRequest(`/requests/${requestId}/respond`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
