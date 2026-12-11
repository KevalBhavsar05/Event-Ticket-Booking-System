import { Transporter } from 'nodemailer';
import { env } from '../config/env';
import { createMailTransporter, MailConfigMode } from '../config/mailer';

export interface SendMailInput {
  to: string | string[];
  subject: string;
  text?: string;
  html?: string;
  from?: string;
}

export interface SendMailResult {
  messageId: string;
  mode: MailConfigMode;
  rawMessage?: string;
}

/**
 * Abstraction for email delivery (Dependency Inversion Principle).
 */
export interface IMailService {
  sendMail(input: SendMailInput): Promise<SendMailResult>;
  verifyConnection(): Promise<boolean>;
}

export class NodemailerMailService implements IMailService {
  constructor(
    private readonly transporter: Transporter,
    private readonly defaultFrom: string = env.MAIL_FROM,
    private readonly mode: MailConfigMode = 'test'
  ) {}

  async sendMail(input: SendMailInput): Promise<SendMailResult> {
    const info = await this.transporter.sendMail({
      from: input.from ?? this.defaultFrom,
      to: input.to,
      subject: input.subject,
      text: input.text,
      html: input.html,
    });

    return {
      messageId: info.messageId,
      mode: this.mode,
      ...(info.message ? { rawMessage: String(info.message) } : {}),
    };
  }

  async verifyConnection(): Promise<boolean> {
    if (this.mode === 'test') {
      return true;
    }
    await this.transporter.verify();
    return true;
  }
}

/**
 * Builds the default application MailService from environment configuration.
 */
export function createDefaultMailService(): NodemailerMailService {
  const { mode, transporter } = createMailTransporter();
  return new NodemailerMailService(transporter, env.MAIL_FROM, mode);
}
