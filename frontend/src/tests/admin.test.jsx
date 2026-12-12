import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { AuthProvider } from '../context/AuthContext';
import * as eventService from '../services/eventService';
import * as authService from '../services/authService';

vi.mock('../services/eventService');
vi.mock('../services/authService');

const adminUser = {
  _id: 'adm1',
  name: 'Admin User',
  email: 'admin@eventora.test',
  role: 'admin',
};

const normalUser = {
  _id: 'usr1',
  name: 'Normal User',
  email: 'user@eventora.test',
  role: 'user',
};

const mockEvents = [
  {
    _id: 'evt1',
    eventCode: 'CON-101',
    name: 'Summer Jazz Night',
    description: 'Live jazz',
    venue: 'Blue Note',
    category: 'Concert',
    date: '2027-08-15T19:00:00.000Z',
    ticketPrice: 60,
    totalSeats: 100,
    availableSeats: 40,
  },
  {
    _id: 'evt2',
    eventCode: 'CNF-202',
    name: 'AI Builders Conf',
    description: 'Tech talks',
    venue: 'Tech Park',
    category: 'Conference',
    date: '2027-09-10T09:00:00.000Z',
    ticketPrice: 150,
    totalSeats: 200,
    availableSeats: 120,
  },
];

const renderAt = (route) =>
  render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>
  );

