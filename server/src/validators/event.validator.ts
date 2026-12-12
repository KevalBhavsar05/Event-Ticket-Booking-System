import { z } from 'zod';
import { EVENT_SORT_VALUES } from '../repositories/event.repository';

function emptyToUndefined(value: unknown): unknown {
  if (value === undefined || value === null) return undefined;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length === 0 ? undefined : trimmed;
  }
  return value;
}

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

export const eventVenueLinkField = z.preprocess(
  (value) => {
    if (value === undefined) return undefined;
    if (value === null) return null;
    if (typeof value === 'string') {
      const trimmed = value.trim();
      return trimmed.length === 0 ? null : trimmed;
    }
    return value;
  },
  z
    .string({ invalid_type_error: 'Venue link must be a valid URL' })
    .max(500, 'Venue link must be at most 500 characters long')
    .url('Venue link must be a valid URL')
    .refine((url) => /^https?:\/\//i.test(url), 'Venue link must start with http:// or https://')
    .nullable()
    .optional()
);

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
  eventCode: z.preprocess(emptyToUndefined, eventCodeField.optional()),
  name: eventNameField,
  venue: eventVenueField,
  venueLink: eventVenueLinkField,
  category: eventCategoryField,
  eventDate: eventDateField,
  ticketPrice: ticketPriceField,
  seatsAvailable: seatsAvailableField,
});

export type CreateEventRequestBody = z.infer<typeof createEventSchema>;

export const eventIdParamSchema = z.object({
  id: z.string({ required_error: 'Event ID is required' }).trim().min(1, 'Event ID is required'),
});

export const updateEventSchema = z
  .object({
    eventCode: eventCodeField.optional(),
    name: eventNameField.optional(),
    venue: eventVenueField.optional(),
    venueLink: eventVenueLinkField,
    category: eventCategoryField.optional(),
    eventDate: eventDateField.optional(),
    ticketPrice: ticketPriceField.optional(),
    seatsAvailable: seatsAvailableField.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update an event',
  });

export type EventIdParams = z.infer<typeof eventIdParamSchema>;
export type UpdateEventRequestBody = z.infer<typeof updateEventSchema>;

export function positiveWholeNumberField(label: string) {
  return z
    .number({
      required_error: `${label} is required`,
      invalid_type_error: `${label} must be a number`,
    })
    .int(`${label} must be a whole number`)
    .min(1, `${label} must be at least 1`);
}

export const addSeatsSchema = z.object({
  seats: positiveWholeNumberField('Seats count'),
});

export type AddSeatsRequestBody = z.infer<typeof addSeatsSchema>;

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const optionalTrimmedString = z.preprocess(emptyToUndefined, z.string().optional());

const optionalNonNegativeNumber = z.preprocess(
  (value) => {
    const normalized = emptyToUndefined(value);
    return normalized === undefined ? undefined : Number(normalized);
  },
  z
    .number({ invalid_type_error: 'Price filter must be a valid number' })
    .finite()
    .min(0, 'Price filter cannot be negative')
    .optional()
);

function optionalDateQuery(endOfDay = false) {
  return z.preprocess(
    (value) => {
      const normalized = emptyToUndefined(value);
      if (normalized === undefined) return undefined;
      if (typeof normalized === 'string') {
        if (endOfDay && DATE_ONLY_REGEX.test(normalized)) {
          return new Date(`${normalized}T23:59:59.999Z`);
        }
        return new Date(normalized);
      }
      return normalized;
    },
    z
      .date({ invalid_type_error: 'Invalid date filter' })
      .refine((date) => !Number.isNaN(date.getTime()), 'Invalid date filter')
      .optional()
  );
}

export const searchEventsQuerySchema = z
  .object({
    name: optionalTrimmedString,
    venue: optionalTrimmedString,
    category: optionalTrimmedString,
    startDate: optionalDateQuery(false),
    endDate: optionalDateQuery(true),
    minPrice: optionalNonNegativeNumber,
    maxPrice: optionalNonNegativeNumber,
    sortBy: z.preprocess(emptyToUndefined, z.enum(EVENT_SORT_VALUES).optional()),
  })
  .superRefine((data, ctx) => {
    if (data.startDate && data.endDate && data.startDate > data.endDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['startDate'],
        message: 'startDate cannot be after endDate',
      });
    }
    if (
      data.minPrice !== undefined &&
      data.maxPrice !== undefined &&
      data.minPrice > data.maxPrice
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['minPrice'],
        message: 'minPrice cannot be greater than maxPrice',
      });
    }
  });

export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;
