import nodemailer, { Transporter } from 'nodemailer';
import { env } from './env';

export type MailConfigMode = 'test' | 'smtp';

export interface SmtpMailConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
}

export interface MailTransporterBundle {
  mode: MailConfigMode;
  transporter: Transporter;
}

/**
 * Configuration 1: Testing Transporter
 * Uses Nodemailer's offline `jsonTransport` so automated tests and local testing
 * never send real emails or depend on external SMTP connectivity.
 */
export function createTestMailTransporter(): Transporter {
  return nodemailer.createTransport({
    jsonTransport: true,
  });
}

/**
 * Configuration 2: Actual SMTP Transporter
 * Creates a pooled SMTP transport for live email delivery (Gmail, Brevo, Resend SMTP,
 * SendGrid, Mailtrap, or any standard SMTP provider).
 */
export function createSmtpMailTransporter(config: SmtpMailConfig): Transporter {
  const missingFields: string[] = [];

  if (!config.host?.trim()) missingFields.push('SMTP_HOST');
  if (!Number.isInteger(config.port) || config.port <= 0) missingFields.push('SMTP_PORT');
  if (!config.auth?.user?.trim()) missingFields.push('SMTP_USER');
  if (!config.auth?.pass?.trim()) missingFields.push('SMTP_PASS');

  if (missingFields.length > 0) {
    throw new Error(
      `SMTP configuration is incomplete. Missing or invalid: ${missingFields.join(', ')}`
    );
  }

  return nodemailer.createTransport({
    host: config.host.trim(),
    port: config.port,
    secure: config.secure,
    pool: true,
    auth: {
      user: config.auth.user.trim(),
      pass: config.auth.pass,
    },
  });
}

/**
 * Resolves the appropriate Nodemailer transporter based on mode (`test` vs `smtp`).
 * Defaults to `test` whenever NODE_ENV is `test` or MAIL_MODE is `test`.
 */
export function createMailTransporter(
  mode: MailConfigMode = env.NODE_ENV === 'test' ? 'test' : env.MAIL_MODE,
  smtpOverride?: Partial<SmtpMailConfig>
): MailTransporterBundle {
  if (mode === 'test') {
    return {
      mode: 'test',
      transporter: createTestMailTransporter(),
    };
  }

  const smtpConfig: SmtpMailConfig = {
    host: smtpOverride?.host ?? env.SMTP_HOST ?? '',
    port: smtpOverride?.port ?? env.SMTP_PORT,
    secure: smtpOverride?.secure ?? env.SMTP_SECURE,
    auth: {
      user: smtpOverride?.auth?.user ?? env.SMTP_USER ?? '',
      pass: smtpOverride?.auth?.pass ?? env.SMTP_PASS ?? '',
    },
  };

  return {
    mode: 'smtp',
    transporter: createSmtpMailTransporter(smtpConfig),
  };
}
