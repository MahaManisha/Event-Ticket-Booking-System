import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Music,
  Briefcase,
  Trophy,
  Theater,
  Wrench,
  Compass,
  RefreshCw,
  ArrowRight,
  Calendar,
  MapPin,
  Ticket,
} from 'lucide-react';
import * as eventService from '../services/eventService';
import * as bookingService from '../services/bookingService';
import { useAuth } from '../context/AuthContext';
import EventCard from '../components/EventCard';
import SearchBar from '../components/SearchBar';
import CategoryFilter from '../components/CategoryFilter';
import LoadingSkeleton from '../components/LoadingSkeleton';

const INITIAL_FILTERS = {
  q: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

const FALLBACK_IMAGES = {
  Concert:
    'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=1200&auto=format&fit=crop',
  Conference:
    'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200&auto=format&fit=crop',
  Sports:
    'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=1200&auto=format&fit=crop',
  Theatre:
    'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=1200&auto=format&fit=crop',
  Workshop:
    'https://images.unsplash.com/photo-1552664730-d307ca884978?w=1200&auto=format&fit=crop',
  Other:
    'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1200&auto=format&fit=crop',
};

const POPULAR_CATEGORIES = [
  { name: 'Concert', icon: Music, desc: 'Live music, festivals & acoustic nights' },
  { name: 'Conference', icon: Briefcase, desc: 'Tech summits, talks & networking' },
  { name: 'Sports', icon: Trophy, desc: 'Tournaments, matches & marathons' },
  { name: 'Theatre', icon: Theater, desc: 'Plays, musicals & comedy shows' },
  { name: 'Workshop', icon: Wrench, desc: 'Hands-on classes & creative labs' },
  { name: 'Other', icon: Compass, desc: 'Curated community & cultural gatherings' },
];

export default function Home() {
  const { user, isAuthenticated } = useAuth();
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);

  const hasActiveFilters = Object.values(filters).some((v) => v !== '');

  const fetchEvents = useCallback(async (activeFilters) => {
    setLoading(true);
    setError('');
    try {
      const isFiltering = Object.values(activeFilters).some((v) => v !== '');
      const data = isFiltering
        ? await eventService.searchEvents(activeFilters)
        : await eventService.getUpcomingEvents();
      setEvents(data.events || []);
    } catch {
      setError('Failed to load events. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEvents(filters);
    }, hasActiveFilters ? 250 : 0);

    return () => clearTimeout(timer);
  }, [filters, hasActiveFilters, fetchEvents]);

  useEffect(() => {
    if (!isAuthenticated) {
      setBookings([]);
      return;
    }
    let active = true;
    const loadBookings = async () => {
      setBookingsLoading(true);
      try {
        const data = await bookingService.getMyBookings();
        if (active) {
          const upcomingConfirmed = (data.bookings || []).filter(
            (b) =>
              b.status === 'confirmed' &&
              b.event &&
              new Date(b.event.date) > new Date()
          );
          setBookings(upcomingConfirmed.slice(0, 3));
        }
      } catch {
        if (active) setBookings([]);
      } finally {
        if (active) setBookingsLoading(false);
      }
    };
    loadBookings();
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleClearFilters = () => {
    setFilters(INITIAL_FILTERS);
  };

  const featuredEvent = events[0];
  const heroImage =
    featuredEvent?.imageUrl ||
    FALLBACK_IMAGES[featuredEvent?.category] ||
    FALLBACK_IMAGES.Concert;

  return (
    <div className="space-y-14">
      {/* Two-Column Editorial Hero */}
      <section className="bg-white border-b border-[#E8E3DC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#E8E3DC] bg-[#FAF8F5] text-xs font-semibold tracking-widest uppercase text-[#D94E28]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Your Next Experience Starts Here</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#1C1B1A] leading-[1.08]">
              {isAuthenticated
                ? `Welcome back, ${user?.name}!`
                : 'Unforgettable live experiences, curated for you.'}
            </h1>

            <p className="text-base sm:text-lg text-[#6B6762] leading-relaxed max-w-xl">
              Discover extraordinary events, make memories, and experience something unforgettable.
            </p>

            <div className="flex flex-wrap items-center gap-5 pt-1">
              <Link
                to="/events"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#D94E28] text-white text-sm font-semibold hover:bg-[#B83D1B] transition-colors shadow-sm"
              >
                <span>Explore Events</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#categories"
                className="text-sm font-semibold text-[#1C1B1A] hover:text-[#D94E28] transition-colors"
              >
                Browse Categories
              </a>
            </div>
          </div>

          {/* Right Column: Featured Event Spotlight */}
          <div className="lg:col-span-5">
            {featuredEvent ? (
              <Link
                to={`/events/${featuredEvent._id}`}
                className="group block relative rounded-3xl overflow-hidden border border-[#E8E3DC] shadow-md aspect-[4/3] bg-[#1C1B1A]"
              >
                <img
                  src={heroImage}
                  alt={featuredEvent.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-90"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                <div className="absolute bottom-0 inset-x-0 p-6 text-white space-y-2">
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#D94E28] text-white">
                    {featuredEvent.category}
                  </span>
                  <h2 className="text-xl font-bold leading-snug line-clamp-1">
                    {featuredEvent.name}
                  </h2>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-white/85">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(featuredEvent.date).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" />
                      {featuredEvent.venue}
                    </span>
                  </div>
                </div>
              </Link>
            ) : (
              <div className="relative rounded-3xl overflow-hidden border border-[#E8E3DC] shadow-sm aspect-[4/3] bg-[#FAF8F5]">
                <img
                  src={FALLBACK_IMAGES.Concert}
                  alt="Live event atmosphere"
                  className="w-full h-full object-cover opacity-90"
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Your Bookings (Authenticated Only) */}
      {isAuthenticated && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-[#1C1B1A]">Your Bookings</h2>
            <Link
              to="/my-bookings"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#D94E28] hover:underline"
            >
              <span>View All Bookings</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {bookingsLoading ? (
            <div className="h-24 bg-white rounded-2xl border border-[#E8E3DC] animate-pulse" />
          ) : bookings.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E8E3DC] px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FAF8F5] border border-[#E8E3DC] flex items-center justify-center text-[#D94E28]">
                  <Ticket className="w-5 h-5" />
                </div>
                <p className="text-sm font-medium text-[#6B6762]">No upcoming bookings yet.</p>
              </div>
              <Link
                to="/events"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#D94E28] hover:underline"
              >
                <span>Explore Events</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {bookings.map((b) => (
                <Link
                  key={b._id}
                  to={`/events/${b.event._id}`}
                  className="bg-white rounded-2xl border border-[#E8E3DC] p-5 hover:border-[#D94E28] hover:shadow-sm transition-all space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 capitalize">
                      {b.status}
                    </span>
                    <span className="text-xs font-medium text-[#6B6762]">
                      {b.quantity} {b.quantity === 1 ? 'ticket' : 'tickets'}
                    </span>
                  </div>
                  <h3 className="font-semibold text-[#1C1B1A] line-clamp-1">{b.event.name}</h3>
                  <div className="flex items-center gap-1.5 text-xs text-[#6B6762]">
                    <Calendar className="w-3.5 h-3.5 text-[#D94E28]" />
                    <span>{new Date(b.event.date).toLocaleDateString()}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Search & Events Grid */}
      <section id="explore" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="space-y-4">
          <SearchBar
            filters={filters}
            onFilterChange={handleFilterChange}
            onClear={handleClearFilters}
          />
          <CategoryFilter
            selectedCategory={filters.category}
            onSelectCategory={(cat) => handleFilterChange('category', cat)}
          />
        </div>

        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-[#1C1B1A]">
            {hasActiveFilters ? 'Matching Events' : 'Upcoming Events'}
          </h2>
          <div className="flex items-center gap-4">
            {!loading && !error && (
              <span className="text-sm text-[#6B6762]">
                {events.length} {events.length === 1 ? 'event' : 'events'} found
              </span>
            )}
            <Link
              to="/events"
              className="text-sm font-semibold text-[#D94E28] hover:underline hidden sm:inline"
            >
              View All Events
            </Link>
          </div>
        </div>

        {loading ? (
          <LoadingSkeleton count={6} />
        ) : error ? (
          <div className="bg-white rounded-2xl border border-[#E8E3DC] p-10 text-center space-y-4">
            <p className="text-[#1C1B1A] font-medium">{error}</p>
            <button
              type="button"
              onClick={() => fetchEvents(filters)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D94E28] text-white text-sm font-medium hover:bg-[#B83D1B] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Retry</span>
            </button>
          </div>
        ) : events.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E8E3DC] p-12 text-center space-y-3">
            <p className="text-lg font-semibold text-[#1C1B1A]">
              {hasActiveFilters ? 'No events match your filters' : 'No upcoming events'}
            </p>
            <p className="text-sm text-[#6B6762]">
              {hasActiveFilters
                ? 'Try adjusting your search or clearing the active filters.'
                : 'Check back soon for new experiences.'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="mt-2 px-4 py-2 rounded-xl border border-[#E8E3DC] text-sm font-medium text-[#1C1B1A] hover:bg-[#FAF8F5] cursor-pointer"
              >
                Clear all filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((event) => (
              <EventCard key={event._id} event={event} />
            ))}
          </div>
        )}
      </section>

      {/* Popular Categories */}
      <section id="categories" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-[#1C1B1A]">Browse by Category</h2>
          <p className="text-sm text-[#6B6762] mt-1">Jump straight into what inspires you</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {POPULAR_CATEGORIES.map(({ name, icon: Icon, desc }) => (
            <button
              key={name}
              type="button"
              onClick={() => {
                handleFilterChange('category', name);
                document.getElementById('explore')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="flex items-start gap-4 p-5 rounded-2xl bg-white border border-[#E8E3DC] hover:border-[#D94E28] hover:shadow-sm text-left transition-all cursor-pointer group"
            >
              <div className="w-10 h-10 rounded-xl bg-[#FAF8F5] border border-[#E8E3DC] flex items-center justify-center text-[#D94E28] group-hover:bg-[#D94E28] group-hover:text-white transition-colors shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-[#1C1B1A]">{name}</h3>
                <p className="text-xs text-[#6B6762] mt-0.5">{desc}</p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
