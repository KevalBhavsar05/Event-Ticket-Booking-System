import request from 'supertest';
import { createApp } from '../../src/app';
import { connectDatabase, disconnectDatabase, prisma } from '../../src/config/prisma';
import { JwtTokenService } from '../../src/services/token.service';

describe('POST /api/auth/login (integration)', () => {
  const app = createApp();
  const tokenService = new JwtTokenService();
  const testEmailDomain = '@login-test.local';
  const testEmail = `jane.doe${testEmailDomain}`;
  const testPassword = 'SecurePassword123';

  beforeAll(async () => {
    await connectDatabase();
  });

  beforeEach(async () => {
    await prisma.user.deleteMany({
      where: { email: { endsWith: testEmailDomain } },
    });

    await request(app).post('/api/auth/register').send({
      name: 'Jane Doe',
      email: testEmail,
      password: testPassword,
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { endsWith: testEmailDomain } },
    });
    await disconnectDatabase();
  });

  it('logs in a registered user and returns 200 with user profile and verifiable JWT', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: testEmail,
      password: testPassword,
    });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      user: {
        id: expect.any(String),
        name: 'Jane Doe',
        email: testEmail,
        role: 'USER',
        createdAt: expect.any(String),
      },
      token: expect.any(String),
    });
    expect(response.body.user.passwordHash).toBeUndefined();

    const decoded = tokenService.verify(response.body.token);
    expect(decoded).toEqual({
      userId: response.body.user.id,
      email: testEmail,
      role: 'USER',
    });
  });

  it('allows login with case-insensitive email and whitespace', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: `  ${testEmail.toUpperCase()}  `,
        password: testPassword,
      });

    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe(testEmail);
  });

  it('returns 401 when password is incorrect', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: testEmail,
      password: 'WrongPassword999',
    });

    expect(response.status).toBe(401);
    expect(response.body.error).toEqual({
      code: 'UNAUTHORIZED',
      message: 'Invalid email or password',
    });
  });

  it('returns 401 with generic error when email is not registered', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: `nobody${testEmailDomain}`,
        password: testPassword,
      });

    expect(response.status).toBe(401);
    expect(response.body.error).toEqual({
      code: 'UNAUTHORIZED',
      message: 'Invalid email or password',
    });
  });

  it('returns 400 validation error for invalid email or missing password', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: 'bad-email',
      password: '',
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details.length).toBeGreaterThanOrEqual(2);
  });
});
