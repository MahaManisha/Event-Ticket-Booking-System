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

const customerUser = {
  _id: 'usr1',
  name: 'Customer User',
  email: 'customer@eventora.test',
  role: 'user',
};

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

describe('Navbar Active States & Role-Based Navigation (TDD)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    eventService.getUpcomingEvents.mockResolvedValue({ events: [] });
    bookingService.getMyBookings.mockResolvedValue({ bookings: [] });
  });

  describe('Customer Navigation', () => {
    beforeEach(() => {
      localStorage.setItem('eventora_token', 'user-token');
      authService.getMe.mockResolvedValue({ user: customerUser });
    });

    it('highlights Home on / and hides Admin Dashboard', async () => {
      renderAt('/');
      const header = screen.getByRole('banner');
      const home = await within(header).findByRole('link', { name: /^home$/i });
      expect(home).toHaveAttribute('aria-current', 'page');
      expect(within(header).queryByRole('link', { name: /admin dashboard/i })).toBeNull();
    });

    it('highlights Explore Events on /events', async () => {
      renderAt('/events');
      const header = screen.getByRole('banner');
      const explore = await within(header).findByRole('link', { name: /explore events/i });
      expect(explore).toHaveAttribute('aria-current', 'page');
    });

    it('highlights My Bookings on /my-bookings', async () => {
      renderAt('/my-bookings');
      const header = screen.getByRole('banner');
      const bookings = await within(header).findByRole('link', { name: /my bookings/i });
      expect(bookings).toHaveAttribute('aria-current', 'page');
    });
  });

  describe('Admin Navigation', () => {
    beforeEach(() => {
      localStorage.setItem('eventora_token', 'admin-token');
      authService.getMe.mockResolvedValue({ user: adminUser });
    });

    it('shows Admin Dashboard, Manage Events, Create Event and hides My Bookings', async () => {
      renderAt('/admin');
      const header = screen.getByRole('banner');
      const dashboard = await within(header).findByRole('link', { name: /admin dashboard/i });
      expect(dashboard).toHaveAttribute('aria-current', 'page');
      expect(within(header).getByRole('link', { name: /manage events/i })).toBeInTheDocument();
      expect(within(header).getByRole('link', { name: /create event/i })).toBeInTheDocument();
      expect(within(header).queryByRole('link', { name: /my bookings/i })).toBeNull();
    });

    it('highlights Manage Events on /admin/events', async () => {
      renderAt('/admin/events');
      const header = screen.getByRole('banner');
      const manageLink = await within(header).findByRole('link', { name: /manage events/i });
      expect(manageLink).toHaveAttribute('aria-current', 'page');
    });
  });
});
