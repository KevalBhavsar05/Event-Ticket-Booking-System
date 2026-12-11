import { Event as PrismaEvent, Prisma, PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from '../config/prisma';

export interface EventRecord {
  id: string;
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
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateEventData {
  eventCode: string;
  name: string;
  venue: string;
  venueLink?: string | null;
  category: string;
  eventDate: Date;
  ticketPrice: number;
  seatsAvailable: number;
}

export type UpdateEventData = Partial<CreateEventData>;

export const EVENT_SORT_VALUES = [
  'recently_added',
  'date_asc',
  'date_desc',
  'price_asc',
  'price_desc',
  'name_asc',
] as const;

export type EventSortBy = (typeof EVENT_SORT_VALUES)[number];

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: Date;
  endDate?: Date;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: EventSortBy;
}

/**
 * Abstraction for event persistence (Dependency Inversion Principle).
 */
export interface IEventRepository {
  findByEventCode(eventCode: string): Promise<EventRecord | null>;
  findById(id: string): Promise<EventRecord | null>;
  findAll(): Promise<EventRecord[]>;
  findUpcoming(now: Date): Promise<EventRecord[]>;
  search(filters: EventSearchFilters, now: Date): Promise<EventRecord[]>;
  create(data: CreateEventData): Promise<EventRecord>;
  update(id: string, data: UpdateEventData): Promise<EventRecord>;
  softDelete(id: string, deletedAt: Date): Promise<EventRecord>;
  incrementSeats(id: string, seats: number): Promise<EventRecord>;
}

function mapPrismaEvent(record: PrismaEvent): EventRecord {
  return {
    id: record.id,
    eventCode: record.eventCode,
    name: record.name,
    venue: record.venue,
    venueLink: record.venueLink ?? null,
    category: record.category,
    eventDate: record.eventDate,
    ticketPrice: Number(record.ticketPrice),
    seatsAvailable: record.seatsAvailable,
    isDeleted: record.isDeleted,
    deletedAt: record.deletedAt ?? null,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

/**
 * Translates domain EventSearchFilters into a Prisma EventWhereInput clause.
 * Defaults to upcoming events (eventDate > now) unless an explicit startDate is supplied.
 */
function buildSearchWhereClause(
  filters: EventSearchFilters,
  now: Date
): Prisma.EventWhereInput {
  const where: Prisma.EventWhereInput = {};

  if (filters.name) {
    where.name = { contains: filters.name, mode: 'insensitive' };
  }

  if (filters.venue) {
    where.venue = { contains: filters.venue, mode: 'insensitive' };
  }

  if (filters.category) {
    where.category = { equals: filters.category, mode: 'insensitive' };
  }

  where.eventDate = {
    ...(filters.startDate ? { gte: filters.startDate } : { gt: now }),
    ...(filters.endDate ? { lte: filters.endDate } : {}),
  };

  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    where.ticketPrice = {
      ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
      ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
    };
  }

  return where;
}

function buildSearchOrderBy(
  sortBy?: EventSortBy
): Prisma.EventOrderByWithRelationInput {
  switch (sortBy) {
    case 'recently_added':
      return { createdAt: 'desc' };
    case 'date_desc':
      return { eventDate: 'desc' };
    case 'price_asc':
      return { ticketPrice: 'asc' };
    case 'price_desc':
      return { ticketPrice: 'desc' };
    case 'name_asc':
      return { name: 'asc' };
    case 'date_asc':
    default:
      return { eventDate: 'asc' };
  }
}

export class PrismaEventRepository implements IEventRepository {
  constructor(private readonly db: PrismaClient = defaultPrisma) {}

  async findByEventCode(eventCode: string): Promise<EventRecord | null> {
    const record = await this.db.event.findUnique({ where: { eventCode } });
    return record ? mapPrismaEvent(record) : null;
  }

  async findById(id: string): Promise<EventRecord | null> {
    const record = await this.db.event.findUnique({ where: { id } });
    return record ? mapPrismaEvent(record) : null;
  }

  async findAll(): Promise<EventRecord[]> {
    const records = await this.db.event.findMany({
      orderBy: {
        eventDate: 'desc',
      },
    });
    return records.map(mapPrismaEvent);
  }

  async findUpcoming(now: Date): Promise<EventRecord[]> {
    const records = await this.db.event.findMany({
      where: {
        eventDate: {
          gt: now,
        },
      },
      orderBy: {
        eventDate: 'asc',
      },
    });
    return records.map(mapPrismaEvent);
  }

  async search(filters: EventSearchFilters, now: Date): Promise<EventRecord[]> {
    const records = await this.db.event.findMany({
      where: buildSearchWhereClause(filters, now),
      orderBy: buildSearchOrderBy(filters.sortBy),
    });

    return records.map(mapPrismaEvent);
  }

  async create(data: CreateEventData): Promise<EventRecord> {
    const record = await this.db.event.create({ data });
    return mapPrismaEvent(record);
  }

  async update(id: string, data: UpdateEventData): Promise<EventRecord> {
    const record = await this.db.event.update({
      where: { id },
      data,
    });
    return mapPrismaEvent(record);
  }

  async softDelete(id: string, deletedAt: Date): Promise<EventRecord> {
    const record = await this.db.event.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt,
      },
    });
    return mapPrismaEvent(record);
  }

  async incrementSeats(id: string, seats: number): Promise<EventRecord> {
    const record = await this.db.event.update({
      where: { id },
      data: {
        seatsAvailable: {
          increment: seats,
        },
      },
    });
    return mapPrismaEvent(record);
  }
}
