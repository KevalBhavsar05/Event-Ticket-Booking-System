import { Router } from 'express';
import { authRouter } from './auth.routes';
import { healthRouter } from './health.routes';

const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/auth', authRouter);

// Upcoming feature routers (to be built via Red-Green-Refactor TDD):
// apiRouter.use('/events', eventRouter);
// apiRouter.use('/bookings', bookingRouter);

export { apiRouter };
