import { z } from 'zod';
import { positiveWholeNumberField } from './event.validator';

export const bookTicketsSchema = z.object({
  tickets: positiveWholeNumberField('Ticket count'),
});

export const bookingIdParamSchema = z.object({
  id: z
    .string({ required_error: 'Booking ID is required' })
    .trim()
    .min(1, 'Booking ID is required'),
});

export type BookTicketsRequestBody = z.infer<typeof bookTicketsSchema>;
export type BookingIdParams = z.infer<typeof bookingIdParamSchema>;
