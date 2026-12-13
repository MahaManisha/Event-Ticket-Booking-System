import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RefreshCw, Calendar } from 'lucide-react';
import * as eventService from '../services/eventService';
import EventCard from '../components/EventCard';
import SearchBar from '../components/SearchBar';
import CategoryFilter from '../components/CategoryFilter';
import LoadingSkeleton from '../components/LoadingSkeleton';

export default function ExploreEvents() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || '';

  const [filters, setFilters] = useState({
    q: '',
    category: initialCategory,
    startDate: '',
    endDate: '',
    minPrice: '',
    maxPrice: '',
  });
  const [events, setEvents] = useState([]);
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

  const handleCategoryChange = (category) => {
    setFilters((prev) => ({ ...prev, category }));
    if (category) {
      setSearchParams({ category });
    } else {
      setSearchParams({});
    }
  };

  const handleReset = () => {
    setFilters({
      q: '',
      category: '',
      startDate: '',
      endDate: '',
      minPrice: '',
      maxPrice: '',
    });
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-[#1C1B1A]">Explore Events</h1>
        <p className="text-sm text-[#6B6762]">
          Discover upcoming concerts, conferences, sports, theatre, and workshops.
        </p>
      </div>

      <div className="space-y-4">
        <SearchBar
          filters={filters}
          onChange={setFilters}
          onReset={handleReset}
        />
        <CategoryFilter
          selected={filters.category}
          onSelect={handleCategoryChange}
        />
      </div>

      {loading ? (
        <LoadingSkeleton count={6} />
      ) : error ? (
        <div className="bg-white rounded-2xl border border-[#E8E3DC] p-10 text-center space-y-4">
          <p className="text-sm text-red-700 font-medium">{error}</p>
          <button
            type="button"
            onClick={() => fetchEvents(filters)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#D94E28] text-white text-sm font-semibold hover:bg-[#B83D1B] cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Retry</span>
          </button>
        </div>
      ) : events.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E8E3DC] p-12 text-center space-y-3">
          <Calendar className="w-10 h-10 text-[#6B6762]/50 mx-auto" />
          <h2 className="text-lg font-semibold text-[#1C1B1A]">No upcoming events found</h2>
          <p className="text-sm text-[#6B6762]">
            {hasActiveFilters
              ? 'Try adjusting your search or filter criteria.'
              : 'Check back soon for new events.'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-2 rounded-xl border border-[#E8E3DC] text-sm font-medium text-[#1C1B1A] hover:bg-[#FAF8F5] cursor-pointer"
            >
              Clear Filters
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
    </div>
  );
}
