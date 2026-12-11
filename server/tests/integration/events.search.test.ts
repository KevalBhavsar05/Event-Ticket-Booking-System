import request from 'supertest';
import { createApp } from '../../src/app';
import { connectDatabase, disconnectDatabase, prisma } from '../../src/config/prisma';
import { JwtTokenService } from '../../src/services/token.service';

describe('GET /api/events/search (integration)', () => {
  const app = createApp();
  const tokenService = new JwtTokenService();
  const codePrefix = 'SRCH-EVT-';

  const userToken = tokenService.sign({
    userId: 'search-user-id',
    email: 'searcher@events-test.local',
    role: 'USER',
  });

  beforeAll(async () => {
    await connectDatabase();
    await prisma.event.deleteMany({
      where: { eventCode: { startsWith: codePrefix } },
    });

    await prisma.event.createMany({
      data: [
        {
          eventCode: `${codePrefix}ROCK`,
          name: 'Midnight Rock Festival',
          venue: 'Grand Arena Downtown',
          category: 'concert',
          eventDate: new Date('2027-05-10T19:00:00.000Z'),
          ticketPrice: 120.0,
          seatsAvailable: 200,
        },
        {
          eventCode: `${codePrefix}JAZZ`,
          name: 'Acoustic Jazz Evening',
          venue: 'Blue Note Lounge',
          category: 'concert',
          eventDate: new Date('2027-06-15T20:00:00.000Z'),
          ticketPrice: 45.0,
          seatsAvailable: 80,
        },
        {
          eventCode: `${codePrefix}CONF`,
          name: 'Cloud Architecture Summit',
          venue: 'Grand Arena Downtown',
          category: 'conference',
          eventDate: new Date('2027-07-20T09:00:00.000Z'),
          ticketPrice: 250.0,
          seatsAvailable: 500,
        },
        {
          eventCode: `${codePrefix}SPORT`,
          name: 'City Championship Final',
          venue: 'National Stadium',
          category: 'sports',
          eventDate: new Date('2027-08-05T17:30:00.000Z'),
          ticketPrice: 75.0,
          seatsAvailable: 1000,
        },
        {
          eventCode: `${codePrefix}PAST`,
          name: 'Old Rock Show',
          venue: 'Grand Arena Downtown',
          category: 'concert',
          eventDate: new Date('2025-01-10T19:00:00.000Z'),
          ticketPrice: 60.0,
          seatsAvailable: 50,
        },
      ],
    });
  });

  afterAll(async () => {
    await prisma.event.deleteMany({
      where: { eventCode: { startsWith: codePrefix } },
    });
    await disconnectDatabase();
  });

  const filterSeeded = (events: Array<{ eventCode: string }>) =>
    events.filter((e) => e.eventCode.startsWith(codePrefix));

  it('searches upcoming events by name (case-insensitive partial match)', async () => {
    const response = await request(app)
      .get('/api/events/search')
      .query({ name: 'rock' })
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    const matched = filterSeeded(response.body.events);
    expect(matched.map((e) => e.eventCode)).toEqual([`${codePrefix}ROCK`]);
  });

  it('searches events by venue (case-insensitive partial match)', async () => {
    const response = await request(app)
      .get('/api/events/search')
      .query({ venue: 'grand arena' })
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    const matched = filterSeeded(response.body.events);
    expect(matched.map((e) => e.eventCode)).toEqual([
      `${codePrefix}ROCK`,
      `${codePrefix}CONF`,
    ]);
  });

  it('searches events by category (case-insensitive)', async () => {
    const response = await request(app)
      .get('/api/events/search')
      .query({ category: 'CONCERT' })
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    const matched = filterSeeded(response.body.events);
    expect(matched.map((e) => e.eventCode)).toEqual([
      `${codePrefix}ROCK`,
      `${codePrefix}JAZZ`,
    ]);
  });

  it('searches events by date range (including date-only YYYY-MM-DD endDate)', async () => {
    const response = await request(app)
      .get('/api/events/search')
      .query({
        startDate: '2027-06-01',
        endDate: '2027-07-20',
      })
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    const matched = filterSeeded(response.body.events);
    expect(matched.map((e) => e.eventCode)).toEqual([
      `${codePrefix}JAZZ`,
      `${codePrefix}CONF`,
    ]);
  });

  it('searches events by price range (minPrice and maxPrice)', async () => {
    const response = await request(app)
      .get('/api/events/search')
      .query({
        minPrice: '50',
        maxPrice: '150',
      })
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    const matched = filterSeeded(response.body.events);
    expect(matched.map((e) => e.eventCode)).toEqual([
      `${codePrefix}ROCK`,
      `${codePrefix}SPORT`,
    ]);
  });

  it('combines multiple filters (category + venue + price range) and ignores blank params', async () => {
    const response = await request(app)
      .get('/api/events/search')
      .query({
        category: 'concert',
        venue: 'blue note',
        minPrice: '20',
        maxPrice: '60',
        name: '',
      })
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    const matched = filterSeeded(response.body.events);
    expect(matched.map((e) => e.eventCode)).toEqual([`${codePrefix}JAZZ`]);
  });

  it('returns 400 when minPrice is greater than maxPrice', async () => {
    const response = await request(app)
      .get('/api/events/search')
      .query({ minPrice: '200', maxPrice: '50' })
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 400 when startDate is after endDate or invalid', async () => {
    const response = await request(app)
      .get('/api/events/search')
      .query({ startDate: '2027-09-01', endDate: '2027-08-01' })
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('sorts search results by date, price, name, and recently added', async () => {
    const byDateDesc = await request(app)
      .get('/api/events/search')
      .query({ sortBy: 'date_desc' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(byDateDesc.status).toBe(200);
    expect(filterSeeded(byDateDesc.body.events).map((e) => e.eventCode)).toEqual([
      `${codePrefix}SPORT`,
      `${codePrefix}CONF`,
      `${codePrefix}JAZZ`,
      `${codePrefix}ROCK`,
    ]);

    const byPriceAsc = await request(app)
      .get('/api/events/search')
      .query({ sortBy: 'price_asc' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(byPriceAsc.status).toBe(200);
    expect(filterSeeded(byPriceAsc.body.events).map((e) => e.eventCode)).toEqual([
      `${codePrefix}JAZZ`,
      `${codePrefix}SPORT`,
      `${codePrefix}ROCK`,
      `${codePrefix}CONF`,
    ]);

    const byPriceDesc = await request(app)
      .get('/api/events/search')
      .query({ sortBy: 'price_desc' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(byPriceDesc.status).toBe(200);
    expect(filterSeeded(byPriceDesc.body.events).map((e) => e.eventCode)).toEqual([
      `${codePrefix}CONF`,
      `${codePrefix}ROCK`,
      `${codePrefix}SPORT`,
      `${codePrefix}JAZZ`,
    ]);

    const byNameAsc = await request(app)
      .get('/api/events/search')
      .query({ sortBy: 'name_asc' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(byNameAsc.status).toBe(200);
    expect(filterSeeded(byNameAsc.body.events).map((e) => e.eventCode)).toEqual([
      `${codePrefix}JAZZ`,
      `${codePrefix}SPORT`,
      `${codePrefix}CONF`,
      `${codePrefix}ROCK`,
    ]);

    const byRecentlyAdded = await request(app)
      .get('/api/events/search')
      .query({ sortBy: 'recently_added' })
      .set('Authorization', `Bearer ${userToken}`);
    expect(byRecentlyAdded.status).toBe(200);
    expect(filterSeeded(byRecentlyAdded.body.events)).toHaveLength(4);
  });

  it('returns 400 when sortBy is invalid', async () => {
    const response = await request(app)
      .get('/api/events/search')
      .query({ sortBy: 'invalid_sort' })
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 401 when Authorization header is missing', async () => {
    const response = await request(app).get('/api/events/search').query({ name: 'rock' });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });
});
