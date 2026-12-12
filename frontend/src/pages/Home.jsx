import { useState, useEffect, useCallback } from 'react';
import { Sparkles, Music, Briefcase, Trophy, Theater, Wrench, Compass, RefreshCw } from 'lucide-react';
import * as eventService from '../services/eventService';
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

const POPULAR_CATEGORIES = [
  { name: 'Concert', icon: Music, desc: 'Live music, festivals & acoustic nights' },
  { name: 'Conference', icon: Briefcase, desc: 'Tech summits, talks & networking' },
  { name: 'Sports', icon: Trophy, desc: 'Tournaments, matches & marathons' },
  { name: 'Theatre', icon: Theater, desc: 'Plays, musicals & comedy shows' },
  { name: 'Workshop', icon: Wrench, desc: 'Hands-on classes & creative labs' },
  { name: 'Other', icon: Compass, desc: 'Curated community & cultural gatherings' },
];

export default function Home() {
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleClearFilters = () => {
    setFilters(INITIAL_FILTERS);
  };

  return (
    <div className="space-y-16">
      {/* Hero Section */}
      <section className="relative bg-white border-b border-[#E8E3DC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="max-w-3xl space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#E8E3DC] bg-[#FAF8F5] text-xs font-medium tracking-wide uppercase text-[#6B6762]">
              <Sparkles className="w-3.5 h-3.5 text-[#D94E28]" />
              <span>Discover. Experience. Remember.</span>
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#1C1B1A] leading-[1.1]">
              Unforgettable live experiences, curated for you.
            </h1>
            <p className="text-base sm:text-lg text-[#6B6762] leading-relaxed max-w-2xl">
              Explore concerts, conferences, theatre, and workshops happening around you. Book your seats in seconds.
            </p>
          </div>
        </div>
      </section>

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
          {!loading && !error && (
            <span className="text-sm text-[#6B6762]">
              {events.length} {events.length === 1 ? 'event' : 'events'} found
            </span>
          )}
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
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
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
              className="flex items-start gap-4 p-5 rounded-2xl bg-white border border-[#E8E3DC] hover:border-[#D94E28] text-left transition-colors cursor-pointer group"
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
