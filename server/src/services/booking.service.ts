import { AppError, BadRequestError, ForbiddenError, NotFoundError } from '../errors/AppError';
import {
  BookingWithEventRecord,
  IBookingRepository,
} from '../repositories/booking.repository';
import { IEventRepository } from '../repositories/event.repository';
import { generateBookingCode } from '../utils/codeGenerator';

export type BookingDto = BookingWithEventRecord;

const MAX_CODE_GENERATION_ATTEMPTS = 10;

/**
 * Handles ticket booking business rules:
 * - Ticket count must be a whole number >= 1 and <= seatsAvailable
 * - Past or already-started events cannot be booked
 * - Total price is locked at ticketPrice * tickets at booking time
 */
export class BookingService {
  constructor(
    private readonly bookingRepository: IBookingRepository,
    private readonly eventRepository: IEventRepository
  ) {}

  async bookTickets(
    userId: string,
    eventId: string,
    tickets: number,
    now: Date = new Date()
  ): Promise<BookingDto> {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new BadRequestError('Ticket count must be a whole number of at least 1');
    }

    const event = await this.eventRepository.findById(eventId);
    if (!event) {
      throw new NotFoundError('Event not found');
    }

    if (event.eventDate <= now) {
      throw new BadRequestError(
        'Cannot book tickets for an event that has already started or passed'
      );
    }

    if (tickets > event.seatsAvailable) {
      throw new BadRequestError(
        `Only ${event.seatsAvailable} seat(s) available for this event`
      );
    }

    const totalPrice = this.calculateTotalPrice(event.ticketPrice, tickets);
    const bookingCode = await this.generateUniqueBookingCode();

    return this.bookingRepository.bookTicketsAtomically({
      bookingCode,
      userId,
      eventId,
      tickets,
      totalPrice,
      now,
    });
  }

  async getUserBookings(userId: string): Promise<BookingDto[]> {
    return this.bookingRepository.findByUserId(userId);
  }

  async cancelBooking(
    userId: string,
    bookingId: string,
    now: Date = new Date()
  ): Promise<BookingDto> {
    const booking = await this.bookingRepository.findById(bookingId);
    if (!booking) {
      throw new NotFoundError('Booking not found');
    }

    if (booking.userId !== userId) {
      throw new ForbiddenError('You can only cancel your own bookings');
    }

    if (booking.status === 'CANCELLED') {
      throw new BadRequestError('Booking has already been cancelled');
    }

    if (booking.event.eventDate <= now) {
      throw new BadRequestError('Cannot cancel a booking after the event has started');
    }

    return this.bookingRepository.cancelBookingAtomically({
      bookingId: booking.id,
      userId,
      eventId: booking.eventId,
      tickets: booking.tickets,
    });
  }

  private async generateUniqueBookingCode(): Promise<string> {
    for (let attempt = 0; attempt < MAX_CODE_GENERATION_ATTEMPTS; attempt += 1) {
      const candidate = generateBookingCode();
      const existing = await this.bookingRepository.findByBookingCode(candidate);
      if (!existing) {
        return candidate;
      }
    }

    throw new AppError(
      'Unable to generate a unique booking code. Please try again.',
      500,
      'CODE_GENERATION_FAILED'
    );
  }

  private calculateTotalPrice(ticketPrice: number, tickets: number): number {
    return Math.round(ticketPrice * tickets * 100) / 100;
  }
}
