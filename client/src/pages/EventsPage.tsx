import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  CalendarDays,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Ticket,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookTicketsDialog } from '@/components/events/BookTicketsDialog';
import { EventCard } from '@/components/events/EventCard';
import { EventFiltersBar, hasActiveFilters } from '@/components/events/EventFiltersBar';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { eventsService } from '@/services/api.services';
import { EventItem, EventSearchParams } from '@/types/api';

const EMPTY_FILTERS: EventSearchParams = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

export function EventsPage() {
  const { user, isAdmin } = useAuth();
  const [appliedFilters, setAppliedFilters] = useState<EventSearchParams>(EMPTY_FILTERS);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const isSearching = hasActiveFilters(appliedFilters);

  const eventsQuery = useQuery({
    queryKey: ['events', isSearching ? 'search' : 'upcoming', appliedFilters],
    queryFn: () =>
      isSearching
        ? eventsService.search(appliedFilters)
        : eventsService.listUpcoming(),
  });

  const events = eventsQuery.data?.events ?? [];
  const totalSeats = events.reduce((acc, item) => acc + item.seatsAvailable, 0);

  const handleBookClick = (event: EventItem) => {
    setSelectedEvent(event);
    setDialogOpen(true);
  };

  const handleResetFilters = () => {
    setAppliedFilters(EMPTY_FILTERS);
  };

  return (
    <div className="container space-y-6 py-8">
      {/* Editorial Hero Header */}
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
              <Sparkles className="h-3 w-3" />
              Live Event Schedule
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Upcoming Events
            </h1>
            <p className="max-w-xl text-sm text-background/70">
              Welcome{user ? `, ${user.name}` : ''}. Discover concerts, conferences, sports, and
              theatre shows and reserve seats instantly.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="border border-background/15 bg-background/5 px-4 py-2.5">
              <p className="text-[10px] tracking-wider text-background/60 uppercase">
                {isSearching ? 'Matching Events' : 'Upcoming Shows'}
              </p>
              <p className="font-display text-xl font-bold text-primary">{events.length}</p>
            </div>
            <div className="border border-background/15 bg-background/5 px-4 py-2.5">
              <p className="text-[10px] tracking-wider text-background/60 uppercase">
                Seats Available
              </p>
              <p className="font-display text-xl font-bold text-background">{totalSeats}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" asChild className="h-9">
                <Link to="/bookings">
                  <Ticket className="h-3.5 w-3.5" />
                  My Bookings
                </Link>
              </Button>
              {isAdmin && (
                <Button size="sm" asChild className="h-9">
                  <Link to="/admin">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Manage Events
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Multi-Criteria Search & Filter Bar */}
      <EventFiltersBar
        appliedFilters={appliedFilters}
        onApply={setAppliedFilters}
        onReset={handleResetFilters}
      />

      {/* Events Grid States */}
      {eventsQuery.isLoading ? (
        <div
          className="grid gap-5 md:grid-cols-2 lg:grid-cols-3"
          aria-label="Loading events"
        >
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-72 animate-pulse border border-border bg-card p-5"
            >
              <div className="h-4 w-24 bg-muted" />
              <div className="mt-3 h-6 w-3/4 bg-muted" />
              <div className="mt-6 space-y-2">
                <div className="h-3.5 w-2/3 bg-muted" />
                <div className="h-3.5 w-1/2 bg-muted" />
              </div>
              <div className="mt-10 h-9 w-full bg-muted" />
            </div>
          ))}
        </div>
      ) : eventsQuery.isError ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-3 border border-destructive/30 bg-destructive/5 px-6 py-12 text-center"
        >
          <AlertCircle className="h-8 w-8 text-destructive" />
          <div className="space-y-1">
            <p className="font-display text-base font-semibold text-foreground">
              Could not load events
            </p>
            <p className="text-xs text-muted-foreground">
              {eventsQuery.error instanceof Error
                ? eventsQuery.error.message
                : 'Please check your connection and try again.'}
            </p>
          </div>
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
      ) : events.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 border border-dashed border-border bg-card px-6 py-14 text-center">
          <CalendarDays className="h-9 w-9 text-muted-foreground" />
          <div className="space-y-1">
            <p className="font-display text-base font-semibold text-foreground">
              {isSearching ? 'No events match your filters' : 'No upcoming events scheduled'}
            </p>
            <p className="text-xs text-muted-foreground">
              {isSearching
                ? 'Try adjusting or clearing your search criteria.'
                : 'Check back soon or ask an administrator to publish new events.'}
            </p>
          </div>
          {isSearching && (
            <Button type="button" variant="outline" size="sm" onClick={handleResetFilters}>
              Clear All Filters
            </Button>
          )}
        </div>
      ) : (
        <section
          aria-label="Events list"
          className="grid gap-5 md:grid-cols-2 lg:grid-cols-3"
        >
          {events.map((event) => (
            <EventCard key={event.id} event={event} onBookClick={handleBookClick} />
          ))}
        </section>
      )}

      {/* Book Tickets Modal */}
      <BookTicketsDialog
        event={selectedEvent}
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) {
            setSelectedEvent(null);
          }
        }}
      />
    </div>
  );
}
