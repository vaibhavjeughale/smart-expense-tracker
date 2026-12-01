import axiosInstance from './axiosInstance';

export const getDashboard = () => axiosInstance.get('/analytics/dashboard');
export const getIncomeExpense = (params) =>
  axiosInstance.get('/analytics/income-expense', { params });
export const getCategoryBreakdown = (params) =>
  axiosInstance.get('/analytics/category-breakdown', { params });
export const getTrends = (params) =>
  axiosInstance.get('/analytics/trends', { params });
