import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { AuthenticatedUser } from '../types/express';

export type TokenPayload = AuthenticatedUser;

/**
 * Abstraction for JWT generation and verification.
 */
export interface ITokenService {
  sign(payload: TokenPayload): string;
  verify(token: string): TokenPayload;
}

export class JwtTokenService implements ITokenService {
  constructor(
    private readonly secret: string = env.JWT_SECRET,
    private readonly expiresIn: SignOptions['expiresIn'] = env.JWT_EXPIRES_IN as SignOptions['expiresIn']
  ) {}

  sign(payload: TokenPayload): string {
    return jwt.sign(payload, this.secret, { expiresIn: this.expiresIn });
  }

  verify(token: string): TokenPayload {
    const decoded = jwt.verify(token, this.secret) as TokenPayload;
    return {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role,
    };
  }
}
