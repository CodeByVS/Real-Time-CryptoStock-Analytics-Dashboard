// ============================================================
// PriceTicker — Horizontally scrolling ticker bar
// ============================================================

import { useMemo } from 'react';
import { ASSETS } from '../utils/constants';
import { formatPrice, formatPercent } from '../utils/formatters';

export default function PriceTicker({ prices }) {
  // Build ticker items from latest prices
  const items = useMemo(() => {
    return ASSETS.map(asset => {
      const p = prices?.[asset.symbol];
      const currentPrice = p?.price ?? p?.currentPrice ?? null;
      const changePercent = p?.changePercent ?? p?.dailyChangePercent ?? 0;
      return {
        ...asset,
        currentPrice,
        changePercent,
        isPositive: changePercent >= 0,
      };
    });
  }, [prices]);

  const renderItems = (keyPrefix) =>
    items.map((item, i) => (
      <span className="ticker-item" key={`${keyPrefix}-${item.symbol}-${i}`}>
        <span className="ticker-item-icon">{item.icon}</span>
        <span className="ticker-item-symbol">{item.symbol}</span>
        <span className="ticker-item-price">
          {item.currentPrice != null
            ? formatPrice(item.currentPrice, item.symbol)
            : '$—'}
        </span>
        <span className={`ticker-item-change ${item.isPositive ? 'positive' : 'negative'}`}>
          {item.isPositive ? '▲' : '▼'} {formatPercent(item.changePercent)}
        </span>
        {i < items.length - 1 && <span className="ticker-separator">|</span>}
      </span>
    ));

  return (
    <div className="ticker-bar dashboard-ticker-area">
      <div className="ticker-track">
        {/* Duplicate for seamless infinite loop */}
        {renderItems('a')}
        {renderItems('b')}
        {renderItems('c')}
      </div>
    </div>
  );
}
