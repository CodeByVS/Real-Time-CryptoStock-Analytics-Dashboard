// ============================================================
// AssetCard — Clickable card with price, change%, & sparkline
// ============================================================

import { useState, useEffect, useRef, useMemo } from 'react';
import { formatPrice, formatPercent } from '../utils/formatters';

export default function AssetCard({ asset, price, isSelected, onClick }) {
  const [flashClass, setFlashClass] = useState('');
  const prevPriceRef = useRef(null);
  const historyRef = useRef([]);

  const currentPrice = price?.price ?? price?.currentPrice ?? null;
  const changePercent = price?.changePercent ?? price?.dailyChangePercent ?? 0;

  const [historyVersion, setHistoryVersion] = useState(0);

  // Track price history for sparkline (last 50 points)
  useEffect(() => {
    if (currentPrice != null) {
      historyRef.current = [...historyRef.current, currentPrice].slice(-50);
      setHistoryVersion(v => v + 1);
    }
  }, [currentPrice]);

  // Flash animation on price change
  useEffect(() => {
    if (currentPrice == null || prevPriceRef.current == null) {
      prevPriceRef.current = currentPrice;
      return;
    }
    if (currentPrice > prevPriceRef.current) {
      setFlashClass('price-up');
    } else if (currentPrice < prevPriceRef.current) {
      setFlashClass('price-down');
    }
    prevPriceRef.current = currentPrice;

    const timer = setTimeout(() => setFlashClass(''), 600);
    return () => clearTimeout(timer);
  }, [currentPrice]);

  // Build SVG sparkline from history
  const sparklinePath = useMemo(() => {
    const points = historyRef.current;
    if (points.length < 2) return null;

    const width = 200;
    const height = 28;
    const padding = 2;
    const min = Math.min(...points);
    const max = Math.max(...points);
    const range = max - min || 1;

    const coords = points.map((p, i) => {
      const x = padding + (i / (points.length - 1)) * (width - padding * 2);
      const y = padding + (1 - (p - min) / range) * (height - padding * 2);
      return `${x},${y}`;
    });

    return coords.join(' ');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [historyVersion]); // re-compute when price history changes

  const isPositive = changePercent >= 0;
  const arrow = isPositive ? '▲' : '▼';

  return (
    <div
      className={`asset-card${isSelected ? ' selected' : ''}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onClick(); }}
    >
      {/* Header: icon + name */}
      <div className="asset-card-header">
        <div className="asset-card-icon" style={{ color: asset.color }}>
          {asset.icon}
        </div>
        <div className="asset-card-info">
          <div className="asset-card-symbol">{asset.symbol}</div>
          <div className="asset-card-name">{asset.name}</div>
        </div>
      </div>

      {/* Price + Change */}
      <div className="asset-card-price-row">
        <span className={`asset-card-price ${flashClass}`}>
          {currentPrice != null ? formatPrice(currentPrice, asset.symbol) : '$—'}
        </span>
        <span className={`asset-card-change ${isPositive ? 'positive' : 'negative'}`}>
          {arrow} {formatPercent(changePercent)}
        </span>
      </div>

      {/* Sparkline */}
      {sparklinePath && (
        <svg
          className="asset-card-sparkline"
          viewBox="0 0 200 28"
          preserveAspectRatio="none"
        >
          <polyline
            points={sparklinePath}
            fill="none"
            stroke={isPositive ? '#26a69a' : '#ef5350'}
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </div>
  );
}
