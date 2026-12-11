import {
  createMailTransporter,
  createSmtpMailTransporter,
  createTestMailTransporter,
} from '../../src/config/mailer';
import { NodemailerMailService } from '../../src/services/mail.service';

describe('Nodemailer Configuration & MailService (unit)', () => {
  describe('createTestMailTransporter (testing config)', () => {
    it('creates an offline jsonTransport and serializes sent emails without network calls', async () => {
      const transporter = createTestMailTransporter();

      const info = await transporter.sendMail({
        from: 'EventPulse <no-reply@eventpulse.local>',
        to: 'buyer@example.com',
        subject: 'Booking Confirmed',
        text: 'Your 2 tickets are confirmed.',
        html: '<p>Your <strong>2 tickets</strong> are confirmed.</p>',
      });

      expect(info.messageId).toBeDefined();
      const parsed = JSON.parse(String(info.message));
      expect(parsed.to).toEqual([{ address: 'buyer@example.com', name: '' }]);
      expect(parsed.subject).toBe('Booking Confirmed');
      expect(parsed.text).toBe('Your 2 tickets are confirmed.');
      expect(parsed.html).toContain('2 tickets');
    });
  });

  describe('createSmtpMailTransporter (actual sending config)', () => {
    it('creates a pooled SMTP transporter with host, port, secure, and auth credentials', () => {
      const transporter = createSmtpMailTransporter({
        host: 'smtp.example.com',
        port: 587,
        secure: false,
        auth: {
          user: 'sender@example.com',
          pass: 'super-secret-app-password',
        },
      });

      const options = transporter.options as {
        host?: string;
        port?: number;
        secure?: boolean;
        pool?: boolean;
        auth?: { user?: string; pass?: string };
      };

      expect(options.host).toBe('smtp.example.com');
      expect(options.port).toBe(587);
      expect(options.secure).toBe(false);
      expect(options.pool).toBe(true);
      expect(options.auth).toEqual({
        user: 'sender@example.com',
        pass: 'super-secret-app-password',
      });
    });

    it('throws a clear configuration error when required SMTP fields are missing', () => {
      expect(() =>
        createSmtpMailTransporter({
          host: '',
          port: 587,
          secure: false,
          auth: { user: '', pass: '' },
        })
      ).toThrow(/SMTP configuration is incomplete/i);
    });
  });

  describe('createMailTransporter factory', () => {
    it('returns the testing jsonTransport when mode is "test"', () => {
      const { mode, transporter } = createMailTransporter('test');

      expect(mode).toBe('test');
      expect((transporter.options as { jsonTransport?: boolean }).jsonTransport).toBe(true);
    });

    it('returns the actual SMTP transporter when mode is "smtp" with valid config', () => {
      const { mode, transporter } = createMailTransporter('smtp', {
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        auth: {
          user: 'alerts@eventpulse.com',
          pass: 'app-password-123',
        },
      });

      expect(mode).toBe('smtp');
      const options = transporter.options as { host?: string; port?: number; secure?: boolean };
      expect(options.host).toBe('smtp.gmail.com');
      expect(options.port).toBe(465);
      expect(options.secure).toBe(true);
    });
  });

  describe('NodemailerMailService', () => {
    it('sends an email using defaultFrom via the test transporter and returns structured result', async () => {
      const mailService = new NodemailerMailService(
        createTestMailTransporter(),
        'EventPulse <no-reply@eventpulse.local>',
        'test'
      );

      const result = await mailService.sendMail({
        to: 'alice@example.com',
        subject: 'Welcome to EventPulse',
        text: 'Hello Alice!',
      });

      expect(result.mode).toBe('test');
      expect(result.messageId).toBeTruthy();
      expect(result.rawMessage).toBeDefined();

      const parsed = JSON.parse(result.rawMessage!);
      expect(parsed.from).toEqual({
        address: 'no-reply@eventpulse.local',
        name: 'EventPulse',
      });
      expect(parsed.to).toEqual([{ address: 'alice@example.com', name: '' }]);
      expect(parsed.subject).toBe('Welcome to EventPulse');
    });

    it('verifies connection as true in test mode without external network calls', async () => {
      const mailService = new NodemailerMailService(
        createTestMailTransporter(),
        'EventPulse <no-reply@eventpulse.local>',
        'test'
      );

      await expect(mailService.verifyConnection()).resolves.toBe(true);
    });
  });
});
