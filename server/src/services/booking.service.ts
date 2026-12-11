import { AppError, BadRequestError, ForbiddenError, NotFoundError } from '../errors/AppError';
import {
  BookingMetricRecord,
  BookingWithEventRecord,
  BookingWithUserRecord,
  IBookingRepository,
} from '../repositories/booking.repository';
import { EventRecord, IEventRepository } from '../repositories/event.repository';
import { IUserRepository } from '../repositories/user.repository';
import { generateBookingCode } from '../utils/codeGenerator';
import { IMailService } from './mail.service';
import {
  buildBookingCancellationEmail,
  buildBookingConfirmationEmail,
} from './mail.templates';

export type BookingDto = BookingWithEventRecord;

export interface EventWiseBookingMetricDto {
  eventId: string;
  eventCode: string;
  name: string;
  venue: string;
  venueLink: string | null;
  category: string;
  eventDate: Date;
  ticketPrice: number;
  seatsAvailable: number;
  isDeleted: boolean;
  deletedAt: Date | null;
  isCompleted: boolean;
  totalBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  ticketsBooked: number;
  revenue: number;
}

export interface AdminBookingMetricsDto {
  totalBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  totalTicketsBooked: number;
  totalRevenue: number;
  totalEvents: number;
  upcomingEvents: number;
  completedEvents: number;
  cancelledEvents: number;
  eventWiseBookings: EventWiseBookingMetricDto[];
}

export interface AdminEventBookingSummaryDto {
  isDeleted: boolean;
  isCompleted: boolean;
  totalBookings: number;
  confirmedBookings: number;
  cancelledBookings: number;
  ticketsBooked: number;
  revenue: number;
}

