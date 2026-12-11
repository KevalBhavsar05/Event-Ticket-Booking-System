import { NextFunction, Request, Response } from 'express';
import { EventService } from '../services/event.service';
import {
  AddSeatsRequestBody,
  CreateEventRequestBody,
  EventIdParams,
  SearchEventsQuery,
  UpdateEventRequestBody,
} from '../validators/event.validator';

/**
 * HTTP controller for event endpoints.
 */
export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (
    req: Request<unknown, unknown, CreateEventRequestBody>,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const event = await this.eventService.createEvent(req.body);
      res.status(201).json({ event });
    } catch (error) {
      next(error);
    }
  };

  listUpcoming = async (
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const events = await this.eventService.getUpcomingEvents();
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  };

  search = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const filters = req.query as unknown as SearchEventsQuery;
      const events = await this.eventService.searchEvents(filters);
      res.status(200).json({ events });
    } catch (error) {
      next(error);
    }
  };

  update = async (
    req: Request<EventIdParams, unknown, UpdateEventRequestBody>,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const event = await this.eventService.updateEvent(req.params.id, req.body);
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  };

  remove = async (
    req: Request<EventIdParams>,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const event = await this.eventService.deleteEvent(req.params.id);
      res.status(200).json({ message: 'Event cancelled successfully', event });
    } catch (error) {
      next(error);
    }
  };

  addSeats = async (
    req: Request<EventIdParams, unknown, AddSeatsRequestBody>,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const event = await this.eventService.addSeats(req.params.id, req.body.seats);
      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  };
}
