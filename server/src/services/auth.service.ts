import { Role } from '@prisma/client';
import { ConflictError, UnauthorizedError } from '../errors/AppError';
import { IUserRepository, UserRecord } from '../repositories/user.repository';
import { IPasswordService } from './password.service';
import { ITokenService } from './token.service';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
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

/**
 * Handles authentication workflows (registration and login).
 * Depends on interfaces rather than concrete implementations for testability and SOLID design.
 */
export class AuthService {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordService: IPasswordService,
    private readonly tokenService: ITokenService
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
