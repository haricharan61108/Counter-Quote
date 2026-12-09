export type ShapeKind = 'rectangle' | 'l' | 'u';

export type EdgeProfile = 'eased' | 'bevel' | 'bullnose' | 'ogee';

export interface Leg {
  length: number;
  depth: number;
}

export interface Drawing {
  shape: ShapeKind;
  legs: Leg[];
  wallEdges: number[];
  edgeProfile: EdgeProfile;
  undermountSinks: number;
  dropInSinks: number;
  cooktops: number;
  faucetHoles: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Edge {
  index: number;
  from: Point;
  to: Point;
  length: number;
  isWall: boolean;
}

export interface Measurements {
  squareFeet: number;
  exposedEdgeFeet: number;
  seams: number;
}

export interface QuoteLine {
  label: string;
  detail: string;
  amount: number;
}

export interface Quote {
  measurements: Measurements;
  lines: QuoteLine[];
  total: number;
}