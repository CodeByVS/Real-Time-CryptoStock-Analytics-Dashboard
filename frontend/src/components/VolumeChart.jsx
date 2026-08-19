// ============================================================
// VolumeChart — Standalone volume histogram
// ============================================================

import { useEffect, useRef } from 'react';
import { createChart } from 'lightweight-charts';
import { COLORS } from '../utils/constants';

export default function VolumeChart({ candles, symbol }) {
  const containerRef = useRef(null);
  const chartRef = useRef(null);
  const seriesRef = useRef(null);
  const prevSymbolRef = useRef(null);

  // Initialize chart
  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      layout: {
        background: { color: COLORS.bgSecondary },
        textColor: COLORS.textMuted,
        fontFamily: "'Inter', sans-serif",
        fontSize: 10,
      },
      grid: {
        vertLines: { visible: false },
        horzLines: { color: COLORS.gridLine, style: 1 },
      },
      rightPriceScale: {
        borderColor: COLORS.gridLine,
        scaleMargins: { top: 0.1, bottom: 0.05 },
      },
      timeScale: {
        borderColor: COLORS.gridLine,
        timeVisible: true,
        secondsVisible: false,
        visible: false,
      },
      crosshair: {
        vertLine: { visible: false },
        horzLine: {
          color: 'rgba(0, 212, 255, 0.2)',
          width: 1,
          style: 2,
          labelBackgroundColor: COLORS.accentPrimary,
        },
      },
      handleScroll: false,
      handleScale: false,
    });

    const series = chart.addHistogramSeries({
      priceFormat: { type: 'volume' },
    });

    chartRef.current = chart;
    seriesRef.current = series;

    // Auto-resize
    const handleResize = () => {
      if (containerRef.current && chartRef.current) {
        chartRef.current.applyOptions({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight,
        });
      }
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(containerRef.current);
    handleResize();

    return () => {
      resizeObserver.disconnect();
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, []);

  const hasLoadedRef = useRef(false);

  // Update data
  useEffect(() => {
    if (!seriesRef.current) return;

    const data = candles?.[symbol];
    if (!data || data.length === 0) {
      if (prevSymbolRef.current !== symbol) {
        seriesRef.current.setData([]);
        prevSymbolRef.current = symbol;
        hasLoadedRef.current = false;
      }
      return;
    }

    const volumeData = data.map(c => ({
      time: Math.floor((c.time ?? c.timestamp) / 1000),
      value: c.volume ?? 0,
      color: c.close >= c.open
        ? 'rgba(38, 166, 154, 0.6)'
        : 'rgba(239, 83, 80, 0.6)',
    }));

    if (prevSymbolRef.current !== symbol || !hasLoadedRef.current) {
      prevSymbolRef.current = symbol;
      hasLoadedRef.current = true;
      seriesRef.current.setData(volumeData);
      if (chartRef.current) chartRef.current.timeScale().fitContent();
    } else {
      // Streaming update
      const last = volumeData[volumeData.length - 1];
      if (last) seriesRef.current.update(last);
    }
  }, [symbol, candles]);

  return (
    <div className="volume-section">
      <span className="volume-section-label">Volume</span>
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
    </div>
  );
}
