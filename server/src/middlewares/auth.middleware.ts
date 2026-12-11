import { NextFunction, Request, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../errors/AppError';
import { ITokenService, JwtTokenService } from '../services/token.service';
import { UserRole } from '../types/express';

const BEARER_PREFIX = 'Bearer ';

/**
 * Extracts the raw JWT from a Bearer Authorization header.
 */
function extractBearerToken(authorizationHeader?: string): string | null {
  if (!authorizationHeader || !authorizationHeader.startsWith(BEARER_PREFIX)) {
    return null;
  }

  const token = authorizationHeader.slice(BEARER_PREFIX.length).trim();
  return token.length > 0 ? token : null;
}

/**
 * Factory creating JWT authentication middleware with injectable ITokenService.
 * Verifies the Bearer token and attaches the decoded user payload to req.user.
 */
export function createAuthenticateMiddleware(
  tokenService: ITokenService = new JwtTokenService()
) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const token = extractBearerToken(req.headers.authorization);
    if (!token) {
      next(new UnauthorizedError('Missing or invalid authorization token'));
      return;
    }

    try {
      req.user = tokenService.verify(token);
      next();
    } catch {
      next(new UnauthorizedError('Invalid or expired token'));
    }
  };
}

export const authenticate = createAuthenticateMiddleware();

/**
 * Role-based authorization middleware guard.
 * Must be placed after `authenticate` in the middleware chain.
 */
export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new ForbiddenError('Insufficient permissions for this action'));
      return;
    }

    next();
  };
}

export const requireAdmin = requireRole('ADMIN');
