import { BadRequestError, NotFoundError } from '../../src/errors/AppError';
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
    category: 'concert',
    eventDate: new Date('2027-03-15T19:00:00.000Z'),
    ticketPrice: 49.99,
    seatsAvailable: 10,
    createdAt: now,
    updatedAt: now,
  };

  const createdBooking: BookingWithEventRecord = {
    id: 'booking-uuid-1',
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
      findByUserId: jest.fn(),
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

  it('books tickets, calculates exact totalPrice, and delegates atomic transaction', async () => {
    eventRepository.findById.mockResolvedValue(futureEvent);
    bookingRepository.bookTicketsAtomically.mockResolvedValue(createdBooking);

    const result = await bookingService.bookTickets('user-uuid-1', futureEvent.id, 3, now);

    expect(bookingRepository.bookTicketsAtomically).toHaveBeenCalledWith({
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
});
