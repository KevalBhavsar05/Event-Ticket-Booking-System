import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  CalendarClock,
  ExternalLink,
  MapPin,
  Minus,
  Plus,
  Ticket,
} from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmActionDialog } from '@/components/ui/confirm-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiClientError } from '@/lib/api';
import { formatCurrency, formatEventDate } from '@/lib/format';
import { bookingsService } from '@/services/api.services';
import { EventItem } from '@/types/api';

interface BookTicketsDialogProps {
  event: EventItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function BookTicketsDialog({
  event,
  open,
  onOpenChange,
}: BookTicketsDialogProps) {
  const queryClient = useQueryClient();
  const [tickets, setTickets] = useState(1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (open) {
      setTickets(1);
      setErrorMsg(null);
      setConfirmOpen(false);
    }
  }, [open, event?.id]);

  const bookMutation = useMutation({
    mutationFn: ({ eventId, count }: { eventId: string; count: number }) =>
      bookingsService.book(eventId, count),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      void queryClient.invalidateQueries({ queryKey: ['bookings', 'me'] });
      void queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success(
        `Booked ${data.booking.tickets} ticket(s) for ${data.booking.event.name} (${formatCurrency(data.booking.totalPrice)}) — Ref: ${data.booking.bookingCode}`
      );
      setConfirmOpen(false);
      onOpenChange(false);
    },
    onError: (error) => {
      setConfirmOpen(false);
      if (error instanceof ApiClientError) {
        setErrorMsg(error.message);
      } else {
        setErrorMsg('Failed to complete booking. Please try again.');
      }
    },
  });

  if (!event) return null;

  const maxSeats = Math.max(1, event.seatsAvailable);
  const totalPrice = Math.round(event.ticketPrice * tickets * 100) / 100;

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!Number.isInteger(tickets) || tickets < 1) {
      setErrorMsg('Please select at least 1 ticket.');
      return;
    }

    if (tickets > event.seatsAvailable) {
      setErrorMsg(`Only ${event.seatsAvailable} seat(s) available for this event.`);
      return;
    }

    setConfirmOpen(true);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <Badge variant="default" className="capitalize">
                {event.category}
              </Badge>
              <span className="font-mono text-[11px] text-muted-foreground">
                {event.eventCode}
              </span>
            </div>
            <DialogTitle className="pt-1 font-display text-lg font-bold">
              {event.name}
            </DialogTitle>
            <DialogDescription>
              Choose how many tickets you want to reserve. Price is locked upon confirmation.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5 border border-border bg-muted/40 p-3 text-xs">
              <div className="flex items-center gap-2 text-foreground">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                {event.venueLink ? (
                  <a
                    href={event.venueLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 underline-offset-2 hover:text-primary hover:underline"
                  >
                    <span>{event.venue}</span>
                    <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground" />
                  </a>
                ) : (
                  <span>{event.venue}</span>
                )}
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <CalendarClock className="h-3.5 w-3.5" />
                <span>{formatEventDate(event.eventDate)}</span>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2 border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="ticket-count">Number of Tickets</Label>
                <span className="text-[11px] text-muted-foreground">
                  {event.seatsAvailable} available
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Decrease ticket count"
                  disabled={tickets <= 1 || bookMutation.isPending}
                  onClick={() => setTickets((prev) => Math.max(1, prev - 1))}
                >
                  <Minus className="h-3.5 w-3.5" />
                </Button>
                <Input
                  id="ticket-count"
                  type="number"
                  min={1}
                  max={maxSeats}
                  step={1}
                  className="h-8 text-center text-sm font-semibold md:text-sm"
                  value={tickets}
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value, 10);
                    setTickets(Number.isNaN(parsed) ? 1 : Math.min(maxSeats, Math.max(1, parsed)));
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Increase ticket count"
                  disabled={tickets >= maxSeats || bookMutation.isPending}
                  onClick={() => setTickets((prev) => Math.min(maxSeats, prev + 1))}
                >
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-border pt-3">
              <div className="text-xs text-muted-foreground">
                {tickets} × {formatCurrency(event.ticketPrice)}
              </div>
              <div className="text-right">
                <p className="text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
                  Total Price
                </p>
                <p
                  data-testid="booking-total-price"
                  className="font-display text-xl font-bold text-foreground"
                >
                  {formatCurrency(totalPrice)}
                </p>
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={bookMutation.isPending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={bookMutation.isPending}>
                <Ticket className="h-3.5 w-3.5" />
                Review &amp; Book
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmActionDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        eyebrow="Confirm Reservation"
        title="Confirm ticket booking?"
        description="Please review your reservation details before locking in your seats. A unique booking code will be generated automatically."
        summary={
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-foreground">{event.name}</span>
              <span className="font-mono text-[11px] text-muted-foreground">
                {event.eventCode}
              </span>
            </div>
            <p className="text-muted-foreground">{formatEventDate(event.eventDate)}</p>
            <div className="flex items-center justify-between border-t border-border/70 pt-2">
              <span className="text-muted-foreground">
                {tickets} ticket(s) × {formatCurrency(event.ticketPrice)}
              </span>
              <span className="font-display text-sm font-bold text-foreground">
                {formatCurrency(totalPrice)}
              </span>
            </div>
          </>
        }
        cancelLabel="Back to Selection"
        confirmLabel="Confirm Booking"
        isPending={bookMutation.isPending}
        onConfirm={() => bookMutation.mutate({ eventId: event.id, count: tickets })}
      />
    </>
  );
}
