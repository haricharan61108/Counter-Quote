import { edges, outline } from '../quote/geometry';
import type { Drawing, Point } from '../quote/types';

const WIDTH = 560;
const HEIGHT = 340;
const PAD = 44;

interface Props {
  drawing: Drawing;
  onToggleEdge: (index: number) => void;
}

function seamLines(drawing: Drawing): [Point, Point][] {
  const [a, b, c] = drawing.legs;
  if (drawing.shape === 'l') {
    return [[{ x: a.length - b.depth, y: a.depth }, { x: a.length, y: a.depth }]];
  }
  if (drawing.shape === 'u') {
    return [
      [{ x: 0, y: a.depth }, { x: b.depth, y: a.depth }],
      [{ x: a.length - c.depth, y: a.depth }, { x: a.length, y: a.depth }],
    ];
  }
  return [];
}

function cutoutLabels(drawing: Drawing): string[] {
  return [
    ...Array(drawing.undermountSinks).fill('Sink'),
    ...Array(drawing.dropInSinks).fill('Sink'),
    ...Array(drawing.cooktops).fill('Cooktop'),
  ];
}

export function CounterDrawing({ drawing, onToggleEdge }: Props) {
  const points = outline(drawing);
  const maxX = Math.max(...points.map((p) => p.x));
  const maxY = Math.max(...points.map((p) => p.y));
  const scale = Math.min((WIDTH - 2 * PAD) / maxX, (HEIGHT - 2 * PAD) / maxY);
  const toPx = (p: Point) => ({ x: PAD + p.x * scale, y: PAD + p.y * scale });

  const back = drawing.legs[0];
  const cutouts = cutoutLabels(drawing);
  const cutoutWidth = Math.min(30, back.length / (cutouts.length + 1));
  const cutoutDepth = Math.min(16, back.depth * 0.6);

  return (
    <svg className="drawing" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label="Countertop drawing">
      <polygon
        points={points.map((p) => `${toPx(p).x},${toPx(p).y}`).join(' ')}
        fill="#e4e1d8"
      />

      {cutouts.map((label, i) => {
        const centerX = (back.length * (i + 1)) / (cutouts.length + 1);
        const topLeft = toPx({ x: centerX - cutoutWidth / 2, y: (back.depth - cutoutDepth) / 2 });
        return (
          <g key={i}>
            <rect
              x={topLeft.x}
              y={topLeft.y}
              width={cutoutWidth * scale}
              height={cutoutDepth * scale}
              rx={4}
              fill="#fff"
              stroke="#555"
            />
            <text x={topLeft.x + (cutoutWidth * scale) / 2} y={topLeft.y + (cutoutDepth * scale) / 2 + 4} className="drawing-cutout">
              {label}
            </text>
          </g>
        );
      })}

      {seamLines(drawing).map(([from, to], i) => (
        <line key={i} {...{ x1: toPx(from).x, y1: toPx(from).y, x2: toPx(to).x, y2: toPx(to).y }} className="drawing-seam" />
      ))}

      {edges(drawing).map((edge) => {
        const from = toPx(edge.from);
        const to = toPx(edge.to);
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const length = Math.hypot(dx, dy) || 1;
        const offset = 14 + 12 * Math.abs(dy / length);
        const label = { x: (from.x + to.x) / 2 + (dy / length) * offset, y: (from.y + to.y) / 2 - (dx / length) * offset + 4 };
        return (
          <g key={edge.index} className="drawing-edge" onClick={() => onToggleEdge(edge.index)}>
            <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} className="drawing-edge-hit" />
            <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} className={edge.isWall ? 'drawing-wall' : 'drawing-exposed'} />
            <text x={label.x} y={label.y} className="drawing-label">
              {Math.round(edge.length * 10) / 10}″
            </text>
          </g>
        );
      })}
    </svg>
  );
}