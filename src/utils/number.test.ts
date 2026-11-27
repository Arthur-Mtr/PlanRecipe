import { describe, expect, it } from 'vitest';
import { formatDecimal, parseDecimal } from './number';

describe('parseDecimal', () => {
  it.each([
    ['150', 150],
    ['1,5', 1.5],
    ['1.5', 1.5],
    [' 1 000 ', 1000],
    ['0', 0],
    [',5', 0.5],
    ['2,', 2],
    ['-3', -3],
  ])('lit « %s » comme %d', (input, expected) => {
    expect(parseDecimal(input)).toBe(expected);
  });

  it.each(['', '   ', 'abc', '1,2,3', '1.2.3', '12g', '-'])('refuse « %s »', (input) => {
    expect(parseDecimal(input)).toBeNull();
  });
});

describe('formatDecimal', () => {
  it('utilise la virgule décimale', () => {
    expect(formatDecimal(1.5)).toBe('1,5');
    expect(formatDecimal(150)).toBe('150');
  });
});
