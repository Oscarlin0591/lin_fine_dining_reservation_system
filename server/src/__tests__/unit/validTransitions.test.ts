import { VALID_TRANSITIONS, ReservationStatus } from '../../models/types';

describe('VALID_TRANSITIONS state machine', () => {
  it('confirmed can transition to seated, no_show, or cancelled', () => {
    expect(VALID_TRANSITIONS['confirmed']).toEqual(
      expect.arrayContaining(['seated', 'no_show', 'cancelled'])
    );
    expect(VALID_TRANSITIONS['confirmed']).toHaveLength(3);
  });

  it('seated can only transition to completed', () => {
    expect(VALID_TRANSITIONS['seated']).toEqual(['completed']);
  });

  it('completed is a terminal state with no allowed transitions', () => {
    expect(VALID_TRANSITIONS['completed']).toHaveLength(0);
  });

  it('no_show is a terminal state with no allowed transitions', () => {
    expect(VALID_TRANSITIONS['no_show']).toHaveLength(0);
  });

  it('cancelled is a terminal state with no allowed transitions', () => {
    expect(VALID_TRANSITIONS['cancelled']).toHaveLength(0);
  });

  it('confirmed cannot skip directly to completed', () => {
    expect(VALID_TRANSITIONS['confirmed']).not.toContain('completed');
  });

  it('seated cannot transition back to confirmed', () => {
    expect(VALID_TRANSITIONS['seated']).not.toContain('confirmed');
  });

  it('no_show cannot be reversed to confirmed', () => {
    expect(VALID_TRANSITIONS['no_show']).not.toContain('confirmed');
  });

  it('cancelled cannot be reversed to confirmed', () => {
    expect(VALID_TRANSITIONS['cancelled']).not.toContain('confirmed');
  });

  it('covers all five ReservationStatus values', () => {
    const allStatuses: ReservationStatus[] = [
      'confirmed', 'seated', 'completed', 'no_show', 'cancelled',
    ];
    for (const status of allStatuses) {
      expect(VALID_TRANSITIONS).toHaveProperty(status);
      expect(Array.isArray(VALID_TRANSITIONS[status])).toBe(true);
    }
  });

  describe('transition validity helper', () => {
    function canTransition(from: ReservationStatus, to: ReservationStatus): boolean {
      return VALID_TRANSITIONS[from].includes(to);
    }

    it.each([
      ['confirmed', 'seated', true],
      ['confirmed', 'no_show', true],
      ['confirmed', 'cancelled', true],
      ['seated', 'completed', true],
      ['confirmed', 'completed', false],
      ['seated', 'cancelled', false],
      ['completed', 'cancelled', false],
      ['no_show', 'confirmed', false],
      ['cancelled', 'confirmed', false],
    ])('%s → %s should be %s', (from, to, expected) => {
      expect(canTransition(from as ReservationStatus, to as ReservationStatus)).toBe(expected);
    });
  });
});
