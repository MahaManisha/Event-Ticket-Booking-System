import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Ticket, Loader2, AlertTriangle } from 'lucide-react';
import * as bookingService from '../services/bookingService';

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [actionError, setActionError] = useState('');

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await bookingService.getMyBookings();
      setBookings(data.bookings || []);
    } catch {
      setError('Failed to load your bookings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleConfirmCancel = async () => {
    if (!confirmTarget || cancellingId) return;
    setActionError('');
    setCancellingId(confirmTarget._id);
    try {
      const data = await bookingService.cancelBooking(confirmTarget._id);
      setBookings((prev) =>
        prev.map((b) => (b._id === confirmTarget._id ? { ...b, status: data.booking.status } : b))
      );
      setConfirmTarget(null);
    } catch (err) {
      setActionError(err.response?.data?.message || 'Failed to cancel booking.');
      setConfirmTarget(null);
    } finally {
      setCancellingId(null);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 space-y-4">
        <div className="h-8 bg-[#E8E3DC]/70 rounded w-48 animate-pulse" />
        <div className="h-32 bg-white rounded-2xl border border-[#E8E3DC] animate-pulse" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[#1C1B1A]">My Bookings</h1>
        <p className="text-sm text-[#6B6762] mt-1">Manage your upcoming and past event tickets</p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {actionError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {actionError}
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E8E3DC] p-12 text-center space-y-4">
          <Ticket className="w-10 h-10 text-[#D94E28] mx-auto" />
          <p className="text-lg font-semibold text-[#1C1B1A]">No bookings yet</p>
          <p className="text-sm text-[#6B6762]">Explore upcoming events and book your first ticket.</p>
          <Link
            to="/"
            className="inline-block px-5 py-2.5 rounded-xl bg-[#D94E28] text-white text-sm font-medium hover:bg-[#B83D1B]"
          >
            Browse Events
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const event = booking.event;
            const isCancelled = booking.status === 'cancelled';
            const isPast = event && new Date(event.date) <= new Date();
            const canCancel = !isCancelled && !isPast;

            return (
              <div
                key={booking._id}
                className="bg-white rounded-2xl border border-[#E8E3DC] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                        isCancelled
                          ? 'bg-stone-100 text-stone-600'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {booking.status}
                    </span>
                    <span className="text-xs text-[#6B6762]">
                      Booked {new Date(booking.bookingDate).toLocaleDateString()}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-[#1C1B1A]">
                    {event ? (
                      <Link to={`/events/${event._id}`} className="hover:text-[#D94E28]">
                        {event.name}
                      </Link>
                    ) : (
                      'Event Unavailable'
                    )}
                  </h2>

                  {event && (
                    <div className="flex flex-wrap gap-4 text-sm text-[#6B6762]">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-[#D94E28]" />
                        {new Date(event.date).toLocaleDateString()}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-[#D94E28]" />
                        {event.venue}
                      </span>
                    </div>
                  )}

                  <div className="text-sm text-[#1C1B1A] font-medium">
                    {booking.quantity} {booking.quantity === 1 ? 'ticket' : 'tickets'} · $
                    {booking.totalPrice}
                  </div>
                </div>

                {canCancel && (
                  <button
                    type="button"
                    onClick={() => setConfirmTarget(booking)}
                    disabled={cancellingId === booking._id}
                    className="px-4 py-2 rounded-xl border border-red-200 text-red-700 text-sm font-medium hover:bg-red-50 disabled:opacity-50 transition-colors cursor-pointer self-start sm:self-center"
                  >
                    Cancel Booking
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl border border-[#E8E3DC] max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center gap-3 text-[#1C1B1A]">
              <AlertTriangle className="w-5 h-5 text-[#D94E28]" />
              <h3 className="text-lg font-bold">Cancel this booking?</h3>
            </div>
            <p className="text-sm text-[#6B6762]">
              Are you sure you want to cancel your booking for{' '}
              <span className="font-semibold text-[#1C1B1A]">{confirmTarget.event?.name}</span>?
              This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                disabled={!!cancellingId}
                className="px-4 py-2 rounded-xl border border-[#E8E3DC] text-sm font-medium text-[#1C1B1A] hover:bg-[#FAF8F5] cursor-pointer"
              >
                Keep Booking
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={!!cancellingId}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-60 inline-flex items-center gap-2 cursor-pointer"
              >
                {cancellingId && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Confirm Cancellation</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
