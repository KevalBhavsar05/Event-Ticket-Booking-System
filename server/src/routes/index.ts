import { Router } from 'express';

const apiRouter = Router();

// Feature routers will be mounted here following TDD cycles:
// apiRouter.use('/health', healthRouter);
// apiRouter.use('/auth', authRouter);
// apiRouter.use('/events', eventRouter);
// apiRouter.use('/bookings', bookingRouter);

export { apiRouter };
