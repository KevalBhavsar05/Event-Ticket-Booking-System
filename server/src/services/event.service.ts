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
    const normalizedCode = this.normalizeEventCode(input.eventCode);
    await this.ensureUniqueEventCode(normalizedCode);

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

  private normalizeEventCode(eventCode: string): string {
    return eventCode.trim().toUpperCase();
  }

  private async ensureUniqueEventCode(
    normalizedCode: string,
    excludeEventId?: string
  ): Promise<void> {
    const existing = await this.eventRepository.findByEventCode(normalizedCode);
    if (existing && existing.id !== excludeEventId) {
      throw new ConflictError(`An event with code "${normalizedCode}" already exists`);
    }
  }
}
