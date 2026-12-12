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
