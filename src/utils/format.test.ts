import { describe, expect, it } from 'vitest';
import { formatFcfa, formatTime } from './format';

describe('formatFcfa', () => {
  it('formats zero with explicit FCFA currency', () => {
    expect(formatFcfa(0)).toBe('0 FCFA');
  });

  it('formats thousands with a regular space separator', () => {
    expect(formatFcfa(3500)).toBe('3 500 FCFA');
    expect(formatFcfa(12500)).toBe('12 500 FCFA');
    expect(formatFcfa(1250000)).toBe('1 250 000 FCFA');
  });

  it('formats amounts under 1000 without separator', () => {
    expect(formatFcfa(500)).toBe('500 FCFA');
  });

  it('rounds decimal amounts to nearest integer FCFA', () => {
    expect(formatFcfa(3499.6)).toBe('3 500 FCFA');
  });

  it('handles negative amounts cleanly', () => {
    expect(formatFcfa(-1500)).toBe('-1 500 FCFA');
  });
});

describe('formatTime', () => {
  it('formats an ISO timestamp into HH:MM', () => {
    const date = new Date(2026, 10, 25, 14, 5, 0);
    expect(formatTime(date.toISOString())).toBe('14:05');
  });
});
