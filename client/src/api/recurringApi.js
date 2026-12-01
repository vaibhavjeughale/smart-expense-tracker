import axiosInstance from './axiosInstance';

export const getRecurring = (params) => axiosInstance.get('/recurring', { params });
export const createRecurring = (data) => axiosInstance.post('/recurring', data);
export const updateRecurring = (id, data) => axiosInstance.put(`/recurring/${id}`, data);
export const deleteRecurring = (id) => axiosInstance.delete(`/recurring/${id}`);
