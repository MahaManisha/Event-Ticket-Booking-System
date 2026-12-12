import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import * as eventService from '../services/eventService';
import AdminLayout from '../components/AdminLayout';
import EventForm from '../components/EventForm';

export default function EditEvent() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await eventService.getEventById(id);
        setEvent(data.event);
      } catch (err) {
        setLoadError(err.response?.data?.message || 'Failed to load event.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const handleSubmit = async (payload) => {
    setSubmitting(true);
    setServerError('');
    try {
      await eventService.updateEvent(id, payload);
      navigate('/admin/events', { replace: true });
    } catch (err) {
      setServerError(
        err.response?.data?.message ||
          err.response?.data?.errors?.[0]?.msg ||
          'Failed to update event.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-[#1C1B1A]">Edit Event</h1>
          <p className="text-sm text-[#6B6762] mt-1">Update event details</p>
        </div>

        {loading ? (
          <div className="h-64 bg-white rounded-2xl border border-[#E8E3DC] animate-pulse" />
        ) : loadError ? (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
            {loadError}
          </div>
        ) : (
          <EventForm
            initialValues={event}
            isEdit
            submitting={submitting}
            serverError={serverError}
            onSubmit={handleSubmit}
          />
        )}
      </div>
    </AdminLayout>
  );
}
