import axiosClient from './axiosClient';

export const reportApi = {
  createReport: (data) => axiosClient.post('/api/reports', data),
  getAllReports: () => axiosClient.get('/api/reports'),
  updateReportStatus: (id, status) => axiosClient.patch(`/api/reports/${id}/status?status=${status}`)
};
