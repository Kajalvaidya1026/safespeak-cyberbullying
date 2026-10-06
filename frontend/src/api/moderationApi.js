import axiosClient from './axiosClient';

export const moderationApi = {
  submitText: (data) => axiosClient.post('/api/submissions', data),
  getMyHistory: () => axiosClient.get('/api/submissions/my'),
  getSubmission: (id) => axiosClient.get(`/api/submissions/${id}`)
};
