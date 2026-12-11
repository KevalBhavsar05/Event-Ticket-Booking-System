import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  AlertTriangle,
  CalendarClock,
  ExternalLink,
  Loader2,
  MapPin,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ApiClientError } from '@/lib/api';
import { formatCurrency, formatEventDate } from '@/lib/format';
import { bookingsService } from '@/services/api.services';
import { BookingItem } from '@/types/api';

interface CancelBookingDialogProps {
  booking: BookingItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CancelBookingDialog({
  booking,
  open,
  onOpenChange,
}: CancelBookingDialogProps) {
  const queryClient = useQueryClient();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setErrorMsg(null);
    }
  }, [open, booking?.id]);

  const cancelMutation = useMutation({
    mutationFn: (bookingId: string) => bookingsService.cancel(bookingId),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: ['bookings', 'me'] });
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      void queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success(
        `Cancelled ${data.booking.tickets} ticket(s) for ${data.booking.event.name} (${data.booking.bookingCode}). Seats have been returned.`
      );
      onOpenChange(false);
    },
    onError: (error) => {
      if (error instanceof ApiClientError) {
        setErrorMsg(error.message);
      } else {
        setErrorMsg('Unable to cancel booking right now. Please try again.');
      }
    },
  });

  if (!booking) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="border-b border-border pb-3">
          <div className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-4 w-4" />
            <span className="text-[11px] font-semibold tracking-wider uppercase">
              Confirm Cancellation
            </span>
          </div>
          <DialogTitle className="pt-1 font-display text-lg font-bold">
            Cancel this booking?
          </DialogTitle>
          <DialogDescription>
            This action marks your reservation as cancelled and returns your{' '}
            <strong className="text-foreground">{booking.tickets}</strong> ticket(s) to the
            event&apos;s available seats. A cancelled booking cannot be undone.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 border border-border bg-muted/40 p-3 text-xs">
          <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-2">
            <span className="text-[11px] text-muted-foreground">Booking Code</span>
            <span className="font-mono text-xs font-semibold text-foreground">
              {booking.bookingCode}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-foreground">{booking.event.name}</span>
            <span className="font-mono text-[11px] text-muted-foreground">
              {booking.event.eventCode}
            </span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            {booking.event.venueLink ? (
              <a
                href={booking.event.venueLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline-offset-2 hover:text-primary hover:underline"
              >
                <span>{booking.event.venue}</span>
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
            ) : (
              <span>{booking.event.venue}</span>
            )}
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <CalendarClock className="h-3.5 w-3.5" />
            <span>{formatEventDate(booking.event.eventDate)}</span>
          </div>
          <div className="flex items-center justify-between border-t border-border/70 pt-2">
            <span className="text-muted-foreground">
              {booking.tickets} ticket(s) reserved
            </span>
            <span className="font-display font-bold text-foreground">
              {formatCurrency(booking.totalPrice)}
            </span>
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

        <DialogFooter className="pt-1">
          <Button
            type="button"
            variant="outline"
            disabled={cancelMutation.isPending}
            onClick={() => onOpenChange(false)}
          >
            Keep Booking
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={cancelMutation.isPending}
            onClick={() => cancelMutation.mutate(booking.id)}
          >
            {cancelMutation.isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Cancelling...
              </>
            ) : (
              'Confirm Cancellation'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
