import type { EdgeProfile } from './types';

export interface PriceTable {
  materialPerSqFt: Record<string, number>;
  edgePerFt: Record<EdgeProfile, number>;
  undermountSink: number;
  dropInSink: number;
  cooktop: number;
  faucetHole: number;
  seam: number;
  freeSeams: number;
  minimumJob: number;
}

export const PRICES: PriceTable = {
  materialPerSqFt: { Granite: 75, Quartz: 80, Marble: 110 },
  edgePerFt: { eased: 0, bevel: 10, bullnose: 15, ogee: 30 },
  undermountSink: 250,
  dropInSink: 150,
  cooktop: 150,
  faucetHole: 40,
  seam: 100,
  freeSeams: 1,
  minimumJob: 1000,
};

export const EDGE_LABELS: Record<EdgeProfile, string> = {
  eased: 'Eased',
  bevel: 'Bevel',
  bullnose: 'Bullnose',
  ogee: 'Ogee',
};