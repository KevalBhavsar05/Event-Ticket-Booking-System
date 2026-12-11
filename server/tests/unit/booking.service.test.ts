import { BadRequestError, ForbiddenError, NotFoundError } from '../../src/errors/AppError';
import {
  BookingWithEventRecord,
  IBookingRepository,
} from '../../src/repositories/booking.repository';
import { EventRecord, IEventRepository } from '../../src/repositories/event.repository';
import { BookingService } from '../../src/services/booking.service';

describe('BookingService (unit)', () => {
  let bookingRepository: jest.Mocked<IBookingRepository>;
  let eventRepository: jest.Mocked<IEventRepository>;
  let bookingService: BookingService;

  const now = new Date('2026-12-11T10:00:00.000Z');
  const futureEvent: EventRecord = {
    id: 'event-uuid-1',
    eventCode: 'CONC-100',
    name: 'Live Symphony',
    venue: 'Grand Hall',
    venueLink: null,
    category: 'concert',
    eventDate: new Date('2027-03-15T19:00:00.000Z'),
    ticketPrice: 49.99,
    seatsAvailable: 10,
    createdAt: now,
    updatedAt: now,
  };

  const createdBooking: BookingWithEventRecord = {
    id: 'booking-uuid-1',
    bookingCode: 'BKG-K9M4P2Q7',
    userId: 'user-uuid-1',
    eventId: futureEvent.id,
    tickets: 3,
    totalPrice: 149.97,
    bookedAt: now,
    status: 'CONFIRMED',
    createdAt: now,
    updatedAt: now,
    event: {
      ...futureEvent,
      seatsAvailable: 7,
    },
  };

  beforeEach(() => {
    bookingRepository = {
      bookTicketsAtomically: jest.fn(),
      findByBookingCode: jest.fn(),
      findByUserId: jest.fn(),
      findById: jest.fn(),
      cancelBookingAtomically: jest.fn(),
    };
    eventRepository = {
      findByEventCode: jest.fn(),
      findById: jest.fn(),
      findUpcoming: jest.fn(),
      search: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      incrementSeats: jest.fn(),
    };

    bookingService = new BookingService(bookingRepository, eventRepository);
  });

  it('books tickets, generates a unique bookingCode, calculates exact totalPrice, and delegates atomic transaction', async () => {
    eventRepository.findById.mockResolvedValue(futureEvent);
    bookingRepository.findByBookingCode.mockResolvedValue(null);
    bookingRepository.bookTicketsAtomically.mockImplementation(async (input) => ({
      ...createdBooking,
      bookingCode: input.bookingCode,
    }));

    const result = await bookingService.bookTickets('user-uuid-1', futureEvent.id, 3, now);

    expect(bookingRepository.findByBookingCode).toHaveBeenCalledWith(result.bookingCode);
    expect(result.bookingCode).toMatch(/^BKG-[A-Z2-9]{8}$/);
    expect(bookingRepository.bookTicketsAtomically).toHaveBeenCalledWith({
      bookingCode: result.bookingCode,
      userId: 'user-uuid-1',
      eventId: futureEvent.id,
      tickets: 3,
      totalPrice: 149.97,
      now,
    });
    expect(result.status).toBe('CONFIRMED');
    expect(result.totalPrice).toBe(149.97);
    expect(result.event.seatsAvailable).toBe(7);
  });

  it('retries bookingCode generation if a collision is detected', async () => {
    eventRepository.findById.mockResolvedValue(futureEvent);
    bookingRepository.findByBookingCode
      .mockResolvedValueOnce(createdBooking)
      .mockResolvedValueOnce(null);
    bookingRepository.bookTicketsAtomically.mockImplementation(async (input) => ({
      ...createdBooking,
      bookingCode: input.bookingCode,
    }));

    const result = await bookingService.bookTickets('user-uuid-1', futureEvent.id, 2, now);

    expect(bookingRepository.findByBookingCode).toHaveBeenCalledTimes(2);
    expect(result.bookingCode).toMatch(/^BKG-[A-Z2-9]{8}$/);
  });

  it('rejects 0, negative, or non-integer ticket counts with BadRequestError', async () => {
    for (const invalidTickets of [0, -2, 1.5]) {
      await expect(
        bookingService.bookTickets('user-uuid-1', futureEvent.id, invalidTickets, now)
      ).rejects.toThrow(BadRequestError);
    }

    expect(eventRepository.findById).not.toHaveBeenCalled();
    expect(bookingRepository.bookTicketsAtomically).not.toHaveBeenCalled();
  });

  it('throws NotFoundError when event does not exist', async () => {
    eventRepository.findById.mockResolvedValue(null);

    await expect(
      bookingService.bookTickets('user-uuid-1', 'missing-event', 2, now)
    ).rejects.toThrow(NotFoundError);

    expect(bookingRepository.bookTicketsAtomically).not.toHaveBeenCalled();
  });

  it('rejects booking for an event whose date and time have already passed', async () => {
    const pastEvent: EventRecord = {
      ...futureEvent,
      eventDate: new Date('2026-12-10T10:00:00.000Z'),
    };
    eventRepository.findById.mockResolvedValue(pastEvent);

    await expect(
      bookingService.bookTickets('user-uuid-1', pastEvent.id, 2, now)
    ).rejects.toThrow(BadRequestError);

    expect(bookingRepository.bookTicketsAtomically).not.toHaveBeenCalled();
  });

  it('rejects booking when requested tickets exceed available seats', async () => {
    eventRepository.findById.mockResolvedValue({ ...futureEvent, seatsAvailable: 2 });

    await expect(
      bookingService.bookTickets('user-uuid-1', futureEvent.id, 3, now)
    ).rejects.toThrow(BadRequestError);

    expect(bookingRepository.bookTicketsAtomically).not.toHaveBeenCalled();
  });

  describe('getUserBookings', () => {
    it('returns bookings belonging to the specified user', async () => {
      bookingRepository.findByUserId.mockResolvedValue([createdBooking]);

      const bookings = await bookingService.getUserBookings('user-uuid-1');

      expect(bookingRepository.findByUserId).toHaveBeenCalledWith('user-uuid-1');
      expect(bookings).toEqual([createdBooking]);
    });
  });

  describe('cancelBooking', () => {
    it('cancels a confirmed booking owned by the user before the event starts', async () => {
      const cancelledBooking: BookingWithEventRecord = {
        ...createdBooking,
        status: 'CANCELLED',
        event: {
          ...futureEvent,
          seatsAvailable: 10,
        },
      };
      bookingRepository.findById.mockResolvedValue(createdBooking);
      bookingRepository.cancelBookingAtomically.mockResolvedValue(cancelledBooking);

      const result = await bookingService.cancelBooking(
        'user-uuid-1',
        createdBooking.id,
        now
      );

      expect(bookingRepository.findById).toHaveBeenCalledWith(createdBooking.id);
      expect(bookingRepository.cancelBookingAtomically).toHaveBeenCalledWith({
        bookingId: createdBooking.id,
        userId: 'user-uuid-1',
        eventId: futureEvent.id,
        tickets: createdBooking.tickets,
      });
      expect(result.status).toBe('CANCELLED');
      expect(result.event.seatsAvailable).toBe(10);
    });

    it('throws NotFoundError when booking does not exist', async () => {
      bookingRepository.findById.mockResolvedValue(null);

      await expect(
        bookingService.cancelBooking('user-uuid-1', 'missing-booking', now)
      ).rejects.toThrow(NotFoundError);

      expect(bookingRepository.cancelBookingAtomically).not.toHaveBeenCalled();
    });

    it('throws ForbiddenError when a different user attempts to cancel the booking', async () => {
      bookingRepository.findById.mockResolvedValue(createdBooking);

      await expect(
        bookingService.cancelBooking('other-user-id', createdBooking.id, now)
      ).rejects.toThrow(ForbiddenError);

      expect(bookingRepository.cancelBookingAtomically).not.toHaveBeenCalled();
    });

    it('throws BadRequestError when booking is already cancelled', async () => {
      bookingRepository.findById.mockResolvedValue({
        ...createdBooking,
        status: 'CANCELLED',
      });

      await expect(
        bookingService.cancelBooking('user-uuid-1', createdBooking.id, now)
      ).rejects.toThrow(BadRequestError);

      expect(bookingRepository.cancelBookingAtomically).not.toHaveBeenCalled();
    });

    it('throws BadRequestError when the event has already started or passed', async () => {
      bookingRepository.findById.mockResolvedValue({
        ...createdBooking,
        event: {
          ...futureEvent,
          eventDate: new Date('2026-12-11T09:00:00.000Z'),
        },
      });

      await expect(
        bookingService.cancelBooking('user-uuid-1', createdBooking.id, now)
      ).rejects.toThrow(BadRequestError);

      expect(bookingRepository.cancelBookingAtomically).not.toHaveBeenCalled();
    });
  });
});
