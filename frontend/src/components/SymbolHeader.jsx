// ============================================================
// SymbolHeader — Prominent symbol info bar (TradingView-style)
// ============================================================

import { formatPrice, formatPercent, formatChange } from '../utils/formatters';
import { CRYPTO_SYMBOLS } from '../utils/constants';
import DayRangeBar from './DayRangeBar';

export default function SymbolHeader({ asset, price, ohlc, symbol }) {
  const currentPrice = price?.price ?? price?.currentPrice ?? null;
  const changePercent = price?.changePercent ?? price?.dailyChangePercent ?? 0;
  const isPositive = changePercent >= 0;
  const isCrypto = CRYPTO_SYMBOLS.has(symbol);

  // Calculate price change amount from percent
  const changeAmount = currentPrice != null ? (currentPrice * changePercent) / 100 : 0;

  return (
    <div className="symbol-header">
      <div className="symbol-header-top">
        {/* Symbol Identity */}
        <div className="symbol-header-identity">
          <span className="symbol-header-icon">{asset.icon}</span>
          <div className="symbol-header-name-group">
            <span className="symbol-header-symbol">{asset.symbol}</span>
            <span className="symbol-header-name">{asset.name}</span>
            <span className={`symbol-header-badge ${isCrypto ? 'crypto' : 'stock'}`}>
              {isCrypto ? 'Crypto' : 'Stock'}
            </span>
          </div>
        </div>

        {/* Price + Change */}
        <div className="symbol-header-price-section">
          <span
            className="symbol-header-price"
            style={{ color: isPositive ? 'var(--color-gain)' : 'var(--color-loss)' }}
          >
            {currentPrice != null ? formatPrice(currentPrice, symbol) : '$—'}
          </span>
          <div className="symbol-header-changes">
            <span className={`symbol-header-change-amount ${isPositive ? 'positive' : 'negative'}`}>
              {formatChange(changeAmount, symbol)}
            </span>
            <span className={`symbol-header-change-percent ${isPositive ? 'positive' : 'negative'}`}>
              {isPositive ? '▲' : '▼'} {formatPercent(changePercent)}
            </span>
          </div>
        </div>

        {/* OHLC Values */}
        {currentPrice != null && (
          <div className="symbol-header-ohlc">
            <div className="symbol-header-ohlc-item">
              <span className="symbol-header-ohlc-label">O</span>
              <span className="symbol-header-ohlc-value">{formatPrice(ohlc.open, symbol)}</span>
            </div>
            <div className="symbol-header-ohlc-item">
              <span className="symbol-header-ohlc-label">H</span>
              <span className="symbol-header-ohlc-value" style={{ color: 'var(--color-gain)' }}>
                {formatPrice(ohlc.high, symbol)}
              </span>
            </div>
            <div className="symbol-header-ohlc-item">
              <span className="symbol-header-ohlc-label">L</span>
              <span className="symbol-header-ohlc-value" style={{ color: 'var(--color-loss)' }}>
                {formatPrice(ohlc.low, symbol)}
              </span>
            </div>
            <div className="symbol-header-ohlc-item">
              <span className="symbol-header-ohlc-label">C</span>
              <span className="symbol-header-ohlc-value">{formatPrice(ohlc.close, symbol)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Day Range Bar */}
      {currentPrice != null && (
        <DayRangeBar
          low={ohlc.low}
          high={ohlc.high}
          current={currentPrice}
          symbol={symbol}
        />
      )}
    </div>
  );
}
