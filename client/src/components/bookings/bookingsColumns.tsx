import { ColumnDef } from '@tanstack/react-table';
import { CalendarClock, ExternalLink, MapPin, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatCurrency, formatEventDate } from '@/lib/format';
import { BookingItem } from '@/types/api';

export function canCancelBooking(booking: BookingItem, now = new Date()): boolean {
  return (
    !booking.event.isDeleted &&
    booking.status === 'CONFIRMED' &&
    new Date(booking.event.eventDate) > now
  );
}

export function createBookingColumns(
  onCancelRequest: (booking: BookingItem) => void
): ColumnDef<BookingItem>[] {
  return [
    {
      accessorKey: 'bookingCode',
      header: 'Booking Code',
      cell: ({ row }) => (
        <span className="inline-block border border-border bg-muted/50 px-2 py-0.5 font-mono text-[11px] font-semibold text-foreground">
          {row.original.bookingCode}
        </span>
      ),
    },
    {
      id: 'eventName',
      accessorFn: (row) => row.event.name,
      header: 'Event',
      cell: ({ row }) => {
        const { event } = row.original;
        return (
          <div className="min-w-[200px] space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-foreground">{event.name}</span>
              <span className="font-mono text-[10px] text-muted-foreground">
                {event.eventCode}
              </span>
              {event.isDeleted && (
                <Badge variant="destructive" className="h-4 px-1.5 text-[10px]">
                  Event Cancelled
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
              <Badge variant="outline" className="h-4 px-1.5 text-[10px] capitalize">
                {event.category}
              </Badge>
              {event.venueLink ? (
                <a
                  href={event.venueLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 underline-offset-2 hover:text-primary hover:underline"
                  title="Open venue location link"
                >
                  <MapPin className="h-3 w-3" />
                  <span>{event.venue}</span>
                  <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                </a>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {event.venue}
                </span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      id: 'eventDate',
      accessorFn: (row) => new Date(row.event.eventDate).getTime(),
      header: 'Event Date',
      cell: ({ row }) => (
        <div className="inline-flex items-center gap-1.5 text-xs text-foreground/90">
          <CalendarClock className="h-3.5 w-3.5 text-muted-foreground" />
          <span>{formatEventDate(row.original.event.eventDate)}</span>
        </div>
      ),
    },
    {
      accessorKey: 'tickets',
      header: 'Tickets',
      cell: ({ row }) => (
        <span className="font-semibold text-foreground">{row.original.tickets}</span>
      ),
    },
    {
      accessorKey: 'totalPrice',
      header: 'Total Price',
      cell: ({ row }) => (
        <span className="font-display font-bold text-foreground">
          {formatCurrency(row.original.totalPrice)}
        </span>
      ),
    },
    {
      id: 'bookedAt',
      accessorFn: (row) => new Date(row.bookedAt).getTime(),
      header: 'Booked On',
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {formatEventDate(row.original.bookedAt)}
        </span>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => {
        const booking = row.original;
        if (booking.event.isDeleted) {
          return (
            <div className="space-y-0.5">
              <Badge variant="destructive">Event Cancelled</Badge>
              {booking.status === 'CONFIRMED' && (
                <p className="text-[10px] text-muted-foreground">Refund eligible</p>
              )}
            </div>
          );
        }
        const isConfirmed = booking.status === 'CONFIRMED';
        return (
          <Badge variant={isConfirmed ? 'default' : 'destructive'}>
            {isConfirmed ? 'Confirmed' : 'Cancelled'}
          </Badge>
        );
      },
    },
    {
      id: 'actions',
      enableSorting: false,
      header: 'Action',
      cell: ({ row }) => {
        const booking = row.original;
        if (canCancelBooking(booking)) {
          return (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => onCancelRequest(booking)}
            >
              <XCircle className="h-3.5 w-3.5" />
              Cancel
            </Button>
          );
        }

        return (
          <span className="text-[11px] text-muted-foreground">
            {booking.event.isDeleted
              ? booking.status === 'CONFIRMED'
                ? 'Refund pending'
                : 'Event cancelled'
              : booking.status === 'CANCELLED'
                ? 'Cancelled'
                : 'Event started'}
          </span>
        );
      },
    },
  ];
}
