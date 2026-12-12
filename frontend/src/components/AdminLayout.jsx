import { NavLink } from 'react-router-dom';
import { LayoutDashboard, CalendarDays, PlusCircle } from 'lucide-react';

export default function AdminLayout({ children }) {
  const linkClass = ({ isActive }) =>
    `flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[#D94E28] text-white shadow-sm'
        : 'text-[#1C1B1A] hover:bg-[#E8E3DC]/50'
    }`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row gap-8">
      <aside className="w-full md:w-60 shrink-0">
        <div className="bg-white rounded-2xl border border-[#E8E3DC] p-4 space-y-1.5 sticky top-24">
          <p className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#6B6762]">
            Admin Console
          </p>
          <NavLink to="/admin" end className={linkClass}>
            <LayoutDashboard className="w-4 h-4" />
            <span>Overview</span>
          </NavLink>
          <NavLink to="/admin/events" end className={linkClass}>
            <CalendarDays className="w-4 h-4" />
            <span>Manage Events</span>
          </NavLink>
          <NavLink to="/admin/events/create" className={linkClass}>
            <PlusCircle className="w-4 h-4" />
            <span>Create Event</span>
          </NavLink>
        </div>
      </aside>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}
