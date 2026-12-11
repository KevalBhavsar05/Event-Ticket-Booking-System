import { CalendarClock, ExternalLink, MapPin, Ticket, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { formatCurrency, formatEventDate } from '@/lib/format';
import { EventItem } from '@/types/api';

interface EventCardProps {
  event: EventItem;
  onBookClick: (event: EventItem) => void;
}

export function isEventBookable(event: EventItem, now = new Date()): {
  canBook: boolean;
  reason: 'cancelled' | 'sold_out' | 'started' | null;
} {
  if (event.isDeleted) {
    return { canBook: false, reason: 'cancelled' };
  }
  if (new Date(event.eventDate) <= now) {
    return { canBook: false, reason: 'started' };
  }
  if (event.seatsAvailable <= 0) {
    return { canBook: false, reason: 'sold_out' };
  }
  return { canBook: true, reason: null };
}

export function EventCard({ event, onBookClick }: EventCardProps) {
  const { canBook, reason } = isEventBookable(event);
  const isLowSeats = canBook && event.seatsAvailable <= 15;

  return (
    <Card className="flex h-full flex-col justify-between border border-border transition-all hover:ring-foreground/25">
      <div className={`space-y-4 ${event.isDeleted ? 'opacity-80' : ''}`}>
        <CardHeader className="border-b border-border/70 pb-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Badge variant="default" className="capitalize">
                {event.category}
              </Badge>
              {event.isDeleted && <Badge variant="destructive">Cancelled</Badge>}
            </div>
            <span className="font-mono text-[11px] font-medium text-muted-foreground">
              {event.eventCode}
            </span>
          </div>
          <CardTitle className="pt-1.5 font-display text-lg font-bold leading-snug text-foreground">
            {event.name}
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-3">
          <div className="flex items-start gap-2 text-xs text-muted-foreground">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-foreground/70" />
            {event.venueLink ? (
              <a
                href={event.venueLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-foreground/90 underline-offset-2 hover:text-primary hover:underline"
                title="Open venue location link"
              >
                <span>{event.venue}</span>
                <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground" />
              </a>
            ) : (
              <span className="text-foreground/90">{event.venue}</span>
            )}
          </div>

          <div className="flex items-start gap-2 text-xs text-muted-foreground">
            <CalendarClock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-foreground/70" />
            <span>{formatEventDate(event.eventDate)}</span>
          </div>

          <div className="flex items-center justify-between border-t border-border/60 pt-3">
            <div>
              <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                Ticket Price
              </p>
              <p className="font-display text-xl font-bold text-foreground">
                {formatCurrency(event.ticketPrice)}
              </p>
            </div>

            <div className="text-right">
              <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                Availability
              </p>
              <div className="mt-0.5 flex items-center justify-end gap-1.5">
                {reason === 'cancelled' ? (
                  <Badge variant="destructive">Cancelled</Badge>
                ) : reason === 'sold_out' ? (
                  <Badge variant="destructive">Sold Out</Badge>
                ) : reason === 'started' ? (
                  <Badge variant="secondary">Event Started</Badge>
                ) : (
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${
                      isLowSeats ? 'text-destructive' : 'text-foreground'
                    }`}
                  >
                    <Users className="h-3.5 w-3.5" />
                    {event.seatsAvailable} seats left
                  </span>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </div>

      <CardFooter className="bg-muted/35 pt-3">
        <Button
          type="button"
          className="h-9 w-full text-xs font-semibold"
          disabled={!canBook}
          onClick={() => onBookClick(event)}
        >
          <Ticket className="h-3.5 w-3.5" />
          {reason === 'cancelled'
            ? 'Event Cancelled'
            : reason === 'sold_out'
              ? 'Sold Out'
              : reason === 'started'
                ? 'Event Started'
                : 'Book Tickets'}
        </Button>
      </CardFooter>
    </Card>
  );
}
