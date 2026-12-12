import request from 'supertest';
import { createApp } from '../../src/app';
import { connectDatabase, disconnectDatabase, prisma } from '../../src/config/prisma';
import { JwtTokenService } from '../../src/services/token.service';

describe('Admin Booking Metrics & Event Booking Details API (integration)', () => {
  const app = createApp();
  const tokenService = new JwtTokenService();
  const codePrefix = 'ADM-MET-';
  const emailDomain = '@admin-metrics-test.local';

  const adminToken = tokenService.sign({
    userId: 'admin-metrics-id',
    email: 'admin@admin-metrics-test.local',
    role: 'ADMIN',
  });

  let aliceToken: string;
  let bobToken: string;
  let upcomingEventId: string;
  let completedEventId: string;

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

    const aliceRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Alice Customer',
        email: `alice${emailDomain}`,
        password: 'Password123',
      });
    aliceToken = aliceRes.body.token;

    const bobRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Bob Customer',
        email: `bob${emailDomain}`,
        password: 'Password123',
      });
    bobToken = bobRes.body.token;

    const upcoming = await prisma.event.create({
      data: {
        eventCode: `${codePrefix}UP`,
        name: 'Metrics Rock Concert',
        venue: 'Grand Arena',
        venueLink: 'https://maps.google.com/?q=Grand+Arena',
        category: 'concert',
        eventDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        ticketPrice: 500,
        seatsAvailable: 50,
      },
    });
    upcomingEventId = upcoming.id;

    const completed = await prisma.event.create({
      data: {
        eventCode: `${codePrefix}DONE`,
        name: 'Completed Tech Summit',
        venue: 'Old Expo',
        category: 'conference',
        eventDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        ticketPrice: 1000,
        seatsAvailable: 10,
      },
    });
    completedEventId = completed.id;

    // Seed one confirmed and one cancelled booking on upcomingEvent
    const aliceBooking = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 2 });
    expect(aliceBooking.status).toBe(201);

    const bobBooking = await request(app)
      .post(`/api/events/${upcomingEventId}/book`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ tickets: 3 });
    expect(bobBooking.status).toBe(201);

    const cancelBob = await request(app)
      .post(`/api/bookings/${bobBooking.body.booking.id}/cancel`)
      .set('Authorization', `Bearer ${bobToken}`);
    expect(cancelBob.status).toBe(200);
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

  describe('GET /api/bookings/metrics', () => {
    it('returns global booking metrics, completed events count, and event-wise breakdown for ADMIN', async () => {
      const response = await request(app)
        .get('/api/bookings/metrics')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      const { metrics } = response.body;
      expect(metrics.totalBookings).toBeGreaterThanOrEqual(2);
      expect(metrics.confirmedBookings).toBeGreaterThanOrEqual(1);
      expect(metrics.cancelledBookings).toBeGreaterThanOrEqual(1);
      expect(metrics.completedEvents).toBeGreaterThanOrEqual(1);

      const upcomingRow = metrics.eventWiseBookings.find(
        (item: { eventId: string }) => item.eventId === upcomingEventId
      );
      expect(upcomingRow).toEqual(
        expect.objectContaining({
          eventId: upcomingEventId,
          eventCode: `${codePrefix}UP`,
          isCompleted: false,
          totalBookings: 2,
          confirmedBookings: 1,
          cancelledBookings: 1,
          ticketsBooked: 2,
          revenue: 1000,
        })
      );

      const completedRow = metrics.eventWiseBookings.find(
        (item: { eventId: string }) => item.eventId === completedEventId
      );
      expect(completedRow).toEqual(
        expect.objectContaining({
          eventId: completedEventId,
          eventCode: `${codePrefix}DONE`,
          isCompleted: true,
          totalBookings: 0,
        })
      );
    });

    it('returns 403 Forbidden for a regular USER', async () => {
      const response = await request(app)
        .get('/api/bookings/metrics')
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('FORBIDDEN');
    });

    it('returns 401 Unauthorized when Authorization header is missing', async () => {
      const response = await request(app).get('/api/bookings/metrics');

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });
  });

  describe('GET /api/events/:id/bookings', () => {
    it('returns event info, summary metrics, and individual bookings with customer details for ADMIN', async () => {
      const response = await request(app)
        .get(`/api/events/${upcomingEventId}/bookings`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.event).toEqual(
        expect.objectContaining({
          id: upcomingEventId,
          eventCode: `${codePrefix}UP`,
          name: 'Metrics Rock Concert',
          venueLink: 'https://maps.google.com/?q=Grand+Arena',
        })
      );
      expect(response.body.summary).toEqual({
        isDeleted: false,
        isCompleted: false,
        totalBookings: 2,
        confirmedBookings: 1,
        cancelledBookings: 1,
        ticketsBooked: 2,
        revenue: 1000,
      });
      expect(response.body.bookings).toHaveLength(2);
      expect(response.body.bookings[0]).toEqual(
        expect.objectContaining({
          bookingCode: expect.stringMatching(/^BKG-[A-Z2-9]{8}$/),
          user: expect.objectContaining({
            name: 'Bob Customer',
            email: `bob${emailDomain}`,
          }),
          status: 'CANCELLED',
          tickets: 3,
          totalPrice: 1500,
        })
      );
      expect(response.body.bookings[1]).toEqual(
        expect.objectContaining({
          bookingCode: expect.stringMatching(/^BKG-[A-Z2-9]{8}$/),
          user: expect.objectContaining({
            name: 'Alice Customer',
            email: `alice${emailDomain}`,
          }),
          status: 'CONFIRMED',
          tickets: 2,
          totalPrice: 1000,
        })
      );
    });

    it('returns 404 Not Found when event does not exist', async () => {
      const response = await request(app)
        .get('/api/events/00000000-0000-0000-0000-000000000000/bookings')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('NOT_FOUND');
    });

    it('returns 403 Forbidden when a non-admin USER accesses event bookings', async () => {
      const response = await request(app)
        .get(`/api/events/${upcomingEventId}/bookings`)
        .set('Authorization', `Bearer ${aliceToken}`);

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('FORBIDDEN');
    });

    it('returns 401 Unauthorized when Authorization header is missing', async () => {
      const response = await request(app).get(`/api/events/${upcomingEventId}/bookings`);

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });
  });
});
