import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  Users,
  Ticket,
  Sparkles,
  ArrowRight,
  Pencil,
  Trash2,
  PlusCircle,
  CheckCircle2,
  BookOpen,
  Eye,
} from 'lucide-react';
import * as adminService from '../services/adminService';
import AdminLayout from '../components/AdminLayout';
import AddSeatsModal from '../components/AddSeatsModal';
import DeleteEventModal from '../components/DeleteEventModal';
import EventBookingsModal from '../components/EventBookingsModal';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalEvents: 0,
    upcomingEvents: 0,
    registeredUsers: 0,
    totalBookings: 0,
    confirmedBookings: 0,
    totalCapacity: 0,
    availableSeats: 0,
  });
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [seatsTarget, setSeatsTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [bookingsTarget, setBookingsTarget] = useState(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.getDashboardAnalytics();
      setStats(
        data.stats || {
          totalEvents: 0,
          upcomingEvents: 0,
          registeredUsers: 0,
          totalBookings: 0,
          confirmedBookings: 0,
          totalCapacity: 0,
          availableSeats: 0,
        }
      );
      setEvents(data.eventOverview || []);
    } catch {
      setError('Failed to load dashboard statistics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSeatsAdded = (updatedEvent) => {
    setEvents((prev) =>
      prev.map((ev) =>
        ev._id === updatedEvent._id
          ? {
              ...ev,
              totalSeats: updatedEvent.totalSeats,
              availableSeats: updatedEvent.availableSeats,
            }
          : ev
      )
    );
    setSeatsTarget(null);
    load();
  };

  const handleDeleted = (deletedId) => {
    setEvents((prev) => prev.filter((ev) => ev._id !== deletedId));
    setDeleteTarget(null);
    load();
  };

  const byCategory = events.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] || 0) + 1;
    return acc;
  }, {});

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-[#1C1B1A]">Admin Dashboard</h1>
            <p className="text-sm text-[#6B6762] mt-1">
              Live overview of events, registered customers, and booking analytics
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-28 bg-white rounded-2xl border border-[#E8E3DC] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <>
            {/* 6 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
              <div className="bg-white rounded-2xl border border-[#E8E3DC] p-5 space-y-2 h-full">
                <div className="flex items-center justify-between text-[#6B6762] text-xs font-medium uppercase">
                  <span>Total Events</span>
                  <CalendarDays className="w-4 h-4 text-[#D94E28]" />
                </div>
                <p className="text-3xl font-bold text-[#1C1B1A]">{stats.totalEvents}</p>
              </div>

              <div className="bg-white rounded-2xl border border-[#E8E3DC] p-5 space-y-2 h-full">
                <div className="flex items-center justify-between text-[#6B6762] text-xs font-medium uppercase">
                  <span>Registered Users</span>
                  <Users className="w-4 h-4 text-[#D94E28]" />
                </div>
                <p className="text-3xl font-bold text-[#1C1B1A]">{stats.registeredUsers}</p>
              </div>

              <div className="bg-white rounded-2xl border border-[#E8E3DC] p-5 space-y-2 h-full">
                <div className="flex items-center justify-between text-[#6B6762] text-xs font-medium uppercase">
                  <span>Total Bookings</span>
                  <BookOpen className="w-4 h-4 text-[#D94E28]" />
                </div>
                <p className="text-3xl font-bold text-[#1C1B1A]">{stats.totalBookings}</p>
                <p className="text-[11px] text-[#6B6762]">Includes confirmed &amp; cancelled</p>
              </div>

              <div className="bg-white rounded-2xl border border-[#E8E3DC] p-5 space-y-2 h-full">
                <div className="flex items-center justify-between text-[#6B6762] text-xs font-medium uppercase">
                  <span>Upcoming Events</span>
                  <Sparkles className="w-4 h-4 text-[#D94E28]" />
                </div>
                <p className="text-3xl font-bold text-[#1C1B1A]">{stats.upcomingEvents}</p>
              </div>

              <div className="bg-white rounded-2xl border border-[#E8E3DC] p-5 space-y-2 h-full">
                <div className="flex items-center justify-between text-[#6B6762] text-xs font-medium uppercase">
                  <span>Total Capacity</span>
                  <Ticket className="w-4 h-4 text-[#D94E28]" />
                </div>
                <p className="text-3xl font-bold text-[#1C1B1A]">{stats.totalCapacity}</p>
              </div>

              <div className="bg-white rounded-2xl border border-[#E8E3DC] p-5 space-y-2 h-full">
                <div className="flex items-center justify-between text-[#6B6762] text-xs font-medium uppercase">
                  <span>Confirmed Bookings</span>
                  <CheckCircle2 className="w-4 h-4 text-[#D94E28]" />
                </div>
                <p className="text-3xl font-bold text-[#1C1B1A]">{stats.confirmedBookings}</p>
              </div>
            </div>

            {/* Events by Category */}
            <div className="bg-white rounded-2xl border border-[#E8E3DC] p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#1C1B1A]">Events by Category</h2>
              {Object.keys(byCategory).length === 0 ? (
                <p className="text-sm text-[#6B6762]">No events found.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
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

            {/* Event Booking Overview */}
            <div className="bg-white rounded-2xl border border-[#E8E3DC] p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-[#1C1B1A]">Event Booking Overview</h2>
                  <p className="text-xs text-[#6B6762]">
                    Tickets Booked counts tickets from confirmed bookings only.
                  </p>
                </div>
              </div>
              {events.length === 0 ? (
                <p className="text-sm text-[#6B6762]">No events found.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#E8E3DC] text-[#6B6762]">
                        <th className="py-2.5 pr-4 font-medium">Event Name</th>
                        <th className="py-2.5 pr-4 font-medium">Event Code</th>
                        <th className="py-2.5 pr-4 font-medium">Category</th>
                        <th className="py-2.5 pr-4 font-medium">Total Bookings</th>
                        <th className="py-2.5 pr-4 font-medium">Confirmed</th>
                        <th className="py-2.5 pr-4 font-medium">Cancelled</th>
                        <th className="py-2.5 pr-4 font-medium">Tickets Booked (Confirmed)</th>
                        <th className="py-2.5 pr-4 font-medium">Available Seats</th>
                        <th className="py-2.5 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8E3DC]">
                      {events.map((ev) => (
                        <tr key={ev._id}>
                          <td className="py-3 pr-4 font-medium text-[#1C1B1A]">{ev.name}</td>
                          <td className="py-3 pr-4 font-mono text-xs text-[#6B6762]">
                            {ev.eventCode}
                          </td>
                          <td className="py-3 pr-4 text-[#6B6762]">{ev.category}</td>
                          <td className="py-3 pr-4 text-[#1C1B1A]">{ev.totalBookings}</td>
                          <td className="py-3 pr-4 text-emerald-700 font-medium">
                            {ev.confirmedBookings}
                          </td>
                          <td className="py-3 pr-4 text-red-700">{ev.cancelledBookings}</td>
                          <td className="py-3 pr-4 font-semibold text-[#1C1B1A]">
                            {ev.confirmedTicketsBooked}
                          </td>
                          <td className="py-3 pr-4 text-[#6B6762]">{ev.availableSeats}</td>
                          <td className="py-3 text-right">
                            <button
                              type="button"
                              onClick={() => setBookingsTarget(ev)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E8E3DC] text-xs font-medium text-[#1C1B1A] hover:bg-[#FAF8F5] cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5 text-[#D94E28]" />
                              <span>View Bookings</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Manage Events */}
            <div className="bg-white rounded-2xl border border-[#E8E3DC] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#1C1B1A]">Manage Events</h2>
                <Link
                  to="/admin/events"
                  className="text-sm font-medium text-[#D94E28] hover:underline"
                >
                  View All Events
                </Link>
              </div>
              {events.length === 0 ? (
                <p className="text-sm text-[#6B6762]">
                  No events available. Create your first event to get started.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#E8E3DC] text-[#6B6762]">
                        <th className="py-2.5 pr-4 font-medium">Event</th>
                        <th className="py-2.5 pr-4 font-medium">Category</th>
                        <th className="py-2.5 pr-4 font-medium">Seats</th>
                        <th className="py-2.5 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E8E3DC]">
                      {events.slice(0, 6).map((ev) => (
                        <tr key={ev._id}>
                          <td className="py-3 pr-4 font-medium text-[#1C1B1A]">{ev.name}</td>
                          <td className="py-3 pr-4 text-[#6B6762]">{ev.category}</td>
                          <td className="py-3 pr-4 text-[#6B6762]">
                            {ev.availableSeats} / {ev.totalSeats}
                          </td>
                          <td className="py-3 text-right">
                            <div className="inline-flex items-center gap-2">
                              <Link
                                to={`/admin/events/${ev._id}/edit`}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E8E3DC] text-xs font-medium text-[#1C1B1A] hover:bg-[#FAF8F5]"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </Link>
                              <button
                                type="button"
                                onClick={() => setSeatsTarget(ev)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E8E3DC] text-xs font-medium text-[#1C1B1A] hover:bg-[#FAF8F5] cursor-pointer"
                              >
                                <PlusCircle className="w-3.5 h-3.5" />
                                <span>Add Seats</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(ev)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {seatsTarget && (
        <AddSeatsModal
          event={seatsTarget}
          onClose={() => setSeatsTarget(null)}
          onSuccess={handleSeatsAdded}
        />
      )}

      {deleteTarget && (
        <DeleteEventModal
          event={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onSuccess={() => handleDeleted(deleteTarget._id)}
        />
      )}

      {bookingsTarget && (
        <EventBookingsModal
          event={bookingsTarget}
          onClose={() => setBookingsTarget(null)}
        />
      )}
    </AdminLayout>
  );
}
