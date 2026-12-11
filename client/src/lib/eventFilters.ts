import { EventItem, EventSortBy } from '@/types/api';

export type DatePreset = 'all' | 'today' | 'tomorrow' | 'weekend' | 'custom';

export const DATE_PRESET_OPTIONS: ReadonlyArray<{ value: DatePreset; label: string }> = [
  { value: 'all', label: 'All Dates' },
  { value: 'today', label: 'Today' },
  { value: 'tomorrow', label: 'Tomorrow' },
  { value: 'weekend', label: 'This Weekend' },
  { value: 'custom', label: 'Custom Range' },
];

export const EVENT_SORT_OPTIONS: ReadonlyArray<{ value: EventSortBy; label: string }> = [
  { value: 'recently_added', label: 'Recently Added (Default)' },
  { value: 'date_asc', label: 'Date: Earliest First' },
  { value: 'date_desc', label: 'Date: Latest First' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'name_asc', label: 'Name: A to Z' },
];

export function formatLocalDateInput(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addLocalDays(base: Date, days: number): Date {
  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  next.setDate(next.getDate() + days);
  return next;
}

/**
 * Computes YYYY-MM-DD startDate/endDate bounds for quick Date filter presets
 * relative to the user's local calendar date.
 */
export function getDateRangeForPreset(
  preset: 'today' | 'tomorrow' | 'weekend',
  now: Date = new Date()
): { startDate: string; endDate: string } {
  if (preset === 'today') {
    const today = formatLocalDateInput(now);
    return { startDate: today, endDate: today };
  }

  if (preset === 'tomorrow') {
    const tomorrow = formatLocalDateInput(addLocalDays(now, 1));
    return { startDate: tomorrow, endDate: tomorrow };
  }

  // This Weekend: Saturday through Sunday (or Sunday only if today is already Sunday)
  const dayOfWeek = now.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  if (dayOfWeek === 0) {
    const sunday = formatLocalDateInput(now);
    return { startDate: sunday, endDate: sunday };
  }
  if (dayOfWeek === 6) {
    return {
      startDate: formatLocalDateInput(now),
      endDate: formatLocalDateInput(addLocalDays(now, 1)),
    };
  }
  const daysUntilSaturday = 6 - dayOfWeek;
  return {
    startDate: formatLocalDateInput(addLocalDays(now, daysUntilSaturday)),
    endDate: formatLocalDateInput(addLocalDays(now, daysUntilSaturday + 1)),
  };
}

/**
 * Deterministic event sorting matching all supported sort options.
 */
export function sortEvents(events: EventItem[], sortBy: EventSortBy): EventItem[] {
  const copy = [...events];
  switch (sortBy) {
    case 'date_asc':
      return copy.sort(
        (a, b) => new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime()
      );
    case 'date_desc':
      return copy.sort(
        (a, b) => new Date(b.eventDate).getTime() - new Date(a.eventDate).getTime()
      );
    case 'price_asc':
      return copy.sort((a, b) => a.ticketPrice - b.ticketPrice);
    case 'price_desc':
      return copy.sort((a, b) => b.ticketPrice - a.ticketPrice);
    case 'name_asc':
      return copy.sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })
      );
    case 'recently_added':
    default:
      return copy.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }
}
