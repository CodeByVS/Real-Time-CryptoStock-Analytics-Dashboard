// ============================================================
// CandlestickChart — TradingView Lightweight Charts integration
// ============================================================

import { useEffect, useRef } from 'react';
import { createChart, CrosshairMode } from 'lightweight-charts';
import { COLORS, CHART_TYPES } from '../utils/constants';

export default function CandlestickChart({
  symbol,
  candles,
  currentPrice,
  chartType = 'candle',
  showVolume = true,
  showSMA = false,
}) {
  const containerRef = useRef(null);
  const chartRef = useRef(null);
  const candleSeriesRef = useRef(null);
  const volumeSeriesRef = useRef(null);
  const smaSeriesRef = useRef(null);
  const prevSymbolRef = useRef(null);

  // Initialize the chart once
  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      layout: {
        background: { color: COLORS.bgPrimary },
        textColor: COLORS.textSecondary,
        fontFamily: "'Inter', sans-serif",
        fontSize: 11,
      },
      grid: {
        vertLines: { color: COLORS.gridLine, style: 1 },
        horzLines: { color: COLORS.gridLine, style: 1 },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          color: 'rgba(0, 212, 255, 0.3)',
          width: 1,
          style: 2,
          labelBackgroundColor: COLORS.accentPrimary,
        },
        horzLine: {
          color: 'rgba(0, 212, 255, 0.3)',
          width: 1,
          style: 2,
          labelBackgroundColor: COLORS.accentPrimary,
        },
      },
      rightPriceScale: {
        borderColor: COLORS.gridLine,
        scaleMargins: { top: 0.05, bottom: 0.25 },
      },
      timeScale: {
        borderColor: COLORS.gridLine,
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 5,
        barSpacing: 8,
        minBarSpacing: 4,
      },
      handleScroll: true,
      handleScale: true,
      watermark: {
        visible: true,
        fontSize: 48,
        horzAlign: 'center',
        vertAlign: 'center',
        color: 'rgba(255, 255, 255, 0.04)',
        text: '',
      },
    });

    // Candlestick series (default initial)
    const candleSeries = chart.addCandlestickSeries({
      upColor: COLORS.gainCandle,
      downColor: COLORS.lossCandle,
      borderUpColor: COLORS.gainCandle,
      borderDownColor: COLORS.lossCandle,
      wickUpColor: COLORS.gainCandle,
      wickDownColor: COLORS.lossCandle,
    });

    // Volume histogram overlay
    const volumeSeries = chart.addHistogramSeries({
      priceFormat: { type: 'volume' },
      priceScaleId: '',
    });

    volumeSeries.priceScale().applyOptions({
      scaleMargins: { top: 0.8, bottom: 0 },
    });

    chartRef.current = chart;
    candleSeriesRef.current = candleSeries;
    volumeSeriesRef.current = volumeSeries;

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
      candleSeriesRef.current = null;
      volumeSeriesRef.current = null;
      smaSeriesRef.current = null;
    };
  }, []);

  // Handle chart type changes
  useEffect(() => {
    if (!chartRef.current) return;
    const chart = chartRef.current;

    // Remove old series
    if (candleSeriesRef.current) {
      chart.removeSeries(candleSeriesRef.current);
      candleSeriesRef.current = null;
    }
    if (volumeSeriesRef.current) {
      chart.removeSeries(volumeSeriesRef.current);
      volumeSeriesRef.current = null;
    }

    // Create new main series based on chart type
    let mainSeries;
    if (chartType === 'line') {
      mainSeries = chart.addLineSeries({
        color: COLORS.accentPrimary,
        lineWidth: 2,
        crosshairMarkerVisible: true,
        crosshairMarkerRadius: 4,
        priceLineVisible: true,
      });
    } else if (chartType === 'area') {
      mainSeries = chart.addAreaSeries({
        lineColor: COLORS.accentPrimary,
        topColor: 'rgba(0, 212, 255, 0.3)',
        bottomColor: 'rgba(0, 212, 255, 0.02)',
        lineWidth: 2,
        crosshairMarkerVisible: true,
        priceLineVisible: true,
      });
    } else {
      mainSeries = chart.addCandlestickSeries({
        upColor: COLORS.gainCandle,
        downColor: COLORS.lossCandle,
        borderUpColor: COLORS.gainCandle,
        borderDownColor: COLORS.lossCandle,
        wickUpColor: COLORS.gainCandle,
        wickDownColor: COLORS.lossCandle,
      });
    }
    candleSeriesRef.current = mainSeries;

    // Volume histogram (only if showVolume is true)
    if (showVolume) {
      const volumeSeries = chart.addHistogramSeries({
        priceFormat: { type: 'volume' },
        priceScaleId: '',
      });
      volumeSeries.priceScale().applyOptions({
        scaleMargins: { top: 0.8, bottom: 0 },
      });
      volumeSeriesRef.current = volumeSeries;
    }

    // Force data reload
    hasLoadedRef.current = false;
    prevSymbolRef.current = null;
  }, [chartType, showVolume]);

  // When symbol changes, reload full candle data
  const hasLoadedRef = useRef(false);

  // When symbol changes, reload full candle data
  useEffect(() => {
    if (!candleSeriesRef.current) return;

    const symbolCandles = candles?.[symbol];
    if (!symbolCandles || symbolCandles.length === 0) {
      // Clear series for new symbol
      if (prevSymbolRef.current !== symbol) {
        candleSeriesRef.current.setData([]);
        if (volumeSeriesRef.current) {
          volumeSeriesRef.current.setData([]);
        }
        prevSymbolRef.current = symbol;
        hasLoadedRef.current = false;
      }
      return;
    }

    // Full reload on symbol change or initial load of data
    if (prevSymbolRef.current !== symbol || !hasLoadedRef.current) {
      prevSymbolRef.current = symbol;
      hasLoadedRef.current = true;

      // Update watermark with current symbol
      if (chartRef.current) {
        chartRef.current.applyOptions({
          watermark: { text: symbol },
        });
      }

      // Format data based on chart type
      if (chartType === 'candle') {
        const candleData = symbolCandles.map(c => ({
          time: Math.floor((c.time ?? c.timestamp) / 1000),
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
        }));
        candleSeriesRef.current.setData(candleData);
      } else {
        // Line or Area chart — use close price as value
        const lineData = symbolCandles.map(c => ({
          time: Math.floor((c.time ?? c.timestamp) / 1000),
          value: c.close,
        }));
        candleSeriesRef.current.setData(lineData);
      }

      if (volumeSeriesRef.current) {
        const volumeData = symbolCandles.map(c => ({
          time: Math.floor((c.time ?? c.timestamp) / 1000),
          value: c.volume ?? 0,
          color: c.close >= c.open
            ? 'rgba(38, 166, 154, 0.35)'
            : 'rgba(239, 83, 80, 0.35)',
        }));
        volumeSeriesRef.current.setData(volumeData);
      }

      if (chartRef.current) {
        chartRef.current.timeScale().fitContent();
      }
    } else {
      // Streaming update — update the last candle
      const last = symbolCandles[symbolCandles.length - 1];
      if (last) {
        const time = Math.floor((last.time ?? last.timestamp) / 1000);

        if (chartType === 'candle') {
          candleSeriesRef.current.update({
            time,
            open: last.open,
            high: last.high,
            low: last.low,
            close: last.close,
          });
        } else {
          candleSeriesRef.current.update({
            time,
            value: last.close,
          });
        }

        if (volumeSeriesRef.current) {
          volumeSeriesRef.current.update({
            time,
            value: last.volume ?? 0,
            color: last.close >= last.open
              ? 'rgba(38, 166, 154, 0.35)'
              : 'rgba(239, 83, 80, 0.35)',
          });
        }
      }
    }
  }, [symbol, candles, chartType]);

  // SMA overlay
  useEffect(() => {
    if (!chartRef.current) return;
    const chart = chartRef.current;

    // Remove existing SMA
    if (smaSeriesRef.current) {
      chart.removeSeries(smaSeriesRef.current);
      smaSeriesRef.current = null;
    }

    if (!showSMA) return;

    const symbolCandles = candles?.[symbol];
    if (!symbolCandles || symbolCandles.length < 20) return;

    const smaSeries = chart.addLineSeries({
      color: '#ffa726',
      lineWidth: 1,
      lineStyle: 0,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
    });

    // Compute 20-period SMA
    const smaData = [];
    for (let i = 19; i < symbolCandles.length; i++) {
      let sum = 0;
      for (let j = i - 19; j <= i; j++) {
        sum += symbolCandles[j].close;
      }
      smaData.push({
        time: Math.floor((symbolCandles[i].time ?? symbolCandles[i].timestamp) / 1000),
        value: sum / 20,
      });
    }

    smaSeries.setData(smaData);
    smaSeriesRef.current = smaSeries;
  }, [showSMA, symbol, candles]);

  // Current price line
  useEffect(() => {
    if (!candleSeriesRef.current || currentPrice == null) return;

    candleSeriesRef.current.applyOptions({
      lastValueVisible: true,
      priceLineVisible: true,
      priceLineWidth: 1,
      priceLineColor: COLORS.accentPrimary,
      priceLineStyle: 2,
    });
  }, [currentPrice]);

  return (
    <div className="chart-container" ref={containerRef} />
  );
}
