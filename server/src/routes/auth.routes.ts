import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { validateRequest } from '../middlewares/validateRequest';
import { PrismaUserRepository } from '../repositories/user.repository';
import { AuthService } from '../services/auth.service';
import { BcryptPasswordService } from '../services/password.service';
import { JwtTokenService } from '../services/token.service';
import { registerSchema } from '../validators/auth.validator';

const userRepository = new PrismaUserRepository();
const passwordService = new BcryptPasswordService();
const tokenService = new JwtTokenService();
const authService = new AuthService(userRepository, passwordService, tokenService);
const authController = new AuthController(authService);

const authRouter = Router();

authRouter.post('/register', validateRequest({ body: registerSchema }), authController.register);

export { authRouter };
