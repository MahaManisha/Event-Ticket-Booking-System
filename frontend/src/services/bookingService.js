import api from './api';

export const bookTickets = async (eventId, quantity) => {
  const { data } = await api.post(`/events/${eventId}/book`, { quantity });
  return data;
};

export const getMyBookings = async () => {
  const { data } = await api.get('/bookings/me');
  return data;
};

export const cancelBooking = async (bookingId) => {
  const { data } = await api.post(`/bookings/${bookingId}/cancel`);
  return data;
};
