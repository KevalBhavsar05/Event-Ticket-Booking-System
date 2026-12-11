import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '@/context/AuthContext';
import { EventsPage } from '@/pages/EventsPage';
import { bookingsService, eventsService } from '@/services/api.services';
import { EventItem } from '@/types/api';

vi.mock('@/services/api.services', () => ({
  authService: {
    login: vi.fn(),
    register: vi.fn(),
    me: vi.fn(),
  },
  eventsService: {
    listUpcoming: vi.fn(),
    search: vi.fn(),
  },
  bookingsService: {
    book: vi.fn(),
  },
}));

const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

const MOCK_EVENTS: EventItem[] = [
  {
    id: 'evt-1',
    eventCode: 'CONC-001',
    name: 'Neon Pulse World Tour',
    venue: 'Madison Square Arena',
    venueLink: 'https://maps.google.com/?q=Madison+Square+Arena',
    category: 'concert',
    eventDate: futureDate,
    ticketPrice: 80,
    seatsAvailable: 10,
    createdAt: futureDate,
    updatedAt: futureDate,
  },
  {
    id: 'evt-sold-out',
    eventCode: 'SPRT-002',
    name: 'Sold Out Finals',
    venue: 'National Stadium',
    venueLink: null,
    category: 'sports',
    eventDate: futureDate,
    ticketPrice: 120,
    seatsAvailable: 0,
    createdAt: futureDate,
    updatedAt: futureDate,
  },
  {
    id: 'evt-started',
    eventCode: 'CONF-003',
    name: 'Already Started Expo',
    venue: 'City Hall',
    venueLink: null,
    category: 'conference',
    eventDate: pastDate,
    ticketPrice: 50,
    seatsAvailable: 25,
    createdAt: pastDate,
    updatedAt: pastDate,
  },
  {
    id: 'evt-cancelled',
    eventCode: 'CANC-004',
    name: 'Cancelled Jazz Gala',
    venue: 'Blue Hall',
    venueLink: null,
    category: 'concert',
    eventDate: futureDate,
    ticketPrice: 150,
    seatsAvailable: 40,
    isDeleted: true,
    deletedAt: futureDate,
    createdAt: futureDate,
    updatedAt: futureDate,
  },
];

function renderEventsPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter>
          <EventsPage />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

describe('EventsPage (dashboard, search/filter, and booking modal)', () => {
  it('renders upcoming events and disables Book button for sold-out and started events', async () => {
    vi.mocked(eventsService.listUpcoming).mockResolvedValueOnce({
      events: MOCK_EVENTS,
    });

    renderEventsPage();

    expect(await screen.findByText('Neon Pulse World Tour')).toBeInTheDocument();
    const venueAnchor = screen.getByRole('link', { name: /madison square arena/i });
    expect(venueAnchor).toHaveAttribute(
      'href',
      'https://maps.google.com/?q=Madison+Square+Arena'
    );
    expect(venueAnchor).toHaveAttribute('target', '_blank');
    expect(screen.getByText('Sold Out Finals')).toBeInTheDocument();
    expect(screen.getByText('Already Started Expo')).toBeInTheDocument();

    const bookButton = screen.getByRole('button', { name: /book tickets/i });
    expect(bookButton).toBeEnabled();

    const soldOutButton = screen.getByRole('button', { name: /sold out/i });
    expect(soldOutButton).toBeDisabled();

    const startedButton = screen.getByRole('button', { name: /event started/i });
    expect(startedButton).toBeDisabled();

    const cancelledButton = screen.getByRole('button', { name: /event cancelled/i });
    expect(cancelledButton).toBeDisabled();
  });

  it('triggers eventsService.search when filtering by category and search input', async () => {
    vi.mocked(eventsService.listUpcoming).mockResolvedValueOnce({
      events: MOCK_EVENTS,
    });
    vi.mocked(eventsService.search).mockResolvedValue({
      events: [MOCK_EVENTS[0]],
    });

    renderEventsPage();
    expect(await screen.findByText('Neon Pulse World Tour')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/search by event name/i), {
      target: { value: 'Neon' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^concert$/i }));

    await waitFor(() => {
      expect(eventsService.search).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Neon',
          category: 'concert',
        })
      );
    });
  });

  it('opens Book Tickets dialog, updates live total price, and submits booking', async () => {
    vi.mocked(eventsService.listUpcoming).mockResolvedValue({
      events: [MOCK_EVENTS[0]],
    });
    vi.mocked(bookingsService.book).mockResolvedValueOnce({
      booking: {
        id: 'bk-1',
        bookingCode: 'BKG-A2B3C4D5',
        userId: 'u-1',
        eventId: 'evt-1',
        tickets: 3,
        totalPrice: 240,
        bookedAt: new Date().toISOString(),
        status: 'CONFIRMED',
        event: { ...MOCK_EVENTS[0], seatsAvailable: 7 },
      },
    });

    renderEventsPage();
    const bookButton = await screen.findByRole('button', { name: /book tickets/i });
    fireEvent.click(bookButton);

    expect(await screen.findByTestId('booking-total-price')).toHaveTextContent('₹80.00');

    const plusBtn = screen.getByRole('button', { name: /increase ticket count/i });
    fireEvent.click(plusBtn);
    fireEvent.click(plusBtn);

    expect(screen.getByTestId('booking-total-price')).toHaveTextContent('₹240.00');

    fireEvent.click(screen.getByRole('button', { name: /review & book/i }));
    expect(await screen.findByText(/confirm ticket booking\?/i)).toBeInTheDocument();
    expect(bookingsService.book).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    await waitFor(() => {
      expect(bookingsService.book).toHaveBeenCalledWith('evt-1', 3);
    });
  });

  it('applies Today / This Weekend / Custom Range date presets and re-sorts events via Sort dropdown', async () => {
    vi.mocked(eventsService.listUpcoming).mockResolvedValue({
      events: [MOCK_EVENTS[0], MOCK_EVENTS[1], MOCK_EVENTS[2]],
    });
    vi.mocked(eventsService.search).mockResolvedValue({
      events: [MOCK_EVENTS[0]],
    });

    renderEventsPage();
    expect(await screen.findByText('Neon Pulse World Tour')).toBeInTheDocument();

    // Sort by Price: High to Low -> Sold Out Finals (120) before Neon Pulse (80) before Already Started Expo (50)
    const sortSelect = screen.getByLabelText(/sort events by/i);
    expect(sortSelect).toHaveValue('recently_added');

    fireEvent.change(sortSelect, { target: { value: 'price_desc' } });
    const titlesHighToLow = screen
      .getAllByText(/Sold Out Finals|Neon Pulse World Tour|Already Started Expo/)
      .map((el) => el.textContent);
    expect(titlesHighToLow).toEqual([
      'Sold Out Finals',
      'Neon Pulse World Tour',
      'Already Started Expo',
    ]);

    // Click Today quick date preset -> calls eventsService.search with startDate === endDate
    fireEvent.click(screen.getByRole('button', { name: /^today$/i }));
    await waitFor(() => {
      expect(eventsService.search).toHaveBeenCalledWith(
        expect.objectContaining({
          startDate: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
          endDate: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
          sortBy: 'price_desc',
        })
      );
    });

    // Click Custom Range -> displays From Date & To Date pickers
    fireEvent.click(screen.getByRole('button', { name: /custom range/i }));
    expect(screen.getByLabelText(/from date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/to date/i)).toBeInTheDocument();
  });
});
