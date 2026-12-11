import { AuthService } from '../../src/services/auth.service';
import { IUserRepository, UserRecord } from '../../src/repositories/user.repository';
import { IPasswordService } from '../../src/services/password.service';
import { ITokenService } from '../../src/services/token.service';
import { ConflictError, UnauthorizedError } from '../../src/errors/AppError';
import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import type { Mocked } from 'jest-mock';

describe('AuthService (unit)', () => {
  let userRepository: Mocked<IUserRepository>;
  let passwordService: Mocked<IPasswordService>;
  let tokenService: Mocked<ITokenService>;
  let authService: AuthService;

  const createdUser: UserRecord = {
    id: 'user-uuid-1',
    name: 'Alice Smith',
    email: 'alice@example.com',
    passwordHash: '$2a$10$hashedpassword',
    role: 'USER',
    createdAt: new Date('2026-12-11T05:00:00.000Z'),
    updatedAt: new Date('2026-12-11T05:00:00.000Z'),
  };

  beforeEach(() => {
    userRepository = {
      findByEmail: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
    };
    passwordService = {
      hash: jest.fn(),
      compare: jest.fn(),
    };
    tokenService = {
      sign: jest.fn(),
      verify: jest.fn(),
    };

    authService = new AuthService(userRepository, passwordService, tokenService);
  });

  it('registers a new user, hashes password, signs JWT, and omits passwordHash', async () => {
    userRepository.findByEmail.mockResolvedValue(null);
    passwordService.hash.mockResolvedValue('$2a$10$hashedpassword');
    userRepository.create.mockResolvedValue(createdUser);
    tokenService.sign.mockReturnValue('signed-jwt-token');

    const result = await authService.register({
      name: '  Alice Smith  ',
      email: '  ALICE@Example.com ',
      password: 'Password123!',
    });

    expect(userRepository.findByEmail).toHaveBeenCalledWith('alice@example.com');
    expect(passwordService.hash).toHaveBeenCalledWith('Password123!');
    expect(userRepository.create).toHaveBeenCalledWith({
      name: 'Alice Smith',
      email: 'alice@example.com',
      passwordHash: '$2a$10$hashedpassword',
      role: 'USER',
    });
    expect(tokenService.sign).toHaveBeenCalledWith({
      userId: createdUser.id,
      email: createdUser.email,
      role: 'USER',
    });
    expect(result).toEqual({
      user: {
        id: createdUser.id,
        name: createdUser.name,
        email: createdUser.email,
        role: 'USER',
        createdAt: createdUser.createdAt,
      },
      token: 'signed-jwt-token',
    });
    expect('passwordHash' in result.user).toBe(false);
  });

  it('throws ConflictError if email is already registered', async () => {
    userRepository.findByEmail.mockResolvedValue(createdUser);

    await expect(
      authService.register({
        name: 'Alice Duplicate',
        email: 'alice@example.com',
        password: 'Password123!',
      })
    ).rejects.toThrow(ConflictError);

    expect(passwordService.hash).not.toHaveBeenCalled();
    expect(userRepository.create).not.toHaveBeenCalled();
  });

  describe('login', () => {
    it('authenticates valid credentials, normalizes email, signs JWT, and omits passwordHash', async () => {
      userRepository.findByEmail.mockResolvedValue(createdUser);
      passwordService.compare.mockResolvedValue(true);
      tokenService.sign.mockReturnValue('login-jwt-token');

      const result = await authService.login({
        email: '  ALICE@Example.com ',
        password: 'Password123!',
      });

      expect(userRepository.findByEmail).toHaveBeenCalledWith('alice@example.com');
      expect(passwordService.compare).toHaveBeenCalledWith('Password123!', createdUser.passwordHash);
      expect(tokenService.sign).toHaveBeenCalledWith({
        userId: createdUser.id,
        email: createdUser.email,
        role: 'USER',
      });
      expect(result).toEqual({
        user: {
          id: createdUser.id,
          name: createdUser.name,
          email: createdUser.email,
          role: 'USER',
          createdAt: createdUser.createdAt,
        },
        token: 'login-jwt-token',
      });
      expect('passwordHash' in result.user).toBe(false);
    });

    it('throws UnauthorizedError when user email does not exist', async () => {
      userRepository.findByEmail.mockResolvedValue(null);

      await expect(
        authService.login({
          email: 'unknown@example.com',
          password: 'Password123!',
        })
      ).rejects.toThrow(UnauthorizedError);

      expect(passwordService.compare).not.toHaveBeenCalled();
      expect(tokenService.sign).not.toHaveBeenCalled();
    });

    it('throws UnauthorizedError when password does not match', async () => {
      userRepository.findByEmail.mockResolvedValue(createdUser);
      passwordService.compare.mockResolvedValue(false);

      await expect(
        authService.login({
          email: 'alice@example.com',
          password: 'WrongPassword!',
        })
      ).rejects.toThrow(UnauthorizedError);

      expect(tokenService.sign).not.toHaveBeenCalled();
    });
  });

  describe('getCurrentUser', () => {
    it('returns public user profile without passwordHash when user exists', async () => {
      userRepository.findById.mockResolvedValue(createdUser);

      const user = await authService.getCurrentUser(createdUser.id);

      expect(userRepository.findById).toHaveBeenCalledWith(createdUser.id);
      expect(user).toEqual({
        id: createdUser.id,
        name: createdUser.name,
        email: createdUser.email,
        role: 'USER',
        createdAt: createdUser.createdAt,
      });
      expect('passwordHash' in user).toBe(false);
    });

    it('throws UnauthorizedError when user does not exist', async () => {
      userRepository.findById.mockResolvedValue(null);

      await expect(authService.getCurrentUser('missing-id')).rejects.toThrow(
        UnauthorizedError
      );
    });
  });
});
