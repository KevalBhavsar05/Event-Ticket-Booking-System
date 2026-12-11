import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Plus } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';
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
import { eventsService } from '@/services/api.services';
import { EventItem } from '@/types/api';
import { addSeatsFormSchema } from '@/validators/event.schema';

const QUICK_ADD_PRESETS = [10, 25, 50, 100];

interface AddSeatsDialogProps {
  event: EventItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddSeatsDialog({ event, open, onOpenChange }: AddSeatsDialogProps) {
  const queryClient = useQueryClient();
  const [seatsInput, setSeatsInput] = useState('25');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingSeats, setPendingSeats] = useState<number | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (open) {
      setSeatsInput('25');
      setErrorMsg(null);
      setPendingSeats(null);
      setConfirmOpen(false);
    }
  }, [open, event?.id]);

  const addSeatsMutation = useMutation({
    mutationFn: ({ id, seats }: { id: string; seats: number }) =>
      eventsService.addSeats(id, seats),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      void queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success(
        `Added seats to "${data.event.name}". Available seats: ${data.event.seatsAvailable}.`
      );
      setConfirmOpen(false);
      setPendingSeats(null);
      onOpenChange(false);
    },
    onError: (error) => {
      setConfirmOpen(false);
      if (error instanceof ApiClientError) {
        setErrorMsg(error.message);
      } else {
        setErrorMsg('Unable to add seats right now. Please try again.');
      }
    },
  });

  if (!event) return null;

  const numericSeats = Number.parseInt(seatsInput, 10);
  const projectedTotal =
    Number.isInteger(numericSeats) && numericSeats > 0
      ? event.seatsAvailable + numericSeats
      : event.seatsAvailable;

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);

    const parsed = addSeatsFormSchema.safeParse({ seats: seatsInput });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Invalid seat count');
      return;
    }

    setPendingSeats(parsed.data.seats);
    setConfirmOpen(true);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="border-b border-border pb-3">
            <DialogTitle className="font-display text-lg font-bold">
              Add Seats to Event
            </DialogTitle>
            <DialogDescription>
              Increase available capacity for{' '}
              <strong className="text-foreground">{event.name}</strong> ({event.eventCode}).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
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
              <Label htmlFor="add-seats-input">Seats to Add</Label>
              <Input
                id="add-seats-input"
                type="number"
                min="1"
                step="1"
                className="h-9 text-sm font-semibold md:text-sm"
                value={seatsInput}
                onChange={(e) => setSeatsInput(e.target.value)}
              />
              <div className="flex flex-wrap gap-1.5">
                {QUICK_ADD_PRESETS.map((preset) => (
                  <Button
                    key={preset}
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => setSeatsInput(String(preset))}
                  >
                    +{preset}
                  </Button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border border-border bg-muted/40 p-3">
              <div>
                <p className="text-[10px] tracking-wider text-muted-foreground uppercase">
                  Current Seats
                </p>
                <p className="font-display text-lg font-bold text-foreground">
                  {event.seatsAvailable}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] tracking-wider text-muted-foreground uppercase">
                  After Update
                </p>
                <p
                  data-testid="projected-seats-total"
                  className="font-display text-lg font-bold text-primary-foreground"
                >
                  {projectedTotal}
                </p>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={addSeatsMutation.isPending}
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={addSeatsMutation.isPending}>
                <Plus className="h-3.5 w-3.5" />
                Add Seats
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmActionDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        eyebrow="Confirm Inventory Update"
        title="Add seats to this event?"
        description="The additional seats will immediately become available for users to book."
        summary={
          pendingSeats !== null && (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-foreground">{event.name}</span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {event.eventCode}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-border/70 pt-2">
                <span className="text-muted-foreground">
                  Adding +{pendingSeats} seat(s)
                </span>
                <span className="font-display font-bold text-foreground">
                  {event.seatsAvailable} → {event.seatsAvailable + pendingSeats} seats
                </span>
              </div>
            </>
          )
        }
        cancelLabel="Back"
        confirmLabel="Confirm Seat Addition"
        isPending={addSeatsMutation.isPending}
        onConfirm={() => {
          if (pendingSeats !== null) {
            addSeatsMutation.mutate({ id: event.id, seats: pendingSeats });
          }
        }}
      />
    </>
  );
}
