import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users } from 'lucide-react';

const FALLBACK_IMAGES = {
  Concert: 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800&auto=format&fit=crop',
  Conference: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&auto=format&fit=crop',
  Sports: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=800&auto=format&fit=crop',
  Theatre: 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=800&auto=format&fit=crop',
  Workshop: 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=800&auto=format&fit=crop',
  Other: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800&auto=format&fit=crop',
};

export default function EventCard({ event }) {
  const formattedDate = new Date(event.date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const isSoldOut = event.availableSeats <= 0;
  const imageSrc = event.imageUrl || FALLBACK_IMAGES[event.category] || FALLBACK_IMAGES.Other;

  return (
    <Link
      to={`/events/${event._id}`}
      className="group bg-white rounded-2xl border border-[#E8E3DC] overflow-hidden shadow-sm hover:shadow-md transition-all duration-200 flex flex-col"
    >
      <div className="relative h-48 overflow-hidden bg-[#E8E3DC]">
        <img
          src={imageSrc}
          alt={event.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-medium bg-white/95 text-[#1C1B1A] shadow-sm">
          {event.category}
        </span>
        {isSoldOut && (
          <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#1C1B1A] text-white">
            Sold Out
          </span>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-[#1C1B1A] group-hover:text-[#D94E28] transition-colors line-clamp-1">
            {event.name}
          </h3>
          <div className="space-y-1 text-sm text-[#6B6762]">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#D94E28] shrink-0" />
              <span>{formattedDate}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#D94E28] shrink-0" />
              <span className="line-clamp-1">{event.venue}</span>
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-[#E8E3DC] flex items-center justify-between">
          <div>
            <span className="text-xs text-[#6B6762] block">Ticket Price</span>
            <span className="text-lg font-bold text-[#1C1B1A]">
              {event.ticketPrice === 0 ? 'Free' : `$${event.ticketPrice}`}
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#6B6762]">
            <Users className="w-3.5 h-3.5" />
            <span>{isSoldOut ? '0 seats left' : `${event.availableSeats} seats left`}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
