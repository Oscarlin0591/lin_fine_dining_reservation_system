import {
  timeToMinutes,
  minutesToTime,
  timesConflict,
  isPastCutoff,
  generateConfirmationNumber,
} from '../../utils/reservationUtils';
import { RESERVATION_DURATION_MINUTES } from '../../models/types';

describe('timeToMinutes', () => {
  it('converts 17:00 to 1020', () => expect(timeToMinutes('17:00')).toBe(1020));
  it('converts 00:00 to 0', () => expect(timeToMinutes('00:00')).toBe(0));
  it('converts 23:59 to 1439', () => expect(timeToMinutes('23:59')).toBe(1439));
  it('converts 18:30 to 1110', () => expect(timeToMinutes('18:30')).toBe(1110));
});

describe('minutesToTime', () => {
  it('converts 1020 to 17:00', () => expect(minutesToTime(1020)).toBe('17:00'));
  it('converts 0 to 00:00', () => expect(minutesToTime(0)).toBe('00:00'));
  it('converts 90 to 01:30', () => expect(minutesToTime(90)).toBe('01:30'));
  it('converts 1439 to 23:59', () => expect(minutesToTime(1439)).toBe('23:59'));
});

describe('timesConflict — BVA (reservation duration = 90 min)', () => {
  const BASE = '18:00'; // existing reservation at 18:00, occupies 18:00–19:30

  it('same time → conflict', () => {
    expect(timesConflict(BASE, '18:00')).toBe(true);
  });

  it('new starts 1 min before existing ends (18:00 existing, new at 19:29) → conflict', () => {
    expect(timesConflict(BASE, '19:29')).toBe(true);
  });

  it('new starts exactly when existing ends (19:30) → no conflict (BVA boundary)', () => {
    expect(timesConflict(BASE, '19:30')).toBe(false);
  });

  it('new starts 1 min after existing ends (19:31) → no conflict', () => {
    expect(timesConflict(BASE, '19:31')).toBe(false);
  });

  it('new ends 1 min into existing (new at 16:31, ends at 18:01) → conflict', () => {
    expect(timesConflict(BASE, '16:31')).toBe(true);
  });

  it('new ends exactly when existing starts (new at 16:30, ends at 18:00) → no conflict (BVA boundary)', () => {
    expect(timesConflict(BASE, '16:30')).toBe(false);
  });

  it('new ends 1 min before existing starts (new at 16:29) → no conflict', () => {
    expect(timesConflict(BASE, '16:29')).toBe(false);
  });

  it('new fully contains existing window → conflict', () => {
    expect(timesConflict(BASE, '17:00')).toBe(true);
  });

  it('completely non-overlapping earlier slot (15:00) → no conflict', () => {
    expect(timesConflict(BASE, '15:00')).toBe(false);
  });

  it('completely non-overlapping later slot (21:00) → no conflict', () => {
    expect(timesConflict(BASE, '21:00')).toBe(false);
  });

  it('RESERVATION_DURATION_MINUTES is 90', () => {
    expect(RESERVATION_DURATION_MINUTES).toBe(90);
  });
});

describe('isPastCutoff', () => {
  it('returns false for a reservation far in the future (2099)', () => {
    expect(isPastCutoff('2099-01-01', '18:00')).toBe(false);
  });

  it('returns true for a reservation in the distant past (2020)', () => {
    expect(isPastCutoff('2020-01-01', '18:00')).toBe(true);
  });

  it('returns true when reservation is 1 hour from now (within 2-hour cutoff)', () => {
    const oneHour = new Date(Date.now() + 60 * 60 * 1000);
    const date = localDateStr(oneHour);
    const time = localTimeStr(oneHour);
    expect(isPastCutoff(date, time)).toBe(true);
  });

  it('returns false when reservation is 3 hours from now (outside 2-hour cutoff)', () => {
    const threeHours = new Date(Date.now() + 3 * 60 * 60 * 1000);
    const date = localDateStr(threeHours);
    const time = localTimeStr(threeHours);
    expect(isPastCutoff(date, time)).toBe(false);
  });

  describe('BVA at exact 2-hour boundary', () => {
    const FIXED_NOW = new Date(2024, 5, 15, 14, 0, 0, 0); // local June 15 2024 14:00:00

    beforeAll(() => jest.useFakeTimers({ now: FIXED_NOW }));
    afterAll(() => jest.useRealTimers());

    it('at reservation T=16:00 → cutoff=14:00 → now(14:00) >= cutoff → true', () => {
      expect(isPastCutoff('2024-06-15', '16:00')).toBe(true);
    });

    it('at reservation T=16:01 → cutoff=14:01 → now(14:00) < cutoff → false (1 min before)', () => {
      expect(isPastCutoff('2024-06-15', '16:01')).toBe(false);
    });

    it('at reservation T=15:59 → cutoff=13:59 → now(14:00) > cutoff → true (1 min after)', () => {
      expect(isPastCutoff('2024-06-15', '15:59')).toBe(true);
    });
  });
});

describe('generateConfirmationNumber', () => {
  const VALID_CHARS = new Set('ABCDEFGHJKLMNPQRSTUVWXYZ23456789'.split(''));

  it('returns a string of exactly 8 characters', () => {
    expect(generateConfirmationNumber()).toHaveLength(8);
  });

  it('contains only characters from the allowed set (no I, O, 0, 1)', () => {
    for (let i = 0; i < 50; i++) {
      const code = generateConfirmationNumber();
      for (const ch of code) {
        expect(VALID_CHARS.has(ch)).toBe(true);
      }
    }
  });

  it('never contains ambiguous characters I, O, 0, or 1', () => {
    const ambiguous = ['I', 'O', '0', '1'];
    for (let i = 0; i < 100; i++) {
      const code = generateConfirmationNumber();
      for (const ch of ambiguous) {
        expect(code).not.toContain(ch);
      }
    }
  });

  it('produces unique values across many calls (probabilistic)', () => {
    const codes = new Set(Array.from({ length: 200 }, generateConfirmationNumber));
    expect(codes.size).toBeGreaterThan(190);
  });
});

function localDateStr(d: Date): string {
  return (
    d.getFullYear() +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0')
  );
}

function localTimeStr(d: Date): string {
  return (
    String(d.getHours()).padStart(2, '0') +
    ':' +
    String(d.getMinutes()).padStart(2, '0')
  );
}
