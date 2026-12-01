import axiosInstance from './axiosInstance';

export const getTransactions = (params) =>
  axiosInstance.get('/transactions', { params });

export const getTransaction = (id) =>
  axiosInstance.get(`/transactions/${id}`);

export const createTransaction = (data) =>
  axiosInstance.post('/transactions', data);

export const updateTransaction = (id, data) =>
  axiosInstance.put(`/transactions/${id}`, data);

export const deleteTransaction = (id) =>
  axiosInstance.delete(`/transactions/${id}`);

export const exportTransactions = (params) =>
  axiosInstance.get('/transactions/export', {
    params,
    responseType: 'blob',
  });
