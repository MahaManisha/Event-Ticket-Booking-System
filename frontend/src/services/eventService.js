import api from './api';

export const getUpcomingEvents = async () => {
  const { data } = await api.get('/events');
  return data;
};

export const searchEvents = async (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null)
  );
  const { data } = await api.get('/events/search', { params: cleanParams });
  return data;
};

export const getEventById = async (id) => {
  const { data } = await api.get(`/events/${id}`);
  return data;
};

export const createEvent = async (payload) => {
  const { data } = await api.post('/events', payload);
  return data;
};

export const updateEvent = async (id, payload) => {
  const { data } = await api.put(`/events/${id}`, payload);
  return data;
};

export const deleteEvent = async (id) => {
  const { data } = await api.delete(`/events/${id}`);
  return data;
};

export const addSeats = async (id, seats) => {
  const { data } = await api.post(`/events/${id}/add-seats`, { seats });
  return data;
};
