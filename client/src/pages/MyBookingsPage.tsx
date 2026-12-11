import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  RefreshCw,
  Ticket,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { createBookingColumns } from '@/components/bookings/bookingsColumns';
import { CancelBookingDialog } from '@/components/bookings/CancelBookingDialog';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { formatCurrency } from '@/lib/format';
import { bookingsService } from '@/services/api.services';
import { BookingItem, BookingStatus } from '@/types/api';

type StatusFilter = 'ALL' | BookingStatus;

export function MyBookingsPage() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [bookingToCancel, setBookingToCancel] = useState<BookingItem | null>(null);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);

  const bookingsQuery = useQuery({
    queryKey: ['bookings', 'me'],
    queryFn: () => bookingsService.listMine(),
  });

  const allBookings = bookingsQuery.data?.bookings ?? [];

  const filteredBookings = useMemo(() => {
    if (statusFilter === 'ALL') return allBookings;
    return allBookings.filter((item) => item.status === statusFilter);
  }, [allBookings, statusFilter]);

  const confirmedBookings = useMemo(
    () => allBookings.filter((item) => item.status === 'CONFIRMED'),
    [allBookings]
  );

  const totalConfirmedTickets = confirmedBookings.reduce(
    (sum, item) => sum + item.tickets,
    0
  );
  const totalConfirmedSpend = confirmedBookings.reduce(
    (sum, item) => sum + item.totalPrice,
    0
  );

  const columns = useMemo(
    () =>
      createBookingColumns((booking) => {
        setBookingToCancel(booking);
        setCancelDialogOpen(true);
      }),
    []
  );

  return (
    <div className="container space-y-6 py-8">
      {/* Header Banner */}
      <section className="relative overflow-hidden border border-border bg-foreground p-6 text-background sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />

        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-1.5 border border-primary/40 bg-primary/15 px-2.5 py-1 text-[11px] font-medium tracking-wider text-primary uppercase">
              <Ticket className="h-3 w-3" />
              Reservation History
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              My Bookings
            </h1>
            <p className="max-w-xl text-sm text-background/70">
              Track all your confirmed and cancelled ticket reservations. Bookings can be
              cancelled anytime before the event starts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="border border-background/15 bg-background/5 px-4 py-2.5">
              <p className="text-[10px] tracking-wider text-background/60 uppercase">
                Active Tickets
              </p>
              <p className="font-display text-xl font-bold text-primary">
                {totalConfirmedTickets}
              </p>
            </div>
            <div className="border border-background/15 bg-background/5 px-4 py-2.5">
              <p className="text-[10px] tracking-wider text-background/60 uppercase">
                Confirmed Total
              </p>
              <p className="font-display text-xl font-bold text-background">
                {formatCurrency(totalConfirmedSpend)}
              </p>
            </div>
            <Button variant="secondary" size="sm" asChild className="h-9">
              <Link to="/">
                <ArrowLeft className="h-3.5 w-3.5" />
                Browse Events
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter bookings by status"
        >
          {(
            [
              { value: 'ALL', label: `All (${allBookings.length})` },
              { value: 'CONFIRMED', label: `Confirmed (${confirmedBookings.length})` },
              {
                value: 'CANCELLED',
                label: `Cancelled (${allBookings.length - confirmedBookings.length})`,
              },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setStatusFilter(tab.value)}
                className={`border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-foreground bg-foreground text-background'
                    : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void bookingsQuery.refetch()}
          disabled={bookingsQuery.isFetching}
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${bookingsQuery.isFetching ? 'animate-spin' : ''}`}
          />
          Refresh
        </Button>
      </div>

      {/* Table / States */}
      {bookingsQuery.isLoading ? (
        <div className="space-y-2 border border-border bg-card p-6" aria-label="Loading bookings">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-12 w-full animate-pulse bg-muted" />
          ))}
        </div>
      ) : bookingsQuery.isError ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-3 border border-destructive/30 bg-destructive/5 px-6 py-12 text-center"
        >
          <AlertCircle className="h-8 w-8 text-destructive" />
          <div className="space-y-1">
            <p className="font-display text-base font-semibold text-foreground">
              Unable to load your bookings
            </p>
            <p className="text-xs text-muted-foreground">
              {bookingsQuery.error instanceof Error
                ? bookingsQuery.error.message
                : 'Please try again.'}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void bookingsQuery.refetch()}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </Button>
        </div>
      ) : allBookings.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 border border-dashed border-border bg-card px-6 py-14 text-center">
          <CalendarDays className="h-9 w-9 text-muted-foreground" />
          <div className="space-y-1">
            <p className="font-display text-base font-semibold text-foreground">
              You haven&apos;t booked any events yet
            </p>
            <p className="text-xs text-muted-foreground">
              Browse upcoming concerts, conferences, sports, and theatre shows to reserve your
              first seats.
            </p>
          </div>
          <Button asChild size="sm">
            <Link to="/">Explore Upcoming Events</Link>
          </Button>
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={filteredBookings}
          emptyMessage={`No ${statusFilter.toLowerCase()} bookings found.`}
        />
      )}

      {/* Cancel Confirmation Modal */}
      <CancelBookingDialog
        booking={bookingToCancel}
        open={cancelDialogOpen}
        onOpenChange={(open) => {
          setCancelDialogOpen(open);
          if (!open) {
            setBookingToCancel(null);
          }
        }}
      />
    </div>
  );
}
