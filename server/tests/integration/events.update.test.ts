import request from 'supertest';
import { createApp } from '../../src/app';
import { connectDatabase, disconnectDatabase, prisma } from '../../src/config/prisma';
import { JwtTokenService } from '../../src/services/token.service';

describe('PUT /api/events/:id (integration)', () => {
  const app = createApp();
  const tokenService = new JwtTokenService();
  const codePrefix = 'UPD-EVT-';

  const adminToken = tokenService.sign({
    userId: 'admin-update-id',
    email: 'admin@events-update.local',
    role: 'ADMIN',
  });

  const userToken = tokenService.sign({
    userId: 'user-update-id',
    email: 'user@events-update.local',
    role: 'USER',
  });

  let eventId: string;
  let otherEventCode: string;

  beforeAll(async () => {
    await connectDatabase();
  });

  beforeEach(async () => {
    await prisma.event.deleteMany({
      where: { eventCode: { startsWith: codePrefix } },
    });

    const primary = await prisma.event.create({
      data: {
        eventCode: `${codePrefix}001`,
        name: 'Original Concert',
        venue: 'Old Venue',
        category: 'concert',
        eventDate: new Date('2027-09-10T18:00:00.000Z'),
        ticketPrice: 75.0,
        seatsAvailable: 150,
      },
    });
    eventId = primary.id;

    otherEventCode = `${codePrefix}002`;
    await prisma.event.create({
      data: {
        eventCode: otherEventCode,
        name: 'Competing Expo',
        venue: 'Expo Center',
        category: 'conference',
        eventDate: new Date('2027-10-15T10:00:00.000Z'),
        ticketPrice: 120.0,
        seatsAvailable: 400,
      },
    });
  });

  afterAll(async () => {
    await prisma.event.deleteMany({
      where: { eventCode: { startsWith: codePrefix } },
    });
    await disconnectDatabase();
  });

  it('allows ADMIN to update event fields and persists changes in PostgreSQL', async () => {
    const newDate = '2027-09-15T20:00:00.000Z';

    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: `${codePrefix}001`,
        name: 'Updated Concert Live',
        venue: 'Grand Hall',
        ticketPrice: 95.5,
        eventDate: newDate,
      });

    expect(response.status).toBe(200);
    expect(response.body.event).toEqual(
      expect.objectContaining({
        id: eventId,
        eventCode: `${codePrefix}001`,
        name: 'Updated Concert Live',
        venue: 'Grand Hall',
        category: 'concert',
        eventDate: newDate,
        ticketPrice: 95.5,
        seatsAvailable: 150,
      })
    );

    const persisted = await prisma.event.findUnique({ where: { id: eventId } });
    expect(persisted?.name).toBe('Updated Concert Live');
    expect(Number(persisted?.ticketPrice)).toBe(95.5);
  });

  it('allows ADMIN to set, update, and clear venueLink on an event', async () => {
    const mapsUrl = 'https://maps.google.com/?q=Grand+Hall';

    const setRes = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ venueLink: mapsUrl });

    expect(setRes.status).toBe(200);
    expect(setRes.body.event.venueLink).toBe(mapsUrl);

    const clearRes = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ venueLink: '' });

    expect(clearRes.status).toBe(200);
    expect(clearRes.body.event.venueLink).toBeNull();

    const persisted = await prisma.event.findUnique({ where: { id: eventId } });
    expect(persisted?.venueLink).toBeNull();
  });

  it('rejects updating eventCode to a code already used by another event (409)', async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: otherEventCode.toLowerCase(),
      });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('CONFLICT');
  });

  it('returns 404 Not Found when event ID does not exist', async () => {
    const response = await request(app)
      .put('/api/events/00000000-0000-0000-0000-000000000000')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Ghost Event' });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('returns 403 Forbidden when a regular USER tries to update an event', async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Unauthorized Update' });

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it('returns 401 Unauthorized when Authorization header is missing', async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .send({ name: 'No Auth Update' });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('returns 400 Validation Error when body is empty or fields are invalid', async () => {
    const emptyRes = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});

    expect(emptyRes.status).toBe(400);
    expect(emptyRes.body.error.code).toBe('VALIDATION_ERROR');

    const invalidRes = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: -50, seatsAvailable: 3.7 });

    expect(invalidRes.status).toBe(400);
    expect(invalidRes.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects updating eventDate to a past date (400)', async () => {
    const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventDate: pastDate });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('BAD_REQUEST');
  });
});
