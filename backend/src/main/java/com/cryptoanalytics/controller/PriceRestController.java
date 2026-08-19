package com.cryptoanalytics.controller;

import com.cryptoanalytics.model.CandleData;
import com.cryptoanalytics.model.MarketSummary;
import com.cryptoanalytics.model.PriceEvent;
import com.cryptoanalytics.service.CandleAggregatorService;
import com.cryptoanalytics.service.MarketDataService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.lang.management.ManagementFactory;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * REST controller exposing market data endpoints for the analytics dashboard.
 *
 * <p>All endpoints are CORS-enabled for local React (port 3000) and
 * Vite (port 5173) development servers.</p>
 */
@Slf4j
@RestController
@RequestMapping("/api")
@CrossOrigin(originPatterns = "*")
@RequiredArgsConstructor
public class PriceRestController {

    private final MarketDataService marketDataService;
    private final CandleAggregatorService candleAggregatorService;

    // ────────────────────────────────────────────────────────────────────────
    // Price Endpoints
    // ────────────────────────────────────────────────────────────────────────

    /**
     * Returns the latest cached prices for all tracked symbols.
     *
     * @return 200 OK with a map of symbol → {@link PriceEvent}
     */
    @GetMapping("/prices")
    public ResponseEntity<Map<String, PriceEvent>> getAllPrices() {
        Map<String, PriceEvent> prices = marketDataService.getAllPrices();
        return ResponseEntity.ok(prices);
    }

    /**
     * Returns the latest cached price for a single symbol.
     *
     * @param symbol the ticker symbol (e.g. "BTC")
     * @return 200 OK with the {@link PriceEvent}, or 404 if not found
     */
    @GetMapping("/prices/{symbol}")
    public ResponseEntity<PriceEvent> getPrice(@PathVariable String symbol) {
        PriceEvent event = marketDataService.getLatestPrice(symbol.toUpperCase());
        if (event == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(event);
    }

    // ────────────────────────────────────────────────────────────────────────
    // Candle Endpoints
    // ────────────────────────────────────────────────────────────────────────

    /**
     * Returns historical 1-minute OHLC candles for the given symbol.
     *
     * @param symbol the ticker symbol
     * @param limit  maximum number of candles to return (default 60, max 200)
     * @return 200 OK with a list of {@link CandleData}
     */
    @GetMapping("/candles/{symbol}")
    public ResponseEntity<List<CandleData>> getCandleHistory(
            @PathVariable String symbol,
            @RequestParam(defaultValue = "60") int limit) {

        int clampedLimit = Math.min(Math.max(limit, 1), 200);
        List<CandleData> candles = candleAggregatorService
                .getCandleHistory(symbol.toUpperCase(), clampedLimit);
        return ResponseEntity.ok(candles);
    }

    // ────────────────────────────────────────────────────────────────────────
    // Market Summary
    // ────────────────────────────────────────────────────────────────────────

    /**
     * Returns an aggregate market overview computed from the latest cached prices.
     *
     * @return 200 OK with a {@link MarketSummary}
     */
    @GetMapping("/market/summary")
    public ResponseEntity<MarketSummary> getMarketSummary() {
        MarketSummary summary = marketDataService.getMarketSummary();
        return ResponseEntity.ok(summary);
    }

    // ────────────────────────────────────────────────────────────────────────
    // Health Check
    // ────────────────────────────────────────────────────────────────────────

    /**
     * Basic health check endpoint returning application status and uptime.
     *
     * @return 200 OK with status, uptime, and timestamp
     */
    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> healthCheck() {
        long uptimeMs = ManagementFactory.getRuntimeMXBean().getUptime();
        Duration uptime = Duration.ofMillis(uptimeMs);

        Map<String, Object> health = new LinkedHashMap<>();
        health.put("status", "UP");
        health.put("uptime", formatDuration(uptime));
        health.put("uptimeMs", uptimeMs);
        health.put("timestamp", System.currentTimeMillis());

        return ResponseEntity.ok(health);
    }

    // ────────────────────────────────────────────────────────────────────────
    // Utility
    // ────────────────────────────────────────────────────────────────────────

    private static String formatDuration(Duration duration) {
        long hours = duration.toHours();
        long minutes = duration.toMinutesPart();
        long seconds = duration.toSecondsPart();
        return String.format("%02d:%02d:%02d", hours, minutes, seconds);
    }
}
