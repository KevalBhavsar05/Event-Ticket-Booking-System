import { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError';
import { BookingService } from '../services/booking.service';
import { BookTicketsRequestBody } from '../validators/booking.validator';
import { EventIdParams } from '../validators/event.validator';

/**
 * HTTP controller for booking endpoints.
 */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (
    req: Request<EventIdParams, unknown, BookTicketsRequestBody>,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user) {
        throw new UnauthorizedError('Authentication required');
      }
      const booking = await this.bookingService.bookTickets(
        req.user.userId,
        req.params.id,
        req.body.tickets
      );
      res.status(201).json({ booking });
    } catch (error) {
      next(error);
    }
  };

  listMyBookings = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user) {
        throw new UnauthorizedError('Authentication required');
      }
      const bookings = await this.bookingService.getUserBookings(req.user.userId);
      res.status(200).json({ bookings });
    } catch (error) {
      next(error);
    }
  };
}
