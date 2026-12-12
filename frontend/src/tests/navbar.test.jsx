import { render, screen, within } from '@testing-library/react';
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

const adminUser = {
  _id: 'adm1',
  name: 'Admin User',
  email: 'admin@eventora.test',
  role: 'admin',
};

const renderAt = (route) =>
  render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>
  );

describe('Navbar Active States (TDD)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem('eventora_token', 'admin-token');
    authService.getMe.mockResolvedValue({ user: adminUser });
    eventService.getUpcomingEvents.mockResolvedValue({ events: [] });
    eventService.getEventById.mockResolvedValue({
      event: {
        _id: 'evt1',
        name: 'Test Event',
        description: 'Desc',
        venue: 'Hall',
        category: 'Concert',
        date: '2027-08-01T18:00:00.000Z',
        ticketPrice: 50,
        totalSeats: 100,
        availableSeats: 100,
      },
    });
    bookingService.getMyBookings.mockResolvedValue({ bookings: [] });
  });

  it('highlights Home on /', async () => {
    renderAt('/');
    const header = screen.getByRole('banner');
    const home = await within(header).findByRole('link', { name: /^home$/i });
    const explore = within(header).getByRole('link', { name: /explore events/i });
    expect(home).toHaveAttribute('aria-current', 'page');
    expect(explore).not.toHaveAttribute('aria-current', 'page');
  });

  it('highlights Explore Events on /events', async () => {
    renderAt('/events');
    const header = screen.getByRole('banner');
    const explore = await within(header).findByRole('link', { name: /explore events/i });
    const home = within(header).getByRole('link', { name: /^home$/i });
    expect(explore).toHaveAttribute('aria-current', 'page');
    expect(home).not.toHaveAttribute('aria-current', 'page');
  });

  it('highlights Explore Events on /events/:id', async () => {
    renderAt('/events/evt1');
    const explore = await screen.findByRole('link', { name: /explore events/i });
    const home = screen.getByRole('link', { name: /^home$/i });
    expect(explore).toHaveAttribute('aria-current', 'page');
    expect(home).not.toHaveAttribute('aria-current', 'page');
  });

  it('highlights My Bookings on /my-bookings', async () => {
    renderAt('/my-bookings');
    const header = screen.getByRole('banner');
    const bookings = await within(header).findByRole('link', { name: /my bookings/i });
    expect(bookings).toHaveAttribute('aria-current', 'page');
  });

  it('highlights Admin Dashboard on /admin and /admin/events', async () => {
    renderAt('/admin/events');
    const adminLink = await screen.findByRole('link', { name: /admin dashboard/i });
    expect(adminLink).toHaveAttribute('aria-current', 'page');
  });

  it('highlights no nav item on /login', async () => {
    localStorage.clear();
    authService.getMe.mockRejectedValue(new Error('No token'));
    renderAt('/login');
    const home = await screen.findByRole('link', { name: /^home$/i });
    const explore = screen.getByRole('link', { name: /explore events/i });
    expect(home).not.toHaveAttribute('aria-current', 'page');
    expect(explore).not.toHaveAttribute('aria-current', 'page');
  });
});
