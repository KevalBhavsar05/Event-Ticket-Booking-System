import express from 'express';
import request from 'supertest';
import { createTestMailTransporter } from '../../src/config/mailer';
import { connectDatabase, disconnectDatabase, prisma } from '../../src/config/prisma';
import { AuthController } from '../../src/controllers/auth.controller';
import { errorHandler } from '../../src/middlewares/errorHandler';
import { PrismaUserRepository } from '../../src/repositories/user.repository';
import { createAuthRouter } from '../../src/routes/auth.routes';
import { AuthService } from '../../src/services/auth.service';
import {
  IMailService,
  NodemailerMailService,
  SendMailInput,
} from '../../src/services/mail.service';
import { BcryptPasswordService } from '../../src/services/password.service';
import { JwtTokenService } from '../../src/services/token.service';

describe('Password Reset Flow: POST /api/auth/forgot-password & /reset-password (integration)', () => {
  const sentMessages: Array<{ input: SendMailInput; rawMessage?: string }> = [];
  const realTestMailer = new NodemailerMailService(
    createTestMailTransporter(),
    'EventPulse <no-reply@eventpulse.local>',
    'test'
  );
  const capturingMailService: IMailService = {
    async sendMail(input) {
      const result = await realTestMailer.sendMail(input);
      sentMessages.push({ input, rawMessage: result.rawMessage });
      return result;
    },
    verifyConnection: () => realTestMailer.verifyConnection(),
  };

  const authService = new AuthService(
    new PrismaUserRepository(),
    new BcryptPasswordService(),
    new JwtTokenService(),
    capturingMailService
  );
  const app = express();
  app.use(express.json());
  app.use('/api/auth', createAuthRouter(new AuthController(authService)));
  app.use(errorHandler);

  const emailDomain = '@reset-pwd-test.local';
  const testEmail = `reset.user${emailDomain}`;
  const initialPassword = 'OldPassword123';
  const updatedPassword = 'BrandNewPassword456';

  beforeAll(async () => {
    await connectDatabase();
  });

  beforeEach(async () => {
    sentMessages.length = 0;
    await prisma.user.deleteMany({
      where: { email: { endsWith: emailDomain } },
    });

    await request(app).post('/api/auth/register').send({
      name: 'Reset Tester',
      email: testEmail,
      password: initialPassword,
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({
      where: { email: { endsWith: emailDomain } },
    });
    await disconnectDatabase();
  });

  it('completes full OTP email reset flow, invalidates old password, and clears OTP after use', async () => {
    const forgotRes = await request(app).post('/api/auth/forgot-password').send({
      email: testEmail,
    });

    expect(forgotRes.status).toBe(200);
    expect(sentMessages).toHaveLength(1);
    expect(sentMessages[0].input.to).toBe(testEmail);

    // Extract 6-digit OTP from the emailed message
    const otpMatch = sentMessages[0].input.text?.match(/\b(\d{6})\b/);
    expect(otpMatch).not.toBeNull();
    const otp = otpMatch![1];

    // Confirm OTP is stored hashed with a future expiry in PostgreSQL
    const userAfterOtp = await prisma.user.findUnique({ where: { email: testEmail } });
    expect(userAfterOtp?.otp).toBeTruthy();
    expect(userAfterOtp?.otp).not.toBe(otp);
    expect(userAfterOtp?.otpExpiry).not.toBeNull();
    expect(userAfterOtp!.otpExpiry!.getTime()).toBeGreaterThan(Date.now());

    // Reset password using valid OTP
    const resetRes = await request(app).post('/api/auth/reset-password').send({
      email: testEmail,
      otp,
      newPassword: updatedPassword,
    });

    expect(resetRes.status).toBe(200);
    expect(resetRes.body.message).toMatch(/password has been reset/i);

    // Confirm OTP & otpExpiry are cleared in PostgreSQL
    const userAfterReset = await prisma.user.findUnique({ where: { email: testEmail } });
    expect(userAfterReset?.otp).toBeNull();
    expect(userAfterReset?.otpExpiry).toBeNull();

    // Replaying the same OTP must fail
    const replayRes = await request(app).post('/api/auth/reset-password').send({
      email: testEmail,
      otp,
      newPassword: 'AnotherPassword789',
    });
    expect(replayRes.status).toBe(400);

    // Old password must no longer work; new password must log in
    const oldLogin = await request(app).post('/api/auth/login').send({
      email: testEmail,
      password: initialPassword,
    });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app).post('/api/auth/login').send({
      email: testEmail,
      password: updatedPassword,
    });
    expect(newLogin.status).toBe(200);
    expect(newLogin.body.token).toEqual(expect.any(String));
  });

  it('rejects reset when OTP is incorrect or expired', async () => {
    await request(app).post('/api/auth/forgot-password').send({ email: testEmail });
    const otp = sentMessages[0].input.text!.match(/\b(\d{6})\b/)![1];

    const wrongOtpRes = await request(app)
      .post('/api/auth/reset-password')
      .send({
        email: testEmail,
        otp: otp === '000000' ? '111111' : '000000',
        newPassword: updatedPassword,
      });
    expect(wrongOtpRes.status).toBe(400);

    // Force OTP expiry into the past in PostgreSQL
    await prisma.user.update({
      where: { email: testEmail },
      data: { otpExpiry: new Date(Date.now() - 60_000) },
    });

    const expiredRes = await request(app).post('/api/auth/reset-password').send({
      email: testEmail,
      otp,
      newPassword: updatedPassword,
    });
    expect(expiredRes.status).toBe(400);
  });

  it('returns 200 without sending email for unregistered email (anti-enumeration)', async () => {
    const response = await request(app)
      .post('/api/auth/forgot-password')
      .send({
        email: `unknown${emailDomain}`,
      });

    expect(response.status).toBe(200);
    expect(sentMessages).toHaveLength(0);
  });

  it('returns 400 validation error for malformed OTP or short password', async () => {
    const response = await request(app).post('/api/auth/reset-password').send({
      email: testEmail,
      otp: '12ab',
      newPassword: '123',
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
});
