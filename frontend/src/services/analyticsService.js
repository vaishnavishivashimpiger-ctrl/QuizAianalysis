import api from './api';

export const analyticsService = {
  async getDashboard() {
    const { data } = await api.get('/analytics/dashboard');
    return data;
  },
  async getPerformance() {
    const { data } = await api.get('/analytics/performance');
    return data;
  },
  async getWeakTopics() {
    const { data } = await api.get('/analytics/weak-topics');
    return data;
  },
  async regenerateRevisionPlan() {
    const { data } = await api.post('/analytics/revision-plan');
    return data;
  },
};
