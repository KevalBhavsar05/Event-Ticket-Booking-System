import { z } from 'zod';

export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;

export const eventFormSchema = z.object({
  eventCode: z
    .string()
    .trim()
    .min(2, 'Event code must be at least 2 characters')
    .max(50, 'Event code must be at most 50 characters')
    .transform((value) => value.toUpperCase()),
  name: z
    .string()
    .trim()
    .min(2, 'Event name must be at least 2 characters')
    .max(150, 'Event name must be at most 150 characters'),
  venue: z
    .string()
    .trim()
    .min(2, 'Venue must be at least 2 characters')
    .max(200, 'Venue must be at most 200 characters'),
  category: z
    .string()
    .trim()
    .min(2, 'Category is required')
    .max(50, 'Category must be at most 50 characters'),
  eventDate: z
    .string()
    .min(1, 'Event date and time is required')
    .refine((value) => !Number.isNaN(new Date(value).getTime()), 'Invalid date and time')
    .refine(
      (value) => new Date(value).getTime() > Date.now(),
      'Event date and time must be in the future'
    ),
  ticketPrice: z.coerce
    .number({ invalid_type_error: 'Ticket price must be a valid number' })
    .finite('Ticket price must be finite')
    .min(0, 'Ticket price cannot be negative'),
  seatsAvailable: z.coerce
    .number({ invalid_type_error: 'Seats must be a valid whole number' })
    .int('Seats must be a whole number')
    .min(0, 'Seats cannot be negative'),
});

export const addSeatsFormSchema = z.object({
  seats: z.coerce
    .number({ invalid_type_error: 'Seats count must be a valid whole number' })
    .int('Seats count must be a whole number')
    .min(1, 'Must add at least 1 seat'),
});

export type EventFormRawValues = {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  eventDate: string;
  ticketPrice: string;
  seatsAvailable: string;
};

export function toDateTimeLocalValue(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

/**
 * Returns the minimum allowed datetime-local value (1 minute ahead of now)
 * so native date-time pickers disable past dates and times.
 */
export function getMinFutureDateTimeLocal(now: Date = new Date()): string {
  const nextMinute = new Date(now.getTime() + 60_000);
  return toDateTimeLocalValue(nextMinute.toISOString());
}
