import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  IndianRupee,
  MapPin,
  RefreshCw,
  Search,
  Ticket,
  Users,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { createAdminEventBookingDetailColumns } from '@/components/admin/adminEventBookingsColumns';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { DataTable } from '@/components/ui/data-table';
import { Input } from '@/components/ui/input';
import { formatCurrency, formatEventDate } from '@/lib/format';
import { bookingsService } from '@/services/api.services';
import { BookingStatus } from '@/types/api';

type StatusFilter = 'ALL' | BookingStatus;

export function AdminEventBookingsPage() {
  const { id } = useParams<{ id: string }>();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const eventBookingsQuery = useQuery({
    queryKey: ['admin', 'event-bookings', id],
    queryFn: () => bookingsService.listByEvent(id ?? ''),
    enabled: Boolean(id),
  });

  const columns = useMemo(() => createAdminEventBookingDetailColumns(), []);

  const bookings = eventBookingsQuery.data?.bookings ?? [];
  const filteredBookings = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return bookings.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) {
        return false;
      }
      if (!query) return true;
      return (
        item.bookingCode.toLowerCase().includes(query) ||
        item.user.name.toLowerCase().includes(query) ||
        item.user.email.toLowerCase().includes(query)
      );
    });
  }, [bookings, statusFilter, searchTerm]);

  if (eventBookingsQuery.isLoading) {
    return (
      <div
        className="container space-y-6 py-8"
        aria-label="Loading event booking details"
      >
        <div className="h-44 w-full animate-pulse border border-border bg-muted" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-24 animate-pulse border border-border bg-muted" />
          ))}
        </div>
        <div className="h-64 w-full animate-pulse border border-border bg-muted" />
      </div>
    );
  }

  if (eventBookingsQuery.isError || !eventBookingsQuery.data) {
    return (
      <div className="container py-8">
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-3 border border-destructive/30 bg-destructive/5 px-6 py-14 text-center"
        >
          <AlertCircle className="h-8 w-8 text-destructive" />
          <div className="space-y-1">
            <p className="font-display text-base font-semibold text-foreground">
              Unable to load event booking details
            </p>
            <p className="text-xs text-muted-foreground">
              {eventBookingsQuery.error instanceof Error
                ? eventBookingsQuery.error.message
                : 'The event could not be found.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/admin">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Admin Console
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void eventBookingsQuery.refetch()}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const { event, summary } = eventBookingsQuery.data;

  return (
    <div className="container space-y-6 py-8">
      {/* Event Hero Banner */}
      <section className="relative overflow-hidden border border-border bg-foreground p-6 text-background sm:p-8">
        <div className="relative z-10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button asChild variant="secondary" size="sm">
              <Link to="/admin">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Admin Console
              </Link>
            </Button>

            <div className="flex flex-wrap items-center gap-2">
              <span className="border border-background/20 bg-background/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-background">
                {event.eventCode}
              </span>
              <Badge variant="outline" className="border-background/25 capitalize text-background">
                {event.category}
              </Badge>
              <Badge
                variant={
                  summary.isDeleted
                    ? 'destructive'
                    : summary.isCompleted
                      ? 'secondary'
                      : 'default'
                }
              >
                {summary.isDeleted
                  ? 'Cancelled'
                  : summary.isCompleted
                    ? 'Completed'
                    : 'Upcoming'}
              </Badge>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="space-y-2">
              <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                {event.name}
              </h1>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-background/75">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-primary" />
                  {event.venueLink ? (
                    <a
                      href={event.venueLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 underline-offset-2 hover:text-primary hover:underline"
                    >
                      <span>{event.venue}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <span>{event.venue}</span>
                  )}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CalendarClock className="h-3.5 w-3.5 text-primary" />
                  <span>{formatEventDate(event.eventDate)}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-primary" />
                  <span>{event.seatsAvailable} seats remaining</span>
                </span>
              </div>
            </div>

            <div className="border border-background/15 bg-background/5 px-4 py-2.5 text-left md:text-right">
              <p className="text-[10px] tracking-wider text-background/60 uppercase">
                Ticket Price
              </p>
              <p className="font-display text-xl font-bold text-primary">
                {formatCurrency(event.ticketPrice)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Cancelled Event Refund Notice */}
      {summary.isDeleted && (
        <div
          role="status"
          className="flex items-start gap-2.5 border border-destructive/40 bg-destructive/10 p-3.5 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">This event has been marked as Cancelled.</p>
            <p className="mt-0.5 text-destructive/90">
              New bookings are disabled. All customer reservations below have been preserved
              for future refund processing.
            </p>
          </div>
        </div>
      )}

      {/* Per-Event Booking Summary Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="border border-border py-4">
          <CardContent className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                Total Bookings
              </p>
              <p
                data-testid="event-metric-total-bookings"
                className="font-display text-2xl font-bold text-foreground"
              >
                {summary.totalBookings}
              </p>
              <p className="text-[11px] text-muted-foreground">All reservation records</p>
            </div>
            <Ticket className="h-5 w-5 text-primary" />
          </CardContent>
        </Card>

        <Card className="border border-border py-4">
          <CardContent className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                Confirmed Bookings
              </p>
              <p
                data-testid="event-metric-confirmed-bookings"
                className="font-display text-2xl font-bold text-foreground"
              >
                {summary.confirmedBookings}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {summary.ticketsBooked} ticket(s) reserved
              </p>
            </div>
            <CheckCircle2 className="h-5 w-5 text-primary" />
          </CardContent>
        </Card>

        <Card className="border border-border py-4">
          <CardContent className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                Cancelled Bookings
              </p>
              <p
                data-testid="event-metric-cancelled-bookings"
                className="font-display text-2xl font-bold text-destructive"
              >
                {summary.cancelledBookings}
              </p>
              <p className="text-[11px] text-muted-foreground">Seats returned to pool</p>
            </div>
            <XCircle className="h-5 w-5 text-destructive" />
          </CardContent>
        </Card>

        <Card className="border border-border py-4">
          <CardContent className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                Confirmed Revenue
              </p>
              <p
                data-testid="event-metric-revenue"
                className="font-display text-2xl font-bold text-foreground"
              >
                {formatCurrency(summary.revenue)}
              </p>
              <p className="text-[11px] text-muted-foreground">From active bookings</p>
            </div>
            <IndianRupee className="h-5 w-5 text-primary" />
          </CardContent>
        </Card>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter event bookings by status"
        >
          {(
            [
              { value: 'ALL', label: `All (${summary.totalBookings})` },
              { value: 'CONFIRMED', label: `Confirmed (${summary.confirmedBookings})` },
              { value: 'CANCELLED', label: `Cancelled (${summary.cancelledBookings})` },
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

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Search event bookings"
              placeholder="Search booking code, customer, or email..."
              className="h-9 pl-9 text-xs"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void eventBookingsQuery.refetch()}
            disabled={eventBookingsQuery.isFetching}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${eventBookingsQuery.isFetching ? 'animate-spin' : ''}`}
            />
            Refresh
          </Button>
        </div>
      </div>

      {/* Individual Bookings Table */}
      <DataTable
        columns={columns}
        data={filteredBookings}
        emptyMessage={
          searchTerm || statusFilter !== 'ALL'
            ? 'No bookings match your current filter.'
            : 'No bookings have been made for this event yet.'
        }
      />
    </div>
  );
}
