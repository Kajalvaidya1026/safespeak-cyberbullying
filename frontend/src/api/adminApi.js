import axiosClient from './axiosClient';

export const adminApi = {
  getStatistics: () => axiosClient.get('/api/admin/statistics'),
};
