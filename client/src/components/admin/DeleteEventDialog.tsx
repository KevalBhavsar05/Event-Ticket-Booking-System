import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, AlertTriangle, Loader2, Trash2 } from 'lucide-react';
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
import { formatEventDate } from '@/lib/format';
import { eventsService } from '@/services/api.services';
import { EventItem } from '@/types/api';

interface DeleteEventDialogProps {
  event: EventItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DeleteEventDialog({
  event,
  open,
  onOpenChange,
}: DeleteEventDialogProps) {
  const queryClient = useQueryClient();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setErrorMsg(null);
    }
  }, [open, event?.id]);

  const deleteMutation = useMutation({
    mutationFn: (id: string) => eventsService.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      void queryClient.invalidateQueries({ queryKey: ['bookings', 'me'] });
      void queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success(
        `Cancelled "${event?.name ?? 'event'}". Existing bookings were preserved for refund tracking.`
      );
      onOpenChange(false);
    },
    onError: (error) => {
      if (error instanceof ApiClientError) {
        setErrorMsg(error.message);
      } else {
        setErrorMsg('Unable to cancel event. Please try again.');
      }
    },
  });

  if (!event) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="border-b border-border pb-3">
          <div className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-4 w-4" />
            <span className="text-[11px] font-semibold tracking-wider uppercase">
              Cancel Event
            </span>
          </div>
          <DialogTitle className="pt-1 font-display text-lg font-bold">
            Cancel this event?
          </DialogTitle>
          <DialogDescription>
            This marks <strong className="text-foreground">{event.name}</strong> (
            {event.eventCode}) as <strong className="text-foreground">Cancelled</strong> and
            disables ticket booking. All existing customer bookings will be preserved for
            future refund processing.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-1 border border-border bg-muted/40 p-3 text-xs">
          <p className="font-semibold text-foreground">{event.venue}</p>
          <p className="text-muted-foreground">{formatEventDate(event.eventDate)}</p>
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

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={deleteMutation.isPending}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={deleteMutation.isPending}
            onClick={() => deleteMutation.mutate(event.id)}
          >
            {deleteMutation.isPending ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Cancelling...
              </>
            ) : (
              <>
                <Trash2 className="h-3.5 w-3.5" />
                Confirm Cancel Event
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
