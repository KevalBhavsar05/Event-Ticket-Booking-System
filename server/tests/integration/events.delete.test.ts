import request from 'supertest';
import { createApp } from '../../src/app';
import { connectDatabase, disconnectDatabase, prisma } from '../../src/config/prisma';
import { JwtTokenService } from '../../src/services/token.service';

describe('DELETE /api/events/:id (integration)', () => {
  const app = createApp();
  const tokenService = new JwtTokenService();
  const codePrefix = 'DEL-EVT-';
  const emailDomain = '@events-delete-test.local';

  const adminToken = tokenService.sign({
    userId: 'admin-delete-id',
    email: 'admin@events-delete.local',
    role: 'ADMIN',
  });

  const userToken = tokenService.sign({
    userId: 'user-delete-id',
    email: 'user@events-delete.local',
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
    await prisma.user.deleteMany({
      where: { email: { endsWith: emailDomain } },
    });

    const created = await prisma.event.create({
      data: {
        eventCode: `${codePrefix}001`,
        name: 'Event To Delete',
        venue: 'City Hall',
        category: 'theatre',
        eventDate: new Date('2027-11-01T19:00:00.000Z'),
        ticketPrice: 60.0,
        seatsAvailable: 100,
      },
    });
    eventId = created.id;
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

  it('marks event as deleted (soft delete), preserves existing bookings for refunds, and blocks new bookings', async () => {
    // Register a customer and book 2 tickets before organizer cancels the event
    const registerRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Refund Customer',
        email: `buyer${emailDomain}`,
        password: 'Password123',
      });
    const buyerToken = registerRes.body.token;

    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ tickets: 2 });
    expect(bookRes.status).toBe(201);
    const bookingId = bookRes.body.booking.id;

    // Admin cancels/deletes the event
    const response = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Event cancelled successfully');
    expect(response.body.event).toEqual(
      expect.objectContaining({
        id: eventId,
        isDeleted: true,
        deletedAt: expect.any(String),
      })
    );

    // Event row and customer booking MUST remain in PostgreSQL for refund processing
    const persistedEvent = await prisma.event.findUnique({ where: { id: eventId } });
    expect(persistedEvent).not.toBeNull();
    expect(persistedEvent?.isDeleted).toBe(true);
    expect(persistedEvent?.deletedAt).not.toBeNull();

    const persistedBooking = await prisma.booking.findUnique({ where: { id: bookingId } });
    expect(persistedBooking).not.toBeNull();
    expect(persistedBooking?.status).toBe('CONFIRMED');
    expect(persistedBooking?.tickets).toBe(2);

    // Admin can still view the preserved customer booking on the Event Booking Details endpoint
    const adminBookingsRes = await request(app)
      .get(`/api/events/${eventId}/bookings`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminBookingsRes.status).toBe(200);
    expect(adminBookingsRes.body.event.isDeleted).toBe(true);
    expect(adminBookingsRes.body.bookings).toHaveLength(1);
    expect(adminBookingsRes.body.bookings[0].user.email).toBe(`buyer${emailDomain}`);

    // Subsequent bookings on the cancelled event are rejected
    const blockedBookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ tickets: 1 });
    expect(blockedBookRes.status).toBe(400);
    expect(blockedBookRes.body.error.code).toBe('BAD_REQUEST');

    // Deleting an already cancelled event returns 400
    const duplicateCancelRes = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(duplicateCancelRes.status).toBe(400);
    expect(duplicateCancelRes.body.error.code).toBe('BAD_REQUEST');
  });

  it('returns 404 Not Found when event ID does not exist', async () => {
    const response = await request(app)
      .delete('/api/events/00000000-0000-0000-0000-000000000000')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('returns 403 Forbidden when a non-admin USER attempts to delete an event', async () => {
    const response = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');

    const persisted = await prisma.event.findUnique({ where: { id: eventId } });
    expect(persisted).not.toBeNull();
    expect(persisted?.isDeleted).toBe(false);
  });

  it('returns 401 Unauthorized when Authorization header is missing', async () => {
    const response = await request(app).delete(`/api/events/${eventId}`);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });
});
