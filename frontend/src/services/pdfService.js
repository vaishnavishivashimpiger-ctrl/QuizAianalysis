import api from './api';

export const pdfService = {
  async uploadPdfs(files, onUploadProgress) {
    const formData = new FormData();
    Array.from(files).forEach((file) => {
      formData.append('files', file);
    });

    const { data } = await api.post('/pdfs/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (progressEvent) => {
        if (!progressEvent.total || !onUploadProgress) return;
        const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onUploadProgress(percent);
      },
    });
    return data;
  },

  async listPdfs(params = {}) {
    const { data } = await api.get('/pdfs', { params });
    return data;
  },

  async getPdf(id) {
    const { data } = await api.get(`/pdfs/${id}`);
    return data;
  },

  async getPdfAnalysis(id) {
    const { data } = await api.get(`/pdfs/${id}/analysis`);
    return data;
  },

  async deletePdf(id) {
    const { data } = await api.delete(`/pdfs/${id}`);
    return data;
  },
};
