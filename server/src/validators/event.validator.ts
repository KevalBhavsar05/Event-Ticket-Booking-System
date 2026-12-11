import { z } from 'zod';

export const eventCodeField = z
  .string({ required_error: 'Event code is required' })
  .trim()
  .min(2, 'Event code must be at least 2 characters long')
  .max(50, 'Event code must be at most 50 characters long')
  .transform((value) => value.toUpperCase());

export const eventNameField = z
  .string({ required_error: 'Event name is required' })
  .trim()
  .min(2, 'Event name must be at least 2 characters long')
  .max(150, 'Event name must be at most 150 characters long');

export const eventVenueField = z
  .string({ required_error: 'Venue is required' })
  .trim()
  .min(2, 'Venue must be at least 2 characters long')
  .max(200, 'Venue must be at most 200 characters long');

export const eventCategoryField = z
  .string({ required_error: 'Category is required' })
  .trim()
  .min(2, 'Category must be at least 2 characters long')
  .max(50, 'Category must be at most 50 characters long');

export const eventDateField = z.coerce
  .date({ invalid_type_error: 'Invalid event date and time' })
  .refine((date) => !Number.isNaN(date.getTime()), 'Invalid event date and time');

export const ticketPriceField = z
  .number({
    required_error: 'Ticket price is required',
    invalid_type_error: 'Ticket price must be a number',
  })
  .finite('Ticket price must be a finite number')
  .min(0, 'Ticket price cannot be negative');

export const seatsAvailableField = z
  .number({
    required_error: 'Seats available is required',
    invalid_type_error: 'Seats available must be a number',
  })
  .int('Seats available must be a whole number')
  .min(0, 'Seats available cannot be negative');

export const createEventSchema = z.object({
  eventCode: eventCodeField,
  name: eventNameField,
  venue: eventVenueField,
  category: eventCategoryField,
  eventDate: eventDateField,
  ticketPrice: ticketPriceField,
  seatsAvailable: seatsAvailableField,
});

export type CreateEventRequestBody = z.infer<typeof createEventSchema>;
