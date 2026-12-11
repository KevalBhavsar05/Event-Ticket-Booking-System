import { NextFunction, Request, Response } from 'express';
import { AuthService } from '../services/auth.service';
import { LoginRequestBody, RegisterRequestBody } from '../validators/auth.validator';

/**
 * HTTP controller for authentication endpoints.
 */
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (
    req: Request<unknown, unknown, RegisterRequestBody>,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const result = await this.authService.register(req.body);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  login = async (
    req: Request<unknown, unknown, LoginRequestBody>,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const result = await this.authService.login(req.body);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}
