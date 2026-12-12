import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Calendar,
  MapPin,
  Users,
  Minus,
  Plus,
  CheckCircle2,
  ArrowLeft,
  Loader2,
} from 'lucide-react';
import * as eventService from '../services/eventService';
import * as bookingService from '../services/bookingService';
import { useAuth } from '../context/AuthContext';

export default function EventDetails() {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  useEffect(() => {
    const loadEvent = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await eventService.getEventById(id);
        setEvent(data.event);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load event details.');
      } finally {
        setLoading(false);
      }
    };
    loadEvent();
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white rounded-2xl border border-[#E8E3DC] h-96 animate-pulse" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-lg font-semibold text-[#1C1B1A]">{error || 'Event not found'}</p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#D94E28] text-white text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Events
        </Link>
      </div>
    );
  }

  const isPastEvent = new Date(event.date) <= new Date();
  const isSoldOut = event.availableSeats <= 0;
  const maxSeats = Math.max(1, event.availableSeats);
  const estimatedTotal = Math.round(event.ticketPrice * quantity * 100) / 100;

  const handleBook = async () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }
    if (bookingLoading) return;

    setBookingError('');
    setBookingLoading(true);
    try {
      const data = await bookingService.bookTickets(event._id, quantity);
      setConfirmedBooking(data.booking);
      setEvent((prev) => ({
        ...prev,
        availableSeats: prev.availableSeats - data.booking.quantity,
      }));
      setQuantity(1);
    } catch (err) {
      setBookingError(err.response?.data?.message || 'Could not complete booking. Please try again.');
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-sm font-medium text-[#6B6762] hover:text-[#1C1B1A]"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Events
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Event Info */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl overflow-hidden border border-[#E8E3DC] bg-white h-72 sm:h-96">
            <img
              src={
                event.imageUrl ||
                'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=1000&auto=format&fit=crop'
              }
              alt={event.name}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="bg-white rounded-2xl border border-[#E8E3DC] p-6 sm:p-8 space-y-4">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-[#FAF8F5] border border-[#E8E3DC] text-[#1C1B1A]">
              {event.category}
            </span>
            <h1 className="text-3xl font-bold text-[#1C1B1A]">{event.name}</h1>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 text-sm text-[#6B6762]">
              <div className="flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-[#D94E28]" />
                <span>{new Date(event.date).toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-[#D94E28]" />
                <span>{event.venue}</span>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E8E3DC]">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-[#6B6762] mb-2">
                About this event
              </h2>
              <p className="text-[#1C1B1A] leading-relaxed whitespace-pre-line">
                {event.description}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Booking Card */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl border border-[#E8E3DC] p-6 shadow-sm space-y-6 sticky top-24">
            <div className="flex items-baseline justify-between">
              <div>
                <span className="text-xs text-[#6B6762] block">Price per ticket</span>
                <span className="text-2xl font-bold text-[#1C1B1A]">
                  {event.ticketPrice === 0 ? 'Free' : `$${event.ticketPrice}`}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-sm font-medium text-[#6B6762]">
                <Users className="w-4 h-4 text-[#D94E28]" />
                <span>{isSoldOut ? '0 seats left' : `${event.availableSeats} seats left`}</span>
              </div>
            </div>

            {confirmedBooking && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Booking Confirmed</span>
                </div>
                <div className="text-xs text-emerald-900 space-y-1">
                  <p>
                    <span className="font-medium">Ref:</span> {confirmedBooking._id}
                  </p>
                  <p>
                    <span className="font-medium">Event:</span> {event.name}
                  </p>
                  <p>
                    <span className="font-medium">Quantity:</span> {confirmedBooking.quantity}
                  </p>
                  <p>
                    <span className="font-medium">Total Paid:</span> ${confirmedBooking.totalPrice}
                  </p>
                  <p>
                    <span className="font-medium">Status:</span> {confirmedBooking.status}
                  </p>
                </div>
                <Link
                  to="/my-bookings"
                  className="inline-block text-xs font-semibold text-emerald-800 underline pt-1"
                >
                  View in My Bookings
                </Link>
              </div>
            )}

            {bookingError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
                {bookingError}
              </div>
            )}

            {isPastEvent ? (
              <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E8E3DC] text-sm text-[#6B6762] text-center">
                This event has already taken place.
              </div>
            ) : isSoldOut ? (
              <div className="p-3 rounded-xl bg-[#1C1B1A] text-white text-sm font-medium text-center">
                Sold Out
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-[#1C1B1A]">Quantity</label>
                  <div className="flex items-center justify-between border border-[#E8E3DC] rounded-xl p-1.5 bg-[#FAF8F5]">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                      className="p-2 rounded-lg hover:bg-white disabled:opacity-40 cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="font-semibold text-[#1C1B1A] px-4">{quantity}</span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      onClick={() => setQuantity((q) => Math.min(maxSeats, q + 1))}
                      disabled={quantity >= maxSeats}
                      className="p-2 rounded-lg hover:bg-white disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E8E3DC] flex items-center justify-between">
                  <span className="text-sm text-[#6B6762]">Total</span>
                  <span className="text-xl font-bold text-[#1C1B1A]">${estimatedTotal}</span>
                </div>

                <button
                  type="button"
                  onClick={handleBook}
                  disabled={bookingLoading}
                  className="w-full py-3 rounded-xl bg-[#D94E28] text-white text-sm font-semibold hover:bg-[#B83D1B] disabled:opacity-60 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  {bookingLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {bookingLoading
                      ? 'Booking...'
                      : isAuthenticated
                      ? 'Book Tickets'
                      : 'Sign in to Book'}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
