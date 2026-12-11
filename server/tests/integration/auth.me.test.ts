import express from 'express';
import request from 'supertest';
import { createApp } from '../../src/app';
import { connectDatabase, disconnectDatabase, prisma } from '../../src/config/prisma';
import { authenticate, requireAdmin } from '../../src/middlewares/auth.middleware';
import { errorHandler } from '../../src/middlewares/errorHandler';
import { JwtTokenService } from '../../src/services/token.service';

describe('Auth Middlewares & GET /api/auth/me (integration)', () => {
  const app = createApp();
  const tokenService = new JwtTokenService();
  const testEmailDomain = '@auth-me-test.local';

  beforeAll(async () => {
    await connectDatabase();
  });

  beforeEach(async () => {
    await prisma.user.deleteMany({
      where: { email: { endsWith: testEmailDomain } },
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { endsWith: testEmailDomain } },
    });
    await disconnectDatabase();
  });

  describe('GET /api/auth/me', () => {
    it('returns 200 with authenticated user profile for valid Bearer token', async () => {
      const email = `alice${testEmailDomain}`;
      const registerRes = await request(app).post('/api/auth/register').send({
        name: 'Alice Walker',
        email,
        password: 'Password123',
      });

      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${registerRes.body.token}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        user: {
          id: registerRes.body.user.id,
          name: 'Alice Walker',
          email,
          role: 'USER',
          createdAt: expect.any(String),
        },
      });
      expect(response.body.user.passwordHash).toBeUndefined();
    });

    it('returns 401 when Authorization header is missing', async () => {
      const response = await request(app).get('/api/auth/me');

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });

    it('returns 401 when Bearer token is invalid', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer not-a-real-jwt');

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });
  });

  describe('authenticate + requireAdmin route protection', () => {
    const testApp = express();
    testApp.get('/admin-only', authenticate, requireAdmin, (req, res) => {
      res.status(200).json({ ok: true, user: req.user });
    });
    testApp.use(errorHandler);

    it('returns 401 when unauthenticated', async () => {
      const response = await request(testApp).get('/admin-only');
      expect(response.status).toBe(401);
    });

    it('returns 403 when authenticated as USER', async () => {
      const userToken = tokenService.sign({
        userId: 'user-1',
        email: 'user@example.com',
        role: 'USER',
      });

      const response = await request(testApp)
        .get('/admin-only')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(403);
      expect(response.body.error.code).toBe('FORBIDDEN');
    });

    it('returns 200 when authenticated as ADMIN', async () => {
      const adminToken = tokenService.sign({
        userId: 'admin-1',
        email: 'admin@example.com',
        role: 'ADMIN',
      });

      const response = await request(testApp)
        .get('/admin-only')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        ok: true,
        user: {
          userId: 'admin-1',
          email: 'admin@example.com',
          role: 'ADMIN',
        },
      });
    });
  });
});
