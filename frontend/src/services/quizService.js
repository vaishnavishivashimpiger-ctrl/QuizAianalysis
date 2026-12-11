import api from './api';

export const quizService = {
  async generateQuiz(payload) {
    const { data } = await api.post('/quizzes/generate', payload);
    return data;
  },
  async listQuizzes(params = {}) {
    const { data } = await api.get('/quizzes', { params });
    return data;
  },
  async getQuizForExam(id) {
    const { data } = await api.get(`/quizzes/${id}`);
    return data;
  },
  async submitQuiz(id, payload) {
    const { data } = await api.post(`/quizzes/${id}/submit`, payload);
    return data;
  },
  async getQuizResults(id) {
    const { data } = await api.get(`/quizzes/${id}/results`);
    return data;
  },
  async getAttemptById(attemptId) {
    const { data } = await api.get(`/quizzes/attempts/${attemptId}`);
    return data;
  },
  async getHistory(params = {}) {
    const { data } = await api.get('/quizzes/history', { params });
    return data;
  },
};
