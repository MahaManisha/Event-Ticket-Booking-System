import { Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-[#E8E3DC] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#D94E28] text-white flex items-center justify-center">
            <Ticket className="w-5 h-5" />
          </div>
          <div>
            <p className="font-bold text-[#1C1B1A]">Eventora</p>
            <p className="text-xs text-[#6B6762]">Discover. Experience. Remember.</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-6 text-sm text-[#6B6762]">
          <Link to="/" className="hover:text-[#1C1B1A] transition-colors">
            Discover Events
          </Link>
          <Link to="/my-bookings" className="hover:text-[#1C1B1A] transition-colors">
            My Bookings
          </Link>
          <Link to="/login" className="hover:text-[#1C1B1A] transition-colors">
            Sign In
          </Link>
        </div>

        <p className="text-xs text-[#6B6762]">
          © {new Date().getFullYear()} Eventora. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
