import { AlertTriangle, Loader2 } from 'lucide-react';

export default function DeleteEventModal({ event, loading, onCancel, onConfirm }) {
  if (!event) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl border border-[#E8E3DC] max-w-md w-full p-6 space-y-4 shadow-xl">
        <div className="flex items-center gap-3 text-[#1C1B1A]">
          <AlertTriangle className="w-5 h-5 text-red-600" />
          <h3 className="text-lg font-bold">Delete Event</h3>
        </div>
        <p className="text-sm text-[#6B6762]">
          Are you sure you want to delete{' '}
          <span className="font-semibold text-[#1C1B1A]">{event.name}</span>? This action cannot
          be undone.
        </p>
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
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-60 inline-flex items-center gap-2 cursor-pointer"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Confirm Delete</span>
          </button>
        </div>
      </div>
    </div>
  );
}
