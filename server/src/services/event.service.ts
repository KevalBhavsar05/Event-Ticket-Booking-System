import { ConflictError } from '../errors/AppError';
import {
  CreateEventData,
  EventRecord,
  IEventRepository,
} from '../repositories/event.repository';

export type CreateEventInput = CreateEventData;
export type EventDto = EventRecord;

/**
 * Handles event management business rules and upcoming event retrieval.
 */
export class EventService {
  constructor(private readonly eventRepository: IEventRepository) {}

  async createEvent(input: CreateEventInput): Promise<EventDto> {
    const normalizedCode = input.eventCode.trim().toUpperCase();

    const existing = await this.eventRepository.findByEventCode(normalizedCode);
    if (existing) {
      throw new ConflictError(`An event with code "${normalizedCode}" already exists`);
    }

    return this.eventRepository.create({
      eventCode: normalizedCode,
      name: input.name.trim(),
      venue: input.venue.trim(),
      category: input.category.trim(),
      eventDate: input.eventDate,
      ticketPrice: input.ticketPrice,
      seatsAvailable: input.seatsAvailable,
    });
  }

  async getUpcomingEvents(now: Date = new Date()): Promise<EventDto[]> {
    return this.eventRepository.findUpcoming(now);
  }
}
