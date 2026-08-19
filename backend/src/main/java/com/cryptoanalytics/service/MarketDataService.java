package com.cryptoanalytics.service;

import com.cryptoanalytics.model.MarketSummary;
import com.cryptoanalytics.model.PriceEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.util.*;

/**
 * Provides market data access backed by Redis, serving the REST API layer.
 *
 * <p>All reads are against the Redis cache populated by
 * {@link KafkaConsumerService}. When Redis data is unavailable,
 * methods return {@code null} or empty collections gracefully.</p>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class MarketDataService {

    private static final String REDIS_PRICE_PREFIX = "price:";

    /** The 6 tracked symbols — kept in sync with PriceSimulatorService. */
    private static final List<String> TRACKED_SYMBOLS = List.of(
            "BTC", "ETH", "SOL", "AAPL", "TSLA", "GOOGL"
    );

    private final RedisTemplate<String, Object> redisTemplate;
    private final PriceSimulatorService priceSimulatorService;

    // ────────────────────────────────────────────────────────────────────────
    // Single Price Lookup
    // ────────────────────────────────────────────────────────────────────────

    /**
     * Retrieves the latest cached price for the given symbol.
     *
     * @param symbol the ticker symbol (e.g. "BTC")
     * @return the most recent {@link PriceEvent}, or {@code null} if not cached
     */
    public PriceEvent getLatestPrice(String symbol) {
        try {
            Object value = redisTemplate.opsForValue().get(REDIS_PRICE_PREFIX + symbol);
            if (value instanceof PriceEvent priceEvent) {
                return priceEvent;
            }
            // Handle deserialized LinkedHashMap from GenericJackson2JsonRedisSerializer
            if (value != null) {
                return convertToPriceEvent(value);
            }
        } catch (Exception ex) {
            log.error("Failed to read price for {} from Redis: {}", symbol, ex.getMessage());
        }
        return null;
    }

    // ────────────────────────────────────────────────────────────────────────
    // All Prices
    // ────────────────────────────────────────────────────────────────────────

    /**
     * Retrieves the latest cached prices for all tracked symbols.
     *
     * @return a map of symbol → {@link PriceEvent} for all available prices
     */
    public Map<String, PriceEvent> getAllPrices() {
        Map<String, PriceEvent> prices = new LinkedHashMap<>();
        for (String symbol : TRACKED_SYMBOLS) {
            PriceEvent event = getLatestPrice(symbol);
            if (event != null) {
                prices.put(symbol, event);
            }
        }
        return prices;
    }

    // ────────────────────────────────────────────────────────────────────────
    // Market Summary
    // ────────────────────────────────────────────────────────────────────────

    /**
     * Computes an aggregate market summary from the latest cached prices.
     *
     * @return a {@link MarketSummary} with volume totals, top gainer/loser, and throughput metrics
     */
    public MarketSummary getMarketSummary() {
        Map<String, PriceEvent> prices = getAllPrices();

        if (prices.isEmpty()) {
            return MarketSummary.builder()
                    .activeAssets(0)
                    .eventsPerSecond(priceSimulatorService.getEventsPerSecond())
                    .timestamp(System.currentTimeMillis())
                    .build();
        }

        double totalVolume = 0.0;
        double totalChangePercent = 0.0;
        String topGainer = null;
        double topGainerChange = Double.NEGATIVE_INFINITY;
        String topLoser = null;
        double topLoserChange = Double.POSITIVE_INFINITY;

        for (Map.Entry<String, PriceEvent> entry : prices.entrySet()) {
            PriceEvent event = entry.getValue();
            totalVolume += event.getVolume();
            totalChangePercent += event.getChangePercent();

            if (event.getChangePercent() > topGainerChange) {
                topGainerChange = event.getChangePercent();
                topGainer = event.getSymbol();
            }
            if (event.getChangePercent() < topLoserChange) {
                topLoserChange = event.getChangePercent();
                topLoser = event.getSymbol();
            }
        }

        double avgChangePercent = totalChangePercent / prices.size();

        return MarketSummary.builder()
                .totalVolume(Math.round(totalVolume * 100.0) / 100.0)
                .topGainer(topGainer)
                .topGainerChange(Math.round(topGainerChange * 100.0) / 100.0)
                .topLoser(topLoser)
                .topLoserChange(Math.round(topLoserChange * 100.0) / 100.0)
                .activeAssets(prices.size())
                .avgChangePercent(Math.round(avgChangePercent * 100.0) / 100.0)
                .eventsPerSecond(priceSimulatorService.getEventsPerSecond())
                .timestamp(System.currentTimeMillis())
                .build();
    }

    // ────────────────────────────────────────────────────────────────────────
    // Utility
    // ────────────────────────────────────────────────────────────────────────

    /**
     * Converts a deserialized Redis value (potentially a LinkedHashMap from
     * GenericJackson2JsonRedisSerializer) into a {@link PriceEvent}.
     */
    @SuppressWarnings("unchecked")
    private PriceEvent convertToPriceEvent(Object value) {
        try {
            if (value instanceof Map<?, ?> map) {
                return PriceEvent.builder()
                        .symbol((String) map.get("symbol"))
                        .price(toDouble(map.get("price")))
                        .timestamp(toLong(map.get("timestamp")))
                        .volume(toDouble(map.get("volume")))
                        .bid(toDouble(map.get("bid")))
                        .ask(toDouble(map.get("ask")))
                        .changePercent(toDouble(map.get("changePercent")))
                        .build();
            }
        } catch (Exception ex) {
            log.warn("Failed to convert Redis value to PriceEvent: {}", ex.getMessage());
        }
        return null;
    }

    private static double toDouble(Object value) {
        if (value instanceof Number number) {
            return number.doubleValue();
        }
        return 0.0;
    }

    private static long toLong(Object value) {
        if (value instanceof Number number) {
            return number.longValue();
        }
        return 0L;
    }
}
