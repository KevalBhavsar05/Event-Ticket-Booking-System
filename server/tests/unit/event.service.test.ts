import { ConflictError } from '../../src/errors/AppError';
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
    category: 'concert',
    eventDate: futureDate,
    ticketPrice: 99.5,
    seatsAvailable: 250,
    createdAt: new Date('2026-12-11T07:00:00.000Z'),
    updatedAt: new Date('2026-12-11T07:00:00.000Z'),
  };

  beforeEach(() => {
    eventRepository = {
      findByEventCode: jest.fn(),
      findById: jest.fn(),
      findUpcoming: jest.fn(),
      search: jest.fn(),
      create: jest.fn(),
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
        category: 'concert',
        eventDate: futureDate,
        ticketPrice: 99.5,
        seatsAvailable: 250,
        createdAt: createdRecord.createdAt,
        updatedAt: createdRecord.updatedAt,
      });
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
        },
        referenceNow
      );
      expect(events).toHaveLength(1);
      expect(events[0].id).toBe(createdRecord.id);
    });
  });
});
