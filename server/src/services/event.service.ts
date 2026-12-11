import { ConflictError, NotFoundError } from '../errors/AppError';
import {
  CreateEventData,
  EventRecord,
  EventSearchFilters,
  IEventRepository,
  UpdateEventData,
} from '../repositories/event.repository';

export type CreateEventInput = CreateEventData;
export type UpdateEventInput = UpdateEventData;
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

  async searchEvents(
    filters: EventSearchFilters,
    now: Date = new Date()
  ): Promise<EventDto[]> {
    const normalizedFilters: EventSearchFilters = {
      ...(filters.name?.trim() ? { name: filters.name.trim() } : {}),
      ...(filters.venue?.trim() ? { venue: filters.venue.trim() } : {}),
      ...(filters.category?.trim() ? { category: filters.category.trim() } : {}),
      ...(filters.startDate ? { startDate: filters.startDate } : {}),
      ...(filters.endDate ? { endDate: filters.endDate } : {}),
      ...(filters.minPrice !== undefined ? { minPrice: filters.minPrice } : {}),
      ...(filters.maxPrice !== undefined ? { maxPrice: filters.maxPrice } : {}),
    };

    return this.eventRepository.search(normalizedFilters, now);
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<EventDto> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    const updateData: UpdateEventData = {};

    if (input.eventCode !== undefined) {
      const normalizedCode = this.normalizeEventCode(input.eventCode);
      await this.ensureUniqueEventCode(normalizedCode, id);
      updateData.eventCode = normalizedCode;
    }

    if (input.name !== undefined) {
      updateData.name = input.name.trim();
    }
    if (input.venue !== undefined) {
      updateData.venue = input.venue.trim();
    }
    if (input.category !== undefined) {
      updateData.category = input.category.trim();
    }
    if (input.eventDate !== undefined) {
      updateData.eventDate = input.eventDate;
    }
    if (input.ticketPrice !== undefined) {
      updateData.ticketPrice = input.ticketPrice;
    }
    if (input.seatsAvailable !== undefined) {
      updateData.seatsAvailable = input.seatsAvailable;
    }

    return this.eventRepository.update(id, updateData);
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
