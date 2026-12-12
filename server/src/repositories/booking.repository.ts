import {
  Booking as PrismaBooking,
  BookingStatus,
  Event as PrismaEvent,
  PrismaClient,
} from '@prisma/client';
import { prisma as defaultPrisma } from '../config/prisma';
import { BadRequestError } from '../errors/AppError';
import { EventRecord } from './event.repository';

export interface BookingWithEventRecord {
  id: string;
  bookingCode: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
  status: BookingStatus;
  createdAt: Date;
  updatedAt: Date;
  event: EventRecord;
}

export interface BookingUserSummary {
  id: string;
  name: string;
  email: string;
}

export interface BookingWithUserRecord {
  id: string;
  bookingCode: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
  status: BookingStatus;
  createdAt: Date;
  updatedAt: Date;
  user: BookingUserSummary;
}

export interface BookingMetricRecord {
  id: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  status: BookingStatus;
}

export interface AtomicBookInput {
  bookingCode: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPrice: number;
  now: Date;
}

export interface AtomicCancelInput {
  bookingId: string;
  userId: string;
  eventId: string;
  tickets: number;
}

/**
 * Abstraction for booking persistence and atomic seat transactions.
 */
export interface IBookingRepository {
  bookTicketsAtomically(input: AtomicBookInput): Promise<BookingWithEventRecord>;
  findByBookingCode(bookingCode: string): Promise<BookingWithEventRecord | null>;
  findByUserId(userId: string): Promise<BookingWithEventRecord[]>;
  findById(id: string): Promise<BookingWithEventRecord | null>;
  findAllForMetrics(): Promise<BookingMetricRecord[]>;
  findByEventId(eventId: string): Promise<BookingWithUserRecord[]>;
  cancelBookingAtomically(input: AtomicCancelInput): Promise<BookingWithEventRecord>;
}

type PrismaBookingWithEvent = PrismaBooking & { event: PrismaEvent };

function mapPrismaBookingWithEvent(record: PrismaBookingWithEvent): BookingWithEventRecord {
  return {
    id: record.id,
    bookingCode: record.bookingCode,
    userId: record.userId,
    eventId: record.eventId,
    tickets: record.tickets,
    totalPrice: Number(record.totalPrice),
    bookedAt: record.bookedAt,
    status: record.status,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    event: {
      id: record.event.id,
      eventCode: record.event.eventCode,
      name: record.event.name,
      venue: record.event.venue,
      venueLink: record.event.venueLink ?? null,
      category: record.event.category,
      eventDate: record.event.eventDate,
      ticketPrice: Number(record.event.ticketPrice),
      seatsAvailable: record.event.seatsAvailable,
      isDeleted: record.event.isDeleted,
      deletedAt: record.event.deletedAt ?? null,
      createdAt: record.event.createdAt,
      updatedAt: record.event.updatedAt,
    },
  };
}

export class PrismaBookingRepository implements IBookingRepository {
  constructor(private readonly db: PrismaClient = defaultPrisma) {}

  async bookTicketsAtomically(input: AtomicBookInput): Promise<BookingWithEventRecord> {
    return this.db.$transaction(
      async (tx) => {
        const decremented = await tx.event.updateMany({
          where: {
            id: input.eventId,
            isDeleted: false,
            seatsAvailable: { gte: input.tickets },
            eventDate: { gt: input.now },
          },
          data: {
            seatsAvailable: { decrement: input.tickets },
          },
        });

        if (decremented.count === 0) {
          throw new BadRequestError(
            'Unable to complete booking: not enough seats available or event has already started'
          );
        }

        const booking = await tx.booking.create({
          data: {
            bookingCode: input.bookingCode,
            userId: input.userId,
            eventId: input.eventId,
            tickets: input.tickets,
            totalPrice: input.totalPrice,
            status: 'CONFIRMED',
          },
          include: {
            event: true,
          },
        });

        return mapPrismaBookingWithEvent(booking);
      },
      { maxWait: 10000, timeout: 15000 }
    );
  }

  async findByBookingCode(bookingCode: string): Promise<BookingWithEventRecord | null> {
    const record = await this.db.booking.findUnique({
      where: { bookingCode },
      include: { event: true },
    });

    return record ? mapPrismaBookingWithEvent(record) : null;
  }

  async findByUserId(userId: string): Promise<BookingWithEventRecord[]> {
    const records = await this.db.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' },
    });

    return records.map(mapPrismaBookingWithEvent);
  }

  async findById(id: string): Promise<BookingWithEventRecord | null> {
    const record = await this.db.booking.findUnique({
      where: { id },
      include: { event: true },
    });

    return record ? mapPrismaBookingWithEvent(record) : null;
  }

  async findAllForMetrics(): Promise<BookingMetricRecord[]> {
    const records = await this.db.booking.findMany({
      select: {
        id: true,
        eventId: true,
        tickets: true,
        totalPrice: true,
        status: true,
      },
    });

    return records.map((record) => ({
      id: record.id,
      eventId: record.eventId,
      tickets: record.tickets,
      totalPrice: Number(record.totalPrice),
      status: record.status,
    }));
  }

  async findByEventId(eventId: string): Promise<BookingWithUserRecord[]> {
    const records = await this.db.booking.findMany({
      where: { eventId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: { bookedAt: 'desc' },
    });

    return records.map((record) => ({
      id: record.id,
      bookingCode: record.bookingCode,
      userId: record.userId,
      eventId: record.eventId,
      tickets: record.tickets,
      totalPrice: Number(record.totalPrice),
      bookedAt: record.bookedAt,
      status: record.status,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
      user: {
        id: record.user.id,
        name: record.user.name,
        email: record.user.email,
      },
    }));
  }

  async cancelBookingAtomically(input: AtomicCancelInput): Promise<BookingWithEventRecord> {
    return this.db.$transaction(
      async (tx) => {
        const updated = await tx.booking.updateMany({
          where: {
            id: input.bookingId,
            userId: input.userId,
            status: 'CONFIRMED',
          },
          data: {
            status: 'CANCELLED',
          },
        });

        if (updated.count === 0) {
          throw new BadRequestError('Booking has already been cancelled');
        }

        await tx.event.update({
          where: { id: input.eventId },
          data: {
            seatsAvailable: {
              increment: input.tickets,
            },
          },
        });

        const cancelled = await tx.booking.findUniqueOrThrow({
          where: { id: input.bookingId },
          include: { event: true },
        });

        return mapPrismaBookingWithEvent(cancelled);
      },
      { maxWait: 10000, timeout: 15000 }
    );
  }
}
