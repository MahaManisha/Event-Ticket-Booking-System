import { useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';

export default function SearchBar({ filters, onFilterChange, onClear }) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const hasActiveFilters =
    filters.q ||
    filters.category ||
    filters.startDate ||
    filters.endDate ||
    filters.minPrice ||
    filters.maxPrice;

  return (
    <div className="bg-white rounded-2xl border border-[#E8E3DC] p-4 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6B6762] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.q}
            onChange={(e) => onFilterChange('q', e.target.value)}
            placeholder="Search events by name or venue..."
            aria-label="Search events"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] text-sm text-[#1C1B1A] placeholder:text-[#6B6762] focus:outline-none focus:ring-2 focus:ring-[#D94E28]/30 focus:border-[#D94E28]"
          />
        </div>

        <button
          type="button"
          onClick={() => setShowAdvanced((prev) => !prev)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#E8E3DC] text-sm font-medium text-[#1C1B1A] hover:bg-[#FAF8F5] transition-colors cursor-pointer"
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>Filters</span>
        </button>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-medium text-[#D94E28] hover:bg-[#D94E28]/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>Clear all</span>
          </button>
        )}
      </div>

      {showAdvanced && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-[#E8E3DC]">
          <div>
            <label className="block text-xs font-medium text-[#6B6762] mb-1">Start Date</label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => onFilterChange('startDate', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E8E3DC] bg-[#FAF8F5] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#6B6762] mb-1">End Date</label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => onFilterChange('endDate', e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E8E3DC] bg-[#FAF8F5] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#6B6762] mb-1">Min Price ($)</label>
            <input
              type="number"
              min="0"
              value={filters.minPrice}
              onChange={(e) => onFilterChange('minPrice', e.target.value)}
              placeholder="0"
              className="w-full px-3 py-2 rounded-lg border border-[#E8E3DC] bg-[#FAF8F5] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#6B6762] mb-1">Max Price ($)</label>
            <input
              type="number"
              min="0"
              value={filters.maxPrice}
              onChange={(e) => onFilterChange('maxPrice', e.target.value)}
              placeholder="500"
              className="w-full px-3 py-2 rounded-lg border border-[#E8E3DC] bg-[#FAF8F5] text-sm"
            />
          </div>
        </div>
      )}
    </div>
  );
}
