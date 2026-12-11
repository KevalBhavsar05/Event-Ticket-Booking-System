import crypto from 'crypto';
import { Role } from '@prisma/client';
import { BadRequestError, ConflictError, UnauthorizedError } from '../errors/AppError';
import { IUserRepository, UserRecord } from '../repositories/user.repository';
import { createDefaultMailService, IMailService } from './mail.service';
import { buildPasswordResetEmail } from './mail.templates';
import { IPasswordService } from './password.service';
import { ITokenService } from './token.service';

const OTP_EXPIRY_MINUTES = 10;
const GENERIC_OTP_SENT_MESSAGE =
  'If an account with that email exists, a password reset OTP has been sent.';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface ResetPasswordInput {
  email: string;
  otp: string;
  newPassword: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: Date;
}

export interface AuthResult {
  user: PublicUser;
  token: string;
}

export interface MessageResult {
  message: string;
}

/**
 * Handles authentication workflows (registration, login, session lookup, and OTP password reset).
 * Depends on interfaces rather than concrete implementations for testability and SOLID design.
 */
export class AuthService {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordService: IPasswordService,
    private readonly tokenService: ITokenService,
    private readonly mailService: IMailService = createDefaultMailService()
  ) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const normalizedEmail = this.normalizeEmail(input.email);
    const trimmedName = input.name.trim();

    const existingUser = await this.userRepository.findByEmail(normalizedEmail);
    if (existingUser) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await this.passwordService.hash(input.password);

    const createdUser = await this.userRepository.create({
      name: trimmedName,
      email: normalizedEmail,
      passwordHash,
      role: 'USER',
    });

    return this.buildAuthResult(createdUser);
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const normalizedEmail = this.normalizeEmail(input.email);

    const user = await this.userRepository.findByEmail(normalizedEmail);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isPasswordValid = await this.passwordService.compare(
      input.password,
      user.passwordHash
    );
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    return this.buildAuthResult(user);
  }

  async getCurrentUser(userId: string): Promise<PublicUser> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new UnauthorizedError('User account not found');
    }

    return this.toPublicUser(user);
  }

  async requestPasswordReset(
    email: string,
    now: Date = new Date()
  ): Promise<MessageResult> {
    const normalizedEmail = this.normalizeEmail(email);
    const user = await this.userRepository.findByEmail(normalizedEmail);

    if (!user) {
      return { message: GENERIC_OTP_SENT_MESSAGE };
    }

    const otp = this.generateNumericOtp();
    const otpHash = await this.passwordService.hash(otp);
    const otpExpiry = new Date(now.getTime() + OTP_EXPIRY_MINUTES * 60 * 1000);

    await this.userRepository.updateOtp(user.id, otpHash, otpExpiry);

    const rendered = buildPasswordResetEmail({
      name: user.name,
      otp,
      expiresInMinutes: OTP_EXPIRY_MINUTES,
    });

    await this.mailService.sendMail({
      to: user.email,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
    });

    return { message: GENERIC_OTP_SENT_MESSAGE };
  }

  async resetPassword(
    input: ResetPasswordInput,
    now: Date = new Date()
  ): Promise<MessageResult> {
    const normalizedEmail = this.normalizeEmail(input.email);
    const user = await this.userRepository.findByEmail(normalizedEmail);

    if (!user || !user.otp || !user.otpExpiry) {
      throw new BadRequestError('Invalid or expired OTP');
    }

    if (user.otpExpiry.getTime() <= now.getTime()) {
      throw new BadRequestError('Invalid or expired OTP');
    }

    const isOtpValid = await this.passwordService.compare(input.otp.trim(), user.otp);
    if (!isOtpValid) {
      throw new BadRequestError('Invalid or expired OTP');
    }

    const newPasswordHash = await this.passwordService.hash(input.newPassword);
    await this.userRepository.updatePasswordAndClearOtp(user.id, newPasswordHash);

    return { message: 'Password has been reset successfully' };
  }

  private generateNumericOtp(): string {
    return crypto.randomInt(100000, 1000000).toString();
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private buildAuthResult(user: UserRecord): AuthResult {
    const token = this.tokenService.sign({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      user: this.toPublicUser(user),
      token,
    };
  }

  private toPublicUser(user: UserRecord): PublicUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };
  }
}
