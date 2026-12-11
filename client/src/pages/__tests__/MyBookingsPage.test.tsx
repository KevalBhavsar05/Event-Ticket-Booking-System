import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { MyBookingsPage } from '@/pages/MyBookingsPage';
import { bookingsService } from '@/services/api.services';
import { BookingItem } from '@/types/api';

vi.mock('@/services/api.services', () => ({
  bookingsService: {
    listMine: vi.fn(),
    cancel: vi.fn(),
  },
}));

const futureDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
const pastDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
const bookedAt = new Date().toISOString();

const MOCK_BOOKINGS: BookingItem[] = [
  {
    id: 'bk-cancellable',
    bookingCode: 'BKG-K9M4P2Q7',
    userId: 'u-1',
    eventId: 'evt-1',
    tickets: 2,
    totalPrice: 179.0,
    bookedAt,
    status: 'CONFIRMED',
    event: {
      id: 'evt-1',
      eventCode: 'CONC-01',
      name: 'Neon Pulse World Tour',
      venue: 'Madison Square Arena',
      venueLink: 'https://maps.google.com/?q=Madison+Square+Arena',
      category: 'concert',
      eventDate: futureDate,
      ticketPrice: 89.5,
      seatsAvailable: 118,
      createdAt: bookedAt,
      updatedAt: bookedAt,
    },
  },
  {
    id: 'bk-cancelled',
    bookingCode: 'BKG-R3T5V7W9',
    userId: 'u-1',
    eventId: 'evt-2',
    tickets: 1,
    totalPrice: 115.0,
    bookedAt,
    status: 'CANCELLED',
    event: {
      id: 'evt-2',
      eventCode: 'SPRT-02',
      name: 'Championship Exhibition',
      venue: 'National Stadium',
      venueLink: null,
      category: 'sports',
      eventDate: futureDate,
      ticketPrice: 115.0,
      seatsAvailable: 500,
      createdAt: bookedAt,
      updatedAt: bookedAt,
    },
  },
  {
    id: 'bk-past',
    bookingCode: 'BKG-X2Y4Z6A8',
    userId: 'u-1',
    eventId: 'evt-3',
    tickets: 3,
    totalPrice: 150.0,
    bookedAt,
    status: 'CONFIRMED',
    event: {
      id: 'evt-3',
      eventCode: 'CONF-03',
      name: 'Past Tech Summit',
      venue: 'Old Hall',
      venueLink: null,
      category: 'conference',
      eventDate: pastDate,
      ticketPrice: 50.0,
      seatsAvailable: 10,
      createdAt: pastDate,
      updatedAt: pastDate,
    },
  },
];

function renderMyBookingsPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <MyBookingsPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('MyBookingsPage (TanStack Table & cancellation confirmation)', () => {
  it('renders bookings table and shows Cancel button only on upcoming CONFIRMED bookings', async () => {
    vi.mocked(bookingsService.listMine).mockResolvedValueOnce({
      bookings: MOCK_BOOKINGS,
    });

    renderMyBookingsPage();

    expect(await screen.findByText('Neon Pulse World Tour')).toBeInTheDocument();
    expect(screen.getByText('BKG-K9M4P2Q7')).toBeInTheDocument();
    expect(screen.getByText('BKG-R3T5V7W9')).toBeInTheDocument();
    expect(screen.getByText('BKG-X2Y4Z6A8')).toBeInTheDocument();
    expect(screen.getByText('Championship Exhibition')).toBeInTheDocument();
    expect(screen.getByText('Past Tech Summit')).toBeInTheDocument();

    // Only 1 of the 3 bookings is upcoming & CONFIRMED -> strictly 1 Cancel button
    const cancelButtons = screen.getAllByRole('button', { name: /^cancel$/i });
    expect(cancelButtons).toHaveLength(1);
    expect(screen.getByText(/event started/i)).toBeInTheDocument();
  });

  it('filters table rows when switching status filter tabs', async () => {
    vi.mocked(bookingsService.listMine).mockResolvedValueOnce({
      bookings: MOCK_BOOKINGS,
    });

    renderMyBookingsPage();
    expect(await screen.findByText('Neon Pulse World Tour')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /cancelled \(1\)/i }));

    expect(screen.getByText('Championship Exhibition')).toBeInTheDocument();
    expect(screen.queryByText('Neon Pulse World Tour')).not.toBeInTheDocument();
  });

  it('opens confirmation dialog and calls bookingsService.cancel on confirm', async () => {
    vi.mocked(bookingsService.listMine).mockResolvedValue({
      bookings: [MOCK_BOOKINGS[0]],
    });
    vi.mocked(bookingsService.cancel).mockResolvedValueOnce({
      booking: {
        ...MOCK_BOOKINGS[0],
        status: 'CANCELLED',
        event: { ...MOCK_BOOKINGS[0].event, seatsAvailable: 120 },
      },
    });

    renderMyBookingsPage();

    const cancelBtn = await screen.findByRole('button', { name: /^cancel$/i });
    fireEvent.click(cancelBtn);

    expect(await screen.findByText(/cancel this booking\?/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /confirm cancellation/i }));

    await waitFor(() => {
      expect(bookingsService.cancel).toHaveBeenCalledWith('bk-cancellable');
    });
  });
});
