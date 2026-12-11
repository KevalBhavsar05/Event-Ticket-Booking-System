import { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError';
import { BookingService } from '../services/booking.service';
import {
  BookingIdParams,
  BookTicketsRequestBody,
} from '../validators/booking.validator';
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
      const userId = this.getAuthenticatedUserId(req);
      const booking = await this.bookingService.bookTickets(
        userId,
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
      const userId = this.getAuthenticatedUserId(req);
      const bookings = await this.bookingService.getUserBookings(userId);
      res.status(200).json({ bookings });
    } catch (error) {
      next(error);
    }
  };

  cancel = async (
    req: Request<BookingIdParams>,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const userId = this.getAuthenticatedUserId(req);
      const booking = await this.bookingService.cancelBooking(userId, req.params.id);
      res.status(200).json({ booking });
    } catch (error) {
      next(error);
    }
  };

  getAdminMetrics = async (
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const metrics = await this.bookingService.getAdminBookingMetrics();
      res.status(200).json({ metrics });
    } catch (error) {
      next(error);
    }
  };

  listEventBookings = async (
    req: Request<EventIdParams>,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const result = await this.bookingService.getEventBookingsForAdmin(req.params.id);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  private getAuthenticatedUserId(req: Request<any, any, any, any>): string {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    return req.user.userId;
  }
}
