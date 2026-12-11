import bcrypt from 'bcryptjs';

/**
 * Abstraction for password hashing and verification.
 */
export interface IPasswordService {
  hash(plainPassword: string): Promise<string>;
  compare(plainPassword: string, hashedPassword: string): Promise<boolean>;
}

export class BcryptPasswordService implements IPasswordService {
  constructor(private readonly saltRounds = 10) {}

  async hash(plainPassword: string): Promise<string> {
    return bcrypt.hash(plainPassword, this.saltRounds);
  }

  async compare(plainPassword: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(plainPassword, hashedPassword);
  }
}
