// ============================================================
// MarketOverview — Grid of stat cards with market metrics
// ============================================================

import { useMemo } from 'react';
import { ASSETS } from '../utils/constants';
import { formatVolume, formatPercent, formatNumber } from '../utils/formatters';

export default function MarketOverview({ prices, eventsPerSecond }) {
  const stats = useMemo(() => {
    const priceEntries = ASSETS
      .map(a => ({
        symbol: a.symbol,
        icon: a.icon,
        data: prices?.[a.symbol],
      }))
      .filter(e => e.data != null);

    // Total 24h volume
    let totalVolume = 0;
    priceEntries.forEach(e => {
      totalVolume += e.data?.volume24h ?? e.data?.volume ?? 0;
    });

    // Changes
    const changes = priceEntries.map(e => ({
      symbol: e.symbol,
      icon: e.icon,
      change: e.data?.changePercent ?? e.data?.dailyChangePercent ?? 0,
    }));

    // Top gainer / loser
    let topGainer = { symbol: '—', icon: '📈', change: 0 };
    let topLoser = { symbol: '—', icon: '📉', change: 0 };
    if (changes.length > 0) {
      topGainer = changes.reduce((a, b) => (b.change > a.change ? b : a), changes[0]);
      topLoser = changes.reduce((a, b) => (b.change < a.change ? b : a), changes[0]);
    }

    // Average change
    const avgChange = changes.length > 0
      ? changes.reduce((sum, c) => sum + c.change, 0) / changes.length
      : 0;

    // Active streams
    const activeStreams = priceEntries.length;

    return {
      totalVolume,
      topGainer,
      topLoser,
      activeStreams,
      avgChange,
    };
  }, [prices]);

  const cards = [
    {
      icon: '💰',
      label: '24h Volume',
      value: formatVolume(stats.totalVolume),
      colorClass: '',
    },
    {
      icon: '🚀',
      label: 'Top Gainer',
      value: `${stats.topGainer.icon} ${stats.topGainer.symbol} ${formatPercent(stats.topGainer.change)}`,
      colorClass: 'gain',
    },
    {
      icon: '📉',
      label: 'Top Loser',
      value: `${stats.topLoser.icon} ${stats.topLoser.symbol} ${formatPercent(stats.topLoser.change)}`,
      colorClass: 'loss',
    },
    {
      icon: '📡',
      label: 'Active Streams',
      value: `${stats.activeStreams} / ${ASSETS.length}`,
      colorClass: '',
    },
    {
      icon: '⚡',
      label: 'Events/sec',
      value: formatNumber(eventsPerSecond, 0),
      colorClass: '',
    },
    {
      icon: '📊',
      label: 'Avg Change',
      value: formatPercent(stats.avgChange),
      colorClass: stats.avgChange >= 0 ? 'gain' : 'loss',
    },
  ];

  return (
    <div className="market-overview">
      <div className="market-overview-title">Market Overview</div>
      <div className="market-overview-grid">
        {cards.map((card, i) => (
          <div className="stat-card" key={i}>
            <div className="stat-card-header">
              <span className="stat-card-icon">{card.icon}</span>
              <span className="stat-card-label">{card.label}</span>
            </div>
            <div className={`stat-value ${card.colorClass}`}>{card.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
