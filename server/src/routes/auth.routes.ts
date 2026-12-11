import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { validateRequest } from '../middlewares/validateRequest';
import { PrismaUserRepository } from '../repositories/user.repository';
import { AuthService } from '../services/auth.service';
import { BcryptPasswordService } from '../services/password.service';
import { JwtTokenService } from '../services/token.service';
import { loginSchema, registerSchema } from '../validators/auth.validator';

/**
 * Factory for the auth router allowing dependency injection in tests.
 */
export function createAuthRouter(controller?: AuthController): Router {
  const authController =
    controller ??
    new AuthController(
      new AuthService(
        new PrismaUserRepository(),
        new BcryptPasswordService(),
        new JwtTokenService()
      )
    );

  const router = Router();
  router.post('/register', validateRequest({ body: registerSchema }), authController.register);
  router.post('/login', validateRequest({ body: loginSchema }), authController.login);
  router.get('/me', authenticate, authController.me);
  return router;
}

export const authRouter = createAuthRouter();
