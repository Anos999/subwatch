import { describe, expect, it } from 'vitest';
import {
  advanceRenewalDate,
  daysUntil,
  escapeCsvCell,
  normalizeToMonthly,
} from '../src/utils/billing.js';

describe('billing utilities', () => {
  it('normalizes billing cycles to monthly INR equivalent', () => {
    expect(normalizeToMonthly(500, 'monthly')).toBe(500);
    expect(normalizeToMonthly(1500, 'quarterly')).toBe(500);
    expect(normalizeToMonthly(12000, 'yearly')).toBe(1000);
    expect(normalizeToMonthly(100, 'weekly')).toBe(433.33);
  });

  it('clamps month-end rollover on non-leap year (Jan 31 -> Feb 28)', () => {
    const next = advanceRenewalDate('2025-01-31T00:00:00.000Z', 'monthly');
    expect(next.toISOString().slice(0, 10)).toBe('2025-02-28');
  });

  it('clamps month-end rollover on leap year (Jan 31 -> Feb 29)', () => {
    const next = advanceRenewalDate('2024-01-31T00:00:00.000Z', 'monthly');
    expect(next.toISOString().slice(0, 10)).toBe('2024-02-29');
  });

  it('advances weekly, quarterly, and yearly cycles accurately', () => {
    expect(advanceRenewalDate('2026-03-01T00:00:00.000Z', 'weekly').toISOString().slice(0, 10)).toBe(
      '2026-03-08'
    );
    expect(
      advanceRenewalDate('2026-01-15T00:00:00.000Z', 'quarterly').toISOString().slice(0, 10)
    ).toBe('2026-04-15');
    expect(advanceRenewalDate('2026-02-28T00:00:00.000Z', 'yearly').toISOString().slice(0, 10)).toBe(
      '2027-02-28'
    );
  });

  it('calculates whole days remaining correctly', () => {
    const now = new Date('2026-12-17T10:30:00.000Z');
    expect(daysUntil('2026-12-20T00:00:00.000Z', now)).toBe(3);
    expect(daysUntil('2026-12-15T00:00:00.000Z', now)).toBe(-2);
  });

  it('escapes CSV cells containing commas or quotes', () => {
    expect(escapeCsvCell('Netflix, Standard')).toBe('"Netflix, Standard"');
    expect(escapeCsvCell('Plan "Pro"')).toBe('"Plan ""Pro"""');
  });
});
