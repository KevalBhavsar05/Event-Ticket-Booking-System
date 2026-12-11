import { ColumnDef } from '@tanstack/react-table';
import { ArrowRight, ExternalLink, Ticket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatCurrency, formatEventDate } from '@/lib/format';
import { EventWiseBookingMetric } from '@/types/api';

export function createEventWiseBookingColumns(): ColumnDef<EventWiseBookingMetric>[] {
  return [
    {
      accessorKey: 'eventCode',
      header: 'Code',
      cell: ({ row }) => (
        <span className="font-mono text-xs font-semibold text-foreground">
          {row.original.eventCode}
        </span>
      ),
    },
    {
      accessorKey: 'name',
      header: 'Event',
      cell: ({ row }) => {
        const item = row.original;
        return (
          <div className="min-w-[200px] space-y-0.5">
            <p className="font-semibold text-foreground">{item.name}</p>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
              <Badge variant="outline" className="h-4 px-1.5 text-[10px] capitalize">
                {item.category}
              </Badge>
              {item.venueLink ? (
                <a
                  href={item.venueLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 underline-offset-2 hover:text-primary hover:underline"
                >
                  <span>{item.venue}</span>
                  <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                </a>
              ) : (
                <span>{item.venue}</span>
              )}
            </div>
          </div>
        );
      },
    },
    {
      id: 'status',
      accessorFn: (row) =>
        row.isDeleted ? 'Cancelled' : row.isCompleted ? 'Completed' : 'Upcoming',
      header: 'Event Status',
      cell: ({ row }) => {
        const { isDeleted, isCompleted, eventDate } = row.original;
        return (
          <div className="space-y-0.5">
            <Badge
              variant={isDeleted ? 'destructive' : isCompleted ? 'secondary' : 'default'}
            >
              {isDeleted ? 'Cancelled' : isCompleted ? 'Completed' : 'Upcoming'}
            </Badge>
            <p className="text-[11px] text-muted-foreground">
              {formatEventDate(eventDate)}
            </p>
          </div>
        );
      },
    },
    {
      accessorKey: 'totalBookings',
      header: 'Total Bookings',
      cell: ({ row }) => (
        <span className="font-display text-sm font-bold text-foreground">
          {row.original.totalBookings}
        </span>
      ),
    },
    {
      accessorKey: 'confirmedBookings',
      header: 'Confirmed',
      cell: ({ row }) => (
        <div className="text-xs">
          <span className="font-semibold text-foreground">
            {row.original.confirmedBookings}
          </span>
          <span className="ml-1 text-[11px] text-muted-foreground">
            ({row.original.ticketsBooked} tix)
          </span>
        </div>
      ),
    },
    {
      accessorKey: 'cancelledBookings',
      header: 'Cancelled',
      cell: ({ row }) => (
        <span
          className={`text-xs font-semibold ${
            row.original.cancelledBookings > 0
              ? 'text-destructive'
              : 'text-muted-foreground'
          }`}
        >
          {row.original.cancelledBookings}
        </span>
      ),
    },
    {
      accessorKey: 'revenue',
      header: 'Revenue',
      cell: ({ row }) => (
        <span className="font-display font-bold text-foreground">
          {formatCurrency(row.original.revenue)}
        </span>
      ),
    },
    {
      id: 'details',
      enableSorting: false,
      header: 'Details',
      cell: ({ row }) => (
        <Button asChild variant="outline" size="xs">
          <Link
            to={`/admin/events/${row.original.eventId}/bookings`}
            aria-label={`View bookings for ${row.original.name}`}
          >
            <Ticket className="h-3 w-3" />
            View Bookings
            <ArrowRight className="h-3 w-3" />
          </Link>
        </Button>
      ),
    },
  ];
}
