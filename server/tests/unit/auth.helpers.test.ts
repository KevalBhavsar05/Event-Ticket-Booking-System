import { BcryptPasswordService } from '../../src/services/password.service';
import { JwtTokenService } from '../../src/services/token.service';
import { describe, it, expect, beforeAll, beforeEach, afterAll } from '@jest/globals';

describe('Auth helper services (unit)', () => {
  describe('JwtTokenService', () => {
    const tokenService = new JwtTokenService('unit-test-secret-key-123456', '1h');

    it('signs and verifies a valid token payload', () => {
      const payload = {
        userId: 'user-123',
        email: 'user@example.com',
        role: 'USER' as const,
      };

      const token = tokenService.sign(payload);
      const decoded = tokenService.verify(token);

      expect(decoded).toEqual(payload);
    });

    it('throws when verifying an invalid or tampered token', () => {
      expect(() => tokenService.verify('invalid.jwt.token')).toThrow();
    });
  });

  describe('BcryptPasswordService', () => {
    const passwordService = new BcryptPasswordService(4);

    it('hashes password and verifies matching vs non-matching passwords', async () => {
      const hash = await passwordService.hash('MySecret123');

      expect(hash).not.toBe('MySecret123');
      await expect(passwordService.compare('MySecret123', hash)).resolves.toBe(true);
      await expect(passwordService.compare('WrongPassword', hash)).resolves.toBe(false);
    });
  });
});
