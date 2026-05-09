import { createReservationSchema } from '../../schemas/reservationSchemas';
import { guestNoteSchema } from '../../schemas/tableSchemas';
import { registerSchema } from '../../schemas/authSchemas';

const VALID_RESERVATION_BASE = {
  table_id: 'some-table-id',
  date: '2099-06-15',
  time: '18:00',
  party_size: 2,
};

describe('createReservationSchema — special_requests BVA (max 300 chars)', () => {
  it('accepts null special_requests', () => {
    const result = createReservationSchema.safeParse({ ...VALID_RESERVATION_BASE, special_requests: null });
    expect(result.success).toBe(true);
  });

  it('accepts omitted special_requests', () => {
    const result = createReservationSchema.safeParse(VALID_RESERVATION_BASE);
    expect(result.success).toBe(true);
  });

  it('accepts 1-character special request', () => {
    const result = createReservationSchema.safeParse({ ...VALID_RESERVATION_BASE, special_requests: 'a' });
    expect(result.success).toBe(true);
  });

  it('accepts 299-character special request (below boundary)', () => {
    const result = createReservationSchema.safeParse({
      ...VALID_RESERVATION_BASE, special_requests: 'a'.repeat(299),
    });
    expect(result.success).toBe(true);
  });

  it('accepts exactly 300 characters (at boundary)', () => {
    const result = createReservationSchema.safeParse({
      ...VALID_RESERVATION_BASE, special_requests: 'a'.repeat(300),
    });
    expect(result.success).toBe(true);
  });

  it('rejects 301 characters (above boundary)', () => {
    const result = createReservationSchema.safeParse({
      ...VALID_RESERVATION_BASE, special_requests: 'a'.repeat(301),
    });
    expect(result.success).toBe(false);
  });
});

describe('guestNoteSchema — note BVA (min 1, max 500 chars)', () => {
  it('rejects empty string (below min boundary)', () => {
    expect(guestNoteSchema.safeParse({ note: '' }).success).toBe(false);
  });

  it('accepts 1 character (at min boundary)', () => {
    expect(guestNoteSchema.safeParse({ note: 'a' }).success).toBe(true);
  });

  it('accepts 499 characters (below max boundary)', () => {
    expect(guestNoteSchema.safeParse({ note: 'a'.repeat(499) }).success).toBe(true);
  });

  it('accepts exactly 500 characters (at max boundary)', () => {
    expect(guestNoteSchema.safeParse({ note: 'a'.repeat(500) }).success).toBe(true);
  });

  it('rejects 501 characters (above max boundary)', () => {
    expect(guestNoteSchema.safeParse({ note: 'a'.repeat(501) }).success).toBe(false);
  });
});

describe('registerSchema — password BVA', () => {
  const BASE = { name: 'John Smith', email: 'john@example.com', password: 'Valid1!' };

  it('accepts a valid password meeting all requirements', () => {
    expect(registerSchema.safeParse({ ...BASE, password: 'Abcdef1!' }).success).toBe(true);
  });

  it('rejects password shorter than 8 characters (BVA: 7 chars)', () => {
    expect(registerSchema.safeParse({ ...BASE, password: 'Abc1!xy' }).success).toBe(false);
  });

  it('accepts password of exactly 8 characters (BVA: min boundary)', () => {
    expect(registerSchema.safeParse({ ...BASE, password: 'Abcde1!x' }).success).toBe(true);
  });

  it('accepts password of exactly 64 characters (BVA: max boundary)', () => {
    const long = 'A1!' + 'a'.repeat(61);
    expect(registerSchema.safeParse({ ...BASE, password: long }).success).toBe(true);
  });

  it('rejects password of 65 characters (BVA: above max)', () => {
    const tooLong = 'A1!' + 'a'.repeat(62);
    expect(registerSchema.safeParse({ ...BASE, password: tooLong }).success).toBe(false);
  });

  it('rejects password missing uppercase letter', () => {
    expect(registerSchema.safeParse({ ...BASE, password: 'abcdef1!' }).success).toBe(false);
  });

  it('rejects password missing number', () => {
    expect(registerSchema.safeParse({ ...BASE, password: 'Abcdefg!' }).success).toBe(false);
  });

  it('rejects password missing special character', () => {
    expect(registerSchema.safeParse({ ...BASE, password: 'Abcdef12' }).success).toBe(false);
  });
});

describe('registerSchema — name validation', () => {
  const BASE = { email: 'user@example.com', password: 'Valid1!x' };

  it('accepts simple first name', () => {
    expect(registerSchema.safeParse({ ...BASE, name: 'John' }).success).toBe(true);
  });

  it('accepts name with space', () => {
    expect(registerSchema.safeParse({ ...BASE, name: 'John Smith' }).success).toBe(true);
  });

  it('accepts name with hyphen', () => {
    expect(registerSchema.safeParse({ ...BASE, name: 'Mary-Jane' }).success).toBe(true);
  });

  it("accepts name with apostrophe", () => {
    expect(registerSchema.safeParse({ ...BASE, name: "O'Brien" }).success).toBe(true);
  });

  it('rejects name containing numbers', () => {
    expect(registerSchema.safeParse({ ...BASE, name: 'John123' }).success).toBe(false);
  });

  it('rejects name containing @ symbol', () => {
    expect(registerSchema.safeParse({ ...BASE, name: 'Jo@hn' }).success).toBe(false);
  });

  it('rejects empty name', () => {
    expect(registerSchema.safeParse({ ...BASE, name: '' }).success).toBe(false);
  });
});
