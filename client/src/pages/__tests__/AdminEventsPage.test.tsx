import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AdminEventsPage } from '@/pages/AdminEventsPage';
import { bookingsService, eventsService } from '@/services/api.services';
import { AdminBookingMetrics, EventItem } from '@/types/api';

vi.mock('@/services/api.services', () => ({
  eventsService: {
    listUpcoming: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    addSeats: vi.fn(),
  },
  bookingsService: {
    getAdminMetrics: vi.fn(),
  },
}));

const futureIso = '2027-07-20T18:30:00.000Z';

const MOCK_EVENTS: EventItem[] = [
  {
    id: 'evt-1',
    eventCode: 'CONC-2027-01',
    name: 'Neon Pulse World Tour',
    venue: 'Madison Square Arena',
    venueLink: 'https://maps.google.com/?q=Madison+Square+Arena',
    category: 'concert',
    eventDate: futureIso,
    ticketPrice: 89.5,
    seatsAvailable: 120,
    createdAt: futureIso,
    updatedAt: futureIso,
  },
  {
    id: 'evt-2',
    eventCode: 'SPRT-2027-02',
    name: 'City Basketball Showcase',
    venue: 'National Stadium',
    venueLink: null,
    category: 'sports',
    eventDate: futureIso,
    ticketPrice: 65,
    seatsAvailable: 0,
    createdAt: futureIso,
    updatedAt: futureIso,
  },
];

const MOCK_METRICS: AdminBookingMetrics = {
  totalBookings: 7,
  confirmedBookings: 5,
  cancelledBookings: 2,
  totalTicketsBooked: 14,
  totalRevenue: 4500,
  totalEvents: 3,
  upcomingEvents: 2,
  completedEvents: 1,
  cancelledEvents: 0,
  eventWiseBookings: [
    {
      eventId: 'evt-1',
      eventCode: 'CONC-2027-01',
      name: 'Neon Pulse World Tour',
      venue: 'Madison Square Arena',
      venueLink: 'https://maps.google.com/?q=Madison+Square+Arena',
      category: 'concert',
      eventDate: futureIso,
      ticketPrice: 89.5,
      seatsAvailable: 120,
      isDeleted: false,
      deletedAt: null,
      isCompleted: false,
      totalBookings: 5,
      confirmedBookings: 4,
      cancelledBookings: 1,
      ticketsBooked: 10,
      revenue: 3000,
    },
    {
      eventId: 'evt-past',
      eventCode: 'CONF-2026-99',
      name: 'Completed Dev Summit',
      venue: 'Tech Hub',
      venueLink: null,
      category: 'conference',
      eventDate: '2026-10-01T10:00:00.000Z',
      ticketPrice: 375,
      seatsAvailable: 0,
      isDeleted: false,
      deletedAt: null,
      isCompleted: true,
      totalBookings: 2,
      confirmedBookings: 1,
      cancelledBookings: 1,
      ticketsBooked: 4,
      revenue: 1500,
    },
  ],
};

