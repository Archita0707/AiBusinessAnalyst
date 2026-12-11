import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && window.location.pathname !== '/login') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth
export const login = (email, password) =>
  api.post('/auth/login', { email, password });

export const register = (fullName, email, password, role = 'BusinessUser') =>
  api.post('/auth/register', { fullName, email, password, role });

// Data Sources
export const getDataSources = () => api.get('/datasources');

export const connectDataSource = (alias, connectionString) =>
  api.post('/datasources/connect', { alias, connectionString });

export const getDataSourceSchema = (id) =>
  api.get(`/datasources/${id}/schema`);

// Business Glossary
export const getGlossary = (dataSourceId) =>
  api.get('/glossary', {
    params: dataSourceId ? { dataSourceId } : undefined,
  });

export const createGlossaryTerm = (payload) =>
  api.post('/glossary', payload);

export const updateGlossaryTerm = (id, payload) =>
  api.put(`/glossary/${id}`, payload);

export const deleteGlossaryTerm = (id) =>
  api.delete(`/glossary/${id}`);

// AI SQL Generation
export const generateSQL = (question, dataSourceId) =>
  api.post('/ai/generate-sql', { question, dataSourceId });

// Glass-Box Validation & Execution
export const validateQuery = (sql) =>
  api.post('/query/validate', { sql });

export const executeQuery = (sql, dataSourceId, meta = {}) =>
  api.post('/query/execute', {
    sql,
    dataSourceId,
    naturalLanguageQuestion: meta.naturalLanguageQuestion || '',
    schemaContext: meta.schemaContext || '',
    glossaryUsed: meta.glossaryUsed || false,
    glossaryTermCount: meta.glossaryTermCount || 0,
  });

// Query History
export const getHistory = () => api.get('/history');

export default api;
