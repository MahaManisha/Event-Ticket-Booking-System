import { useState } from 'react';
import { Loader2, PlusCircle } from 'lucide-react';

export default function AddSeatsModal({ event, loading, onCancel, onConfirm }) {
  const [seats, setSeats] = useState('10');
  const [error, setError] = useState('');

  if (!event) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    const num = Number(seats);
    if (!seats || !Number.isInteger(num) || num < 1) {
      setError('Seats must be a positive whole number');
      return;
    }
    onConfirm(num);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
    >
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-[#E8E3DC] max-w-md w-full p-6 space-y-4 shadow-xl"
      >
        <div className="flex items-center gap-2.5 text-[#1C1B1A]">
          <PlusCircle className="w-5 h-5 text-[#D94E28]" />
          <h3 className="text-lg font-bold">Add Seats</h3>
        </div>
        <p className="text-sm text-[#6B6762]">
          Event: <span className="font-semibold text-[#1C1B1A]">{event.name}</span> (Currently{' '}
          {event.availableSeats} available / {event.totalSeats} total)
        </p>

        {error && (
          <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="seats-to-add" className="block text-sm font-medium text-[#1C1B1A] mb-1">
            Seats to Add
          </label>
          <input
            id="seats-to-add"
            type="number"
            step="1"
            value={seats}
            onChange={(e) => setSeats(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] text-sm"
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 rounded-xl border border-[#E8E3DC] text-sm font-medium text-[#1C1B1A] hover:bg-[#FAF8F5] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-[#D94E28] text-white text-sm font-semibold hover:bg-[#B83D1B] disabled:opacity-60 inline-flex items-center gap-2 cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Confirm Add Seats</span>
          </button>
        </div>
      </form>
    </div>
  );
}