function renderAdminPage() {
  vi.mocked(bookingsService.getAdminMetrics).mockResolvedValue({ metrics: MOCK_METRICS });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <AdminEventsPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('AdminEventsPage (TanStack Table + Add/Edit/Delete/Add-Seats modals)', () => {
  it('renders events table and creates a new event through Add Event modal', async () => {
    vi.mocked(eventsService.listUpcoming).mockResolvedValue({ events: MOCK_EVENTS });
    vi.mocked(eventsService.create).mockResolvedValueOnce({
      event: {
        ...MOCK_EVENTS[0],
        id: 'evt-new',
        eventCode: 'THTR-2027-99',
        name: 'Hamlet Live',
      },
    });

    renderAdminPage();
    expect(await screen.findByText('Neon Pulse World Tour')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /add event/i }));
    expect(await screen.findByText(/add new event/i)).toBeInTheDocument();
    expect(screen.getByTestId('event-code-auto')).toHaveTextContent(
      /auto-generated \(unique\)/i
    );

    fireEvent.change(screen.getByLabelText(/category/i), {
      target: { value: 'theatre' },
    });
    fireEvent.change(screen.getByLabelText(/event name/i), {
      target: { value: 'Hamlet Live' },
    });
    fireEvent.change(screen.getByLabelText(/^venue$/i), {
      target: { value: 'Royal Theatre' },
    });
    fireEvent.change(screen.getByLabelText(/location \(venue\) link/i), {
      target: { value: 'https://maps.google.com/?q=Royal+Theatre' },
    });
    fireEvent.change(screen.getByLabelText(/date & time/i), {
      target: { value: '2027-08-15T19:00' },
    });
    fireEvent.change(screen.getByLabelText(/ticket price/i), {
      target: { value: '55' },
    });
    fireEvent.change(screen.getByLabelText(/seats available/i), {
      target: { value: '100' },
    });

    fireEvent.click(screen.getByRole('button', { name: /create event/i }));
    expect(await screen.findByText(/publish this new event\?/i)).toBeInTheDocument();
    expect(eventsService.create).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /confirm & publish/i }));

    await waitFor(() => {
      expect(eventsService.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Hamlet Live',
          venue: 'Royal Theatre',
          venueLink: 'https://maps.google.com/?q=Royal+Theatre',
          category: 'theatre',
          ticketPrice: 55,
          seatsAvailable: 100,
        })
      );
      const sentPayload = vi.mocked(eventsService.create).mock.calls[0][0];
      expect(sentPayload.eventCode).toBeUndefined();
    });
  });

  it('pre-fills and submits Edit Event modal', async () => {
    vi.mocked(eventsService.listUpcoming).mockResolvedValue({ events: MOCK_EVENTS });
    vi.mocked(eventsService.update).mockResolvedValueOnce({
      event: { ...MOCK_EVENTS[0], name: 'Neon Pulse Encore' },
    });

    renderAdminPage();
    const editBtn = await screen.findByRole('button', {
      name: /edit neon pulse world tour/i,
    });
    fireEvent.click(editBtn);

    const nameInput = await screen.findByLabelText(/event name/i);
    expect(nameInput).toHaveValue('Neon Pulse World Tour');
    expect(screen.getByTestId('event-code-readonly')).toHaveTextContent('CONC-2027-01');
    expect(screen.getByLabelText(/location \(venue\) link/i)).toHaveValue(
      'https://maps.google.com/?q=Madison+Square+Arena'
    );

    fireEvent.change(nameInput, { target: { value: 'Neon Pulse Encore' } });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    expect(await screen.findByText(/save changes to this event\?/i)).toBeInTheDocument();
    expect(eventsService.update).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /confirm update/i }));

    await waitFor(() => {
      expect(eventsService.update).toHaveBeenCalledWith(
        'evt-1',
        expect.objectContaining({ name: 'Neon Pulse Encore' })
      );
    });
  });

  it('opens Add Seats modal, previews updated total, and calls eventsService.addSeats', async () => {
    vi.mocked(eventsService.listUpcoming).mockResolvedValue({ events: MOCK_EVENTS });
    vi.mocked(eventsService.addSeats).mockResolvedValueOnce({
      event: { ...MOCK_EVENTS[1], seatsAvailable: 50 },
    });

    renderAdminPage();
    const addSeatsBtn = await screen.findByRole('button', {
      name: /add seats to city basketball showcase/i,
    });
    fireEvent.click(addSeatsBtn);

    expect(await screen.findByTestId('projected-seats-total')).toHaveTextContent('25');

    fireEvent.click(screen.getByRole('button', { name: /\+50/i }));
    expect(screen.getByTestId('projected-seats-total')).toHaveTextContent('50');

    fireEvent.click(screen.getByRole('button', { name: /^add seats$/i }));
    expect(await screen.findByText(/add seats to this event\?/i)).toBeInTheDocument();
    expect(eventsService.addSeats).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /confirm seat addition/i }));

    await waitFor(() => {
      expect(eventsService.addSeats).toHaveBeenCalledWith('evt-2', 50);
    });
  });

  it('opens Delete confirmation dialog and calls eventsService.remove', async () => {
    vi.mocked(eventsService.listUpcoming).mockResolvedValue({ events: MOCK_EVENTS });
    vi.mocked(eventsService.remove).mockResolvedValueOnce({
      message: 'Event deleted successfully',
    });

    renderAdminPage();
    const deleteBtn = await screen.findByRole('button', {
      name: /delete neon pulse world tour/i,
    });
    fireEvent.click(deleteBtn);

    expect(await screen.findByText(/cancel this event\?/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /confirm cancel event/i }));

    await waitFor(() => {
      expect(eventsService.remove).toHaveBeenCalledWith('evt-1');
    });
  });

  it('disables past dates via min attribute and blocks submitting a past eventDate', async () => {
    vi.mocked(eventsService.listUpcoming).mockResolvedValue({ events: MOCK_EVENTS });

    renderAdminPage();
    expect(await screen.findByText('Neon Pulse World Tour')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /add event/i }));
    const dateInput = await screen.findByLabelText(/date & time/i);
    expect(dateInput).toHaveAttribute('min');
    expect(dateInput.getAttribute('min')).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);

    fireEvent.change(screen.getByLabelText(/event name/i), {
      target: { value: 'Expired Concert' },
    });
    fireEvent.change(screen.getByLabelText(/^venue$/i), {
      target: { value: 'Old Arena' },
    });
    fireEvent.change(dateInput, {
      target: { value: '2020-01-01T10:00' },
    });
    fireEvent.change(screen.getByLabelText(/ticket price/i), {
      target: { value: '50' },
    });
    fireEvent.change(screen.getByLabelText(/seats available/i), {
      target: { value: '100' },
    });

    fireEvent.click(screen.getByRole('button', { name: /create event/i }));

    expect(
      await screen.findByText(/event date and time must be in the future/i)
    ).toBeInTheDocument();
    expect(eventsService.create).not.toHaveBeenCalled();
  });

  it('displays booking metrics KPIs and event-wise booking breakdown including completed events', async () => {
    vi.mocked(eventsService.listUpcoming).mockResolvedValue({ events: MOCK_EVENTS });

    renderAdminPage();

    await waitFor(() => {
      expect(screen.getByTestId('metric-total-bookings')).toHaveTextContent('7');
    });
    expect(screen.getByTestId('metric-cancelled-bookings')).toHaveTextContent('2');
    expect(screen.getByTestId('metric-completed-events')).toHaveTextContent('1');
    expect(screen.getByTestId('metric-total-revenue')).toHaveTextContent('₹4,500.00');

    fireEvent.click(screen.getByRole('tab', { name: /event-wise bookings/i }));

    expect(await screen.findByText('Completed Dev Summit')).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();
    const detailsLink = screen.getByRole('link', {
      name: /view bookings for neon pulse world tour/i,
    });
    expect(detailsLink).toHaveAttribute('href', '/admin/events/evt-1/bookings');
  });
});
