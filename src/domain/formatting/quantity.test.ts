import { describe, expect, it } from 'vitest';
import { formatQuantity, formatQuantitySpec, formatTime } from './quantity';

describe('formatQuantity', () => {
  it.each([
    [{ amount: 150, unit: 'g', state: 'raw' } as const, '150 g cru'],
    [{ amount: 450, unit: 'g', state: 'cooked' } as const, '450 g cuit'],
    [{ amount: 150, unit: 'ml' } as const, '150 ml'],
    [{ amount: 1, unit: 'portion' } as const, '1 portion'],
    [{ amount: 1.5, unit: 'portion' } as const, '1,5 portion'],
    [{ amount: 3, unit: 'portion' } as const, '3 portions'],
    [{ amount: 2, unit: 'unit' } as const, '2 unités'],
    [{ amount: 1, unit: 'tbsp' } as const, '1 cuillère à soupe'],
  ])('%o → « %s »', (quantity, expected) => {
    expect(formatQuantity(quantity)).toBe(expected);
  });
});

describe('formatQuantitySpec', () => {
  const quantity = { amount: 150, unit: 'g', state: 'raw' } as const;

  it.each([
    ['exact', '150 g cru'],
    ['approximate', 'environ 150 g cru'],
    ['minimum', '150 g cru minimum'],
    ['maximum', '150 g cru maximum'],
  ] as const)('%s → « %s »', (kind, expected) => {
    expect(formatQuantitySpec({ quantity, kind, optional: false })).toBe(expected);
  });
});

describe('formatTime', () => {
  it.each([
    ['08:00', '8 h'],
    ['12:30', '12 h 30'],
    ['22:05', '22 h 05'],
  ])('%s → « %s »', (time, expected) => {
    expect(formatTime(time)).toBe(expected);
  });
});
