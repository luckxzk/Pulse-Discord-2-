import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
});

export const setAuthToken = (token) => {
  if (token) {
    localStorage.setItem('pulse_token', token);
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    localStorage.removeItem('pulse_token');
    delete api.defaults.headers.common.Authorization;
  }
};

const savedToken = localStorage.getItem('pulse_token');
if (savedToken) {
  api.defaults.headers.common.Authorization = `Bearer ${savedToken}`;
}

export default api;
