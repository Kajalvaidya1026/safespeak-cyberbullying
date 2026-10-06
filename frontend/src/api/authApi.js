import axiosClient from './axiosClient';

export const authApi = {
  login: (data) => axiosClient.post('/api/auth/login', data),
  register: (data) => axiosClient.post('/api/auth/register', data),
  getCurrentUser: () => axiosClient.get('/api/auth/me'),
};
