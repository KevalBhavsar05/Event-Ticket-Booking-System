import { PrismaClient, Role } from '@prisma/client';
import { prisma as defaultPrisma } from '../config/prisma';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  otp: string | null;
  otpExpiry: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
}

/**
 * Abstraction for user persistence (Dependency Inversion Principle).
 */
export interface IUserRepository {
  findByEmail(email: string): Promise<UserRecord | null>;
  findById(id: string): Promise<UserRecord | null>;
  create(data: CreateUserInput): Promise<UserRecord>;
  updateOtp(id: string, otpHash: string, otpExpiry: Date): Promise<UserRecord>;
  updatePasswordAndClearOtp(id: string, passwordHash: string): Promise<UserRecord>;
}

export class PrismaUserRepository implements IUserRepository {
  constructor(private readonly db: PrismaClient = defaultPrisma) {}

  async findByEmail(email: string): Promise<UserRecord | null> {
    return this.db.user.findUnique({ where: { email } });
  }

  async findById(id: string): Promise<UserRecord | null> {
    return this.db.user.findUnique({ where: { id } });
  }

  async create(data: CreateUserInput): Promise<UserRecord> {
    return this.db.user.create({ data });
  }

  async updateOtp(id: string, otpHash: string, otpExpiry: Date): Promise<UserRecord> {
    return this.db.user.update({
      where: { id },
      data: {
        otp: otpHash,
        otpExpiry,
      },
    });
  }

  async updatePasswordAndClearOtp(
    id: string,
    passwordHash: string
  ): Promise<UserRecord> {
    return this.db.user.update({
      where: { id },
      data: {
        passwordHash,
        otp: null,
        otpExpiry: null,
      },
    });
  }
}
