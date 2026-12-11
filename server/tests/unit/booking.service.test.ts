import { BadRequestError, ForbiddenError, NotFoundError } from '../../src/errors/AppError';
import {
  BookingMetricRecord,
  BookingWithEventRecord,
  BookingWithUserRecord,
  IBookingRepository,
} from '../../src/repositories/booking.repository';
import { EventRecord, IEventRepository } from '../../src/repositories/event.repository';
import { IUserRepository, UserRecord } from '../../src/repositories/user.repository';
import { BookingService } from '../../src/services/booking.service';
import { IMailService } from '../../src/services/mail.service';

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
    isDeleted: false,
    deletedAt: null,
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
      findAllForMetrics: jest.fn(),
      findByEventId: jest.fn(),
      cancelBookingAtomically: jest.fn(),
    };
    eventRepository = {
      findByEventCode: jest.fn(),
      findById: jest.fn(),
      findAll: jest.fn(),
      findUpcoming: jest.fn(),
      search: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      softDelete: jest.fn(),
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

  it('rejects booking for a cancelled (soft-deleted) event', async () => {
    eventRepository.findById.mockResolvedValue({
      ...futureEvent,
      isDeleted: true,
      deletedAt: now,
    });

    await expect(
      bookingService.bookTickets('user-uuid-1', futureEvent.id, 2, now)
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

    it('throws BadRequestError when the event has been cancelled by organizer', async () => {
      bookingRepository.findById.mockResolvedValue({
        ...createdBooking,
        event: {
          ...futureEvent,
          isDeleted: true,
          deletedAt: now,
        },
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

  describe('getAdminBookingMetrics', () => {
    it('computes global booking metrics, completed events count, and event-wise booking totals', async () => {
      const completedEvent: EventRecord = {
        ...futureEvent,
        id: 'event-uuid-past',
        eventCode: 'PAST-2026',
        name: 'Completed Summit',
        eventDate: new Date('2026-11-01T10:00:00.000Z'),
        ticketPrice: 100,
        seatsAvailable: 0,
      };
      const emptyEvent: EventRecord = {
        ...futureEvent,
        id: 'event-uuid-empty',
        eventCode: 'EMPTY-2027',
        name: 'No Bookings Yet',
        eventDate: new Date('2027-05-01T10:00:00.000Z'),
        ticketPrice: 50,
        seatsAvailable: 80,
      };

      const cancelledEvent: EventRecord = {
        ...futureEvent,
        id: 'event-uuid-cancelled',
        eventCode: 'CANC-2027',
        name: 'Cancelled Show',
        eventDate: new Date('2027-08-01T10:00:00.000Z'),
        ticketPrice: 75,
        seatsAvailable: 20,
        isDeleted: true,
        deletedAt: now,
      };

      const metricRows: BookingMetricRecord[] = [
        {
          id: 'b-1',
          eventId: futureEvent.id,
          tickets: 3,
          totalPrice: 149.97,
          status: 'CONFIRMED',
        },
        {
          id: 'b-2',
          eventId: futureEvent.id,
          tickets: 2,
          totalPrice: 99.98,
          status: 'CANCELLED',
        },
        {
          id: 'b-3',
          eventId: completedEvent.id,
          tickets: 4,
          totalPrice: 400,
          status: 'CONFIRMED',
        },
      ];

      eventRepository.findAll.mockResolvedValue([
        futureEvent,
        completedEvent,
        emptyEvent,
        cancelledEvent,
      ]);
      bookingRepository.findAllForMetrics.mockResolvedValue(metricRows);

      const metrics = await bookingService.getAdminBookingMetrics(now);

      expect(metrics.totalBookings).toBe(3);
      expect(metrics.confirmedBookings).toBe(2);
      expect(metrics.cancelledBookings).toBe(1);
      expect(metrics.totalTicketsBooked).toBe(7);
      expect(metrics.totalRevenue).toBe(549.97);
      expect(metrics.totalEvents).toBe(4);
      expect(metrics.upcomingEvents).toBe(2);
      expect(metrics.completedEvents).toBe(1);
      expect(metrics.cancelledEvents).toBe(1);

      expect(metrics.eventWiseBookings).toHaveLength(4);
      const cancelledSummary = metrics.eventWiseBookings.find(
        (item) => item.eventId === cancelledEvent.id
      );
      expect(cancelledSummary).toEqual(
        expect.objectContaining({
          eventCode: 'CANC-2027',
          isDeleted: true,
          isCompleted: false,
        })
      );
      const futureSummary = metrics.eventWiseBookings.find(
        (item) => item.eventId === futureEvent.id
      );
      expect(futureSummary).toEqual(
        expect.objectContaining({
          eventCode: futureEvent.eventCode,
          isCompleted: false,
          totalBookings: 2,
          confirmedBookings: 1,
          cancelledBookings: 1,
          ticketsBooked: 3,
          revenue: 149.97,
        })
      );

      const pastSummary = metrics.eventWiseBookings.find(
        (item) => item.eventId === completedEvent.id
      );
      expect(pastSummary).toEqual(
        expect.objectContaining({
          isCompleted: true,
          totalBookings: 1,
          confirmedBookings: 1,
          cancelledBookings: 0,
          ticketsBooked: 4,
          revenue: 400,
        })
      );

      const emptySummary = metrics.eventWiseBookings.find(
        (item) => item.eventId === emptyEvent.id
      );
      expect(emptySummary).toEqual(
        expect.objectContaining({
          isCompleted: false,
          totalBookings: 0,
          confirmedBookings: 0,
          cancelledBookings: 0,
          ticketsBooked: 0,
          revenue: 0,
        })
      );
    });
  });

  describe('getEventBookingsForAdmin', () => {
    it('returns event details, per-event booking summary, and individual bookings with user details', async () => {
      const eventBookings: BookingWithUserRecord[] = [
        {
          id: 'bk-1',
          bookingCode: 'BKG-AAA11111',
          userId: 'user-1',
          eventId: futureEvent.id,
          tickets: 2,
          totalPrice: 99.98,
          bookedAt: now,
          status: 'CONFIRMED',
          createdAt: now,
          updatedAt: now,
          user: {
            id: 'user-1',
            name: 'Alice Buyer',
            email: 'alice@example.com',
          },
        },
        {
          id: 'bk-2',
          bookingCode: 'BKG-BBB22222',
          userId: 'user-2',
          eventId: futureEvent.id,
          tickets: 1,
          totalPrice: 49.99,
          bookedAt: now,
          status: 'CANCELLED',
          createdAt: now,
          updatedAt: now,
          user: {
            id: 'user-2',
            name: 'Bob Buyer',
            email: 'bob@example.com',
          },
        },
      ];

      eventRepository.findById.mockResolvedValue(futureEvent);
      bookingRepository.findByEventId.mockResolvedValue(eventBookings);

      const result = await bookingService.getEventBookingsForAdmin(futureEvent.id, now);

      expect(result.event.id).toBe(futureEvent.id);
      expect(result.summary).toEqual({
        isDeleted: false,
        isCompleted: false,
        totalBookings: 2,
        confirmedBookings: 1,
        cancelledBookings: 1,
        ticketsBooked: 2,
        revenue: 99.98,
      });
      expect(result.bookings).toEqual(eventBookings);
    });

    it('throws NotFoundError when event does not exist', async () => {
      eventRepository.findById.mockResolvedValue(null);

      await expect(
        bookingService.getEventBookingsForAdmin('missing-event-id', now)
      ).rejects.toThrow(NotFoundError);

      expect(bookingRepository.findByEventId).not.toHaveBeenCalled();
    });
  });

  describe('email notifications on booking & cancellation', () => {
    let userRepository: jest.Mocked<IUserRepository>;
    let mailService: jest.Mocked<IMailService>;
    let serviceWithMail: BookingService;

    const sampleUser: UserRecord = {
      id: 'user-uuid-1',
      name: 'Alex Rivera',
      email: 'alex@example.com',
      passwordHash: 'hashed',
      role: 'USER',
      otp: null,
      otpExpiry: null,
      createdAt: now,
      updatedAt: now,
    };

    beforeEach(() => {
      userRepository = {
        findByEmail: jest.fn(),
        findById: jest.fn(),
        create: jest.fn(),
        updateOtp: jest.fn(),
        updatePasswordAndClearOtp: jest.fn(),
      };
      mailService = {
        sendMail: jest.fn(),
        verifyConnection: jest.fn(),
      };
      serviceWithMail = new BookingService(
        bookingRepository,
        eventRepository,
        userRepository,
        mailService
      );
    });

    it('sends a confirmation email to the user after a successful booking', async () => {
      eventRepository.findById.mockResolvedValue(futureEvent);
      bookingRepository.findByBookingCode.mockResolvedValue(null);
      bookingRepository.bookTicketsAtomically.mockImplementation(async (input) => ({
        ...createdBooking,
        bookingCode: input.bookingCode,
      }));
      userRepository.findById.mockResolvedValue(sampleUser);
      mailService.sendMail.mockResolvedValue({ messageId: 'msg-book-1', mode: 'test' });

      const result = await serviceWithMail.bookTickets('user-uuid-1', futureEvent.id, 3, now);

      expect(userRepository.findById).toHaveBeenCalledWith('user-uuid-1');
      expect(mailService.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'alex@example.com',
          subject: expect.stringContaining(result.bookingCode),
          text: expect.stringContaining('Live Symphony'),
          html: expect.stringContaining(result.bookingCode),
        })
      );
    });

    it('sends a cancellation email to the user after a successful cancellation', async () => {
      const cancelledBooking: BookingWithEventRecord = {
        ...createdBooking,
        status: 'CANCELLED',
        event: { ...futureEvent, seatsAvailable: 10 },
      };
      bookingRepository.findById.mockResolvedValue(createdBooking);
      bookingRepository.cancelBookingAtomically.mockResolvedValue(cancelledBooking);
      userRepository.findById.mockResolvedValue(sampleUser);
      mailService.sendMail.mockResolvedValue({ messageId: 'msg-cancel-1', mode: 'test' });

      const result = await serviceWithMail.cancelBooking(
        'user-uuid-1',
        createdBooking.id,
        now
      );

      expect(result.status).toBe('CANCELLED');
      expect(userRepository.findById).toHaveBeenCalledWith('user-uuid-1');
      expect(mailService.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'alex@example.com',
          subject: expect.stringContaining('Cancelled'),
          text: expect.stringContaining(createdBooking.bookingCode),
          html: expect.stringContaining(createdBooking.bookingCode),
        })
      );
    });

    it('still completes booking even if email delivery fails transiently', async () => {
      const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
      eventRepository.findById.mockResolvedValue(futureEvent);
      bookingRepository.findByBookingCode.mockResolvedValue(null);
      bookingRepository.bookTicketsAtomically.mockResolvedValue(createdBooking);
      userRepository.findById.mockResolvedValue(sampleUser);
      mailService.sendMail.mockRejectedValue(new Error('SMTP connection timeout'));

      const result = await serviceWithMail.bookTickets('user-uuid-1', futureEvent.id, 3, now);

      expect(result.status).toBe('CONFIRMED');
      expect(warnSpy).toHaveBeenCalled();
      warnSpy.mockRestore();
    });
  });
});
