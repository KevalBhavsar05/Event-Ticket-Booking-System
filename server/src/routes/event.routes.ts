import { Router } from 'express';
import { BookingController } from '../controllers/booking.controller';
import { EventController } from '../controllers/event.controller';
import { authenticate, requireAdmin } from '../middlewares/auth.middleware';
import { validateRequest } from '../middlewares/validateRequest';
import { PrismaBookingRepository } from '../repositories/booking.repository';
import { PrismaEventRepository } from '../repositories/event.repository';
import { PrismaUserRepository } from '../repositories/user.repository';
import { BookingService } from '../services/booking.service';
import { EventService } from '../services/event.service';
import { createDefaultMailService } from '../services/mail.service';
import { bookTicketsSchema } from '../validators/booking.validator';
import {
  addSeatsSchema,
  createEventSchema,
  eventIdParamSchema,
  searchEventsQuerySchema,
  updateEventSchema,
} from '../validators/event.validator';

/**
 * Factory for the events router allowing dependency injection in tests.
 */
export function createEventRouter(
  controller?: EventController,
  bookingController?: BookingController
): Router {
  const eventRepository = new PrismaEventRepository();
  const eventController = controller ?? new EventController(new EventService(eventRepository));
  const resolvedBookingController =
    bookingController ??
    new BookingController(
      new BookingService(
        new PrismaBookingRepository(),
        eventRepository,
        new PrismaUserRepository(),
        createDefaultMailService()
      )
    );

  const router = Router();

  router.post(
    '/',
    authenticate,
    requireAdmin,
    validateRequest({ body: createEventSchema }),
    eventController.create
  );
  router.get('/', authenticate, eventController.listUpcoming);
  router.get(
    '/search',
    authenticate,
    validateRequest({ query: searchEventsQuerySchema }),
    eventController.search
  );
  router.put(
    '/:id',
    authenticate,
    requireAdmin,
    validateRequest({ params: eventIdParamSchema, body: updateEventSchema }),
    eventController.update
  );
  router.delete(
    '/:id',
    authenticate,
    requireAdmin,
    validateRequest({ params: eventIdParamSchema }),
    eventController.remove
  );
  router.post(
    '/:id/add-seats',
    authenticate,
    requireAdmin,
    validateRequest({ params: eventIdParamSchema, body: addSeatsSchema }),
    eventController.addSeats
  );
  router.post(
    '/:id/book',
    authenticate,
    validateRequest({ params: eventIdParamSchema, body: bookTicketsSchema }),
    resolvedBookingController.book
  );
  router.get(
    '/:id/bookings',
    authenticate,
    requireAdmin,
    validateRequest({ params: eventIdParamSchema }),
    resolvedBookingController.listEventBookings
  );

  return router;
}

export const eventRouter = createEventRouter();
