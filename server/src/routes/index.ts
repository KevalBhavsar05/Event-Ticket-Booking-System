import { Router } from 'express';
import { healthRouter } from './health.routes';

const apiRouter = Router();

apiRouter.use('/health', healthRouter);

// Upcoming feature routers (to be built via Red-Green-Refactor TDD):
// apiRouter.use('/auth', authRouter);
// apiRouter.use('/events', eventRouter);
// apiRouter.use('/bookings', bookingRouter);

export { apiRouter };
