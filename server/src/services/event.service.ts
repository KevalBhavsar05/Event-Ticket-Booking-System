import { BadRequestError, ConflictError, NotFoundError } from '../errors/AppError';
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

  async createEvent(input: CreateEventInput, now: Date = new Date()): Promise<EventDto> {
    this.ensureFutureEventDate(input.eventDate, now);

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

  async updateEvent(
    id: string,
    input: UpdateEventInput,
    now: Date = new Date()
  ): Promise<EventDto> {
    await this.getExistingEventOrThrow(id);

    if (input.eventDate !== undefined) {
      this.ensureFutureEventDate(input.eventDate, now);
    }

    let normalizedCode: string | undefined;
    if (input.eventCode !== undefined) {
      normalizedCode = this.normalizeEventCode(input.eventCode);
      await this.ensureUniqueEventCode(normalizedCode, id);
    }

    const updateData = this.buildUpdatePayload(input, normalizedCode);
    return this.eventRepository.update(id, updateData);
  }

  async deleteEvent(id: string): Promise<void> {
    await this.getExistingEventOrThrow(id);
    await this.eventRepository.delete(id);
  }

  async addSeats(id: string, seats: number): Promise<EventDto> {
    if (!Number.isInteger(seats) || seats < 1) {
      throw new BadRequestError('Seats count must be a whole number of at least 1');
    }

    await this.getExistingEventOrThrow(id);
    return this.eventRepository.incrementSeats(id, seats);
  }

  private ensureFutureEventDate(eventDate: Date, now: Date): void {
    if (eventDate.getTime() <= now.getTime()) {
      throw new BadRequestError('Event date and time must be in the future');
    }
  }

  private async getExistingEventOrThrow(id: string): Promise<EventRecord> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }
    return existing;
  }

  private buildUpdatePayload(
    input: UpdateEventInput,
    normalizedCode?: string
  ): UpdateEventData {
    return {
      ...(normalizedCode !== undefined ? { eventCode: normalizedCode } : {}),
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.venue !== undefined ? { venue: input.venue.trim() } : {}),
      ...(input.category !== undefined ? { category: input.category.trim() } : {}),
      ...(input.eventDate !== undefined ? { eventDate: input.eventDate } : {}),
      ...(input.ticketPrice !== undefined ? { ticketPrice: input.ticketPrice } : {}),
      ...(input.seatsAvailable !== undefined
        ? { seatsAvailable: input.seatsAvailable }
        : {}),
    };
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
