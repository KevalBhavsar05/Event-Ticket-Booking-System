import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { AddSeatsDialog } from '@/components/admin/AddSeatsDialog';
import { createAdminEventColumns } from '@/components/admin/adminEventsColumns';
import { DeleteEventDialog } from '@/components/admin/DeleteEventDialog';
import { EventFormDialog } from '@/components/admin/EventFormDialog';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/ui/data-table';
import { Input } from '@/components/ui/input';
import { eventsService } from '@/services/api.services';
import { EventItem } from '@/types/api';

export function AdminEventsPage() {
  const [searchTerm, setSearchTerm] = useState('');

  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [formEvent, setFormEvent] = useState<EventItem | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const [seatsEvent, setSeatsEvent] = useState<EventItem | null>(null);
  const [seatsOpen, setSeatsOpen] = useState(false);

  const [deleteEvent, setDeleteEvent] = useState<EventItem | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const eventsQuery = useQuery({
    queryKey: ['events', 'upcoming'],
    queryFn: () => eventsService.listUpcoming(),
  });

  const events = eventsQuery.data?.events ?? [];

  const filteredEvents = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return events;
    return events.filter(
      (event) =>
        event.name.toLowerCase().includes(query) ||
        event.eventCode.toLowerCase().includes(query) ||
        event.venue.toLowerCase().includes(query) ||
        event.category.toLowerCase().includes(query)
    );
  }, [events, searchTerm]);

  const totalSeats = events.reduce((sum, item) => sum + item.seatsAvailable, 0);
  const soldOutCount = events.filter((item) => item.seatsAvailable <= 0).length;

  const columns = useMemo(
    () =>
      createAdminEventColumns({
        onEdit: (event) => {
          setFormMode('edit');
          setFormEvent(event);
          setFormOpen(true);
        },
        onAddSeats: (event) => {
          setSeatsEvent(event);
          setSeatsOpen(true);
        },
        onDelete: (event) => {
          setDeleteEvent(event);
          setDeleteOpen(true);
        },
      }),
    []
  );

  const handleCreateClick = () => {
    setFormMode('create');
    setFormEvent(null);
    setFormOpen(true);
  };

  return (
    <div className="container space-y-6 py-8">
      {/* Admin Hero Banner */}
      <section className="relative overflow-hidden border border-border bg-foreground p-6 text-background sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
        />

        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-1.5 border border-primary/40 bg-primary/15 px-2.5 py-1 text-[11px] font-medium tracking-wider text-primary uppercase">
              <ShieldCheck className="h-3 w-3" />
              Administrator Console
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Event Management
            </h1>
            <p className="max-w-xl text-sm text-background/70">
              Publish new events, update schedules or pricing, expand seat inventory, and
              retire cancelled shows.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="border border-background/15 bg-background/5 px-4 py-2.5">
              <p className="text-[10px] tracking-wider text-background/60 uppercase">Events</p>
              <p className="font-display text-xl font-bold text-primary">{events.length}</p>
            </div>
            <div className="border border-background/15 bg-background/5 px-4 py-2.5">
              <p className="text-[10px] tracking-wider text-background/60 uppercase">
                Open Seats
              </p>
              <p className="font-display text-xl font-bold text-background">{totalSeats}</p>
            </div>
            <div className="border border-background/15 bg-background/5 px-4 py-2.5">
              <p className="text-[10px] tracking-wider text-background/60 uppercase">Sold Out</p>
              <p className="font-display text-xl font-bold text-background">{soldOutCount}</p>
            </div>
            <Button size="lg" className="h-10 font-semibold" onClick={handleCreateClick}>
              <Plus className="h-4 w-4" />
              Add Event
            </Button>
          </div>
        </div>
      </section>

      {/* Toolbar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Filter admin events"
            placeholder="Filter by code, name, venue, or category..."
            className="h-9 pl-9 text-xs"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void eventsQuery.refetch()}
          disabled={eventsQuery.isFetching}
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${eventsQuery.isFetching ? 'animate-spin' : ''}`}
          />
          Refresh
        </Button>
      </div>

      {/* Table / Loading / Error States */}
      {eventsQuery.isLoading ? (
        <div className="space-y-2 border border-border bg-card p-6" aria-label="Loading admin events">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-12 w-full animate-pulse bg-muted" />
          ))}
        </div>
      ) : eventsQuery.isError ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-3 border border-destructive/30 bg-destructive/5 px-6 py-12 text-center"
        >
          <AlertCircle className="h-8 w-8 text-destructive" />
          <p className="font-display text-base font-semibold text-foreground">
            Failed to load events
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void eventsQuery.refetch()}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </Button>
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={filteredEvents}
          emptyMessage={
            searchTerm
              ? 'No events match your filter.'
              : 'No upcoming events yet. Click "Add Event" to create one.'
          }
        />
      )}

      {/* Create / Edit Modal */}
      <EventFormDialog
        mode={formMode}
        event={formEvent}
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) {
            setFormEvent(null);
          }
        }}
      />

      {/* Add Seats Modal */}
      <AddSeatsDialog
        event={seatsEvent}
        open={seatsOpen}
        onOpenChange={(open) => {
          setSeatsOpen(open);
          if (!open) {
            setSeatsEvent(null);
          }
        }}
      />

      {/* Delete Confirmation Modal */}
      <DeleteEventDialog
        event={deleteEvent}
        open={deleteOpen}
        onOpenChange={(open) => {
          setDeleteOpen(open);
          if (!open) {
            setDeleteEvent(null);
          }
        }}
      />
    </div>
  );
}
