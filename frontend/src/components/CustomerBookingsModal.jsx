import { useState, useEffect, useMemo } from 'react';
import { X, Loader2, Ticket } from 'lucide-react';
import * as adminService from '../services/adminService';

export default function CustomerBookingsModal({ customer, onClose }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    if (!customer?._id) return;
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await adminService.getCustomerBookings(customer._id);
        if (active) setBookings(data.bookings || []);
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Failed to load customer bookings.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [customer?._id]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => statusFilter === 'all' || b.status === statusFilter);
  }, [bookings, statusFilter]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customer-bookings-modal-title"
    >
      <div className="w-full max-w-4xl bg-white rounded-2xl border border-[#E8E3DC] shadow-xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="px-6 py-4 border-b border-[#E8E3DC] flex items-center justify-between bg-[#FAF8F5]">
          <div>
            <h2 id="customer-bookings-modal-title" className="text-lg font-bold text-[#1C1B1A]">
              Bookings for {customer?.name}
            </h2>
            <p className="text-xs text-[#6B6762]">{customer?.email}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close customer bookings modal"
            className="p-2 rounded-lg text-[#6B6762] hover:text-[#1C1B1A] hover:bg-[#E8E3DC]/50 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-3 border-b border-[#E8E3DC] flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-[#6B6762]">
            {filteredBookings.length} booking{filteredBookings.length === 1 ? '' : 's'}
          </span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter customer bookings by status"
            className="px-3.5 py-2 rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] text-sm focus:outline-none focus:ring-2 focus:ring-[#D94E28]/30 focus:border-[#D94E28]"
          >
            <option value="all">All Statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {loading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#6B6762]">
              <Loader2 className="w-5 h-5 animate-spin text-[#D94E28]" />
              <span>Loading customer bookings...</span>
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          ) : filteredBookings.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Ticket className="w-8 h-8 text-[#6B6762]/50 mx-auto" />
              <p className="text-sm font-medium text-[#1C1B1A]">No bookings found</p>
              <p className="text-xs text-[#6B6762]">
                {bookings.length === 0
                  ? 'This customer has not made any bookings yet.'
                  : 'No bookings match the selected status filter.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E8E3DC] text-[#6B6762]">
                    <th className="py-2.5 pr-4 font-medium">Event</th>
                    <th className="py-2.5 pr-4 font-medium">Event Code</th>
                    <th className="py-2.5 pr-4 font-medium">Reference</th>
                    <th className="py-2.5 pr-4 font-medium">Tickets</th>
                    <th className="py-2.5 pr-4 font-medium">Total Price</th>
                    <th className="py-2.5 pr-4 font-medium">Booking Date</th>
                    <th className="py-2.5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E3DC]">
                  {filteredBookings.map((b) => (
                    <tr key={b._id}>
                      <td className="py-3 pr-4 font-medium text-[#1C1B1A]">{b.eventName}</td>
                      <td className="py-3 pr-4 font-mono text-xs text-[#6B6762]">{b.eventCode}</td>
                      <td className="py-3 pr-4 font-mono text-xs text-[#1C1B1A]">
                        {b.bookingReference}
                      </td>
                      <td className="py-3 pr-4 text-[#1C1B1A]">{b.quantity}</td>
                      <td className="py-3 pr-4 font-medium text-[#1C1B1A]">${b.totalPrice}</td>
                      <td className="py-3 pr-4 text-[#6B6762]">
                        {new Date(b.bookingDate).toLocaleDateString()}
                      </td>
                      <td className="py-3">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${
                            b.status === 'confirmed'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-red-50 text-red-700 border border-red-200'
                          }`}
                        >
                          {b.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
