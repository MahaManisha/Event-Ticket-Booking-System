import { useState } from 'react';
import { Loader2 } from 'lucide-react';

const CATEGORIES = ['Concert', 'Conference', 'Sports', 'Theatre', 'Workshop', 'Other'];

const toLocalDateTimeInput = (isoString) => {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
};

export default function EventForm({
  initialValues = {},
  isEdit = false,
  submitting = false,
  serverError = '',
  onSubmit,
}) {
  const [eventCode, setEventCode] = useState(initialValues.eventCode || '');
  const [name, setName] = useState(initialValues.name || '');
  const [description, setDescription] = useState(initialValues.description || '');
  const [venue, setVenue] = useState(initialValues.venue || '');
  const [category, setCategory] = useState(initialValues.category || 'Concert');
  const [date, setDate] = useState(toLocalDateTimeInput(initialValues.date));
  const [ticketPrice, setTicketPrice] = useState(
    initialValues.ticketPrice !== undefined ? String(initialValues.ticketPrice) : ''
  );
  const [totalSeats, setTotalSeats] = useState(
    initialValues.totalSeats !== undefined ? String(initialValues.totalSeats) : ''
  );
  const [imageUrl, setImageUrl] = useState(initialValues.imageUrl || '');
  const [validationError, setValidationError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setValidationError('');

    if (!eventCode.trim() || !name.trim() || !description.trim() || !venue.trim() || !date) {
      setValidationError('Please fill in all required fields');
      return;
    }

    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime()) || (!isEdit && parsedDate <= new Date())) {
      setValidationError('Event date must be in the future');
      return;
    }

    const priceNum = Number(ticketPrice);
    if (ticketPrice === '' || Number.isNaN(priceNum) || priceNum < 0) {
      setValidationError('Ticket price must be a non-negative number');
      return;
    }

    const payload = {
      eventCode: eventCode.trim().toUpperCase(),
      name: name.trim(),
      description: description.trim(),
      venue: venue.trim(),
      category,
      date: parsedDate.toISOString(),
      ticketPrice: priceNum,
      imageUrl: imageUrl.trim() || undefined,
    };

    if (!isEdit) {
      const seatsNum = Number(totalSeats);
      if (!totalSeats || !Number.isInteger(seatsNum) || seatsNum < 1) {
        setValidationError('Total seats must be a positive whole number');
        return;
      }
      payload.totalSeats = seatsNum;
    }

    onSubmit(payload);
  };

  const errorMessage = validationError || serverError;

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-2xl border border-[#E8E3DC] p-6 sm:p-8 space-y-5 shadow-sm"
    >
      {errorMessage && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {errorMessage}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="evt-code" className="block text-sm font-medium text-[#1C1B1A] mb-1">
            Event Code
          </label>
          <input
            id="evt-code"
            type="text"
            value={eventCode}
            onChange={(e) => setEventCode(e.target.value)}
            placeholder="CON-2027"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] text-sm"
            required
          />
        </div>

        <div>
          <label htmlFor="evt-category" className="block text-sm font-medium text-[#1C1B1A] mb-1">
            Category
          </label>
          <select
            id="evt-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] text-sm"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="evt-name" className="block text-sm font-medium text-[#1C1B1A] mb-1">
          Event Name
        </label>
        <input
          id="evt-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Summer Jazz Night"
          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] text-sm"
          required
        />
      </div>

      <div>
        <label htmlFor="evt-desc" className="block text-sm font-medium text-[#1C1B1A] mb-1">
          Description
        </label>
        <textarea
          id="evt-desc"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe the event..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] text-sm"
          required
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="evt-venue" className="block text-sm font-medium text-[#1C1B1A] mb-1">
            Venue
          </label>
          <input
            id="evt-venue"
            type="text"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            placeholder="The Grand Hall"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] text-sm"
            required
          />
        </div>

        <div>
          <label htmlFor="evt-date" className="block text-sm font-medium text-[#1C1B1A] mb-1">
            Date &amp; Time
          </label>
          <input
            id="evt-date"
            type="datetime-local"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] text-sm"
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="evt-price" className="block text-sm font-medium text-[#1C1B1A] mb-1">
            Ticket Price ($)
          </label>
          <input
            id="evt-price"
            type="number"
            min="0"
            step="0.01"
            value={ticketPrice}
            onChange={(e) => setTicketPrice(e.target.value)}
            placeholder="50"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] text-sm"
            required
          />
        </div>

        {!isEdit && (
          <div>
            <label htmlFor="evt-seats" className="block text-sm font-medium text-[#1C1B1A] mb-1">
              Total Seats
            </label>
            <input
              id="evt-seats"
              type="number"
              min="1"
              step="1"
              value={totalSeats}
              onChange={(e) => setTotalSeats(e.target.value)}
              placeholder="100"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] text-sm"
              required
            />
          </div>
        )}
      </div>

      <div>
        <label htmlFor="evt-image" className="block text-sm font-medium text-[#1C1B1A] mb-1">
          Image URL (optional)
        </label>
        <input
          id="evt-image"
          type="url"
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          placeholder="https://..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E3DC] bg-[#FAF8F5] text-sm"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="px-6 py-2.5 rounded-xl bg-[#D94E28] text-white text-sm font-semibold hover:bg-[#B83D1B] disabled:opacity-60 inline-flex items-center gap-2 cursor-pointer"
      >
        {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
        <span>{isEdit ? 'Save Changes' : 'Create Event'}</span>
      </button>
    </form>
  );
}
