import request from 'supertest';
import { createApp } from '../../src/app';
import { connectDatabase, disconnectDatabase, prisma } from '../../src/config/prisma';
import { JwtTokenService } from '../../src/services/token.service';

describe('DELETE /api/events/:id (integration)', () => {
  const app = createApp();
  const tokenService = new JwtTokenService();
  const codePrefix = 'DEL-EVT-';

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
    await disconnectDatabase();
  });

  it('allows ADMIN to delete an event and removes it from PostgreSQL', async () => {
    const response = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      message: 'Event deleted successfully',
    });

    const persisted = await prisma.event.findUnique({ where: { id: eventId } });
    expect(persisted).toBeNull();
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
  });

  it('returns 401 Unauthorized when Authorization header is missing', async () => {
    const response = await request(app).delete(`/api/events/${eventId}`);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });
});
