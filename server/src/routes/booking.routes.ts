import { Router } from 'express';
import { BookingController } from '../controllers/booking.controller';
import { authenticate, requireAdmin } from '../middlewares/auth.middleware';
import { validateRequest } from '../middlewares/validateRequest';
import { PrismaBookingRepository } from '../repositories/booking.repository';
import { PrismaEventRepository } from '../repositories/event.repository';
import { PrismaUserRepository } from '../repositories/user.repository';
import { BookingService } from '../services/booking.service';
import { createDefaultMailService } from '../services/mail.service';
import { bookingIdParamSchema } from '../validators/booking.validator';

/**
 * Factory for the bookings router allowing dependency injection in tests.
 */
export function createBookingRouter(controller?: BookingController): Router {
  const bookingController =
    controller ??
    new BookingController(
      new BookingService(
        new PrismaBookingRepository(),
        new PrismaEventRepository(),
        new PrismaUserRepository(),
        createDefaultMailService()
      )
    );

  const router = Router();
  router.get('/me', authenticate, bookingController.listMyBookings);
  router.get('/metrics', authenticate, requireAdmin, bookingController.getAdminMetrics);
  router.post(
    '/:id/cancel',
    authenticate,
    validateRequest({ params: bookingIdParamSchema }),
    bookingController.cancel
  );
  return router;
}

export const bookingRouter = createBookingRouter();
