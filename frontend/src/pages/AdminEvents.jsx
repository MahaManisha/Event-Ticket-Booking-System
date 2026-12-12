import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Eye, Pencil, Trash2, PlusCircle, Search } from 'lucide-react';
import * as eventService from '../services/eventService';
import AdminLayout from '../components/AdminLayout';
import DeleteEventModal from '../components/DeleteEventModal';
import AddSeatsModal from '../components/AddSeatsModal';

const CATEGORIES = ['All', 'Concert', 'Conference', 'Sports', 'Theatre', 'Workshop', 'Other'];

export default function AdminEvents() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [seatsTarget, setSeatsTarget] = useState(null);
  const [addingSeats, setAddingSeats] = useState(false);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data =
        search || category
          ? await eventService.searchEvents({ q: search, category })
          : await eventService.getUpcomingEvents();
      setEvents(data.events || []);
    } catch {
      setError('Failed to load events.');
    } finally {
      setLoading(false);
    }
  }, [search, category]);

  useEffect(() => {
    const timer = setTimeout(loadEvents, search ? 250 : 0);
    return () => clearTimeout(timer);
  }, [loadEvents, search]);

  const handleDeleteConfirm = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setActionError('');
    setActionSuccess('');
    try {
      await eventService.deleteEvent(deleteTarget._id);
      setEvents((prev) => prev.filter((e) => e._id !== deleteTarget._id));
      setActionSuccess(`Deleted "${deleteTarget.name}"`);
      setDeleteTarget(null);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to delete event.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleAddSeatsConfirm = async (seats) => {
    if (!seatsTarget || addingSeats) return;
    setAddingSeats(true);
    setActionError('');
    setActionSuccess('');
    try {
      const data = await eventService.addSeats(seatsTarget._id, seats);
      setEvents((prev) => prev.map((e) => (e._id === seatsTarget._id ? data.event : e)));
      setActionSuccess(`Added ${seats} seats to "${seatsTarget.name}"`);
      setSeatsTarget(null);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to add seats.');
      setSeatsTarget(null);
    } finally {
      setAddingSeats(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-[#1C1B1A]">Manage Events</h1>
            <p className="text-sm text-[#6B6762] mt-1">Create, edit, delete, and manage seats</p>
          </div>
          <Link
            to="/admin/events/create"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#D94E28] text-white text-sm font-semibold hover:bg-[#B83D1B]"
          >
            <Plus className="w-4 h-4" />
            <span>Create Event</span>
          </Link>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6B6762] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search events..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#E8E3DC] bg-white text-sm"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
            className="px-3.5 py-2 rounded-xl border border-[#E8E3DC] bg-white text-sm"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c === 'All' ? '' : c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        {actionSuccess && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
            {actionSuccess}
          </div>
        )}
        {(error || actionError) && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
            {error || actionError}
          </div>
        )}

        {loading ? (
          <div className="h-48 bg-white rounded-2xl border border-[#E8E3DC] animate-pulse" />
        ) : events.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E8E3DC] p-10 text-center text-sm text-[#6B6762]">
            No events found.
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-[#E8E3DC] overflow-x-auto shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#FAF8F5] border-b border-[#E8E3DC] text-xs uppercase text-[#6B6762]">
                <tr>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Seats</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E3DC]">
                {events.map((evt) => (
                  <tr key={evt._id} className="hover:bg-[#FAF8F5]/60">
                    <td className="px-4 py-3 font-medium text-[#1C1B1A]">
                      <div>{evt.name}</div>
                      <div className="text-xs text-[#6B6762]">{evt.venue}</div>
                    </td>
                    <td className="px-4 py-3 text-[#6B6762]">{evt.eventCode}</td>
                    <td className="px-4 py-3">{evt.category}</td>
                    <td className="px-4 py-3 text-[#6B6762]">
                      {new Date(evt.date).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 font-medium">${evt.ticketPrice}</td>
                    <td className="px-4 py-3">
                      {evt.availableSeats} / {evt.totalSeats}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          to={`/events/${evt._id}`}
                          aria-label={`View ${evt.name}`}
                          className="p-1.5 rounded-lg text-[#6B6762] hover:text-[#1C1B1A] hover:bg-[#E8E3DC]/50"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <Link
                          to={`/admin/events/${evt._id}/edit`}
                          aria-label={`Edit ${evt.name}`}
                          className="p-1.5 rounded-lg text-[#6B6762] hover:text-[#1C1B1A] hover:bg-[#E8E3DC]/50"
                        >
                          <Pencil className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setSeatsTarget(evt)}
                          aria-label={`Add seats to ${evt.name}`}
                          className="p-1.5 rounded-lg text-[#D94E28] hover:bg-[#D94E28]/10 cursor-pointer"
                        >
                          <PlusCircle className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(evt)}
                          aria-label={`Delete ${evt.name}`}
                          className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <DeleteEventModal
        event={deleteTarget}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
      />

      <AddSeatsModal
        event={seatsTarget}
        loading={addingSeats}
        onCancel={() => setSeatsTarget(null)}
        onConfirm={handleAddSeatsConfirm}
      />
    </AdminLayout>
  );
}
