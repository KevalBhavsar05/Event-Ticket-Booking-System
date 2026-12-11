import { AuthService } from '../../src/services/auth.service';
import { IUserRepository, UserRecord } from '../../src/repositories/user.repository';
import { IPasswordService } from '../../src/services/password.service';
import { ITokenService } from '../../src/services/token.service';
import { BadRequestError, ConflictError, UnauthorizedError } from '../../src/errors/AppError';
import { IMailService } from '../../src/services/mail.service';
import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import type { Mocked } from 'jest-mock';

describe('AuthService (unit)', () => {
  let userRepository: Mocked<IUserRepository>;
  let passwordService: Mocked<IPasswordService>;
  let tokenService: Mocked<ITokenService>;
  let mailService: Mocked<IMailService>;
  let authService: AuthService;

  const createdUser: UserRecord = {
    id: 'user-uuid-1',
    name: 'Alice Smith',
    email: 'alice@example.com',
    passwordHash: '$2a$10$hashedpassword',
    role: 'USER',
    otp: null,
    otpExpiry: null,
    createdAt: new Date('2026-12-11T05:00:00.000Z'),
    updatedAt: new Date('2026-12-11T05:00:00.000Z'),
  };

  beforeEach(() => {
    userRepository = {
      findByEmail: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
      updateOtp: jest.fn(),
      updatePasswordAndClearOtp: jest.fn(),
    };
    passwordService = {
      hash: jest.fn(),
      compare: jest.fn(),
    };
    tokenService = {
      sign: jest.fn(),
      verify: jest.fn(),
    };
    mailService = {
      sendMail: jest.fn(),
      verifyConnection: jest.fn(),
    };

    authService = new AuthService(
      userRepository,
      passwordService,
      tokenService,
      mailService
    );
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

  describe('requestPasswordReset', () => {
    it('generates 6-digit OTP, stores hashed OTP + 10-min expiry, and emails OTP to user', async () => {
      const now = new Date('2026-12-11T10:00:00.000Z');
      userRepository.findByEmail.mockResolvedValue(createdUser);
      passwordService.hash.mockResolvedValue('$2a$10$hashedOtp');
      mailService.sendMail.mockResolvedValue({
        messageId: 'msg-1',
        mode: 'test',
      });

      const result = await authService.requestPasswordReset('  ALICE@Example.com ', now);

      expect(userRepository.findByEmail).toHaveBeenCalledWith('alice@example.com');
      expect(passwordService.hash).toHaveBeenCalledWith(expect.stringMatching(/^\d{6}$/));
      const generatedOtp = passwordService.hash.mock.calls[0][0];

      expect(userRepository.updateOtp).toHaveBeenCalledWith(
        createdUser.id,
        '$2a$10$hashedOtp',
        new Date(now.getTime() + 10 * 60 * 1000)
      );
      expect(mailService.sendMail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'alice@example.com',
          subject: expect.stringMatching(/password reset/i),
          text: expect.stringContaining(generatedOtp),
          html: expect.stringContaining(generatedOtp),
        })
      );
      expect(result.message).toMatch(/otp has been sent/i);
    });

    it('returns generic success message without sending email when account does not exist', async () => {
      userRepository.findByEmail.mockResolvedValue(null);

      const result = await authService.requestPasswordReset('nobody@example.com');

      expect(userRepository.updateOtp).not.toHaveBeenCalled();
      expect(mailService.sendMail).not.toHaveBeenCalled();
      expect(result.message).toMatch(/otp has been sent/i);
    });
  });

  describe('resetPassword', () => {
    const now = new Date('2026-12-11T10:05:00.000Z');
    const userWithOtp: UserRecord = {
      ...createdUser,
      otp: '$2a$10$hashedOtp',
      otpExpiry: new Date('2026-12-11T10:10:00.000Z'),
    };

    it('verifies OTP, hashes newPassword, updates user, and clears OTP fields', async () => {
      userRepository.findByEmail.mockResolvedValue(userWithOtp);
      passwordService.compare.mockResolvedValue(true);
      passwordService.hash.mockResolvedValue('$2a$10$newPasswordHash');

      const result = await authService.resetPassword(
        {
          email: 'ALICE@Example.com',
          otp: '123456',
          newPassword: 'NewSecurePassword!',
        },
        now
      );

      expect(passwordService.compare).toHaveBeenCalledWith('123456', '$2a$10$hashedOtp');
      expect(passwordService.hash).toHaveBeenCalledWith('NewSecurePassword!');
      expect(userRepository.updatePasswordAndClearOtp).toHaveBeenCalledWith(
        createdUser.id,
        '$2a$10$newPasswordHash'
      );
      expect(result.message).toMatch(/password has been reset/i);
    });

    it('throws BadRequestError when OTP is expired', async () => {
      const expiredUser: UserRecord = {
        ...userWithOtp,
        otpExpiry: new Date('2026-12-11T10:04:00.000Z'),
      };
      userRepository.findByEmail.mockResolvedValue(expiredUser);

      await expect(
        authService.resetPassword(
          {
            email: 'alice@example.com',
            otp: '123456',
            newPassword: 'NewSecurePassword!',
          },
          now
        )
      ).rejects.toThrow(BadRequestError);

      expect(userRepository.updatePasswordAndClearOtp).not.toHaveBeenCalled();
    });

    it('throws BadRequestError when OTP does not match', async () => {
      userRepository.findByEmail.mockResolvedValue(userWithOtp);
      passwordService.compare.mockResolvedValue(false);

      await expect(
        authService.resetPassword(
          {
            email: 'alice@example.com',
            otp: '999999',
            newPassword: 'NewSecurePassword!',
          },
          now
        )
      ).rejects.toThrow(BadRequestError);

      expect(userRepository.updatePasswordAndClearOtp).not.toHaveBeenCalled();
    });

    it('throws BadRequestError when user has no active OTP or does not exist', async () => {
      userRepository.findByEmail.mockResolvedValue(createdUser);

      await expect(
        authService.resetPassword(
          {
            email: 'alice@example.com',
            otp: '123456',
            newPassword: 'NewSecurePassword!',
          },
          now
        )
      ).rejects.toThrow(BadRequestError);

      userRepository.findByEmail.mockResolvedValue(null);
      await expect(
        authService.resetPassword(
          {
            email: 'missing@example.com',
            otp: '123456',
            newPassword: 'NewSecurePassword!',
          },
          now
        )
      ).rejects.toThrow(BadRequestError);
    });
  });
});
