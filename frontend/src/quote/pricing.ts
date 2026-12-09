import { measure } from './geometry';
import { EDGE_LABELS, PRICES, type PriceTable } from './prices';
import type { Drawing, Quote, QuoteLine } from './types';

function perItem(label: string, count: number, price: number): QuoteLine[] {
  if (count <= 0) return [];
  return [{ label, detail: `${count} × $${price}`, amount: count * price }];
}

export function priceQuote(drawing: Drawing, material: string, prices: PriceTable = PRICES): Quote {
  const measurements = measure(drawing);
  const materialRate = prices.materialPerSqFt[material] ?? 0;
  const edgeRate = prices.edgePerFt[drawing.edgeProfile];
  const paidSeams = Math.max(0, measurements.seams - prices.freeSeams);

  const lines: QuoteLine[] = [
    {
      label: `${material || 'Material'} (installed)`,
      detail: `${measurements.squareFeet} sq ft × $${materialRate}`,
      amount: measurements.squareFeet * materialRate,
    },
    {
      label: `${EDGE_LABELS[drawing.edgeProfile]} edge`,
      detail: edgeRate === 0
        ? `${measurements.exposedEdgeFeet} ft, included`
        : `${measurements.exposedEdgeFeet} ft × $${edgeRate}`,
      amount: measurements.exposedEdgeFeet * edgeRate,
    },
    ...perItem('Undermount sink cutout', drawing.undermountSinks, prices.undermountSink),
    ...perItem('Drop-in sink cutout', drawing.dropInSinks, prices.dropInSink),
    ...perItem('Cooktop cutout', drawing.cooktops, prices.cooktop),
    ...perItem('Faucet hole', drawing.faucetHoles, prices.faucetHole),
  ];

  if (measurements.seams > 0) {
    lines.push({
      label: 'Seams',
      detail: paidSeams === 0
        ? `${measurements.seams}, first ${prices.freeSeams} included`
        : `${paidSeams} extra × $${prices.seam}`,
      amount: paidSeams * prices.seam,
    });
  }

  const subtotal = lines.reduce((sum, line) => sum + line.amount, 0);
  if (subtotal < prices.minimumJob) {
    lines.push({
      label: 'Minimum job charge',
      detail: `raises total to $${prices.minimumJob}`,
      amount: prices.minimumJob - subtotal,
    });
  }

  return {
    measurements,
    lines,
    total: lines.reduce((sum, line) => sum + line.amount, 0),
  };
}