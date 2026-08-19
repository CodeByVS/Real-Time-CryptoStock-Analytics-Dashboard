// ============================================================
// Dashboard — Main layout orchestrator
// ============================================================

import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { ASSETS, API_URL, CHART_TYPES } from '../utils/constants';
import { formatPrice, formatPercent } from '../utils/formatters';
import useWebSocket from '../hooks/useWebSocket';
import Header from './Header';
import AssetCard from './AssetCard';
import CandlestickChart from './CandlestickChart';
import VolumeChart from './VolumeChart';
import OrderBook from './OrderBook';
import MarketOverview from './MarketOverview';
import PriceTicker from './PriceTicker';
import SymbolHeader from './SymbolHeader';
import ChartToolbar from './ChartToolbar';

export default function Dashboard() {
  const [selectedAsset, setSelectedAsset] = useState('BTC');
  const { prices, candles, connected, reconnecting, eventsPerSecond } = useWebSocket();
  const [historicalCandles, setHistoricalCandles] = useState({});

  // UI state for TradingView-style controls
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [chartType, setChartType] = useState(CHART_TYPES.CANDLE);
  const [activeTimeframe, setActiveTimeframe] = useState('1d');
  const [showVolume, setShowVolume] = useState(true);
  const [showSMA, setShowSMA] = useState(false);

  // Handlers
  const toggleSidebar = useCallback(() => setSidebarOpen(prev => !prev), []);
  const toggleVolume = useCallback(() => setShowVolume(prev => !prev), []);
  const toggleSMA = useCallback(() => setShowSMA(prev => !prev), []);
  const handleFullscreen = useCallback(() => {
    const el = document.querySelector('.chart-section');
    if (el) {
      if (document.fullscreenElement) document.exitFullscreen();
      else el.requestFullscreen();
    }
  }, []);

  // Fetch historical candle data from REST API on mount and symbol change
  const fetchCandles = useCallback(async (symbol) => {
    try {
      const response = await axios.get(`${API_URL}/candles/${symbol}`);
      if (response.data && Array.isArray(response.data)) {
        setHistoricalCandles(prev => ({
          ...prev,
          [symbol]: response.data,
        }));
      }
    } catch (err) {
      // API might not be available yet — that's okay, we'll rely on WS data
      console.debug(`Could not fetch candles for ${symbol}:`, err.message);
    }
  }, []);

  // Fetch candles for all assets on mount
  useEffect(() => {
    ASSETS.forEach(a => fetchCandles(a.symbol));
  }, [fetchCandles]);

  // Re-fetch when selected asset changes
  useEffect(() => {
    fetchCandles(selectedAsset);
  }, [selectedAsset, fetchCandles]);

  // Merge historical + live candle data
  const mergedCandles = { ...historicalCandles };
  for (const symbol of Object.keys(candles)) {
    const hist = mergedCandles[symbol] || [];
    const live = candles[symbol] || [];

    if (live.length > 0) {
      // Check if live data should extend or update historical
      const combined = [...hist];
      for (const liveCandle of live) {
        const liveTime = liveCandle.time ?? Math.floor(liveCandle.timestamp / 1000);
        const lastIdx = combined.length - 1;
        const lastTime = lastIdx >= 0
          ? (combined[lastIdx].time ?? Math.floor(combined[lastIdx].timestamp / 1000))
          : -1;

        if (liveTime === lastTime) {
          combined[lastIdx] = liveCandle;
        } else if (liveTime > lastTime) {
          combined.push(liveCandle);
        }
      }
      mergedCandles[symbol] = combined;
    }
  }

  // Selected asset info
  const selectedAssetObj = ASSETS.find(a => a.symbol === selectedAsset) || ASSETS[0];
  const selectedPrice = prices[selectedAsset];
  const currentPrice = selectedPrice?.price ?? selectedPrice?.currentPrice ?? null;
  const changePercent = selectedPrice?.changePercent ?? selectedPrice?.dailyChangePercent ?? 0;
  const isPositive = changePercent >= 0;

  // Extract current candle OHLC values (from the last candle of history/live)
  const symbolCandles = mergedCandles[selectedAsset] || [];
  const currentCandle = symbolCandles.length > 0 ? symbolCandles[symbolCandles.length - 1] : null;
  const ohlc = currentCandle || {
    open: currentPrice,
    high: currentPrice,
    low: currentPrice,
    close: currentPrice,
  };

  return (
    <div className={`dashboard-grid${sidebarOpen ? ' sidebar-open' : ''}`}>
      {/* Header */}
      <Header
        connected={connected}
        reconnecting={reconnecting}
        onToggleSidebar={toggleSidebar}
        sidebarOpen={sidebarOpen}
      />

      {/* Left Sidebar — Watchlist */}
      <aside className="sidebar dashboard-sidebar-area">
        <div className="sidebar-title">Watchlist</div>
        {ASSETS.map(asset => (
          <AssetCard
            key={asset.symbol}
            asset={asset}
            price={prices[asset.symbol]}
            isSelected={selectedAsset === asset.symbol}
            onClick={() => setSelectedAsset(asset.symbol)}
          />
        ))}
      </aside>

      {/* Main Content */}
      <main className="main-content dashboard-main-area">
        {/* Symbol Header */}
        <SymbolHeader
          asset={selectedAssetObj}
          price={selectedPrice}
          ohlc={ohlc}
          symbol={selectedAsset}
        />

        {/* Chart Toolbar */}
        <ChartToolbar
          chartType={chartType}
          onChartTypeChange={setChartType}
          activeTimeframe={activeTimeframe}
          onTimeframeChange={setActiveTimeframe}
          showVolume={showVolume}
          onToggleVolume={toggleVolume}
          showSMA={showSMA}
          onToggleSMA={toggleSMA}
          onFullscreen={handleFullscreen}
        />

        {/* Candlestick Chart */}
        <div className="chart-section">
          <CandlestickChart
            symbol={selectedAsset}
            candles={mergedCandles}
            currentPrice={currentPrice}
            chartType={chartType}
            showVolume={showVolume}
            showSMA={showSMA}
          />
        </div>

        {/* Volume Chart */}
        <VolumeChart
          candles={mergedCandles}
          symbol={selectedAsset}
        />
      </main>

      {/* Right Panel */}
      <aside className="right-panel dashboard-right-area">
        <OrderBook price={prices[selectedAsset]} symbol={selectedAsset} />
        <MarketOverview prices={prices} eventsPerSecond={eventsPerSecond} />
      </aside>

      {/* Bottom Ticker */}
      <PriceTicker prices={prices} />
    </div>
  );
}
