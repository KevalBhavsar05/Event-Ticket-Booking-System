import request from 'supertest';
import { createApp } from '../../src/app';
import { connectDatabase, disconnectDatabase, prisma } from '../../src/config/prisma';
import { JwtTokenService } from '../../src/services/token.service';

describe('Events API: POST /api/events & GET /api/events (integration)', () => {
  const app = createApp();
  const tokenService = new JwtTokenService();
  const codePrefix = 'TEST-EVT-';
  const createdAutoEventIds: string[] = [];

  const adminToken = tokenService.sign({
    userId: 'admin-test-id',
    email: 'admin@events-test.local',
    role: 'ADMIN',
  });

  const userToken = tokenService.sign({
    userId: 'user-test-id',
    email: 'user@events-test.local',
    role: 'USER',
  });

  beforeAll(async () => {
    await connectDatabase();
  });

  beforeEach(async () => {
    await prisma.event.deleteMany({
      where: { eventCode: { startsWith: codePrefix } },
    });
    if (createdAutoEventIds.length > 0) {
      await prisma.event.deleteMany({
        where: { id: { in: createdAutoEventIds.splice(0) } },
      });
    }
  });

  afterAll(async () => {
    await prisma.event.deleteMany({
      where: { eventCode: { startsWith: codePrefix } },
    });
    if (createdAutoEventIds.length > 0) {
      await prisma.event.deleteMany({
        where: { id: { in: createdAutoEventIds.splice(0) } },
      });
    }
    await disconnectDatabase();
  });

  describe('POST /api/events', () => {
    it('allows ADMIN to create a new event and persists it in PostgreSQL', async () => {
      const eventDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: `${codePrefix}001`,
          name: 'Tech Summit 2027',
          venue: 'Convention Center',
          category: 'conference',
          eventDate,
          ticketPrice: 149.99,
          seatsAvailable: 300,
        });

      expect(response.status).toBe(201);
      expect(response.body.event).toEqual(
        expect.objectContaining({
          id: expect.any(String),
          eventCode: `${codePrefix}001`,
          name: 'Tech Summit 2027',
          venue: 'Convention Center',
          category: 'conference',
          eventDate,
          ticketPrice: 149.99,
          seatsAvailable: 300,
        })
      );

      const persisted = await prisma.event.findUnique({
        where: { eventCode: `${codePrefix}001` },
      });
      expect(persisted).not.toBeNull();
      expect(Number(persisted?.ticketPrice)).toBe(149.99);
    });

    it('auto-generates unique eventCode values when eventCode is omitted', async () => {
      const eventDate = new Date(Date.now() + 9 * 24 * 60 * 60 * 1000).toISOString();

      const first = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Auto Code Gala 1',
          venue: 'Grand Ballroom',
          category: 'concert',
          eventDate,
          ticketPrice: 80,
          seatsAvailable: 120,
        });

      const second = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Auto Code Gala 2',
          venue: 'Grand Ballroom',
          category: 'concert',
          eventDate,
          ticketPrice: 80,
          seatsAvailable: 120,
        });

      expect(first.status).toBe(201);
      expect(second.status).toBe(201);
      createdAutoEventIds.push(first.body.event.id, second.body.event.id);

      expect(first.body.event.eventCode).toMatch(/^CON-\d{4}-[A-Z2-9]{6}$/);
      expect(second.body.event.eventCode).toMatch(/^CON-\d{4}-[A-Z2-9]{6}$/);
      expect(first.body.event.eventCode).not.toBe(second.body.event.eventCode);

      const persisted = await prisma.event.findUnique({
        where: { id: first.body.event.id },
      });
      expect(persisted?.eventCode).toBe(first.body.event.eventCode);
    });

    it('persists optional venueLink when provided and rejects invalid or unsafe URLs', async () => {
      const eventDate = new Date(Date.now() + 8 * 24 * 60 * 60 * 1000).toISOString();
      const venueLink = 'https://maps.google.com/?q=Convention+Center';

      const validRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: `${codePrefix}LINK`,
          name: 'Map Linked Summit',
          venue: 'Convention Center',
          venueLink,
          category: 'conference',
          eventDate,
          ticketPrice: 499,
          seatsAvailable: 200,
        });

      expect(validRes.status).toBe(201);
      expect(validRes.body.event.venueLink).toBe(venueLink);

      const persisted = await prisma.event.findUnique({
        where: { eventCode: `${codePrefix}LINK` },
      });
      expect(persisted?.venueLink).toBe(venueLink);

      for (const badLink of ['not-a-url', 'javascript:alert(1)']) {
        const invalidRes = await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({
            eventCode: `${codePrefix}BADLINK`,
            name: 'Invalid Link Event',
            venue: 'Hall',
            venueLink: badLink,
            category: 'concert',
            eventDate,
            ticketPrice: 200,
            seatsAvailable: 50,
          });

        expect(invalidRes.status).toBe(400);
        expect(invalidRes.body.error.code).toBe('VALIDATION_ERROR');
      }
    });

    it('rejects duplicate eventCode (case-insensitive) with 409 Conflict', async () => {
      const eventDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();

      const first = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: `${codePrefix}DUP`,
          name: 'Jazz Night',
          venue: 'Blue Note',
          category: 'concert',
          eventDate,
          ticketPrice: 45,
          seatsAvailable: 120,
        });
      expect(first.status).toBe(201);

      const duplicate = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: `${codePrefix.toLowerCase()}dup`,
          name: 'Another Jazz Night',
          venue: 'City Hall',
          category: 'concert',
          eventDate,
          ticketPrice: 60,
          seatsAvailable: 80,
        });

      expect(duplicate.status).toBe(409);
      expect(duplicate.body.error.code).toBe('CONFLICT');
    });

    it('returns 403 Forbidden when a non-admin USER tries to create an event', async () => {
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: `${codePrefix}USER1`,
          name: 'Unauthorized Event',
          venue: 'Nowhere',
          category: 'sports',
          eventDate: new Date(Date.now() + 86400000).toISOString(),
          ticketPrice: 25,
          seatsAvailable: 50,
        });

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('FORBIDDEN');
    });

    it('returns 401 Unauthorized when Authorization header is missing', async () => {
      const response = await request(app)
        .post('/api/events')
        .send({
          eventCode: `${codePrefix}NOAUTH`,
          name: 'No Auth Event',
          venue: 'Arena',
          category: 'theatre',
          eventDate: new Date(Date.now() + 86400000).toISOString(),
          ticketPrice: 30,
          seatsAvailable: 40,
        });

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 400 Validation Error for invalid price, fractional seats, or missing fields', async () => {
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: '',
          name: '',
          venue: 'Arena',
          category: 'concert',
          eventDate: 'not-a-date',
          ticketPrice: -10,
          seatsAvailable: 12.5,
        });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects creating an event with a past eventDate (400)', async () => {
      const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: `${codePrefix}PASTERR`,
          name: 'Past Event Attempt',
          venue: 'Old Venue',
          category: 'concert',
          eventDate: pastDate,
          ticketPrice: 50,
          seatsAvailable: 100,
        });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('BAD_REQUEST');

      const persisted = await prisma.event.findUnique({
        where: { eventCode: `${codePrefix}PASTERR` },
      });
      expect(persisted).toBeNull();
    });
  });

  describe('GET /api/events', () => {
    it('returns only upcoming events ordered chronologically and excludes past events', async () => {
      const pastDate = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
      const soonerFutureDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
      const laterFutureDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000);

      await prisma.event.createMany({
        data: [
          {
            eventCode: `${codePrefix}PAST`,
            name: 'Past Expo',
            venue: 'Old Hall',
            category: 'conference',
            eventDate: pastDate,
            ticketPrice: 20,
            seatsAvailable: 50,
          },
          {
            eventCode: `${codePrefix}LATER`,
            name: 'Later Concert',
            venue: 'Stadium B',
            category: 'concert',
            eventDate: laterFutureDate,
            ticketPrice: 80,
            seatsAvailable: 200,
          },
          {
            eventCode: `${codePrefix}SOONER`,
            name: 'Sooner Play',
            venue: 'Theatre A',
            category: 'theatre',
            eventDate: soonerFutureDate,
            ticketPrice: 55,
            seatsAvailable: 90,
          },
        ],
      });

      const response = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);

      const testEvents = response.body.events.filter((e: { eventCode: string }) =>
        e.eventCode.startsWith(codePrefix)
      );
      expect(testEvents).toHaveLength(2);
      expect(testEvents.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        `${codePrefix}SOONER`,
        `${codePrefix}LATER`,
      ]);
      expect(typeof testEvents[0].ticketPrice).toBe('number');
    });

    it('returns 401 Unauthorized when accessed without a token', async () => {
      const response = await request(app).get('/api/events');

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });
  });
});
