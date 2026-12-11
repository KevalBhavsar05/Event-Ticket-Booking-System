import { describe, expect, it } from 'vitest';
import { getDateRangeForPreset, sortEvents } from '@/lib/eventFilters';
import { EventItem } from '@/types/api';

const makeEvent = (overrides: Partial<EventItem>): EventItem => ({
  id: 'e-1',
  eventCode: 'EVT-1',
  name: 'Beta Concert',
  venue: 'Hall',
  venueLink: null,
  category: 'concert',
  eventDate: '2027-06-15T18:00:00.000Z',
  ticketPrice: 500,
  seatsAvailable: 100,
  createdAt: '2026-12-10T10:00:00.000Z',
  updatedAt: '2026-12-10T10:00:00.000Z',
  ...overrides,
});

describe('eventFilters helpers', () => {
  describe('getDateRangeForPreset', () => {
    it('computes Today, Tomorrow, and This Weekend from a weekday (Wednesday)', () => {
      // 2026-12-09 is a Wednesday
      const wed = new Date(2026, 11, 9, 14, 30);

      expect(getDateRangeForPreset('today', wed)).toEqual({
        startDate: '2026-12-09',
        endDate: '2026-12-09',
      });
      expect(getDateRangeForPreset('tomorrow', wed)).toEqual({
        startDate: '2026-12-10',
        endDate: '2026-12-10',
      });
      expect(getDateRangeForPreset('weekend', wed)).toEqual({
        startDate: '2026-12-12', // Saturday
        endDate: '2026-12-13', // Sunday
      });
    });

    it('computes This Weekend on Saturday (Sat–Sun) and Sunday (Sun only)', () => {
      const sat = new Date(2026, 11, 12, 9, 0);
      expect(getDateRangeForPreset('weekend', sat)).toEqual({
        startDate: '2026-12-12',
        endDate: '2026-12-13',
      });

      const sun = new Date(2026, 11, 13, 9, 0);
      expect(getDateRangeForPreset('weekend', sun)).toEqual({
        startDate: '2026-12-13',
        endDate: '2026-12-13',
      });
    });
  });

  describe('sortEvents', () => {
    const items: EventItem[] = [
      makeEvent({
        id: '1',
        name: 'Charlie Expo',
        eventDate: '2027-08-01T10:00:00.000Z',
        ticketPrice: 900,
        createdAt: '2026-12-01T10:00:00.000Z',
      }),
      makeEvent({
        id: '2',
        name: 'Alpha Jazz',
        eventDate: '2027-06-01T10:00:00.000Z',
        ticketPrice: 300,
        createdAt: '2026-12-11T10:00:00.000Z',
      }),
      makeEvent({
        id: '3',
        name: 'Bravo Sports',
        eventDate: '2027-07-01T10:00:00.000Z',
        ticketPrice: 600,
        createdAt: '2026-12-05T10:00:00.000Z',
      }),
    ];

    it('sorts by recently_added (default), date_asc, date_desc, price_asc, price_desc, and name_asc', () => {
      expect(sortEvents(items, 'recently_added').map((e) => e.id)).toEqual(['2', '3', '1']);
      expect(sortEvents(items, 'date_asc').map((e) => e.id)).toEqual(['2', '3', '1']);
      expect(sortEvents(items, 'date_desc').map((e) => e.id)).toEqual(['1', '3', '2']);
      expect(sortEvents(items, 'price_asc').map((e) => e.id)).toEqual(['2', '3', '1']);
      expect(sortEvents(items, 'price_desc').map((e) => e.id)).toEqual(['1', '3', '2']);
      expect(sortEvents(items, 'name_asc').map((e) => e.id)).toEqual(['2', '3', '1']);
    });
  });
});
