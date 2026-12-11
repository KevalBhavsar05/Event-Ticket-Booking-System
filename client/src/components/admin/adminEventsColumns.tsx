import { ColumnDef } from '@tanstack/react-table';
import { ExternalLink, Pencil, Plus, Ticket, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatCurrency, formatEventDate } from '@/lib/format';
import { EventItem } from '@/types/api';

interface AdminEventActionHandlers {
  onEdit: (event: EventItem) => void;
  onAddSeats: (event: EventItem) => void;
  onDelete: (event: EventItem) => void;
}

export function createAdminEventColumns(
  handlers: AdminEventActionHandlers
): ColumnDef<EventItem>[] {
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
      header: 'Event & Venue',
      cell: ({ row }) => (
        <div className="min-w-[190px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="font-semibold text-foreground">{row.original.name}</p>
            {row.original.isDeleted && (
              <Badge variant="destructive" className="h-4 px-1.5 text-[10px]">
                Cancelled
              </Badge>
            )}
          </div>
          {row.original.venueLink ? (
            <a
              href={row.original.venueLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[11px] text-muted-foreground underline-offset-2 hover:text-primary hover:underline"
              title="Open venue location link"
            >
              <span>{row.original.venue}</span>
              <ExternalLink className="h-3 w-3 shrink-0" />
            </a>
          ) : (
            <p className="text-[11px] text-muted-foreground">{row.original.venue}</p>
          )}
        </div>
      ),
    },
    {
      accessorKey: 'category',
      header: 'Category',
      cell: ({ row }) => (
        <Badge variant="outline" className="capitalize">
          {row.original.category}
        </Badge>
      ),
    },
    {
      id: 'eventDate',
      accessorFn: (row) => new Date(row.eventDate).getTime(),
      header: 'Event Date',
      cell: ({ row }) => (
        <span className="text-xs text-foreground/90">
          {formatEventDate(row.original.eventDate)}
        </span>
      ),
    },
    {
      accessorKey: 'ticketPrice',
      header: 'Price',
      cell: ({ row }) => (
        <span className="font-display font-bold text-foreground">
          {formatCurrency(row.original.ticketPrice)}
        </span>
      ),
    },
    // {
    //   accessorKey: 
    // },
    {
      accessorKey: 'seatsAvailable',
      header: 'Seats',
      cell: ({ row }) => {
        if (row.original.isDeleted) {
          return <Badge variant="destructive">Cancelled</Badge>;
        }
        const seats = row.original.seatsAvailable;
        return seats <= 0 ? (
          <Badge variant="destructive">Sold Out (0)</Badge>
        ) : (
          <span className="font-semibold text-foreground">{seats}</span>
        );
      },
    },
    {
      id: 'actions',
      enableSorting: false,
      header: 'Actions',
      cell: ({ row }) => {
        const event = row.original;
        const isCancelled = Boolean(event.isDeleted);
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            <Button asChild variant="outline" size="xs">
              <Link
                to={`/admin/events/${event.id}/bookings`}
                aria-label={`View bookings for ${event.name}`}
              >
                <Ticket className="h-3 w-3" />
                Bookings
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="xs"
              disabled={isCancelled}
              aria-label={`Add seats to ${event.name}`}
              onClick={() => handlers.onAddSeats(event)}
            >
              <Plus className="h-3 w-3" />
              Seats
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="xs"
              disabled={isCancelled}
              aria-label={`Edit ${event.name}`}
              onClick={() => handlers.onEdit(event)}
            >
              <Pencil className="h-3 w-3" />
              Edit
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="xs"
              disabled={isCancelled}
              aria-label={`Delete ${event.name}`}
              onClick={() => handlers.onDelete(event)}
            >
              <Trash2 className="h-3 w-3" />
              {isCancelled ? 'Cancelled' : 'Cancel'}
            </Button>
          </div>
        );
      },
    },
  ];
}
