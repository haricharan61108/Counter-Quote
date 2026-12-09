import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { getJob, updateJob, type Job } from '../api';
import { CounterDrawing } from '../components/CounterDrawing';
import { QuotePanel } from '../components/QuotePanel';
import { defaultDrawing, LEG_NAMES, validate } from '../quote/geometry';
import { EDGE_LABELS, PRICES } from '../quote/prices';
import { priceQuote } from '../quote/pricing';
import type { Drawing, EdgeProfile, Leg, ShapeKind } from '../quote/types';

const SHAPES: { kind: ShapeKind; label: string }[] = [
  { kind: 'rectangle', label: 'Rectangle' },
  { kind: 'l', label: 'L-shape' },
  { kind: 'u', label: 'U-shape' },
];

const COUNTS: { key: 'undermountSinks' | 'dropInSinks' | 'cooktops' | 'faucetHoles'; label: string }[] = [
  { key: 'undermountSinks', label: 'Undermount sinks' },
  { key: 'dropInSinks', label: 'Drop-in sinks' },
  { key: 'cooktops', label: 'Cooktops' },
  { key: 'faucetHoles', label: 'Faucet holes' },
];

function loadDrawing(job: Job): Drawing {
  if (!job.drawingJson) return defaultDrawing('l');
  try {
    // Fill in anything an old or partial saved drawing is missing, so it can't crash the editor.
    const saved = JSON.parse(job.drawingJson) as Partial<Drawing>;
    const shape = saved.shape && LEG_NAMES[saved.shape] ? saved.shape : 'l';
    const fresh = defaultDrawing(shape);
    const legsOk = Array.isArray(saved.legs) && saved.legs.length === fresh.legs.length;
    return {
      ...fresh,
      ...saved,
      shape,
      legs: legsOk ? saved.legs! : fresh.legs,
      wallEdges: legsOk && Array.isArray(saved.wallEdges) ? saved.wallEdges : fresh.wallEdges,
    };
  } catch {
    return defaultDrawing('l');
  }
}

export function JobPage() {
  const id = Number(useParams().id);
  const { data: job, error } = useQuery({ queryKey: ['jobs', id], queryFn: () => getJob(id) });

  if (error) return <p className="errors">{error.message}</p>;
  if (!job) return <p>Loading…</p>;
  return <JobEditor key={job.id} job={job} />;
}

function JobEditor({ job }: { job: Job }) {
  const queryClient = useQueryClient();
  const [drawing, setDrawing] = useState<Drawing>(() => loadDrawing(job));
  const [material, setMaterial] = useState(job.material);
  const [dirty, setDirty] = useState(false);

  const errors = validate(drawing);
  const quote = errors.length === 0 ? priceQuote(drawing, material) : null;

  const save = useMutation({
    mutationFn: updateJob,
    onSuccess: (saved) => {
      queryClient.setQueryData(['jobs', saved.id], saved);
      queryClient.invalidateQueries({ queryKey: ['jobs'], exact: true });
      setDirty(false);
    },
  });

  const change = (next: Drawing) => {
    setDrawing(next);
    setDirty(true);
  };

  const changeShape = (shape: ShapeKind) => {
    const fresh = defaultDrawing(shape);
    change({ ...drawing, shape, legs: fresh.legs, wallEdges: fresh.wallEdges });
  };

  const changeLeg = (index: number, field: keyof Leg, value: number) => {
    change({ ...drawing, legs: drawing.legs.map((leg, i) => (i === index ? { ...leg, [field]: value } : leg)) });
  };

  const toggleEdge = (index: number) => {
    const wallEdges = drawing.wallEdges.includes(index)
      ? drawing.wallEdges.filter((i) => i !== index)
      : [...drawing.wallEdges, index];
    change({ ...drawing, wallEdges });
  };

  const handleSave = () => {
    if (!quote) return;
    save.mutate({ ...job, material, drawingJson: JSON.stringify(drawing), quoteTotal: quote.total });
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>{job.customerName}</h1>
          <p className="muted">{dirty ? 'Unsaved changes' : 'All changes saved'}</p>
        </div>
        <button className="button" onClick={handleSave} disabled={!dirty || !quote || save.isPending}>
          {save.isPending ? 'Saving…' : 'Save'}
        </button>
      </div>
      {save.error && <p className="errors">{save.error.message}</p>}

      <div className="editor">
        <div>
          <section className="card">
            <div className="toolbar">
              {SHAPES.map((s) => (
                <button
                  key={s.kind}
                  className={`toggle ${drawing.shape === s.kind ? 'active' : ''}`}
                  onClick={() => changeShape(s.kind)}
                >
                  {s.label}
                </button>
              ))}
            </div>
            {errors.length > 0 ? (
              <div className="errors">{errors.map((e) => <div key={e}>{e}</div>)}</div>
            ) : (
              <CounterDrawing drawing={drawing} onToggleEdge={toggleEdge} />
            )}
            <p className="legend">
              <span className="swatch wall" /> Against wall
              <span className="swatch exposed" /> Finished edge
              <span className="swatch seam" /> Seam
              <span className="muted"> · Click an edge to switch it</span>
            </p>
          </section>

          <section className="card">
            <h2>Sizes (inches)</h2>
            <table className="sizes">
              <thead>
                <tr><th>Run</th><th>Length</th><th>Depth</th></tr>
              </thead>
              <tbody>
                {drawing.legs.map((leg, i) => (
                  <tr key={i}>
                    <td>{LEG_NAMES[drawing.shape][i]}</td>
                    {(['length', 'depth'] as const).map((field) => (
                      <td key={field}>
                        <input
                          type="number"
                          min={1}
                          step={0.5}
                          value={Number.isNaN(leg[field]) ? '' : leg[field]}
                          onChange={(e) => changeLeg(i, field, e.target.valueAsNumber)}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <section className="card options">
            <h2>Options</h2>
            <label>
              Material
              <select value={material} onChange={(e) => { setMaterial(e.target.value); setDirty(true); }}>
                {Object.keys(PRICES.materialPerSqFt).map((m) => <option key={m}>{m}</option>)}
              </select>
            </label>
            <label>
              Edge profile
              <select
                value={drawing.edgeProfile}
                onChange={(e) => change({ ...drawing, edgeProfile: e.target.value as EdgeProfile })}
              >
                {Object.entries(EDGE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
            {COUNTS.map(({ key, label }) => (
              <label key={key}>
                {label}
                <input
                  type="number"
                  min={0}
                  max={6}
                  value={drawing[key]}
                  onChange={(e) => change({ ...drawing, [key]: Math.max(0, e.target.valueAsNumber || 0) })}
                />
              </label>
            ))}
          </section>
        </div>

        <div>
          {quote ? <QuotePanel quote={quote} /> : <section className="card muted">Fix the sizes to see a price.</section>}
        </div>
      </div>
    </>
  );
}