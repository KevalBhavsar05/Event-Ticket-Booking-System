import { BadRequestError, ConflictError, NotFoundError } from '../../src/errors/AppError';
import { EventRecord, IEventRepository } from '../../src/repositories/event.repository';
import { EventService } from '../../src/services/event.service';

describe('EventService (unit)', () => {
  let eventRepository: jest.Mocked<IEventRepository>;
  let eventService: EventService;

  const futureDate = new Date('2027-06-15T18:00:00.000Z');
  const createdRecord: EventRecord = {
    id: 'event-uuid-1',
    eventCode: 'CONC-2027',
    name: 'Summer Rock Concert',
    venue: 'Madison Square Garden',
    venueLink: null,
    category: 'concert',
    eventDate: futureDate,
    ticketPrice: 99.5,
    seatsAvailable: 250,
    isDeleted: false,
    deletedAt: null,
    createdAt: new Date('2026-12-11T07:00:00.000Z'),
    updatedAt: new Date('2026-12-11T07:00:00.000Z'),
  };

  beforeEach(() => {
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

    eventService = new EventService(eventRepository);
  });

  describe('createEvent', () => {
    it('normalizes eventCode, persists event, and returns EventDto', async () => {
      eventRepository.findByEventCode.mockResolvedValue(null);
      eventRepository.create.mockResolvedValue(createdRecord);

      const result = await eventService.createEvent({
        eventCode: '  conc-2027 ',
        name: '  Summer Rock Concert ',
        venue: ' Madison Square Garden ',
        category: ' concert ',
        eventDate: futureDate,
        ticketPrice: 99.5,
        seatsAvailable: 250,
      });

      expect(eventRepository.findByEventCode).toHaveBeenCalledWith('CONC-2027');
      expect(eventRepository.create).toHaveBeenCalledWith({
        eventCode: 'CONC-2027',
        name: 'Summer Rock Concert',
        venue: 'Madison Square Garden',
        venueLink: null,
        category: 'concert',
        eventDate: futureDate,
        ticketPrice: 99.5,
        seatsAvailable: 250,
      });
      expect(result).toEqual({
        id: createdRecord.id,
        eventCode: 'CONC-2027',
        name: 'Summer Rock Concert',
        venue: 'Madison Square Garden',
        venueLink: null,
        category: 'concert',
        eventDate: futureDate,
        ticketPrice: 99.5,
        seatsAvailable: 250,
        isDeleted: false,
        deletedAt: null,
        createdAt: createdRecord.createdAt,
        updatedAt: createdRecord.updatedAt,
      });
    });

    it('trims and persists optional venueLink when provided', async () => {
      const mapsUrl = 'https://maps.google.com/?q=Madison+Square+Garden';
      eventRepository.findByEventCode.mockResolvedValue(null);
      eventRepository.create.mockResolvedValue({
        ...createdRecord,
        venueLink: mapsUrl,
      });

      const result = await eventService.createEvent({
        eventCode: 'CONC-LINK',
        name: 'Summer Rock Concert',
        venue: 'Madison Square Garden',
        venueLink: `  ${mapsUrl}  `,
        category: 'concert',
        eventDate: futureDate,
        ticketPrice: 99.5,
        seatsAvailable: 250,
      });

      expect(eventRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          venueLink: mapsUrl,
        })
      );
      expect(result.venueLink).toBe(mapsUrl);
    });

    it('auto-generates a unique eventCode when eventCode is omitted or blank', async () => {
      eventRepository.findByEventCode.mockResolvedValue(null);
      eventRepository.create.mockImplementation(async (data) => ({
        ...createdRecord,
        eventCode: data.eventCode,
      }));

      const result = await eventService.createEvent({
        name: 'Auto Coded Concert',
        venue: 'City Arena',
        category: 'concert',
        eventDate: futureDate,
        ticketPrice: 75,
        seatsAvailable: 150,
      });

      expect(result.eventCode).toMatch(/^CON-2027-[A-Z2-9]{6}$/);
      expect(eventRepository.findByEventCode).toHaveBeenCalledWith(result.eventCode);
      expect(eventRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          eventCode: result.eventCode,
          name: 'Auto Coded Concert',
        })
      );
    });

    it('retries auto-generating eventCode when a generated candidate collides', async () => {
      eventRepository.findByEventCode
        .mockResolvedValueOnce(createdRecord)
        .mockResolvedValueOnce(null);
      eventRepository.create.mockImplementation(async (data) => ({
        ...createdRecord,
        eventCode: data.eventCode,
      }));

      const result = await eventService.createEvent({
        eventCode: '   ',
        name: 'Collision Retry Show',
        venue: 'Grand Arena',
        category: 'sports',
        eventDate: futureDate,
        ticketPrice: 40,
        seatsAvailable: 80,
      });

      expect(eventRepository.findByEventCode).toHaveBeenCalledTimes(2);
      expect(result.eventCode).toMatch(/^SPO-2027-[A-Z2-9]{6}$/);
    });

    it('throws ConflictError when eventCode already exists', async () => {
      eventRepository.findByEventCode.mockResolvedValue(createdRecord);

      await expect(
        eventService.createEvent({
          eventCode: 'CONC-2027',
          name: 'Duplicate Event',
          venue: 'Another Hall',
          category: 'concert',
          eventDate: futureDate,
          ticketPrice: 50,
          seatsAvailable: 100,
        })
      ).rejects.toThrow(ConflictError);

      expect(eventRepository.create).not.toHaveBeenCalled();
    });

    it('throws BadRequestError when eventDate is in the past', async () => {
      const pastDate = new Date('2020-01-01T10:00:00.000Z');

      await expect(
        eventService.createEvent({
          eventCode: 'PAST-2020',
          name: 'Expired Show',
          venue: 'Old Hall',
          category: 'concert',
          eventDate: pastDate,
          ticketPrice: 40,
          seatsAvailable: 100,
        })
      ).rejects.toThrow(BadRequestError);

      expect(eventRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('getUpcomingEvents', () => {
    it('returns upcoming events fetched from repository', async () => {
      const referenceNow = new Date('2026-12-11T07:30:00.000Z');
      eventRepository.findUpcoming.mockResolvedValue([createdRecord]);

      const events = await eventService.getUpcomingEvents(referenceNow);

      expect(eventRepository.findUpcoming).toHaveBeenCalledWith(referenceNow);
      expect(events).toHaveLength(1);
      expect(events[0].eventCode).toBe('CONC-2027');
      expect(events[0].ticketPrice).toBe(99.5);
    });
  });

  describe('searchEvents', () => {
    it('forwards normalized search filters and reference timestamp to repository', async () => {
      const referenceNow = new Date('2026-12-11T07:30:00.000Z');
      const startDate = new Date('2027-06-01T00:00:00.000Z');
      const endDate = new Date('2027-06-30T23:59:59.999Z');

      eventRepository.search.mockResolvedValue([createdRecord]);

      const events = await eventService.searchEvents(
        {
          name: '  Rock ',
          venue: ' Madison ',
          category: ' concert ',
          startDate,
          endDate,
          minPrice: 50,
          maxPrice: 150,
          sortBy: 'price_asc',
        },
        referenceNow
      );

      expect(eventRepository.search).toHaveBeenCalledWith(
        {
          name: 'Rock',
          venue: 'Madison',
          category: 'concert',
          startDate,
          endDate,
          minPrice: 50,
          maxPrice: 150,
          sortBy: 'price_asc',
        },
        referenceNow
      );
      expect(events).toHaveLength(1);
      expect(events[0].id).toBe(createdRecord.id);
    });
  });

  describe('updateEvent', () => {
    it('updates event details and allows keeping the same eventCode', async () => {
      const updatedRecord: EventRecord = {
        ...createdRecord,
        name: 'Summer Rock Concert Deluxe',
        ticketPrice: 125,
      };
      eventRepository.findById.mockResolvedValue(createdRecord);
      eventRepository.findByEventCode.mockResolvedValue(createdRecord);
      eventRepository.update.mockResolvedValue(updatedRecord);

      const result = await eventService.updateEvent(createdRecord.id, {
        eventCode: '  conc-2027 ',
        name: '  Summer Rock Concert Deluxe ',
        ticketPrice: 125,
      });

      expect(eventRepository.findById).toHaveBeenCalledWith(createdRecord.id);
      expect(eventRepository.findByEventCode).toHaveBeenCalledWith('CONC-2027');
      expect(eventRepository.update).toHaveBeenCalledWith(createdRecord.id, {
        eventCode: 'CONC-2027',
        name: 'Summer Rock Concert Deluxe',
        ticketPrice: 125,
      });
      expect(result.name).toBe('Summer Rock Concert Deluxe');
      expect(result.ticketPrice).toBe(125);
    });

    it('updates venueLink and allows clearing venueLink to null', async () => {
      const mapsUrl = 'https://maps.google.com/?q=Grand+Hall';
      eventRepository.findById.mockResolvedValue(createdRecord);
      eventRepository.update
        .mockResolvedValueOnce({ ...createdRecord, venueLink: mapsUrl })
        .mockResolvedValueOnce({ ...createdRecord, venueLink: null });

      const added = await eventService.updateEvent(createdRecord.id, {
        venueLink: ` ${mapsUrl} `,
      });
      expect(eventRepository.update).toHaveBeenNthCalledWith(1, createdRecord.id, {
        venueLink: mapsUrl,
      });
      expect(added.venueLink).toBe(mapsUrl);

      const cleared = await eventService.updateEvent(createdRecord.id, {
        venueLink: null,
      });
      expect(eventRepository.update).toHaveBeenNthCalledWith(2, createdRecord.id, {
        venueLink: null,
      });
      expect(cleared.venueLink).toBeNull();
    });

    it('throws NotFoundError when event does not exist', async () => {
      eventRepository.findById.mockResolvedValue(null);

      await expect(
        eventService.updateEvent('missing-event-id', { name: 'Updated' })
      ).rejects.toThrow(NotFoundError);

      expect(eventRepository.update).not.toHaveBeenCalled();
    });

    it('throws ConflictError when updated eventCode belongs to a different event', async () => {
      const otherEvent: EventRecord = {
        ...createdRecord,
        id: 'event-uuid-2',
        eventCode: 'OTHER-2027',
      };
      eventRepository.findById.mockResolvedValue(createdRecord);
      eventRepository.findByEventCode.mockResolvedValue(otherEvent);

      await expect(
        eventService.updateEvent(createdRecord.id, { eventCode: 'other-2027' })
      ).rejects.toThrow(ConflictError);

      expect(eventRepository.update).not.toHaveBeenCalled();
    });

    it('throws BadRequestError when updating eventDate to a past date', async () => {
      eventRepository.findById.mockResolvedValue(createdRecord);

      await expect(
        eventService.updateEvent(createdRecord.id, {
          eventDate: new Date('2020-05-01T12:00:00.000Z'),
        })
      ).rejects.toThrow(BadRequestError);

      expect(eventRepository.update).not.toHaveBeenCalled();
    });
    it('throws BadRequestError when updating a cancelled (soft-deleted) event', async () => {
      eventRepository.findById.mockResolvedValue({
        ...createdRecord,
        isDeleted: true,
        deletedAt: new Date('2026-12-11T08:00:00.000Z'),
      });

      await expect(
        eventService.updateEvent(createdRecord.id, { name: 'Cannot Edit' })
      ).rejects.toThrow(BadRequestError);

      expect(eventRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('deleteEvent', () => {
    it('marks an existing event as deleted (soft delete) and returns the cancelled event', async () => {
      const referenceNow = new Date('2026-12-11T09:00:00.000Z');
      const cancelledRecord: EventRecord = {
        ...createdRecord,
        isDeleted: true,
        deletedAt: referenceNow,
      };
      eventRepository.findById.mockResolvedValue(createdRecord);
      eventRepository.softDelete.mockResolvedValue(cancelledRecord);

      const result = await eventService.deleteEvent(createdRecord.id, referenceNow);

      expect(eventRepository.findById).toHaveBeenCalledWith(createdRecord.id);
      expect(eventRepository.softDelete).toHaveBeenCalledWith(createdRecord.id, referenceNow);
      expect(result.isDeleted).toBe(true);
      expect(result.deletedAt).toEqual(referenceNow);
    });

    it('throws BadRequestError when event is already cancelled', async () => {
      eventRepository.findById.mockResolvedValue({
        ...createdRecord,
        isDeleted: true,
        deletedAt: new Date('2026-12-11T08:00:00.000Z'),
      });

      await expect(eventService.deleteEvent(createdRecord.id)).rejects.toThrow(
        BadRequestError
      );

      expect(eventRepository.softDelete).not.toHaveBeenCalled();
    });

    it('throws NotFoundError when event does not exist', async () => {
      eventRepository.findById.mockResolvedValue(null);

      await expect(eventService.deleteEvent('missing-event-id')).rejects.toThrow(
        NotFoundError
      );

      expect(eventRepository.softDelete).not.toHaveBeenCalled();
    });
  });

  describe('addSeats', () => {
    it('atomically increments seats for an existing event', async () => {
      const updatedRecord: EventRecord = {
        ...createdRecord,
        seatsAvailable: createdRecord.seatsAvailable + 50,
      };
      eventRepository.findById.mockResolvedValue(createdRecord);
      eventRepository.incrementSeats.mockResolvedValue(updatedRecord);

      const result = await eventService.addSeats(createdRecord.id, 50);

      expect(eventRepository.findById).toHaveBeenCalledWith(createdRecord.id);
      expect(eventRepository.incrementSeats).toHaveBeenCalledWith(createdRecord.id, 50);
      expect(result.seatsAvailable).toBe(300);
    });

    it('throws BadRequestError when seats is less than 1 or not a whole number', async () => {
      await expect(eventService.addSeats(createdRecord.id, 0)).rejects.toThrow(
        BadRequestError
      );
      await expect(eventService.addSeats(createdRecord.id, -10)).rejects.toThrow(
        BadRequestError
      );
      await expect(eventService.addSeats(createdRecord.id, 4.5)).rejects.toThrow(
        BadRequestError
      );

      expect(eventRepository.incrementSeats).not.toHaveBeenCalled();
    });

    it('throws BadRequestError when adding seats to a cancelled event', async () => {
      eventRepository.findById.mockResolvedValue({
        ...createdRecord,
        isDeleted: true,
        deletedAt: new Date('2026-12-11T08:00:00.000Z'),
      });

      await expect(eventService.addSeats(createdRecord.id, 10)).rejects.toThrow(
        BadRequestError
      );

      expect(eventRepository.incrementSeats).not.toHaveBeenCalled();
    });

    it('throws NotFoundError when event does not exist', async () => {
      eventRepository.findById.mockResolvedValue(null);

      await expect(eventService.addSeats('missing-event-id', 25)).rejects.toThrow(
        NotFoundError
      );

      expect(eventRepository.incrementSeats).not.toHaveBeenCalled();
    });
  });
});
