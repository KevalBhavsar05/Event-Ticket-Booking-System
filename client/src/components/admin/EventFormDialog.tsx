import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, ExternalLink, PlusCircle, Save, Sparkles } from 'lucide-react';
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
import { formatCurrency, formatEventDate } from '@/lib/format';
import { eventsService } from '@/services/api.services';
import { CreateEventPayload, EventItem, UpdateEventPayload } from '@/types/api';
import { extractFieldErrors } from '@/validators/auth.schema';
import {
  EVENT_CATEGORIES,
  EventFormRawValues,
  eventFormSchema,
  getMinFutureDateTimeLocal,
  toDateTimeLocalValue,
} from '@/validators/event.schema';

interface EventFormDialogProps {
  mode: 'create' | 'edit';
  event: EventItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const EMPTY_FORM: EventFormRawValues = {
  name: '',
  venue: '',
  venueLink: '',
  category: 'concert',
  eventDate: '',
  ticketPrice: '',
  seatsAvailable: '',
};

export function EventFormDialog({
  mode,
  event,
  open,
  onOpenChange,
}: EventFormDialogProps) {
  const queryClient = useQueryClient();
  const [values, setValues] = useState<EventFormRawValues>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof EventFormRawValues, string>>
  >({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingPayload, setPendingPayload] = useState<CreateEventPayload | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [minDateTime, setMinDateTime] = useState(() => getMinFutureDateTimeLocal());

  useEffect(() => {
    if (!open) return;
    setFieldErrors({});
    setFormError(null);
    setPendingPayload(null);
    setConfirmOpen(false);
    setMinDateTime(getMinFutureDateTimeLocal());

    if (mode === 'edit' && event) {
      setValues({
        name: event.name,
        venue: event.venue,
        venueLink: event.venueLink ?? '',
        category: event.category,
        eventDate: toDateTimeLocalValue(event.eventDate),
        ticketPrice: String(event.ticketPrice),
        seatsAvailable: String(event.seatsAvailable),
      });
    } else {
      setValues(EMPTY_FORM);
    }
  }, [open, mode, event]);

  const mutation = useMutation({
    mutationFn: (payload: CreateEventPayload) => {
      if (mode === 'edit' && event) {
        return eventsService.update(event.id, payload as UpdateEventPayload);
      }
      return eventsService.create(payload);
    },
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: ['events'] });
      void queryClient.invalidateQueries({ queryKey: ['admin'] });
      toast.success(
        mode === 'edit'
          ? `Updated "${data.event.name}" successfully.`
          : `Created "${data.event.name}" (${data.event.eventCode}).`
      );
      setConfirmOpen(false);
      setPendingPayload(null);
      onOpenChange(false);
    },
    onError: (error) => {
      setConfirmOpen(false);
      if (error instanceof ApiClientError) {
        setFormError(error.message);
      } else {
        setFormError('Unable to save event. Please try again.');
      }
    },
  });

  const updateField = (field: keyof EventFormRawValues, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    const parsed = eventFormSchema.safeParse(values);
    if (!parsed.success) {
      setFieldErrors(
        extractFieldErrors(parsed.error) as Partial<Record<keyof EventFormRawValues, string>>
      );
      return;
    }

    setFieldErrors({});
    setPendingPayload({
      ...parsed.data,
      eventDate: new Date(parsed.data.eventDate).toISOString(),
    });
    setConfirmOpen(true);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader className="border-b border-border pb-3">
            <DialogTitle className="font-display text-lg font-bold">
              {mode === 'edit' ? 'Edit Event' : 'Add New Event'}
            </DialogTitle>
            <DialogDescription>
              {mode === 'edit'
                ? 'Update event details. The unique event code is preserved automatically.'
                : 'Create a new event. A unique event code will be auto-generated upon publishing.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Event Code</Label>
                {mode === 'edit' && event ? (
                  <div
                    data-testid="event-code-readonly"
                    className="flex h-9 items-center border border-border bg-muted/40 px-2.5 font-mono text-xs font-medium text-foreground"
                  >
                    {event.eventCode}
                  </div>
                ) : (
                  <div
                    data-testid="event-code-auto"
                    className="flex h-9 items-center gap-1.5 border border-dashed border-border bg-muted/30 px-2.5 text-xs text-muted-foreground"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-primary" />
                    <span>Auto-generated (Unique)</span>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="event-category">Category</Label>
                <select
                  id="event-category"
                  aria-invalid={Boolean(fieldErrors.category)}
                  value={values.category}
                  onChange={(e) => updateField('category', e.target.value)}
                  className="flex h-9 w-full rounded-none border border-input bg-transparent px-2.5 py-1 text-xs capitalize outline-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring/50"
                >
                  {EVENT_CATEGORIES.map((category) => (
                    <option key={category} value={category} className="capitalize">
                      {category}
                    </option>
                  ))}
                </select>
                {fieldErrors.category && (
                  <p className="text-[11px] text-destructive">{fieldErrors.category}</p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="event-name">Event Name</Label>
              <Input
                id="event-name"
                placeholder="Summer Rock Festival"
                className="h-9 text-xs"
                aria-invalid={Boolean(fieldErrors.name)}
                value={values.name}
                onChange={(e) => updateField('name', e.target.value)}
              />
              {fieldErrors.name && (
                <p className="text-[11px] text-destructive">{fieldErrors.name}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="event-venue">Venue</Label>
              <Input
                id="event-venue"
                placeholder="Madison Square Arena"
                className="h-9 text-xs"
                aria-invalid={Boolean(fieldErrors.venue)}
                value={values.venue}
                onChange={(e) => updateField('venue', e.target.value)}
              />
              {fieldErrors.venue && (
                <p className="text-[11px] text-destructive">{fieldErrors.venue}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="event-venue-link">Location (Venue) Link</Label>
                <span className="text-[10px] text-muted-foreground">Optional · Maps URL</span>
              </div>
              <Input
                id="event-venue-link"
                type="url"
                placeholder="https://maps.google.com/?q=Madison+Square+Arena"
                className="h-9 text-xs"
                aria-invalid={Boolean(fieldErrors.venueLink)}
                value={values.venueLink}
                onChange={(e) => updateField('venueLink', e.target.value)}
              />
              {fieldErrors.venueLink && (
                <p className="text-[11px] text-destructive">{fieldErrors.venueLink}</p>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5 sm:col-span-3">
                <Label htmlFor="event-date">Date &amp; Time</Label>
                <Input
                  id="event-date"
                  type="datetime-local"
                  min={minDateTime}
                  className="h-9 text-xs"
                  aria-invalid={Boolean(fieldErrors.eventDate)}
                  value={values.eventDate}
                  onChange={(e) => updateField('eventDate', e.target.value)}
                />
                {fieldErrors.eventDate && (
                  <p className="text-[11px] text-destructive">{fieldErrors.eventDate}</p>
                )}
              </div>

              <div className="space-y-1.5 sm:col-span-1">
                <Label htmlFor="event-price">Ticket Price (₹)</Label>
                <Input
                  id="event-price"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="999.00"
                  className="h-9 text-xs"
                  aria-invalid={Boolean(fieldErrors.ticketPrice)}
                  value={values.ticketPrice}
                  onChange={(e) => updateField('ticketPrice', e.target.value)}
                />
                {fieldErrors.ticketPrice && (
                  <p className="text-[11px] text-destructive">{fieldErrors.ticketPrice}</p>
                )}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="event-seats">Seats Available</Label>
                <Input
                  id="event-seats"
                  type="number"
                  min="0"
                  step="1"
                  placeholder="150"
                  className="h-9 text-xs"
                  aria-invalid={Boolean(fieldErrors.seatsAvailable)}
                  value={values.seatsAvailable}
                  onChange={(e) => updateField('seatsAvailable', e.target.value)}
                />
                {fieldErrors.seatsAvailable && (
                  <p className="text-[11px] text-destructive">{fieldErrors.seatsAvailable}</p>
                )}
              </div>
            </div>

            <DialogFooter className="border-t border-border pt-3">
              <Button
                type="button"
                variant="outline"
                disabled={mutation.isPending}
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mode === 'edit' ? (
                  <>
                    <Save className="h-3.5 w-3.5" />
                    Save Changes
                  </>
                ) : (
                  <>
                    <PlusCircle className="h-3.5 w-3.5" />
                    Create Event
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmActionDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        eyebrow={mode === 'edit' ? 'Confirm Event Update' : 'Confirm New Event'}
        title={mode === 'edit' ? 'Save changes to this event?' : 'Publish this new event?'}
        description={
          mode === 'edit'
            ? 'Updated schedule, pricing, or capacity will immediately take effect for all users.'
            : 'This event will immediately become visible to users on the Upcoming Events dashboard.'
        }
        summary={
          pendingPayload && (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-foreground">{pendingPayload.name}</span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {mode === 'edit' && event ? event.eventCode : 'Auto-generated'}
                </span>
              </div>
              <p className="text-muted-foreground">
                {pendingPayload.venue} ·{' '}
                <span className="capitalize">{pendingPayload.category}</span>
              </p>
              {pendingPayload.venueLink && (
                <a
                  href={pendingPayload.venueLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex max-w-full items-center gap-1 truncate text-[11px] font-medium text-primary underline-offset-2 hover:underline"
                >
                  <ExternalLink className="h-3 w-3 shrink-0" />
                  <span className="truncate">{pendingPayload.venueLink}</span>
                </a>
              )}
              <p className="text-muted-foreground">
                {formatEventDate(pendingPayload.eventDate)}
              </p>
              <div className="flex items-center justify-between border-t border-border/70 pt-2">
                <span className="text-muted-foreground">
                  {pendingPayload.seatsAvailable} seat(s)
                </span>
                <span className="font-display font-bold text-foreground">
                  {formatCurrency(pendingPayload.ticketPrice)}
                </span>
              </div>
            </>
          )
        }
        cancelLabel="Back to Form"
        confirmLabel={mode === 'edit' ? 'Confirm Update' : 'Confirm & Publish'}
        isPending={mutation.isPending}
        onConfirm={() => {
          if (pendingPayload) {
            mutation.mutate(pendingPayload);
          }
        }}
      />
    </>
  );
}
