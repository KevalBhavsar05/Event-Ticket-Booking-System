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

export interface BookingEmailParams {
  name: string;
  bookingCode: string;
  eventCode: string;
  eventName: string;
  venue: string;
  venueLink?: string | null;
  eventDate: Date;
  tickets: number;
  totalPrice: number;
}

function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(amount);
}

function formatEmailDate(date: Date): string {
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(date);
}

function renderVenueHtml(venue: string, venueLink?: string | null): string {
  const safeVenue = escapeHtml(venue);
  if (!venueLink) {
    return safeVenue;
  }
  const safeHref = escapeHtml(venueLink);
  return `<a href="${safeHref}" style="color: #4d7c0f; text-decoration: underline;">${safeVenue}</a>`;
}

/**
 * Renders the plaintext and HTML booking confirmation email.
 */
export function buildBookingConfirmationEmail(params: BookingEmailParams): RenderedEmail {
  const formattedPrice = formatInr(params.totalPrice);
  const formattedDate = formatEmailDate(params.eventDate);
  const safeNameHtml = escapeHtml(params.name);
  const safeEventNameHtml = escapeHtml(params.eventName);
  const safeEventCodeHtml = escapeHtml(params.eventCode);
  const safeBookingCodeHtml = escapeHtml(params.bookingCode);

  const subject = `EventPulse — Booking Confirmed (${params.bookingCode}) · ${params.eventName}`;
  const text = [
    `Hi ${params.name},`,
    '',
    'Your ticket booking is confirmed!',
    '',
    `Booking Code: ${params.bookingCode}`,
    `Event: ${params.eventName} (${params.eventCode})`,
    `Venue: ${params.venue}${params.venueLink ? ` (${params.venueLink})` : ''}`,
    `Date & Time: ${formattedDate}`,
    `Tickets: ${params.tickets}`,
    `Total Paid: ${formattedPrice}`,
    '',
    'Please keep your booking code handy for check-in. You can view or cancel this reservation anytime before the event starts in My Bookings.',
  ].join('\n');

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; color: #111827;">
      <p style="font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: #4d7c0f; font-weight: 700; margin: 0 0 8px;">EventPulse Booking Confirmed</p>
      <h2 style="margin: 0 0 12px; font-size: 20px;">${safeEventNameHtml}</h2>
      <p style="font-size: 14px; line-height: 1.6; margin: 0 0 16px;">Hi ${safeNameHtml}, your seats are locked in! Here are your reservation details:</p>
      <div style="background: #f4f6f0; border: 1px solid #d9e2c5; padding: 14px 16px; text-align: center; margin: 0 0 16px;">
        <p style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #4d7c0f; margin: 0 0 4px;">Booking Code</p>
        <span style="font-family: monospace; font-size: 22px; font-weight: 700; letter-spacing: 2px; color: #1a2e05;">${safeBookingCodeHtml}</span>
      </div>
      <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin: 0 0 16px;">
        <tr><td style="padding: 6px 0; color: #6b7280;">Event Code</td><td style="padding: 6px 0; text-align: right; font-family: monospace; font-weight: 600;">${safeEventCodeHtml}</td></tr>
        <tr><td style="padding: 6px 0; color: #6b7280;">Venue</td><td style="padding: 6px 0; text-align: right;">${renderVenueHtml(params.venue, params.venueLink)}</td></tr>
        <tr><td style="padding: 6px 0; color: #6b7280;">Date &amp; Time</td><td style="padding: 6px 0; text-align: right;">${escapeHtml(formattedDate)}</td></tr>
        <tr><td style="padding: 6px 0; color: #6b7280;">Tickets</td><td style="padding: 6px 0; text-align: right; font-weight: 600;">${params.tickets}</td></tr>
        <tr style="border-top: 1px solid #e5e7eb;"><td style="padding: 10px 0 0; font-weight: 700;">Total Paid</td><td style="padding: 10px 0 0; text-align: right; font-size: 16px; font-weight: 700; color: #1a2e05;">${escapeHtml(formattedPrice)}</td></tr>
      </table>
      <p style="font-size: 12px; color: #6b7280; margin: 0;">You can manage or cancel this booking anytime before the event begins from your EventPulse account.</p>
    </div>
  `.trim();

  return { subject, text, html };
}

/**
 * Renders the plaintext and HTML booking cancellation email.
 */
export function buildBookingCancellationEmail(params: BookingEmailParams): RenderedEmail {
  const formattedPrice = formatInr(params.totalPrice);
  const formattedDate = formatEmailDate(params.eventDate);
  const safeNameHtml = escapeHtml(params.name);
  const safeEventNameHtml = escapeHtml(params.eventName);
  const safeEventCodeHtml = escapeHtml(params.eventCode);
  const safeBookingCodeHtml = escapeHtml(params.bookingCode);

  const subject = `EventPulse — Booking Cancelled (${params.bookingCode}) · ${params.eventName}`;
  const text = [
    `Hi ${params.name},`,
    '',
    'Your ticket booking has been successfully cancelled and your seats have been released.',
    '',
    `Booking Code: ${params.bookingCode}`,
    `Event: ${params.eventName} (${params.eventCode})`,
    `Venue: ${params.venue}`,
    `Date & Time: ${formattedDate}`,
    `Cancelled Tickets: ${params.tickets}`,
    `Booking Amount: ${formattedPrice}`,
    '',
    'We hope to see you at another EventPulse event soon!',
  ].join('\n');

  const html = `
    <div style="font-family: Inter, Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; color: #111827;">
      <p style="font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: #b91c1c; font-weight: 700; margin: 0 0 8px;">EventPulse Booking Cancelled</p>
      <h2 style="margin: 0 0 12px; font-size: 20px;">${safeEventNameHtml}</h2>
      <p style="font-size: 14px; line-height: 1.6; margin: 0 0 16px;">Hi ${safeNameHtml}, your reservation has been cancelled and the seats have been returned to the event pool.</p>
      <div style="background: #fef2f2; border: 1px solid #fecaca; padding: 14px 16px; text-align: center; margin: 0 0 16px;">
        <p style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #b91c1c; margin: 0 0 4px;">Cancelled Booking Code</p>
        <span style="font-family: monospace; font-size: 22px; font-weight: 700; letter-spacing: 2px; color: #7f1d1d;">${safeBookingCodeHtml}</span>
      </div>
      <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin: 0 0 16px;">
        <tr><td style="padding: 6px 0; color: #6b7280;">Event Code</td><td style="padding: 6px 0; text-align: right; font-family: monospace; font-weight: 600;">${safeEventCodeHtml}</td></tr>
        <tr><td style="padding: 6px 0; color: #6b7280;">Venue</td><td style="padding: 6px 0; text-align: right;">${renderVenueHtml(params.venue, params.venueLink)}</td></tr>
        <tr><td style="padding: 6px 0; color: #6b7280;">Date &amp; Time</td><td style="padding: 6px 0; text-align: right;">${escapeHtml(formattedDate)}</td></tr>
        <tr><td style="padding: 6px 0; color: #6b7280;">Tickets Released</td><td style="padding: 6px 0; text-align: right; font-weight: 600;">${params.tickets}</td></tr>
        <tr style="border-top: 1px solid #e5e7eb;"><td style="padding: 10px 0 0; font-weight: 700;">Cancelled Amount</td><td style="padding: 10px 0 0; text-align: right; font-size: 16px; font-weight: 700; color: #7f1d1d;">${escapeHtml(formattedPrice)}</td></tr>
      </table>
      <p style="font-size: 12px; color: #6b7280; margin: 0;">If this cancellation was unexpected or you have questions, please contact EventPulse support.</p>
    </div>
  `.trim();

  return { subject, text, html };
}
