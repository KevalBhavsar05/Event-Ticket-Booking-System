import { Router } from 'express';
import { EventController } from '../controllers/event.controller';
import { authenticate, requireAdmin } from '../middlewares/auth.middleware';
import { validateRequest } from '../middlewares/validateRequest';
import { PrismaEventRepository } from '../repositories/event.repository';
import { EventService } from '../services/event.service';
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
export function createEventRouter(controller?: EventController): Router {
  const eventController =
    controller ?? new EventController(new EventService(new PrismaEventRepository()));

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

  return router;
}

export const eventRouter = createEventRouter();
