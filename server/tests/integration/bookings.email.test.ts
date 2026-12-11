import express from 'express';
import request from 'supertest';
import { createTestMailTransporter } from '../../src/config/mailer';
import { connectDatabase, disconnectDatabase, prisma } from '../../src/config/prisma';
import { AuthController } from '../../src/controllers/auth.controller';
import { BookingController } from '../../src/controllers/booking.controller';
import { EventController } from '../../src/controllers/event.controller';
import { errorHandler } from '../../src/middlewares/errorHandler';
import { PrismaBookingRepository } from '../../src/repositories/booking.repository';
import { PrismaEventRepository } from '../../src/repositories/event.repository';
import { PrismaUserRepository } from '../../src/repositories/user.repository';
import { createAuthRouter } from '../../src/routes/auth.routes';
import { createBookingRouter } from '../../src/routes/booking.routes';
import { createEventRouter } from '../../src/routes/event.routes';
import { AuthService } from '../../src/services/auth.service';
import { BookingService } from '../../src/services/booking.service';
import { EventService } from '../../src/services/event.service';
import {
  IMailService,
  NodemailerMailService,
  SendMailInput,
} from '../../src/services/mail.service';
import { BcryptPasswordService } from '../../src/services/password.service';
import { JwtTokenService } from '../../src/services/token.service';

describe('Booking & Cancellation Email Notifications (integration)', () => {
  const sentMessages: Array<{ input: SendMailInput; rawMessage?: string }> = [];
  const realTestMailer = new NodemailerMailService(
    createTestMailTransporter(),
    'EventPulse <no-reply@eventpulse.local>',
    'test'
  );
  const capturingMailService: IMailService = {
    async sendMail(input) {
      const result = await realTestMailer.sendMail(input);
      sentMessages.push({ input, rawMessage: result.rawMessage });
      return result;
    },
    verifyConnection: () => realTestMailer.verifyConnection(),
  };

  const userRepository = new PrismaUserRepository();
  const eventRepository = new PrismaEventRepository();
  const bookingRepository = new PrismaBookingRepository();

  const authService = new AuthService(
    userRepository,
    new BcryptPasswordService(),
    new JwtTokenService(),
    capturingMailService
  );
  const bookingController = new BookingController(
    new BookingService(bookingRepository, eventRepository, userRepository, capturingMailService)
  );
  const eventController = new EventController(new EventService(eventRepository));

  const app = express();
  app.use(express.json());
  app.use('/api/auth', createAuthRouter(new AuthController(authService)));
  app.use('/api/events', createEventRouter(eventController, bookingController));
  app.use('/api/bookings', createBookingRouter(bookingController));
  app.use(errorHandler);

  const codePrefix = 'MAIL-BK-';
  const emailDomain = '@booking-email-test.local';
  const userEmail = `attendee${emailDomain}`;

  let userToken: string;
  let eventId: string;

  beforeAll(async () => {
    await connectDatabase();
  });

  beforeEach(async () => {
    sentMessages.length = 0;
    await prisma.event.deleteMany({
      where: { eventCode: { startsWith: codePrefix } },
    });
    await prisma.user.deleteMany({
      where: { email: { endsWith: emailDomain } },
    });

    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'Email Attendee',
      email: userEmail,
      password: 'Password123',
    });
    userToken = registerRes.body.token;

    const event = await prisma.event.create({
      data: {
        eventCode: `${codePrefix}001`,
        name: 'Symphony Under Stars',
        venue: 'City Amphitheatre',
        venueLink: 'https://maps.google.com/?q=City+Amphitheatre',
        category: 'concert',
        eventDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        ticketPrice: 750,
        seatsAvailable: 20,
      },
    });
    eventId = event.id;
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

  it('sends booking confirmation email on POST /api/events/:id/book and cancellation email on POST /api/bookings/:id/cancel', async () => {
    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(bookRes.status).toBe(201);
    const { id: bookingId, bookingCode } = bookRes.body.booking;

    expect(sentMessages).toHaveLength(1);
    expect(sentMessages[0].input.to).toBe(userEmail);
    expect(sentMessages[0].input.subject).toContain('Booking Confirmed');
    expect(sentMessages[0].input.subject).toContain(bookingCode);
    expect(sentMessages[0].input.text).toContain('Symphony Under Stars');
    expect(sentMessages[0].input.text).toContain('₹1,500.00');
    expect(sentMessages[0].input.html).toContain(bookingCode);

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(cancelRes.status).toBe(200);

    expect(sentMessages).toHaveLength(2);
    expect(sentMessages[1].input.to).toBe(userEmail);
    expect(sentMessages[1].input.subject).toContain('Booking Cancelled');
    expect(sentMessages[1].input.subject).toContain(bookingCode);
    expect(sentMessages[1].input.text).toContain('Symphony Under Stars');
    expect(sentMessages[1].input.text).toContain('₹1,500.00');
    expect(sentMessages[1].input.html).toContain(bookingCode);
  });
});
