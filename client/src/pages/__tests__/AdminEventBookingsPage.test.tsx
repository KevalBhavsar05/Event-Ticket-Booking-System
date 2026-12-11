import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AdminEventBookingsPage } from '@/pages/AdminEventBookingsPage';
import { bookingsService } from '@/services/api.services';
import { AdminEventBookingsResponse } from '@/types/api';

vi.mock('@/services/api.services', () => ({
  bookingsService: {
    listByEvent: vi.fn(),
  },
}));

const MOCK_RESPONSE: AdminEventBookingsResponse = {
  event: {
    id: 'evt-1',
    eventCode: 'CONC-2027-01',
    name: 'Neon Pulse World Tour',
    venue: 'Madison Square Arena',
    venueLink: 'https://maps.google.com/?q=Madison+Square+Arena',
    category: 'concert',
    eventDate: '2027-07-20T18:30:00.000Z',
    ticketPrice: 500,
    seatsAvailable: 118,
    createdAt: '2026-12-10T10:00:00.000Z',
    updatedAt: '2026-12-10T10:00:00.000Z',
  },
  summary: {
    isDeleted: false,
    isCompleted: false,
    totalBookings: 2,
    confirmedBookings: 1,
    cancelledBookings: 1,
    ticketsBooked: 2,
    revenue: 1000,
  },
  bookings: [
    {
      id: 'bk-1',
      bookingCode: 'BKG-K9M4P2Q7',
      userId: 'u-1',
      eventId: 'evt-1',
      tickets: 2,
      totalPrice: 1000,
      bookedAt: '2026-12-11T12:00:00.000Z',
      status: 'CONFIRMED',
      createdAt: '2026-12-11T12:00:00.000Z',
      updatedAt: '2026-12-11T12:00:00.000Z',
      user: {
        id: 'u-1',
        name: 'Alice Buyer',
        email: 'alice@example.com',
      },
    },
    {
      id: 'bk-2',
      bookingCode: 'BKG-R3T5V7W9',
      userId: 'u-2',
      eventId: 'evt-1',
      tickets: 3,
      totalPrice: 1500,
      bookedAt: '2026-12-11T11:00:00.000Z',
      status: 'CANCELLED',
      createdAt: '2026-12-11T11:00:00.000Z',
      updatedAt: '2026-12-11T11:30:00.000Z',
      user: {
        id: 'u-2',
        name: 'Bob Buyer',
        email: 'bob@example.com',
      },
    },
  ],
};

function renderPage(path = '/admin/events/evt-1/bookings') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/admin/events/:id/bookings" element={<AdminEventBookingsPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('AdminEventBookingsPage (Event Booking Details)', () => {
  it('renders event metadata, booking summary KPIs, and individual bookings table', async () => {
    vi.mocked(bookingsService.listByEvent).mockResolvedValueOnce(MOCK_RESPONSE);

    renderPage();

    expect(await screen.findByText('Neon Pulse World Tour')).toBeInTheDocument();
    expect(screen.getByTestId('event-metric-total-bookings')).toHaveTextContent('2');
    expect(screen.getByTestId('event-metric-confirmed-bookings')).toHaveTextContent('1');
    expect(screen.getByTestId('event-metric-cancelled-bookings')).toHaveTextContent('1');
    expect(screen.getByTestId('event-metric-revenue')).toHaveTextContent('₹1,000.00');

    expect(screen.getByText('BKG-K9M4P2Q7')).toBeInTheDocument();
    expect(screen.getByText('Alice Buyer')).toBeInTheDocument();
    expect(screen.getByText('alice@example.com')).toBeInTheDocument();
    expect(screen.getByText('BKG-R3T5V7W9')).toBeInTheDocument();
    expect(screen.getByText('Bob Buyer')).toBeInTheDocument();
    expect(screen.getByText('bob@example.com')).toBeInTheDocument();
  });

  it('filters individual bookings by status tab and search query', async () => {
    vi.mocked(bookingsService.listByEvent).mockResolvedValueOnce(MOCK_RESPONSE);

    renderPage();
    expect(await screen.findByText('BKG-K9M4P2Q7')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /cancelled \(1\)/i }));
    expect(screen.getByText('Bob Buyer')).toBeInTheDocument();
    expect(screen.queryByText('Alice Buyer')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /all \(2\)/i }));
    fireEvent.change(screen.getByLabelText(/search event bookings/i), {
      target: { value: 'K9M4' },
    });
    expect(screen.getByText('Alice Buyer')).toBeInTheDocument();
    expect(screen.queryByText('Bob Buyer')).not.toBeInTheDocument();
  });

  it('displays Cancelled badge and refund preservation banner when event is marked deleted', async () => {
    vi.mocked(bookingsService.listByEvent).mockResolvedValueOnce({
      ...MOCK_RESPONSE,
      event: { ...MOCK_RESPONSE.event, isDeleted: true, deletedAt: '2026-12-11T15:00:00.000Z' },
      summary: { ...MOCK_RESPONSE.summary, isDeleted: true },
    });

    renderPage();

    expect(
      await screen.findByText(/this event has been marked as cancelled/i)
    ).toBeInTheDocument();
    expect(screen.getByText('Alice Buyer')).toBeInTheDocument();
  });
});
