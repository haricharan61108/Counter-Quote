import type { Drawing, Edge, Leg, Measurements, Point, ShapeKind } from './types';

export const STANDARD_DEPTH = 25.5;
export const MAX_PIECE_LENGTH = 120;

export const LEG_NAMES: Record<ShapeKind, string[]> = {
  rectangle: ['Run'],
  l: ['Back run', 'Right run'],
  u: ['Back run', 'Left run', 'Right run'],
};

const DEFAULT_WALLS: Record<ShapeKind, number[]> = {
  rectangle: [0],
  l: [0, 1],
  u: [0, 1, 7],
};

const DEFAULT_LENGTHS: Record<ShapeKind, number[]> = {
  rectangle: [96],
  l: [120, 96],
  u: [120, 84, 84],
};

export function defaultDrawing(shape: ShapeKind): Drawing {
  return {
    shape,
    legs: DEFAULT_LENGTHS[shape].map((length) => ({ length, depth: STANDARD_DEPTH })),
    wallEdges: [...DEFAULT_WALLS[shape]],
    edgeProfile: 'eased',
    undermountSinks: 0,
    dropInSinks: 0,
    cooktops: 0,
    faucetHoles: 0,
  };
}

export function outline(drawing: Drawing): Point[] {
  const [a, b, c] = drawing.legs;
  switch (drawing.shape) {
    case 'rectangle':
      return [
        { x: 0, y: 0 },
        { x: a.length, y: 0 },
        { x: a.length, y: a.depth },
        { x: 0, y: a.depth },
      ];
    case 'l':
      return [
        { x: 0, y: 0 },
        { x: a.length, y: 0 },
        { x: a.length, y: b.length },
        { x: a.length - b.depth, y: b.length },
        { x: a.length - b.depth, y: a.depth },
        { x: 0, y: a.depth },
      ];
    case 'u':
      return [
        { x: 0, y: 0 },
        { x: a.length, y: 0 },
        { x: a.length, y: c.length },
        { x: a.length - c.depth, y: c.length },
        { x: a.length - c.depth, y: a.depth },
        { x: b.depth, y: a.depth },
        { x: b.depth, y: b.length },
        { x: 0, y: b.length },
      ];
  }
}

export function edges(drawing: Drawing): Edge[] {
  const points = outline(drawing);
  return points.map((from, index) => {
    const to = points[(index + 1) % points.length];
    return {
      index,
      from,
      to,
      length: Math.hypot(to.x - from.x, to.y - from.y),
      isWall: drawing.wallEdges.includes(index),
    };
  });
}

export function areaSquareInches(points: Point[]): number {
  let twiceArea = 0;
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length];
    twiceArea += p.x * q.y - q.x * p.y;
  });
  return Math.abs(twiceArea) / 2;
}

function roundUp(value: number): number {
  return Math.ceil(value - 1e-9);
}

function seamCount(legs: Leg[]): number {
  const cornerSeams = legs.length - 1;
  const longRunSeams = legs.reduce((sum, leg) => sum + roundUp(leg.length / MAX_PIECE_LENGTH) - 1, 0);
  return cornerSeams + longRunSeams;
}

export function measure(drawing: Drawing): Measurements {
  const exposedInches = edges(drawing)
    .filter((edge) => !edge.isWall)
    .reduce((sum, edge) => sum + edge.length, 0);
  return {
    squareFeet: roundUp(areaSquareInches(outline(drawing)) / 144),
    exposedEdgeFeet: roundUp(exposedInches / 12),
    seams: seamCount(drawing.legs),
  };
}

export function validate(drawing: Drawing): string[] {
  const names = LEG_NAMES[drawing.shape];
  const errors: string[] = [];
  drawing.legs.forEach((leg, i) => {
    if (!(leg.length > 0) || !(leg.depth > 0)) {
      errors.push(`${names[i]}: length and depth must be greater than 0.`);
    }
  });
  if (drawing.shape === 'rectangle') return errors;

  const [back, ...sides] = drawing.legs;
  sides.forEach((side, i) => {
    if (side.length <= back.depth) {
      errors.push(`${names[i + 1]} must be longer than the back run's depth (${back.depth} in).`);
    }
  });
  const sideDepths = sides.reduce((sum, side) => sum + side.depth, 0);
  if (back.length <= sideDepths) {
    errors.push(`Back run must be longer than the side runs' depths combined (${sideDepths} in).`);
  }
  return errors;
}