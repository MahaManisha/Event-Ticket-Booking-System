const CATEGORIES = ['All', 'Concert', 'Conference', 'Sports', 'Theatre', 'Workshop', 'Other'];

export default function CategoryFilter({ selectedCategory, onSelectCategory }) {
  return (
    <div className="flex flex-wrap gap-2">
      {CATEGORIES.map((category) => {
        const value = category === 'All' ? '' : category;
        const isActive = selectedCategory === value;
        return (
          <button
            key={category}
            type="button"
            onClick={() => onSelectCategory(value)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors cursor-pointer ${
              isActive
                ? 'bg-[#D94E28] text-white shadow-sm'
                : 'bg-white text-[#1C1B1A] border border-[#E8E3DC] hover:border-[#D94E28]'
            }`}
          >
            {category}
          </button>
        );
      })}
    </div>
  );
}
