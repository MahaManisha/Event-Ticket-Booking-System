import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { AuthProvider } from '../context/AuthContext';
import * as eventService from '../services/eventService';
import * as authService from '../services/authService';
import * as bookingService from '../services/bookingService';

vi.mock('../services/eventService');
vi.mock('../services/authService');
vi.mock('../services/bookingService');

const mockEvents = [
  {
    _id: 'evt1',
    eventCode: 'CON-001',
    name: 'Indie Music Night',
    description: 'An unforgettable evening of live indie music.',
    venue: 'The Grand Hall',
    category: 'Concert',
    date: '2027-06-15T19:00:00.000Z',
    ticketPrice: 45,
    totalSeats: 100,
    availableSeats: 25,
    imageUrl: 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800',
  },
  {
    _id: 'evt2',
    eventCode: 'CNF-002',
    name: 'Design Systems Summit',
    description: 'Deep dive into modern design systems.',
    venue: 'Innovation Hub',
    category: 'Conference',
    date: '2027-07-20T09:00:00.000Z',
    ticketPrice: 120,
    totalSeats: 50,
    availableSeats: 10,
    imageUrl: '',
  },
];

const mockUser = {
  _id: 'usr1',
  name: 'Alice Walker',
  email: 'alice@example.com',
  role: 'user',
};

const renderWithRouter = (initialEntries = ['/']) => {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>
  );
};

