import type { Quote } from '../quote/types';

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

export function QuotePanel({ quote }: { quote: Quote }) {
  const { squareFeet, exposedEdgeFeet, seams } = quote.measurements;
  return (
    <section className="card">
      <h2>Quote</h2>
      <p className="muted">
        {squareFeet} sq ft · {exposedEdgeFeet} ft finished edge · {seams} seam{seams === 1 ? '' : 's'}
      </p>
      <table className="quote-table">
        <tbody>
          {quote.lines.map((line) => (
            <tr key={line.label}>
              <td>
                {line.label}
                <div className="muted">{line.detail}</div>
              </td>
              <td className="amount">{money.format(line.amount)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td>Total</td>
            <td className="amount">{money.format(quote.total)}</td>
          </tr>
        </tfoot>
      </table>
    </section>
  );
}