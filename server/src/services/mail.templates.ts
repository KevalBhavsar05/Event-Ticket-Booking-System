export interface PasswordResetEmailParams {
  name: string;
  otp: string;
  expiresInMinutes: number;
}

export interface RenderedEmail {
  subject: string;
  text: string;
  html: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Renders the plaintext and HTML password-reset OTP email.
 */
export function buildPasswordResetEmail({
  name,
  otp,
  expiresInMinutes,
}: PasswordResetEmailParams): RenderedEmail {
  const safeNameHtml = escapeHtml(name);
  const subject = 'EventPulse — Password Reset OTP';
  const text = [
    `Hi ${name},`,
    '',
    'We received a request to reset your EventPulse password.',
    `Your one-time verification code (OTP) is: ${otp}`,
    '',
    `This code expires in ${expiresInMinutes} minutes. If you did not request a password reset, you can safely ignore this email.`,
  ].join('\n');

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; color: #111827;">
      <p style="font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: #4d7c0f; font-weight: 700; margin: 0 0 8px;">EventPulse Security</p>
      <h2 style="margin: 0 0 12px; font-size: 20px;">Reset your password</h2>
      <p style="font-size: 14px; line-height: 1.6; margin: 0 0 16px;">Hi ${safeNameHtml}, use the one-time verification code below to reset your EventPulse password:</p>
      <div style="background: #f4f6f0; border: 1px solid #d9e2c5; padding: 16px; text-align: center; margin: 0 0 16px;">
        <span style="font-family: monospace; font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #1a2e05;">${otp}</span>
      </div>
      <p style="font-size: 12px; color: #6b7280; margin: 0;">This OTP expires in <strong>${expiresInMinutes} minutes</strong>. If you did not request this change, you can safely ignore this email.</p>
    </div>
  `.trim();

  return { subject, text, html };
}
