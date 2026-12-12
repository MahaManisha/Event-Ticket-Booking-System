import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as eventService from '../services/eventService';
import AdminLayout from '../components/AdminLayout';
import EventForm from '../components/EventForm';

export default function CreateEvent() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setServerError('');
    try {
      await eventService.createEvent(payload);
      navigate('/admin/events', { replace: true });
    } catch (err) {
      setServerError(
        err.response?.data?.message ||
          err.response?.data?.errors?.[0]?.msg ||
          'Failed to create event.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-[#1C1B1A]">Create Event</h1>
          <p className="text-sm text-[#6B6762] mt-1">Publish a new event to Eventora</p>
        </div>
        <EventForm submitting={submitting} serverError={serverError} onSubmit={handleSubmit} />
      </div>
    </AdminLayout>
  );
}