describe('Admin Dashboard & Management (TDD)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    eventService.getUpcomingEvents.mockResolvedValue({ events: mockEvents });
    eventService.searchEvents.mockResolvedValue({ events: mockEvents });
    eventService.getEventById.mockResolvedValue({ event: mockEvents[0] });
    authService.getMe.mockRejectedValue(new Error('No token'));
  });

  describe('Admin Authentication & Protection', () => {
    it('redirects unauthenticated users from /admin to /login', async () => {
      renderAt('/admin');
      expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    });

    it('denies access to normal users on /admin', async () => {
      localStorage.setItem('eventora_token', 'user-token');
      authService.getMe.mockResolvedValue({ user: normalUser });

      renderAt('/admin');
      expect(await screen.findByText(/access denied/i)).toBeInTheDocument();
    });

    it('allows admin users to access /admin and shows Admin Dashboard link in navbar', async () => {
      localStorage.setItem('eventora_token', 'admin-token');
      authService.getMe.mockResolvedValue({ user: adminUser });

      renderAt('/admin');
      expect(await screen.findByRole('heading', { name: /admin dashboard/i })).toBeInTheDocument();
      expect(screen.getAllByRole('link', { name: /admin dashboard/i }).length).toBeGreaterThan(0);
    });

    it('redirects admin to /admin after login', async () => {
      authService.login.mockResolvedValue({
        token: 'admin-jwt-token',
        user: adminUser,
      });

      renderAt('/login');
      await userEvent.type(screen.getByLabelText(/email/i), 'admin@eventora.test');
      await userEvent.type(screen.getByLabelText(/^password$/i), 'Password123');
      await userEvent.click(screen.getByRole('button', { name: /sign in/i }));

      expect(await screen.findByRole('heading', { name: /admin dashboard/i })).toBeInTheDocument();
    });
  });

  describe('Dashboard Statistics', () => {
    it('displays accurate event and capacity statistics from API', async () => {
      localStorage.setItem('eventora_token', 'admin-token');
      authService.getMe.mockResolvedValue({ user: adminUser });

      renderAt('/admin');
      expect(await screen.findByText('300')).toBeInTheDocument(); // totalSeats: 100 + 200
      expect(screen.getByText('160')).toBeInTheDocument(); // availableSeats: 40 + 120
      expect(screen.getByText('Concert')).toBeInTheDocument();
      expect(screen.getByText('Conference')).toBeInTheDocument();
    });
  });

  describe('Admin Events Management', () => {
    it('renders events table and supports delete with confirmation', async () => {
      localStorage.setItem('eventora_token', 'admin-token');
      authService.getMe.mockResolvedValue({ user: adminUser });
      eventService.deleteEvent.mockResolvedValue({ message: 'Event deleted' });

      renderAt('/admin/events');
      expect(await screen.findByText('Summer Jazz Night')).toBeInTheDocument();
      expect(screen.getByText('CON-101')).toBeInTheDocument();

      const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
      await userEvent.click(deleteButtons[0]);

      const dialog = await screen.findByRole('dialog');
      await userEvent.click(within(dialog).getByRole('button', { name: /confirm delete/i }));

      await waitFor(() => {
        expect(eventService.deleteEvent).toHaveBeenCalledWith('evt1');
      });
    });

    it('displays error when deleting an event with existing bookings fails', async () => {
      localStorage.setItem('eventora_token', 'admin-token');
      authService.getMe.mockResolvedValue({ user: adminUser });
      eventService.deleteEvent.mockRejectedValue({
        response: { data: { message: 'Cannot delete event with existing bookings' } },
      });

      renderAt('/admin/events');
      await screen.findByText('Summer Jazz Night');

      await userEvent.click(screen.getAllByRole('button', { name: /delete/i })[0]);
      const dialog = await screen.findByRole('dialog');
      await userEvent.click(within(dialog).getByRole('button', { name: /confirm delete/i }));

      expect(
        await screen.findByText(/cannot delete event with existing bookings/i)
      ).toBeInTheDocument();
    });

    it('validates and submits Add Seats modal', async () => {
      localStorage.setItem('eventora_token', 'admin-token');
      authService.getMe.mockResolvedValue({ user: adminUser });
      eventService.addSeats.mockResolvedValue({
        event: { ...mockEvents[0], totalSeats: 120, availableSeats: 60 },
      });

      renderAt('/admin/events');
      await screen.findByText('Summer Jazz Night');

      await userEvent.click(screen.getAllByRole('button', { name: /add seats/i })[0]);
      const dialog = await screen.findByRole('dialog');

      const input = within(dialog).getByLabelText(/seats to add/i);
      await userEvent.clear(input);
      await userEvent.type(input, '0');
      await userEvent.click(within(dialog).getByRole('button', { name: /confirm add seats/i }));
      expect(await within(dialog).findByText(/positive whole number/i)).toBeInTheDocument();

      await userEvent.clear(input);
      await userEvent.type(input, '20');
      await userEvent.click(within(dialog).getByRole('button', { name: /confirm add seats/i }));

      await waitFor(() => {
        expect(eventService.addSeats).toHaveBeenCalledWith('evt1', 20);
      });
    });
  });

  describe('Create & Edit Event', () => {
    it('validates and creates a new event', async () => {
      localStorage.setItem('eventora_token', 'admin-token');
      authService.getMe.mockResolvedValue({ user: adminUser });
      eventService.createEvent.mockResolvedValue({ event: mockEvents[0] });

      renderAt('/admin/events/create');
      await screen.findByRole('heading', { name: /create event/i });

      await userEvent.type(screen.getByLabelText(/event code/i), 'NEW-001');
      await userEvent.type(screen.getByLabelText(/event name/i), 'New Gala');
      await userEvent.type(screen.getByLabelText(/description/i), 'Evening gala');
      await userEvent.type(screen.getByLabelText(/venue/i), 'City Hall');
      await userEvent.type(screen.getByLabelText(/date/i), '2027-12-01T18:00');
      await userEvent.type(screen.getByLabelText(/ticket price/i), '75');
      await userEvent.type(screen.getByLabelText(/total seats/i), '150');

      await userEvent.click(screen.getByRole('button', { name: /create event/i }));

      await waitFor(() => {
        expect(eventService.createEvent).toHaveBeenCalledWith(
          expect.objectContaining({
            eventCode: 'NEW-001',
            name: 'New Gala',
            totalSeats: 150,
          })
        );
      });
    });

    it('prepopulates Edit Event form including totalSeats and submits updates', async () => {
      localStorage.setItem('eventora_token', 'admin-token');
      authService.getMe.mockResolvedValue({ user: adminUser });
      eventService.updateEvent.mockResolvedValue({
        event: { ...mockEvents[0], name: 'Summer Jazz Night Updated', totalSeats: 150 },
      });

      renderAt('/admin/events/evt1/edit');
      const nameInput = await screen.findByDisplayValue('Summer Jazz Night');
      const seatsInput = screen.getByLabelText(/total seats/i);
      expect(seatsInput).toHaveValue(100);

      await userEvent.clear(nameInput);
      await userEvent.type(nameInput, 'Summer Jazz Night Updated');
      await userEvent.clear(seatsInput);
      await userEvent.type(seatsInput, '150');

      await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

      await waitFor(() => {
        expect(eventService.updateEvent).toHaveBeenCalledWith(
          'evt1',
          expect.objectContaining({ name: 'Summer Jazz Night Updated', totalSeats: 150 })
        );
      });
    });
  });
});
