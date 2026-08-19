// ============================================================
// DayRangeBar — Visual range indicator (TradingView-style)
// ============================================================

import { formatPrice } from '../utils/formatters';

export default function DayRangeBar({ low, high, current, symbol }) {
  if (low == null || high == null || current == null) return null;

  const range = high - low;
  const position = range > 0 ? ((current - low) / range) * 100 : 50;
  const clampedPosition = Math.max(0, Math.min(100, position));

  return (
    <div className="day-range">
      <div className="day-range-labels">
        <span className="day-range-label">Day Range</span>
      </div>
      <div className="day-range-track">
        <div className="day-range-fill" style={{ width: `${clampedPosition}%` }} />
        <div
          className="day-range-marker"
          style={{ left: `${clampedPosition}%` }}
        />
      </div>
      <div className="day-range-values">
        <span className="day-range-low">{formatPrice(low, symbol)}</span>
        <span className="day-range-high">{formatPrice(high, symbol)}</span>
      </div>
    </div>
  );
}
