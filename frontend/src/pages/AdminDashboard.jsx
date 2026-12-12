import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Users, Ticket, Sparkles, ArrowRight } from 'lucide-react';
import * as eventService from '../services/eventService';
import AdminLayout from '../components/AdminLayout';

export default function AdminDashboard() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await eventService.getUpcomingEvents();
        setEvents(data.events || []);
      } catch {
        setError('Failed to load dashboard statistics.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const totalEvents = events.length;
  const upcomingEvents = events.filter((e) => new Date(e.date) > new Date()).length;
  const totalCapacity = events.reduce((sum, e) => sum + (e.totalSeats || 0), 0);
  const availableSeats = events.reduce((sum, e) => sum + (e.availableSeats || 0), 0);

  const byCategory = events.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] || 0) + 1;
    return acc;
  }, {});

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-[#1C1B1A]">Admin Dashboard</h1>
            <p className="text-sm text-[#6B6762] mt-1">
              Live overview of events and ticket inventory
            </p>
          </div>
          <Link
            to="/admin/events/create"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#D94E28] text-white text-sm font-semibold hover:bg-[#B83D1B]"
          >
            <span>Create Event</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-28 bg-white rounded-2xl border border-[#E8E3DC] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl border border-[#E8E3DC] p-5 space-y-2">
                <div className="flex items-center justify-between text-[#6B6762] text-xs font-medium uppercase">
                  <span>Total Events</span>
                  <CalendarDays className="w-4 h-4 text-[#D94E28]" />
                </div>
                <p className="text-3xl font-bold text-[#1C1B1A]">{totalEvents}</p>
              </div>

              <div className="bg-white rounded-2xl border border-[#E8E3DC] p-5 space-y-2">
                <div className="flex items-center justify-between text-[#6B6762] text-xs font-medium uppercase">
                  <span>Upcoming Events</span>
                  <Sparkles className="w-4 h-4 text-[#D94E28]" />
                </div>
                <p className="text-3xl font-bold text-[#1C1B1A]">{upcomingEvents}</p>
              </div>

              <div className="bg-white rounded-2xl border border-[#E8E3DC] p-5 space-y-2">
                <div className="flex items-center justify-between text-[#6B6762] text-xs font-medium uppercase">
                  <span>Total Capacity</span>
                  <Ticket className="w-4 h-4 text-[#D94E28]" />
                </div>
                <p className="text-3xl font-bold text-[#1C1B1A]">{totalCapacity}</p>
              </div>

              <div className="bg-white rounded-2xl border border-[#E8E3DC] p-5 space-y-2">
                <div className="flex items-center justify-between text-[#6B6762] text-xs font-medium uppercase">
                  <span>Available Seats</span>
                  <Users className="w-4 h-4 text-[#D94E28]" />
                </div>
                <p className="text-3xl font-bold text-[#1C1B1A]">{availableSeats}</p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E8E3DC] p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#1C1B1A]">Events by Category</h2>
              {Object.keys(byCategory).length === 0 ? (
                <p className="text-sm text-[#6B6762]">No events found.</p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {Object.entries(byCategory).map(([category, count]) => (
                    <div
                      key={category}
                      className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E8E3DC] flex items-center justify-between"
                    >
                      <span className="text-sm font-medium text-[#1C1B1A]">{category}</span>
                      <span className="text-sm font-bold text-[#D94E28]">{count}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