export interface AdminEventBookingsDto {
  event: EventRecord;
  summary: AdminEventBookingSummaryDto;
  bookings: BookingWithUserRecord[];
}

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
    private readonly eventRepository: IEventRepository,
    private readonly userRepository?: IUserRepository,
    private readonly mailService?: IMailService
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

    if (event.isDeleted) {
      throw new BadRequestError('Cannot book tickets for a cancelled event');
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

    const booking = await this.bookingRepository.bookTicketsAtomically({
      bookingCode,
      userId,
      eventId,
      tickets,
      totalPrice,
      now,
    });

    await this.sendBookingNotification('CONFIRMED', booking);
    return booking;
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

    if (booking.event.isDeleted) {
      throw new BadRequestError(
        'This event has been cancelled by the organizer; your booking is retained for refund processing'
      );
    }

    if (booking.event.eventDate <= now) {
      throw new BadRequestError('Cannot cancel a booking after the event has started');
    }

    const cancelled = await this.bookingRepository.cancelBookingAtomically({
      bookingId: booking.id,
      userId,
      eventId: booking.eventId,
      tickets: booking.tickets,
    });

    await this.sendBookingNotification('CANCELLED', cancelled);
    return cancelled;
  }

  async getAdminBookingMetrics(now: Date = new Date()): Promise<AdminBookingMetricsDto> {
    const [events, bookings] = await Promise.all([
      this.eventRepository.findAll(),
      this.bookingRepository.findAllForMetrics(),
    ]);

    const groupedByEvent = new Map<string, BookingMetricRecord[]>();
    for (const booking of bookings) {
      const bucket = groupedByEvent.get(booking.eventId);
      if (bucket) {
        bucket.push(booking);
      } else {
        groupedByEvent.set(booking.eventId, [booking]);
      }
    }

    let totalBookings = 0;
    let confirmedBookings = 0;
    let cancelledBookings = 0;
    let totalTicketsBooked = 0;
    let totalRevenue = 0;
    let completedEvents = 0;
    let upcomingEvents = 0;
    let cancelledEvents = 0;

    const eventWiseBookings: EventWiseBookingMetricDto[] = events.map((event) => {
      const eventBookings = groupedByEvent.get(event.id) ?? [];
      const summary = this.summarizeEventBookings(event, eventBookings, now);

      if (summary.isDeleted) {
        cancelledEvents += 1;
      } else if (summary.isCompleted) {
        completedEvents += 1;
      } else {
        upcomingEvents += 1;
      }

      totalBookings += summary.totalBookings;
      confirmedBookings += summary.confirmedBookings;
      cancelledBookings += summary.cancelledBookings;
      totalTicketsBooked += summary.ticketsBooked;
      totalRevenue = this.roundMoney(totalRevenue + summary.revenue);

      return {
        eventId: event.id,
        eventCode: event.eventCode,
        name: event.name,
        venue: event.venue,
        venueLink: event.venueLink,
        category: event.category,
        eventDate: event.eventDate,
        ticketPrice: event.ticketPrice,
        seatsAvailable: event.seatsAvailable,
        deletedAt: event.deletedAt,
        ...summary,
      };
    });

    return {
      totalBookings,
      confirmedBookings,
      cancelledBookings,
      totalTicketsBooked,
      totalRevenue,
      totalEvents: events.length,
      upcomingEvents,
      completedEvents,
      cancelledEvents,
      eventWiseBookings,
    };
  }

  async getEventBookingsForAdmin(
    eventId: string,
    now: Date = new Date()
  ): Promise<AdminEventBookingsDto> {
    const event = await this.eventRepository.findById(eventId);
    if (!event) {
      throw new NotFoundError('Event not found');
    }

    const bookings = await this.bookingRepository.findByEventId(eventId);
    const summary = this.summarizeEventBookings(event, bookings, now);

    return {
      event,
      summary,
      bookings,
    };
  }

  private summarizeEventBookings(
    event: EventRecord,
    bookings: Pick<BookingMetricRecord, 'status' | 'tickets' | 'totalPrice'>[],
    now: Date
  ): AdminEventBookingSummaryDto {
    let confirmedBookings = 0;
    let cancelledBookings = 0;
    let ticketsBooked = 0;
    let revenue = 0;

    for (const booking of bookings) {
      if (booking.status === 'CONFIRMED') {
        confirmedBookings += 1;
        ticketsBooked += booking.tickets;
        revenue = this.roundMoney(revenue + booking.totalPrice);
      } else {
        cancelledBookings += 1;
      }
    }

    return {
      isDeleted: event.isDeleted,
      isCompleted: !event.isDeleted && event.eventDate.getTime() <= now.getTime(),
      totalBookings: bookings.length,
      confirmedBookings,
      cancelledBookings,
      ticketsBooked,
      revenue,
    };
  }

  private roundMoney(amount: number): number {
    return Math.round(amount * 100) / 100;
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

  private async sendBookingNotification(
    type: 'CONFIRMED' | 'CANCELLED',
    booking: BookingWithEventRecord
  ): Promise<void> {
    if (!this.userRepository || !this.mailService) {
      return;
    }

    try {
      const user = await this.userRepository.findById(booking.userId);
      if (!user) {
        return;
      }

      const emailParams = {
        name: user.name,
        bookingCode: booking.bookingCode,
        eventCode: booking.event.eventCode,
        eventName: booking.event.name,
        venue: booking.event.venue,
        venueLink: booking.event.venueLink,
        eventDate: booking.event.eventDate,
        tickets: booking.tickets,
        totalPrice: booking.totalPrice,
      };

      const rendered =
        type === 'CONFIRMED'
          ? buildBookingConfirmationEmail(emailParams)
          : buildBookingCancellationEmail(emailParams);

      await this.mailService.sendMail({
        to: user.email,
        subject: rendered.subject,
        text: rendered.text,
        html: rendered.html,
      });
    } catch (error) {
      console.warn(
        `Failed to send booking ${type.toLowerCase()} email for ${booking.bookingCode}:`,
        error instanceof Error ? error.message : error
      );
    }
  }

  private calculateTotalPrice(ticketPrice: number, tickets: number): number {
    return Math.round(ticketPrice * tickets * 100) / 100;
  }
}
