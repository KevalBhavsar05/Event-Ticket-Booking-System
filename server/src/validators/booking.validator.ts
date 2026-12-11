import { z } from 'zod';
import { positiveWholeNumberField } from './event.validator';

export const bookTicketsSchema = z.object({
  tickets: positiveWholeNumberField('Ticket count'),
});

export type BookTicketsRequestBody = z.infer<typeof bookTicketsSchema>;
