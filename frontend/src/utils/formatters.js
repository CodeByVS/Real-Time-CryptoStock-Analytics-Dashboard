// ============================================================
// Formatting utilities for prices, volumes, and timestamps
// ============================================================

import { PRICE_DECIMALS } from './constants';

/**
 * Format a price with $ prefix and symbol-appropriate decimal places.
 * @param {number} price
 * @param {string} symbol
 * @returns {string}
 */
export function formatPrice(price, symbol) {
  if (price == null || isNaN(price)) return '$—';
  const decimals = PRICE_DECIMALS[symbol] ?? 2;
  return '$' + Number(price).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Format large volumes with K / M / B suffixes.
 * @param {number} volume
 * @returns {string}
 */
export function formatVolume(volume) {
  if (volume == null || isNaN(volume)) return '—';
  const abs = Math.abs(volume);
  if (abs >= 1_000_000_000) {
    return (volume / 1_000_000_000).toFixed(2) + 'B';
  }
  if (abs >= 1_000_000) {
    return (volume / 1_000_000).toFixed(2) + 'M';
  }
  if (abs >= 1_000) {
    return (volume / 1_000).toFixed(2) + 'K';
  }
  return volume.toFixed(2);
}

/**
 * Format a percentage with +/- sign and 2 decimal places.
 * @param {number} percent
 * @returns {string}
 */
export function formatPercent(percent) {
  if (percent == null || isNaN(percent)) return '0.00%';
  const sign = percent >= 0 ? '+' : '';
  return sign + Number(percent).toFixed(2) + '%';
}

/**
 * Format an epoch-ms timestamp to HH:MM:SS.
 * @param {number} ts - epoch milliseconds
 * @returns {string}
 */
export function formatTimestamp(ts) {
  if (!ts) return '--:--:--';
  const d = new Date(ts);
  return d.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

/**
 * General number formatting with commas.
 * @param {number} num
 * @param {number} [decimals=2]
 * @returns {string}
 */
export function formatNumber(num, decimals = 2) {
  if (num == null || isNaN(num)) return '—';
  return Number(num).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Format a price change with +/- sign and $ prefix.
 * @param {number} change
 * @param {string} symbol
 * @returns {string}
 */
export function formatChange(change, symbol) {
  if (change == null || isNaN(change)) return '$0.00';
  const decimals = PRICE_DECIMALS[symbol] ?? 2;
  const sign = change >= 0 ? '+' : '-';
  const formatted = Math.abs(Number(change)).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${sign}$${formatted}`;
}
