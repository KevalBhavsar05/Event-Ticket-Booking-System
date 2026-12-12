import request from 'supertest';
import { createApp } from '../../src/app';
import { connectDatabase, disconnectDatabase, prisma } from '../../src/config/prisma';
import { describe, it, expect, beforeAll, beforeEach, afterAll } from '@jest/globals';

describe('POST /api/auth/register (integration)', () => {
  const app = createApp();
  const testEmailDomain = '@register-test.local';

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

  it('registers a new user and returns 201 with user profile and JWT token', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'John Doe',
        email: `john.doe${testEmailDomain}`,
        password: 'SecurePassword123',
      });

    expect(response.status).toBe(201);
    expect(response.body).toEqual({
      user: {
        id: expect.any(String),
        name: 'John Doe',
        email: `john.doe${testEmailDomain}`,
        role: 'USER',
        createdAt: expect.any(String),
      },
      token: expect.any(String),
    });
    expect(response.body.user.passwordHash).toBeUndefined();
    expect(response.body.user.password).toBeUndefined();

    // Verify persistence and password hashing in PostgreSQL
    const persisted = await prisma.user.findUnique({
      where: { email: `john.doe${testEmailDomain}` },
    });
    expect(persisted).not.toBeNull();
    expect(persisted?.passwordHash).not.toBe('SecurePassword123');
    expect(persisted?.role).toBe('USER');
  });

  it('normalizes email to lowercase and rejects duplicate registrations with 409', async () => {
    const email = `duplicate.user${testEmailDomain}`;

    const first = await request(app).post('/api/auth/register').send({
      name: 'First User',
      email: email.toUpperCase(),
      password: 'Password123',
    });
    expect(first.status).toBe(201);
    expect(first.body.user.email).toBe(email);

    const second = await request(app).post('/api/auth/register').send({
      name: 'Second User',
      email,
      password: 'Password456',
    });

    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('CONFLICT');
  });

  it('always assigns USER role even if client attempts to pass ADMIN role', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Escalation Attempt',
        email: `escalation${testEmailDomain}`,
        password: 'Password123',
        role: 'ADMIN',
      });

    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe('USER');
  });

  it('returns 400 validation error for invalid email, short password, or missing name', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: '',
      email: 'not-an-email',
      password: '123',
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details.length).toBeGreaterThanOrEqual(3);
  });
});
