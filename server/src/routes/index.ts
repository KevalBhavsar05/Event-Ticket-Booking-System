import { Router } from 'express';
import { authRouter } from './auth.routes';
import { eventRouter } from './event.routes';
import { healthRouter } from './health.routes';

const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);
apiRouter.use('/events', eventRouter);

// Upcoming feature routers (to be built via Red-Green-Refactor TDD):
// apiRouter.use('/bookings', bookingRouter);

export { apiRouter };
