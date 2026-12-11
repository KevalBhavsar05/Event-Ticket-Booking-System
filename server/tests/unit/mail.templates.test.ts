import {
  buildBookingCancellationEmail,
  buildBookingConfirmationEmail,
} from '../../src/services/mail.templates';

describe('mail.templates (booking & cancellation emails)', () => {
  const baseParams = {
    name: 'Alex <Rivera>',
    bookingCode: 'BKG-K9M4P2Q7',
    eventCode: 'CON-2027-X7Y8Z9',
    eventName: 'Neon Pulse & Friends',
    venue: 'Madison Square Arena',
    venueLink: 'https://maps.google.com/?q=Madison+Square+Arena',
    eventDate: new Date('2027-07-20T18:30:00.000Z'),
    tickets: 2,
    totalPrice: 1500,
  };

  it('builds booking confirmation email with bookingCode, INR price, venue link, and escaped HTML', () => {
    const email = buildBookingConfirmationEmail(baseParams);

    expect(email.subject).toContain('Booking Confirmed');
    expect(email.subject).toContain('BKG-K9M4P2Q7');
    expect(email.subject).toContain('Neon Pulse & Friends');

    expect(email.text).toContain('BKG-K9M4P2Q7');
    expect(email.text).toContain('CON-2027-X7Y8Z9');
    expect(email.text).toContain('₹1,500.00');
    expect(email.text).toContain('https://maps.google.com/?q=Madison+Square+Arena');

    expect(email.html).toContain('Alex &lt;Rivera&gt;');
    expect(email.html).toContain('Neon Pulse &amp; Friends');
    expect(email.html).toContain('BKG-K9M4P2Q7');
    expect(email.html).toContain('₹1,500.00');
    expect(email.html).toContain('href="https://maps.google.com/?q=Madison+Square+Arena"');
  });

  it('builds booking cancellation email with bookingCode, INR amount, and escaped HTML', () => {
    const email = buildBookingCancellationEmail({
      ...baseParams,
      venueLink: null,
    });

    expect(email.subject).toContain('Booking Cancelled');
    expect(email.subject).toContain('BKG-K9M4P2Q7');

    expect(email.text).toContain('BKG-K9M4P2Q7');
    expect(email.text).toContain('cancelled');
    expect(email.text).toContain('₹1,500.00');

    expect(email.html).toContain('Alex &lt;Rivera&gt;');
    expect(email.html).toContain('BKG-K9M4P2Q7');
    expect(email.html).toContain('₹1,500.00');
    expect(email.html).not.toContain('href=');
  });
});
