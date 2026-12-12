import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  BarChart3,
  CalendarCheck2,
  CalendarDays,
  IndianRupee,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Ticket,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { AddSeatsDialog } from '@/components/admin/AddSeatsDialog';
import { createAdminEventColumns } from '@/components/admin/adminEventsColumns';
import { createEventWiseBookingColumns } from '@/components/admin/adminEventWiseColumns';
import { DeleteEventDialog } from '@/components/admin/DeleteEventDialog';
import { EventFormDialog } from '@/components/admin/EventFormDialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { DataTable } from '@/components/ui/data-table';
import { Input } from '@/components/ui/input';
import { formatCurrency } from '@/lib/format';
import { bookingsService, eventsService } from '@/services/api.services';
import { EventItem } from '@/types/api';

type AdminTab = 'events' | 'bookings';

export function AdminEventsPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>('events');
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

  const metricsQuery = useQuery({
    queryKey: ['admin', 'booking-metrics'],
    queryFn: () => bookingsService.getAdminMetrics(),
  });

  const events = useMemo(() => eventsQuery.data?.events ?? [], [eventsQuery.data?.events]);
  const metrics = metricsQuery.data?.metrics;
  const eventWiseBookings = useMemo(
    () => metrics?.eventWiseBookings ?? [],
    [metrics?.eventWiseBookings]
  );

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

  const filteredEventWise = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return eventWiseBookings;
    return eventWiseBookings.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        item.eventCode.toLowerCase().includes(query) ||
        item.venue.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query)
    );
  }, [eventWiseBookings, searchTerm]);

  const activeUpcomingEvents = events.filter((item) => !item.isDeleted);
  const totalSeats = activeUpcomingEvents.reduce((sum, item) => sum + item.seatsAvailable, 0);
  const soldOutCount = activeUpcomingEvents.filter((item) => item.seatsAvailable <= 0).length;

  const eventColumns = useMemo(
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

  const eventWiseColumns = useMemo(() => createEventWiseBookingColumns(), []);

  const handleCreateClick = () => {
    setFormMode('create');
    setFormEvent(null);
    setFormOpen(true);
  };

  const handleRefresh = () => {
    void eventsQuery.refetch();
    void metricsQuery.refetch();
  };

  const isRefreshing = eventsQuery.isFetching || metricsQuery.isFetching;

  return (
    <div className="container space-y-6 py-8">
      {/* Admin Hero Banner */}
      <section className="relative overflow-hidden border border-border bg-foreground p-6 text-background sm:p-8">
        <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-1.5 border border-primary/40 bg-primary/15 px-2.5 py-1 text-[11px] font-medium tracking-wider text-primary uppercase">
              <ShieldCheck className="h-3 w-3" />
              Administrator Console
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Event &amp; Booking Management
            </h1>
            <p className="max-w-xl text-sm text-background/70">
              Monitor live booking metrics, inspect event-wise reservation breakdowns, publish new
              events, update pricing, and manage seat inventory.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="border border-background/15 bg-background/5 px-4 py-2.5">
              <p className="text-[10px] tracking-wider text-background/60 uppercase">Upcoming</p>
              <p className="font-display text-xl font-bold text-primary">{events.length}</p>
            </div>
            <div className="border border-background/15 bg-background/5 px-4 py-2.5">
              <p className="text-[10px] tracking-wider text-background/60 uppercase">Open Seats</p>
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

      {/* Booking & Event Metrics Cards */}
      <section
        aria-label="Booking metrics overview"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <Card className="border border-border py-4">
          <CardContent className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                Total Bookings
              </p>
              <p
                data-testid="metric-total-bookings"
                className="font-display text-2xl font-bold text-foreground"
              >
                {metricsQuery.isLoading ? '—' : (metrics?.totalBookings ?? 0)}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {metrics
                  ? `${metrics.confirmedBookings} confirmed · ${metrics.totalTicketsBooked} tickets`
                  : 'Across all events'}
              </p>
            </div>
            <Ticket className="h-5 w-5 text-primary" />
          </CardContent>
        </Card>

        <Card className="border border-border py-4">
          <CardContent className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                Cancelled Bookings
              </p>
              <p
                data-testid="metric-cancelled-bookings"
                className="font-display text-2xl font-bold text-destructive"
              >
                {metricsQuery.isLoading ? '—' : (metrics?.cancelledBookings ?? 0)}
              </p>
              <p className="text-[11px] text-muted-foreground">Seats automatically restored</p>
            </div>
            <XCircle className="h-5 w-5 text-destructive" />
          </CardContent>
        </Card>

        <Card className="border border-border py-4">
          <CardContent className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                Completed Events
              </p>
              <p
                data-testid="metric-completed-events"
                className="font-display text-2xl font-bold text-foreground"
              >
                {metricsQuery.isLoading ? '—' : (metrics?.completedEvents ?? 0)}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {metrics
                  ? `${metrics.upcomingEvents} upcoming · ${metrics.cancelledEvents} cancelled`
                  : 'Past scheduled events'}
              </p>
            </div>
            <CalendarCheck2 className="h-5 w-5 text-primary" />
          </CardContent>
        </Card>

        <Card className="border border-border py-4">
          <CardContent className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                Confirmed Revenue
              </p>
              <p
                data-testid="metric-total-revenue"
                className="font-display text-2xl font-bold text-foreground"
              >
                {metricsQuery.isLoading ? '—' : formatCurrency(metrics?.totalRevenue ?? 0)}
              </p>
              <p className="text-[11px] text-muted-foreground">Net confirmed ticket sales</p>
            </div>
            <IndianRupee className="h-5 w-5 text-primary" />
          </CardContent>
        </Card>
      </section>

      {/* Workspace Tabs + Search Toolbar */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="tablist"
          aria-label="Admin management views"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'events'}
            onClick={() => setActiveTab('events')}
            className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === 'events'
                ? 'border-foreground bg-foreground text-background'
                : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            Upcoming Events ({events.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'bookings'}
            onClick={() => setActiveTab('bookings')}
            className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === 'bookings'
                ? 'border-foreground bg-foreground text-background'
                : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            Event-Wise Bookings ({eventWiseBookings.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-72">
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
            onClick={handleRefresh}
            disabled={isRefreshing}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Table / Loading / Error States */}
      {activeTab === 'events' ? (
        eventsQuery.isLoading ? (
          <div
            className="space-y-2 border border-border bg-card p-6"
            aria-label="Loading admin events"
          >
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
            columns={eventColumns}
            data={filteredEvents}
            emptyMessage={
              searchTerm
                ? 'No events match your filter.'
                : 'No upcoming events yet. Click "Add Event" to create one.'
            }
          />
        )
      ) : metricsQuery.isLoading ? (
        <div
          className="space-y-2 border border-border bg-card p-6"
          aria-label="Loading event booking metrics"
        >
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-12 w-full animate-pulse bg-muted" />
          ))}
        </div>
      ) : metricsQuery.isError ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-3 border border-destructive/30 bg-destructive/5 px-6 py-12 text-center"
        >
          <AlertCircle className="h-8 w-8 text-destructive" />
          <p className="font-display text-base font-semibold text-foreground">
            Failed to load event-wise booking metrics
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void metricsQuery.refetch()}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </Button>
        </div>
      ) : (
        <DataTable
          columns={eventWiseColumns}
          data={filteredEventWise}
          emptyMessage={
            searchTerm
              ? 'No events match your filter.'
              : 'No events found yet to display booking metrics.'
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