describe('Eventora Frontend (TDD)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    eventService.getUpcomingEvents.mockResolvedValue({ events: mockEvents });
    eventService.searchEvents.mockResolvedValue({ events: [mockEvents[0]] });
    eventService.getEventById.mockResolvedValue({ event: mockEvents[0] });
    authService.getMe.mockRejectedValue(new Error('No token'));
  });

  describe('Homepage - Event Discovery', () => {
    it('renders events fetched from API', async () => {
      renderWithRouter(['/']);
      expect((await screen.findAllByText('Indie Music Night')).length).toBeGreaterThan(0);
      expect(screen.getByText('Design Systems Summit')).toBeInTheDocument();
    });

    it('shows loading state while fetching events', () => {
      eventService.getUpcomingEvents.mockImplementation(() => new Promise(() => {}));
      renderWithRouter(['/']);
      expect(screen.getAllByTestId('event-skeleton').length).toBeGreaterThan(0);
    });

    it('shows empty state when no events exist', async () => {
      eventService.getUpcomingEvents.mockResolvedValue({ events: [] });
      renderWithRouter(['/']);
      expect(await screen.findByText(/no upcoming events/i)).toBeInTheDocument();
    });

    it('shows error state with retry button when API fails', async () => {
      eventService.getUpcomingEvents.mockRejectedValueOnce(new Error('Network error'));
      renderWithRouter(['/']);
      expect(await screen.findByText(/failed to load events/i)).toBeInTheDocument();

      eventService.getUpcomingEvents.mockResolvedValueOnce({ events: mockEvents });
      await userEvent.click(screen.getByRole('button', { name: /retry/i }));
      expect((await screen.findAllByText('Indie Music Night')).length).toBeGreaterThan(0);
    });

    it('filters events by category and search query', async () => {
      renderWithRouter(['/']);
      await screen.findAllByText('Indie Music Night');

      const searchInput = screen.getByPlaceholderText(/search events/i);
      await userEvent.type(searchInput, 'Indie');

      await waitFor(() => {
        expect(eventService.searchEvents).toHaveBeenCalled();
      });

      const concertBtn = screen.getByRole('button', { name: 'Concert' });
      await userEvent.click(concertBtn);
      await waitFor(() => {
        expect(eventService.searchEvents).toHaveBeenCalledWith(
          expect.objectContaining({ category: 'Concert' })
        );
      });
    });

    it('shows personalized hero and Your Bookings for authenticated customers', async () => {
      localStorage.setItem('eventora_token', 'jwt-token-123');
      authService.getMe.mockResolvedValue({ user: mockUser });
      bookingService.getMyBookings.mockResolvedValue({
        bookings: [
          {
            _id: 'bkg-1',
            quantity: 2,
            totalPrice: 90,
            status: 'confirmed',
            bookingDate: '2026-12-01T10:00:00.000Z',
            event: mockEvents[0],
          },
        ],
      });

      renderWithRouter(['/']);
      expect(await screen.findByText(/your next experience starts here/i)).toBeInTheDocument();
      expect(await screen.findByText(/welcome back, alice walker!/i)).toBeInTheDocument();
      expect(
        screen.getByText(
          /discover extraordinary events, make memories, and experience something unforgettable\./i
        )
      ).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /browse categories/i })).toBeInTheDocument();
      expect(await screen.findByText(/your bookings/i)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /view all bookings/i })).toHaveAttribute(
        'href',
        '/my-bookings'
      );
    });

    it('shows empty Your Bookings state when authenticated customer has no bookings', async () => {
      localStorage.setItem('eventora_token', 'jwt-token-123');
      authService.getMe.mockResolvedValue({ user: mockUser });
      bookingService.getMyBookings.mockResolvedValue({ bookings: [] });

      renderWithRouter(['/']);
      expect(await screen.findByText(/welcome back, alice walker!/i)).toBeInTheDocument();
      expect(await screen.findByText(/no upcoming bookings yet/i)).toBeInTheDocument();
    });
  });

  describe('Authentication', () => {
    it('validates registration form (password mismatch)', async () => {
      renderWithRouter(['/register']);
      await userEvent.type(screen.getByLabelText(/full name/i), 'Alice Walker');
      await userEvent.type(screen.getByLabelText(/email/i), 'alice@example.com');
      await userEvent.type(screen.getByLabelText(/^password$/i), 'Password123');
      await userEvent.type(screen.getByLabelText(/confirm password/i), 'Mismatch123');
      await userEvent.click(screen.getByRole('button', { name: /create account/i }));

      expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
      expect(authService.register).not.toHaveBeenCalled();
    });

    it('logs in successfully and redirects', async () => {
      authService.login.mockResolvedValue({
        token: 'jwt-token-123',
        user: mockUser,
      });

      renderWithRouter(['/login']);
      await userEvent.type(screen.getByLabelText(/email/i), 'alice@example.com');
      await userEvent.type(screen.getByLabelText(/^password$/i), 'Password123');
      await userEvent.click(screen.getByRole('button', { name: /sign in/i }));

      await waitFor(() => {
        expect(authService.login).toHaveBeenCalledWith({
          email: 'alice@example.com',
          password: 'Password123',
        });
      });
      expect(localStorage.getItem('eventora_token')).toBe('jwt-token-123');
    });

    it('displays server error on failed login', async () => {
      authService.login.mockRejectedValue({
        response: { data: { message: 'Invalid email or password' } },
      });

      renderWithRouter(['/login']);
      await userEvent.type(screen.getByLabelText(/email/i), 'alice@example.com');
      await userEvent.type(screen.getByLabelText(/^password$/i), 'WrongPass');
      await userEvent.click(screen.getByRole('button', { name: /sign in/i }));

      expect(await screen.findByText(/invalid email or password/i)).toBeInTheDocument();
    });

    it('redirects unauthenticated users from protected /my-bookings to /login', async () => {
      renderWithRouter(['/my-bookings']);
      expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    });

    it('logs out user and clears token', async () => {
      localStorage.setItem('eventora_token', 'jwt-token-123');
      authService.getMe.mockResolvedValue({ user: mockUser });

      renderWithRouter(['/']);
      expect(await screen.findByText('Alice Walker')).toBeInTheDocument();

      await userEvent.click(screen.getByRole('button', { name: /logout/i }));
      expect(localStorage.getItem('eventora_token')).toBeNull();
      expect(await screen.findByRole('link', { name: /login/i })).toBeInTheDocument();
    });
  });

  describe('Event Details & Booking Flow', () => {
    it('renders event details, validates quantity, and displays total price', async () => {
      localStorage.setItem('eventora_token', 'jwt-token-123');
      authService.getMe.mockResolvedValue({ user: mockUser });

      renderWithRouter(['/events/evt1']);
      expect((await screen.findAllByText('Indie Music Night')).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/\$45/).length).toBeGreaterThan(0);

      const plusBtn = screen.getByRole('button', { name: /increase quantity/i });
      await userEvent.click(plusBtn);

      expect(screen.getAllByText(/\$90/).length).toBeGreaterThan(0);
    });

    it('books tickets successfully and shows confirmation', async () => {
      localStorage.setItem('eventora_token', 'jwt-token-123');
      authService.getMe.mockResolvedValue({ user: mockUser });
      bookingService.bookTickets.mockResolvedValue({
        message: 'Booking confirmed',
        booking: {
          _id: 'bkg-999',
          quantity: 2,
          totalPrice: 90,
          status: 'confirmed',
        },
      });

      renderWithRouter(['/events/evt1']);
      await screen.findAllByText('Indie Music Night');

      await userEvent.click(screen.getByRole('button', { name: /increase quantity/i }));
      await userEvent.click(screen.getByRole('button', { name: /book tickets/i }));

      expect(await screen.findByText(/booking confirmed/i)).toBeInTheDocument();
      expect(screen.getByText(/bkg-999/i)).toBeInTheDocument();
      expect(screen.getByText(/23 seats left/i)).toBeInTheDocument();
    });

    it('displays booking error when API rejects booking', async () => {
      localStorage.setItem('eventora_token', 'jwt-token-123');
      authService.getMe.mockResolvedValue({ user: mockUser });
      bookingService.bookTickets.mockRejectedValue({
        response: { data: { message: 'Insufficient seats available' } },
      });

      renderWithRouter(['/events/evt1']);
      await screen.findAllByText('Indie Music Night');

      await userEvent.click(screen.getByRole('button', { name: /book tickets/i }));
      expect(await screen.findByText(/insufficient seats available/i)).toBeInTheDocument();
    });
  });

  describe('My Bookings & Cancellation', () => {
    it('displays user bookings and cancels with confirmation', async () => {
      localStorage.setItem('eventora_token', 'jwt-token-123');
      authService.getMe.mockResolvedValue({ user: mockUser });
      bookingService.getMyBookings.mockResolvedValue({
        bookings: [
          {
            _id: 'bkg-1',
            quantity: 2,
            totalPrice: 90,
            status: 'confirmed',
            bookingDate: '2026-12-01T10:00:00.000Z',
            event: mockEvents[0],
          },
        ],
      });
      bookingService.cancelBooking.mockResolvedValue({
        message: 'Booking cancelled',
        booking: {
          _id: 'bkg-1',
          quantity: 2,
          totalPrice: 90,
          status: 'cancelled',
          bookingDate: '2026-12-01T10:00:00.000Z',
          event: mockEvents[0],
        },
      });

      renderWithRouter(['/my-bookings']);
      expect((await screen.findAllByText('Indie Music Night')).length).toBeGreaterThan(0);

      await userEvent.click(screen.getByRole('button', { name: /cancel booking/i }));
      const dialog = await screen.findByRole('dialog');
      await userEvent.click(within(dialog).getByRole('button', { name: /confirm cancellation/i }));

      expect(await screen.findByText(/cancelled/i)).toBeInTheDocument();
    });
  });
});
