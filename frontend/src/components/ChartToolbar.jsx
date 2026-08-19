// ============================================================
// ChartToolbar — Timeframe, chart type, and indicator controls
// ============================================================

import { TIMEFRAMES, CHART_TYPES } from '../utils/constants';

export default function ChartToolbar({
  chartType,
  onChartTypeChange,
  activeTimeframe,
  onTimeframeChange,
  showVolume,
  onToggleVolume,
  showSMA,
  onToggleSMA,
  onFullscreen,
}) {
  return (
    <div className="chart-toolbar">
      {/* Timeframe Selector */}
      <div className="chart-toolbar-group">
        {TIMEFRAMES.map(tf => (
          <button
            key={tf.value}
            className={`toolbar-btn timeframe-btn${activeTimeframe === tf.value ? ' active' : ''}`}
            onClick={() => onTimeframeChange(tf.value)}
          >
            {tf.label}
          </button>
        ))}
      </div>

      <div className="chart-toolbar-separator" />

      {/* Chart Type Selector */}
      <div className="chart-toolbar-group">
        <button
          className={`toolbar-btn chart-type-btn${chartType === CHART_TYPES.CANDLE ? ' active' : ''}`}
          onClick={() => onChartTypeChange(CHART_TYPES.CANDLE)}
          title="Candlestick"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <rect x="3" y="2" width="2" height="12" rx="0.5" fill="currentColor" opacity="0.7" />
            <rect x="4" y="0" width="0.5" height="16" fill="currentColor" opacity="0.4" />
            <rect x="7" y="5" width="2" height="8" rx="0.5" fill="currentColor" />
            <rect x="8" y="3" width="0.5" height="12" fill="currentColor" opacity="0.4" />
            <rect x="11" y="1" width="2" height="10" rx="0.5" fill="currentColor" opacity="0.7" />
            <rect x="12" y="0" width="0.5" height="14" fill="currentColor" opacity="0.4" />
          </svg>
        </button>
        <button
          className={`toolbar-btn chart-type-btn${chartType === CHART_TYPES.LINE ? ' active' : ''}`}
          onClick={() => onChartTypeChange(CHART_TYPES.LINE)}
          title="Line"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <polyline points="1,12 4,8 7,10 10,4 14,6" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <button
          className={`toolbar-btn chart-type-btn${chartType === CHART_TYPES.AREA ? ' active' : ''}`}
          onClick={() => onChartTypeChange(CHART_TYPES.AREA)}
          title="Area"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M1,12 L4,8 L7,10 L10,4 L14,6 L14,15 L1,15 Z" fill="currentColor" opacity="0.2" />
            <polyline points="1,12 4,8 7,10 10,4 14,6" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>

      <div className="chart-toolbar-separator" />

      {/* Indicator Toggles */}
      <div className="chart-toolbar-group">
        <button
          className={`toolbar-btn indicator-btn${showVolume ? ' active' : ''}`}
          onClick={onToggleVolume}
        >
          Vol
        </button>
        <button
          className={`toolbar-btn indicator-btn${showSMA ? ' active' : ''}`}
          onClick={onToggleSMA}
        >
          SMA
        </button>
      </div>

      <div className="chart-toolbar-spacer" />

      {/* Fullscreen */}
      <button className="toolbar-btn fullscreen-btn" onClick={onFullscreen} title="Fullscreen">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M2,6 L2,2 L6,2 M10,2 L14,2 L14,6 M14,10 L14,14 L10,14 M6,14 L2,14 L2,10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  );
}
