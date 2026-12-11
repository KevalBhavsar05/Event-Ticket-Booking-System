import request from 'supertest';
import { createApp } from '../../src/app';
import { connectDatabase, disconnectDatabase, prisma } from '../../src/config/prisma';
import { JwtTokenService } from '../../src/services/token.service';

describe('POST /api/events/:id/add-seats (integration)', () => {
  const app = createApp();
  const tokenService = new JwtTokenService();
  const codePrefix = 'SEAT-EVT-';

  const adminToken = tokenService.sign({
    userId: 'admin-seats-id',
    email: 'admin@events-seats.local',
    role: 'ADMIN',
  });

  const userToken = tokenService.sign({
    userId: 'user-seats-id',
    email: 'user@events-seats.local',
    role: 'USER',
  });

  let eventId: string;

  beforeAll(async () => {
    await connectDatabase();
  });

  beforeEach(async () => {
    await prisma.event.deleteMany({
      where: { eventCode: { startsWith: codePrefix } },
    });

    const created = await prisma.event.create({
      data: {
        eventCode: `${codePrefix}001`,
        name: 'Arena Finals',
        venue: 'Central Arena',
        category: 'sports',
        eventDate: new Date('2027-11-20T18:00:00.000Z'),
        ticketPrice: 85.0,
        seatsAvailable: 100,
      },
    });
    eventId = created.id;
  });

  afterAll(async () => {
    await prisma.event.deleteMany({
      where: { eventCode: { startsWith: codePrefix } },
    });
    await disconnectDatabase();
  });

  it('allows ADMIN to add seats and persists updated seat count in PostgreSQL', async () => {
    const firstRes = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });

    expect(firstRes.status).toBe(200);
    expect(firstRes.body.event.seatsAvailable).toBe(150);

    const secondRes = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 25 });

    expect(secondRes.status).toBe(200);
    expect(secondRes.body.event.seatsAvailable).toBe(175);

    const persisted = await prisma.event.findUnique({ where: { id: eventId } });
    expect(persisted?.seatsAvailable).toBe(175);
  });

  it('returns 400 Validation Error for 0, negative, or fractional seats without altering DB', async () => {
    for (const invalidSeats of [0, -10, 12.5]) {
      const response = await request(app)
        .post(`/api/events/${eventId}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: invalidSeats });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    }

    const persisted = await prisma.event.findUnique({ where: { id: eventId } });
    expect(persisted?.seatsAvailable).toBe(100);
  });

  it('returns 404 Not Found when event ID does not exist', async () => {
    const response = await request(app)
      .post('/api/events/00000000-0000-0000-0000-000000000000/add-seats')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 30 });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('returns 403 Forbidden when a non-admin USER tries to add seats', async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 30 });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');

    const persisted = await prisma.event.findUnique({ where: { id: eventId } });
    expect(persisted?.seatsAvailable).toBe(100);
  });

  it('returns 401 Unauthorized when Authorization header is missing', async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .send({ seats: 30 });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });
});
