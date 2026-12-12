import request from 'supertest';
import { createApp } from '../../src/app';
import { connectDatabase, disconnectDatabase, prisma } from '../../src/config/prisma';
import { JwtTokenService } from '../../src/services/token.service';

describe('POST /api/bookings/:id/cancel (integration)', () => {
  const app = createApp();
  const tokenService = new JwtTokenService();
  const codePrefix = 'CNCL-EVT-';
  const emailDomain = '@cancel-booking-test.local';

  let ownerId: string;
  let ownerToken: string;
  let otherUserToken: string;
  let adminToken: string;
  let upcomingEventId: string;
  let bookingId: string;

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

    const ownerRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Booking Owner',
        email: `owner${emailDomain}`,
        password: 'Password123',
      });
    ownerId = ownerRes.body.user.id;
    ownerToken = ownerRes.body.token;

    const otherRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Other User',
        email: `other${emailDomain}`,
        password: 'Password123',
      });
    otherUserToken = otherRes.body.token;

    adminToken = tokenService.sign({
      userId: 'separate-admin-id',
      email: `admin${emailDomain}`,
      role: 'ADMIN',
    });

    const event = await prisma.event.create({
      data: {
        eventCode: `${codePrefix}001`,
        name: 'Upcoming Opera',
        venue: 'Royal Theatre',
        category: 'theatre',
        eventDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        ticketPrice: 100.0,
        seatsAvailable: 20,
      },
    });
    upcomingEventId = event.id;

    const bookRes = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ tickets: 4 });
    bookingId = bookRes.body.booking.id;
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

  it('cancels booking, marks status CANCELLED, and returns tickets to seatsAvailable', async () => {
    const response = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(response.status).toBe(200);
    expect(response.body.booking).toEqual(
      expect.objectContaining({
        id: bookingId,
        userId: ownerId,
        tickets: 4,
        status: 'CANCELLED',
        event: expect.objectContaining({
          id: upcomingEventId,
          seatsAvailable: 20,
        }),
      })
    );

    const persistedBooking = await prisma.booking.findUnique({ where: { id: bookingId } });
    expect(persistedBooking?.status).toBe('CANCELLED');

    const persistedEvent = await prisma.event.findUnique({ where: { id: upcomingEventId } });
    expect(persistedEvent?.seatsAvailable).toBe(20);
  });

  it('rejects cancelling a booking twice without returning seats a second time', async () => {
    const first = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${ownerToken}`);
    expect(first.status).toBe(200);

    const second = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(second.status).toBe(400);
    expect(second.body.error.code).toBe('BAD_REQUEST');

    const persistedEvent = await prisma.event.findUnique({ where: { id: upcomingEventId } });
    expect(persistedEvent?.seatsAvailable).toBe(20);
  });

  it('returns 403 Forbidden when another user or even a different ADMIN tries to cancel the booking', async () => {
    const otherRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${otherUserToken}`);
    expect(otherRes.status).toBe(403);
    expect(otherRes.body.error.code).toBe('FORBIDDEN');

    const adminRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminRes.status).toBe(403);
    expect(adminRes.body.error.code).toBe('FORBIDDEN');

    const persistedBooking = await prisma.booking.findUnique({ where: { id: bookingId } });
    expect(persistedBooking?.status).toBe('CONFIRMED');

    const persistedEvent = await prisma.event.findUnique({ where: { id: upcomingEventId } });
    expect(persistedEvent?.seatsAvailable).toBe(16);
  });

  it('rejects cancelling a booking after the event has already started', async () => {
    await prisma.event.update({
      where: { id: upcomingEventId },
      data: { eventDate: new Date(Date.now() - 60 * 60 * 1000) },
    });

    const response = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('BAD_REQUEST');

    const persistedBooking = await prisma.booking.findUnique({ where: { id: bookingId } });
    expect(persistedBooking?.status).toBe('CONFIRMED');

    const persistedEvent = await prisma.event.findUnique({ where: { id: upcomingEventId } });
    expect(persistedEvent?.seatsAvailable).toBe(16);
  });

  it('returns 404 Not Found when booking ID does not exist', async () => {
    const response = await request(app)
      .post('/api/bookings/00000000-0000-0000-0000-000000000000/cancel')
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('returns 401 Unauthorized when Authorization header is missing', async () => {
    const response = await request(app).post(`/api/bookings/${bookingId}/cancel`);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('prevents double seat refunds under concurrent cancel requests', async () => {
    const [first, second] = await Promise.all([
      request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${ownerToken}`),
      request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${ownerToken}`),
    ]);

    const statuses = [first.status, second.status].sort();
    expect(statuses).toEqual([200, 400]);

    const persistedEvent = await prisma.event.findUnique({ where: { id: upcomingEventId } });
    expect(persistedEvent?.seatsAvailable).toBe(20);
  });
});
