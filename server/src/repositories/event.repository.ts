import { Event as PrismaEvent, PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from '../config/prisma';

export interface EventRecord {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  eventDate: Date;
  ticketPrice: number;
  seatsAvailable: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateEventData {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  eventDate: Date;
  ticketPrice: number;
  seatsAvailable: number;
}

/**
 * Abstraction for event persistence (Dependency Inversion Principle).
 */
export interface IEventRepository {
  findByEventCode(eventCode: string): Promise<EventRecord | null>;
  findById(id: string): Promise<EventRecord | null>;
  findUpcoming(now: Date): Promise<EventRecord[]>;
  create(data: CreateEventData): Promise<EventRecord>;
}

function mapPrismaEvent(record: PrismaEvent): EventRecord {
  return {
    id: record.id,
    eventCode: record.eventCode,
    name: record.name,
    venue: record.venue,
    category: record.category,
    eventDate: record.eventDate,
    ticketPrice: Number(record.ticketPrice),
    seatsAvailable: record.seatsAvailable,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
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

  async create(data: CreateEventData): Promise<EventRecord> {
    const record = await this.db.event.create({ data });
    return mapPrismaEvent(record);
  }
}
