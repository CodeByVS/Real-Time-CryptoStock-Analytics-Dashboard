// ============================================================
// Asset definitions, API endpoints, and color constants
// ============================================================

export const ASSETS = [
  { symbol: 'BTC', name: 'Bitcoin', color: '#f7931a', icon: '₿' },
  { symbol: 'ETH', name: 'Ethereum', color: '#627eea', icon: 'Ξ' },
  { symbol: 'SOL', name: 'Solana', color: '#9945ff', icon: '◎' },
  { symbol: 'AAPL', name: 'Apple Inc.', color: '#a2aaad', icon: '🍎' },
  { symbol: 'TSLA', name: 'Tesla Inc.', color: '#cc0000', icon: '⚡' },
  { symbol: 'GOOGL', name: 'Alphabet Inc.', color: '#4285f4', icon: '🔍' },
];

export const WS_URL = '/ws';
export const API_URL = '/api';

// Color palette constants for reuse in JS (charts, etc.)
export const COLORS = {
  bgPrimary: '#0a0e17',
  bgSecondary: '#111827',
  bgCard: '#1a1f2e',
  accentPrimary: '#00d4ff',
  accentSecondary: '#7c3aed',
  gain: '#00c853',
  gainCandle: '#26a69a',
  loss: '#ff1744',
  lossCandle: '#ef5350',
  textPrimary: '#e2e8f0',
  textSecondary: '#94a3b8',
  textMuted: '#64748b',
  gridLine: '#1a1f2e',
  borderSubtle: 'rgba(255, 255, 255, 0.05)',
};

// Crypto symbols (for conditional formatting)
export const CRYPTO_SYMBOLS = new Set(['BTC', 'ETH', 'SOL']);

// Decimal places per symbol
export const PRICE_DECIMALS = {
  BTC: 2,
  ETH: 2,
  SOL: 4,
  AAPL: 2,
  TSLA: 2,
  GOOGL: 2,
};

// Chart type options
export const CHART_TYPES = {
  CANDLE: 'candle',
  LINE: 'line',
  AREA: 'area',
};

// Timeframe options for the toolbar
export const TIMEFRAMES = [
  { label: '1m', value: '1m' },
  { label: '5m', value: '5m' },
  { label: '15m', value: '15m' },
  { label: '1H', value: '1h' },
  { label: '4H', value: '4h' },
  { label: '1D', value: '1d' },
  { label: '1W', value: '1w' },
  { label: '1M', value: '1m_month' },
];

// Asset type helpers
export const STOCK_SYMBOLS = new Set(['AAPL', 'TSLA', 'GOOGL']);

export default ASSETS;
