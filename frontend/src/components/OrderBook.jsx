// ============================================================
// OrderBook — Simulated bid/ask depth visualization
// ============================================================

import { useMemo } from 'react';
import { formatPrice, formatNumber } from '../utils/formatters';

/**
 * Generate simulated order-book levels around the current price.
 * In a real app this would come from a WebSocket feed.
 */
function generateLevels(basePrice, side, count = 10) {
  const levels = [];
  // Use a deterministic-ish seed based on price to avoid wild flickering
  const seed = Math.floor(basePrice * 100);

  for (let i = 1; i <= count; i++) {
    const offset = (i * 0.001) * basePrice; // 0.1% increments
    const price = side === 'bid'
      ? basePrice - offset
      : basePrice + offset;

    // Pseudo-random size that's loosely consistent for a given price level
    const sizeSeed = ((seed + i * 7 + (side === 'bid' ? 3 : 17)) % 100) + 1;
    const size = (sizeSeed / 100) * 5 + 0.1;

    levels.push({
      price,
      size: parseFloat(size.toFixed(4)),
    });
  }

  // Sort bids descending, asks ascending
  if (side === 'bid') levels.sort((a, b) => b.price - a.price);
  else levels.sort((a, b) => a.price - b.price);

  // Compute running total
  let total = 0;
  for (const level of levels) {
    total += level.size;
    level.total = parseFloat(total.toFixed(4));
  }

  return levels;
}

export default function OrderBook({ price, symbol }) {
  const currentPrice = price?.price ?? price?.currentPrice ?? 0;

  const { bids, asks, spread, spreadPercent, maxTotal } = useMemo(() => {
    if (!currentPrice) {
      return { bids: [], asks: [], spread: 0, spreadPercent: 0, maxTotal: 1 };
    }

    const b = generateLevels(currentPrice, 'bid', 10);
    const a = generateLevels(currentPrice, 'ask', 10);

    const bestBid = b.length > 0 ? b[0].price : currentPrice;
    const bestAsk = a.length > 0 ? a[0].price : currentPrice;
    const sp = bestAsk - bestBid;
    const spPct = (sp / currentPrice) * 100;

    const allTotals = [...b.map(l => l.total), ...a.map(l => l.total)];
    const mt = Math.max(...allTotals, 1);

    return { bids: b, asks: a, spread: sp, spreadPercent: spPct, maxTotal: mt };
  }, [currentPrice]);

  if (!currentPrice) {
    return (
      <div className="order-book">
        <div className="order-book-title">Order Book</div>
        <div className="no-data">
          <span className="no-data-icon">📋</span>
          <span>Waiting for price data…</span>
        </div>
      </div>
    );
  }

  return (
    <div className="order-book">
      <div className="order-book-title">Order Book</div>

      {/* Header */}
      <div className="order-book-header">
        <span>Price</span>
        <span>Size</span>
        <span>Total</span>
      </div>

      {/* Ask levels (reversed so lowest ask is closest to spread) */}
      <div className="order-book-rows">
        {[...asks].reverse().map((level, i) => (
          <div className="order-book-row" key={`ask-${i}`}>
            <div
              className="order-book-depth-bar ask"
              style={{ width: `${(level.total / maxTotal) * 100}%` }}
            />
            <span className="price ask">{formatPrice(level.price, symbol)}</span>
            <span className="size">{formatNumber(level.size, 4)}</span>
            <span className="total">{formatNumber(level.total, 4)}</span>
          </div>
        ))}
      </div>

      {/* Spread */}
      <div className="order-book-spread">
        <span className="order-book-spread-label">Spread</span>
        <span className="order-book-spread-value">
          {formatPrice(spread, symbol)} ({spreadPercent.toFixed(3)}%)
        </span>
      </div>

      {/* Bid levels */}
      <div className="order-book-rows">
        {bids.map((level, i) => (
          <div className="order-book-row" key={`bid-${i}`}>
            <div
              className="order-book-depth-bar bid"
              style={{ width: `${(level.total / maxTotal) * 100}%` }}
            />
            <span className="price bid">{formatPrice(level.price, symbol)}</span>
            <span className="size">{formatNumber(level.size, 4)}</span>
            <span className="total">{formatNumber(level.total, 4)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
