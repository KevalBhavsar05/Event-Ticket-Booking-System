import { generateBookingCode, generateEventCode } from '../../src/utils/codeGenerator';

describe('codeGenerator (unit)', () => {
  describe('generateEventCode', () => {
    it('generates an uppercase event code with category prefix, year, and 6-char suffix', () => {
      const date = new Date('2027-08-20T18:00:00.000Z');
      const code = generateEventCode('concert', date);

      expect(code).toMatch(/^CON-2027-[A-Z2-9]{6}$/);
      const suffix = code.split('-')[2];
      expect(suffix).not.toMatch(/[01IO]/);
    });

    it('falls back to EVT prefix when category has fewer than 2 letters', () => {
      const date = new Date('2028-01-10T10:00:00.000Z');
      const code = generateEventCode('123!', date);

      expect(code).toMatch(/^EVT-2028-[A-Z2-9]{6}$/);
    });

    it('produces unique codes across many consecutive invocations', () => {
      const date = new Date('2027-06-15T18:00:00.000Z');
      const generated = new Set(
        Array.from({ length: 200 }, () => generateEventCode('conference', date))
      );

      expect(generated.size).toBe(200);
    });
  });

  describe('generateBookingCode', () => {
    it('generates an uppercase booking code with BKG prefix and 8-char unambiguous suffix', () => {
      const code = generateBookingCode();

      expect(code).toMatch(/^BKG-[A-Z2-9]{8}$/);
      expect(code).not.toMatch(/[01IO]/);
    });

    it('produces unique booking codes across many consecutive invocations', () => {
      const generated = new Set(Array.from({ length: 200 }, () => generateBookingCode()));

      expect(generated.size).toBe(200);
    });
  });
});
