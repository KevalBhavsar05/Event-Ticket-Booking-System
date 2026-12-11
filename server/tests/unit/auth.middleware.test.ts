import { NextFunction, Request, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../../src/errors/AppError';
import {
  createAuthenticateMiddleware,
  requireAdmin,
  requireRole,
} from '../../src/middlewares/auth.middleware';
import { ITokenService } from '../../src/services/token.service';

describe('Auth Middlewares (unit)', () => {
  let tokenService: jest.Mocked<ITokenService>;
  let res: Partial<Response>;
  let next: jest.MockedFunction<NextFunction>;

  beforeEach(() => {
    tokenService = {
      sign: jest.fn(),
      verify: jest.fn(),
    };
    res = {};
    next = jest.fn();
  });

  describe('authenticate', () => {
    it('attaches decoded user to req.user and calls next() for a valid Bearer token', () => {
      const payload = {
        userId: 'user-1',
        email: 'user@example.com',
        role: 'USER' as const,
      };
      tokenService.verify.mockReturnValue(payload);

      const req = {
        headers: { authorization: 'Bearer valid.jwt.token' },
      } as Request;

      const middleware = createAuthenticateMiddleware(tokenService);
      middleware(req, res as Response, next);

      expect(tokenService.verify).toHaveBeenCalledWith('valid.jwt.token');
      expect(req.user).toEqual(payload);
      expect(next).toHaveBeenCalledWith();
    });

    it('forwards UnauthorizedError when Authorization header is missing', () => {
      const req = { headers: {} } as Request;

      const middleware = createAuthenticateMiddleware(tokenService);
      middleware(req, res as Response, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(next.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);
      expect(tokenService.verify).not.toHaveBeenCalled();
    });

    it('forwards UnauthorizedError when Authorization header is not Bearer scheme', () => {
      const req = {
        headers: { authorization: 'Basic abc123' },
      } as Request;

      const middleware = createAuthenticateMiddleware(tokenService);
      middleware(req, res as Response, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(next.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);
      expect(tokenService.verify).not.toHaveBeenCalled();
    });

    it('forwards UnauthorizedError when Bearer token value is blank', () => {
      const req = {
        headers: { authorization: 'Bearer    ' },
      } as Request;

      const middleware = createAuthenticateMiddleware(tokenService);
      middleware(req, res as Response, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(next.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);
      expect(tokenService.verify).not.toHaveBeenCalled();
    });

    it('forwards UnauthorizedError when token verification throws', () => {
      tokenService.verify.mockImplementation(() => {
        throw new Error('jwt expired');
      });

      const req = {
        headers: { authorization: 'Bearer expired.jwt.token' },
      } as Request;

      const middleware = createAuthenticateMiddleware(tokenService);
      middleware(req, res as Response, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(next.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);
    });
  });

  describe('requireRole & requireAdmin', () => {
    it('allows request when req.user has an allowed role', () => {
      const req = {
        user: { userId: 'admin-1', email: 'admin@example.com', role: 'ADMIN' },
      } as Request;

      requireRole('ADMIN')(req, res as Response, next);

      expect(next).toHaveBeenCalledWith();
    });

    it('forwards ForbiddenError (403) when req.user role is not allowed', () => {
      const req = {
        user: { userId: 'user-1', email: 'user@example.com', role: 'USER' },
      } as Request;

      requireAdmin(req, res as Response, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(next.mock.calls[0][0]).toBeInstanceOf(ForbiddenError);
    });

    it('forwards UnauthorizedError (401) when req.user is missing', () => {
      const req = {} as Request;

      requireRole('ADMIN')(req, res as Response, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(next.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);
    });
  });
});
