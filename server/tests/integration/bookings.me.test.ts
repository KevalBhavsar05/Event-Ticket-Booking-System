import request from 'supertest';
import { createApp } from '../../src/app';
import { connectDatabase, disconnectDatabase, prisma } from '../../src/config/prisma';

describe('GET /api/bookings/me (integration)', () => {
  const app = createApp();
  const codePrefix = 'MYBK-EVT-';
  const emailDomain = '@my-bookings-test.local';

  let aliceToken: string;
  let bobToken: string;
  let eventOneId: string;
  let eventTwoId: string;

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
        name: 'Alice Buyer',
        email: `alice${emailDomain}`,
        password: 'Password123',
      });
    aliceToken = aliceRes.body.token;

    const bobRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Bob Buyer',
        email: `bob${emailDomain}`,
        password: 'Password123',
      });
    bobToken = bobRes.body.token;

    const eventOne = await prisma.event.create({
      data: {
        eventCode: `${codePrefix}001`,
        name: 'Jazz Gala',
        venue: 'Symphony Hall',
        category: 'concert',
        eventDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        ticketPrice: 60.0,
        seatsAvailable: 100,
      },
    });
    eventOneId = eventOne.id;

    const eventTwo = await prisma.event.create({
      data: {
        eventCode: `${codePrefix}002`,
        name: 'Tech Conference',
        venue: 'Innovation Center',
        category: 'conference',
        eventDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
        ticketPrice: 120.0,
        seatsAvailable: 200,
      },
    });
    eventTwoId = eventTwo.id;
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

  it('returns only the logged-in user bookings ordered newest first with event details', async () => {
    const firstBooking = await request(app)
      .post(`/api/events/${eventOneId}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 2 });
    expect(firstBooking.status).toBe(201);

    // Bob books a separate event — must NOT appear in Alice's list
    const bobBooking = await request(app)
      .post(`/api/events/${eventTwoId}/book`)
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ tickets: 1 });
    expect(bobBooking.status).toBe(201);

    const secondBooking = await request(app)
      .post(`/api/events/${eventTwoId}/book`)
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ tickets: 3 });
    expect(secondBooking.status).toBe(201);

    const response = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${aliceToken}`);

    expect(response.status).toBe(200);
    expect(response.body.bookings).toHaveLength(2);
    expect(response.body.bookings[0].id).toBe(secondBooking.body.booking.id);
    expect(response.body.bookings[0].bookingCode).toBe(secondBooking.body.booking.bookingCode);
    expect(response.body.bookings[0].totalPrice).toBe(360);
    expect(response.body.bookings[0].event.eventCode).toBe(`${codePrefix}002`);
    expect(response.body.bookings[1].id).toBe(firstBooking.body.booking.id);
    expect(response.body.bookings[1].bookingCode).toBe(firstBooking.body.booking.bookingCode);
    expect(response.body.bookings[1].bookingCode).not.toBe(response.body.bookings[0].bookingCode);
    expect(response.body.bookings[1].totalPrice).toBe(120);
    expect(response.body.bookings[1].event.eventCode).toBe(`${codePrefix}001`);
  });

  it('returns an empty bookings array when the user has not booked any events', async () => {
    const response = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${bobToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ bookings: [] });
  });

  it('returns 401 Unauthorized when Authorization header is missing', async () => {
    const response = await request(app).get('/api/bookings/me');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });
});
