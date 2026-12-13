import api from './api';

export const getDashboardAnalytics = async () => {
  const response = await api.get('/admin/analytics/dashboard');
  return response.data;
};

export const getEventBookings = async (eventId) => {
  const response = await api.get(`/admin/events/${eventId}/bookings`);
  return response.data;
};

export const getCustomers = async () => {
  const response = await api.get('/admin/users');
  return response.data;
};

export const getCustomerBookings = async (userId) => {
  const response = await api.get(`/admin/users/${userId}/bookings`);
  return response.data;
};
