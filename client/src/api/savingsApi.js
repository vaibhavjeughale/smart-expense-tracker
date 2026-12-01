import axiosInstance from './axiosInstance';

export const getGoals = () => axiosInstance.get('/savings-goals');
export const createGoal = (data) => axiosInstance.post('/savings-goals', data);
export const updateGoal = (id, data) => axiosInstance.put(`/savings-goals/${id}`, data);
export const deleteGoal = (id) => axiosInstance.delete(`/savings-goals/${id}`);
