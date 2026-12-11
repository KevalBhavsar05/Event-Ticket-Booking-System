import { Router } from 'express';
import { BookingController } from '../controllers/booking.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { PrismaBookingRepository } from '../repositories/booking.repository';
import { PrismaEventRepository } from '../repositories/event.repository';
import { BookingService } from '../services/booking.service';

/**
 * Factory for the bookings router allowing dependency injection in tests.
 */
export function createBookingRouter(controller?: BookingController): Router {
  const bookingController =
    controller ??
    new BookingController(
      new BookingService(new PrismaBookingRepository(), new PrismaEventRepository())
    );

  const router = Router();
  router.get('/me', authenticate, bookingController.listMyBookings);
  return router;
}

export const bookingRouter = createBookingRouter();
