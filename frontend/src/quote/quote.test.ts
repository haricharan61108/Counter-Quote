import { describe, expect, it } from 'vitest';
import { defaultDrawing, measure, validate } from './geometry';
import { priceQuote } from './pricing';
import type { Drawing } from './types';

function kitchenL(): Drawing {
  return {
    ...defaultDrawing('l'),
    legs: [
      { length: 120, depth: 25.5 },
      { length: 96, depth: 25.5 },
    ],
    edgeProfile: 'bullnose',
    undermountSinks: 1,
  };
}

describe('measure', () => {
  it('counts the L corner only once', () => {
    expect(measure(kitchenL()).squareFeet).toBe(34);
  });

  it('charges edge only on the exposed sides of an L', () => {
    expect(measure(kitchenL()).exposedEdgeFeet).toBe(18);
  });

  it('rounds a rectangle up to the next whole square foot', () => {
    const vanity: Drawing = { ...defaultDrawing('rectangle'), legs: [{ length: 31, depth: 22 }] };
    expect(measure(vanity).squareFeet).toBe(5);
  });

  it('counts the U as three rectangles with both corners once', () => {
    const u: Drawing = {
      ...defaultDrawing('u'),
      legs: [
        { length: 120, depth: 25.5 },
        { length: 84, depth: 25.5 },
        { length: 84, depth: 25.5 },
      ],
    };
    const expected = Math.ceil((120 * 25.5 + 2 * (84 - 25.5) * 25.5) / 144);
    expect(measure(u).squareFeet).toBe(expected);
    expect(measure(u).seams).toBe(2);
  });

  it('adds a seam when a straight run is longer than one slab piece', () => {
    const long: Drawing = { ...defaultDrawing('rectangle'), legs: [{ length: 150, depth: 25.5 }] };
    expect(measure(long).seams).toBe(1);
  });
});

describe('priceQuote', () => {
  it('prices the research example at $3,240', () => {
    expect(priceQuote(kitchenL(), 'Quartz').total).toBe(3240);
  });

  it('applies the minimum job charge to a small vanity', () => {
    const vanity: Drawing = {
      ...defaultDrawing('rectangle'),
      legs: [{ length: 31, depth: 22 }],
      undermountSinks: 1,
    };
    const quote = priceQuote(vanity, 'Quartz');
    expect(quote.total).toBe(1000);
    expect(quote.lines.at(-1)?.label).toBe('Minimum job charge');
  });

  it('charges for seams beyond the first', () => {
    const u = defaultDrawing('u');
    const seamLine = priceQuote(u, 'Granite').lines.find((line) => line.label === 'Seams');
    expect(seamLine?.amount).toBe(100);
  });
});

describe('validate', () => {
  it('rejects an L whose side run is shorter than the back depth', () => {
    const bad: Drawing = {
      ...defaultDrawing('l'),
      legs: [
        { length: 120, depth: 25.5 },
        { length: 20, depth: 25.5 },
      ],
    };
    expect(validate(bad)).toHaveLength(1);
  });

  it('accepts the default shapes', () => {
    expect(validate(defaultDrawing('rectangle'))).toEqual([]);
    expect(validate(defaultDrawing('l'))).toEqual([]);
    expect(validate(defaultDrawing('u'))).toEqual([]);
  });
});