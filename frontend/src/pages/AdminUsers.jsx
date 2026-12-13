import { useState, useEffect, useMemo } from 'react';
import { Search, Users, Eye, Loader2 } from 'lucide-react';
import * as adminService from '../services/adminService';
import AdminLayout from '../components/AdminLayout';
import CustomerBookingsModal from '../components/CustomerBookingsModal';

export default function AdminUsers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await adminService.getCustomers();
        setCustomers(data.users || []);
      } catch {
        setError('Failed to load registered customers.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        (c.name || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q)
    );
  }, [customers, search]);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-[#1C1B1A]">Manage Users</h1>
            <p className="text-sm text-[#6B6762] mt-1">
              View registered customer accounts and their booking history
            </p>
          </div>
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-[#6B6762] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customers by name or email..."
              className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-[#E8E3DC] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#D94E28]/30 focus:border-[#D94E28]"
            />
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="bg-white rounded-2xl border border-[#E8E3DC] p-6">
          {loading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#6B6762]">
              <Loader2 className="w-5 h-5 animate-spin text-[#D94E28]" />
              <span>Loading customers...</span>
            </div>
          ) : filteredCustomers.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Users className="w-8 h-8 text-[#6B6762]/50 mx-auto" />
              <p className="text-sm font-medium text-[#1C1B1A]">No customers found</p>
              <p className="text-xs text-[#6B6762]">
                {customers.length === 0
                  ? 'No registered customer accounts yet.'
                  : 'No customers match your search query.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E8E3DC] text-[#6B6762]">
                    <th className="py-2.5 pr-4 font-medium">Customer Name</th>
                    <th className="py-2.5 pr-4 font-medium">Email</th>
                    <th className="py-2.5 pr-4 font-medium">Registration Date</th>
                    <th className="py-2.5 pr-4 font-medium">Total Bookings</th>
                    <th className="py-2.5 pr-4 font-medium">Confirmed</th>
                    <th className="py-2.5 pr-4 font-medium">Cancelled</th>
                    <th className="py-2.5 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E3DC]">
                  {filteredCustomers.map((c) => (
                    <tr key={c._id}>
                      <td className="py-3 pr-4 font-medium text-[#1C1B1A]">{c.name}</td>
                      <td className="py-3 pr-4 text-[#6B6762]">{c.email}</td>
                      <td className="py-3 pr-4 text-[#6B6762]">
                        {new Date(c.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 pr-4 text-[#1C1B1A]">{c.totalBookings}</td>
                      <td className="py-3 pr-4 text-emerald-700 font-medium">
                        {c.confirmedBookings}
                      </td>
                      <td className="py-3 pr-4 text-red-700">{c.cancelledBookings}</td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedCustomer(c)}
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
      </div>

      {selectedCustomer && (
        <CustomerBookingsModal
          customer={selectedCustomer}
          onClose={() => setSelectedCustomer(null)}
        />
      )}
    </AdminLayout>
  );
}
