import request from 'supertest';
import { createApp } from '../../src/app';
import { connectDatabase, disconnectDatabase, prisma } from '../../src/config/prisma';

describe('POST /api/events/:id/book (integration)', () => {
  const app = createApp();
  const codePrefix = 'BOOK-EVT-';
  const emailDomain = '@booking-test.local';

  let userId: string;
  let userToken: string;
  let upcomingEventId: string;
  let pastEventId: string;

  beforeAll(async () => {
    await connectDatabase();
  });

  beforeEach(async () => {
    await prisma.event.deleteMany({
      where: { eventCode: { startsWith: codePrefix } },
    });
    await prisma.user.deleteMany({
      where: { email: { endsWith: emailDomain } },
    });

    const registerRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Ticket Buyer',
        email: `buyer${emailDomain}`,
        password: 'Password123',
      });
    userId = registerRes.body.user.id;
    userToken = registerRes.body.token;

    const upcoming = await prisma.event.create({
      data: {
        eventCode: `${codePrefix}UPCOMING`,
        name: 'Future Rock Show',
        venue: 'Metro Arena',
        category: 'concert',
        eventDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        ticketPrice: 49.99,
        seatsAvailable: 5,
      },
    });
    upcomingEventId = upcoming.id;

    const past = await prisma.event.create({
      data: {
        eventCode: `${codePrefix}PAST`,
        name: 'Past Conference',
        venue: 'Old Expo',
        category: 'conference',
        eventDate: new Date(Date.now() - 24 * 60 * 60 * 1000),
        ticketPrice: 30.0,
        seatsAvailable: 50,
      },
    });
    pastEventId = past.id;
  });

  afterAll(async () => {
    await prisma.event.deleteMany({
      where: { eventCode: { startsWith: codePrefix } },
    });
    await prisma.user.deleteMany({
      where: { email: { endsWith: emailDomain } },
    });
    await disconnectDatabase();
  });

  it('books tickets, stores complete booking record, and decrements seatsAvailable in PostgreSQL', async () => {
    const response = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 3 });

    expect(response.status).toBe(201);
    expect(response.body.booking).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        bookingCode: expect.stringMatching(/^BKG-[A-Z2-9]{8}$/),
        userId,
        eventId: upcomingEventId,
        tickets: 3,
        totalPrice: 149.97,
        bookedAt: expect.any(String),
        status: 'CONFIRMED',
        event: expect.objectContaining({
          id: upcomingEventId,
          seatsAvailable: 2,
        }),
      })
    );

    const updatedEvent = await prisma.event.findUnique({ where: { id: upcomingEventId } });
    expect(updatedEvent?.seatsAvailable).toBe(2);

    const persistedBooking = await prisma.booking.findUnique({
      where: { id: response.body.booking.id },
    });
    expect(persistedBooking).not.toBeNull();
    expect(persistedBooking?.bookingCode).toBe(response.body.booking.bookingCode);
    expect(persistedBooking?.tickets).toBe(3);
    expect(Number(persistedBooking?.totalPrice)).toBe(149.97);
    expect(persistedBooking?.status).toBe('CONFIRMED');
  });

  it('assigns a distinct auto-generated bookingCode to each booking', async () => {
    const first = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });

    const second = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(first.body.booking.bookingCode).toMatch(/^BKG-[A-Z2-9]{8}$/);
    expect(second.body.booking.bookingCode).toMatch(/^BKG-[A-Z2-9]{8}$/);
    expect(first.body.booking.bookingCode).not.toBe(second.body.booking.bookingCode);
  });

  it('allows booking the exact remaining seats and rejects subsequent bookings once sold out', async () => {
    const first = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 5 });

    expect(first.status).toBe(201);
    expect(first.body.booking.event.seatsAvailable).toBe(0);

    const soldOutAttempt = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });

    expect(soldOutAttempt.status).toBe(400);
    expect(soldOutAttempt.body.error.code).toBe('BAD_REQUEST');

    const persisted = await prisma.event.findUnique({ where: { id: upcomingEventId } });
    expect(persisted?.seatsAvailable).toBe(0);
  });

  it('rejects requests exceeding seatsAvailable without changing seatsAvailable', async () => {
    const response = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 6 });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('BAD_REQUEST');

    const persisted = await prisma.event.findUnique({ where: { id: upcomingEventId } });
    expect(persisted?.seatsAvailable).toBe(5);
  });

  it('rejects invalid ticket counts (0, negative, fractional) without changing seatsAvailable', async () => {
    for (const invalidTickets of [0, -3, 2.5]) {
      const response = await request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: invalidTickets });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    }

    const persisted = await prisma.event.findUnique({ where: { id: upcomingEventId } });
    expect(persisted?.seatsAvailable).toBe(5);
  });

  it('rejects booking a past event without changing seatsAvailable', async () => {
    const response = await request(app)
      .post(`/api/events/${pastEventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('BAD_REQUEST');

    const persisted = await prisma.event.findUnique({ where: { id: pastEventId } });
    expect(persisted?.seatsAvailable).toBe(50);
  });

  it('returns 404 Not Found when event does not exist', async () => {
    const response = await request(app)
      .post('/api/events/00000000-0000-0000-0000-000000000000/book')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('returns 401 Unauthorized when Authorization header is missing', async () => {
    const response = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .send({ tickets: 1 });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('prevents overbooking when concurrent requests compete for the last seats', async () => {
    const [first, second] = await Promise.all([
      request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 }),
      request(app)
        .post(`/api/events/${upcomingEventId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 }),
    ]);

    const statuses = [first.status, second.status].sort();
    expect(statuses).toEqual([201, 400]);

    const persisted = await prisma.event.findUnique({ where: { id: upcomingEventId } });
    expect(persisted?.seatsAvailable).toBe(1);
  });
});
