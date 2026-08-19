package com.cryptoanalytics.service;

import com.cryptoanalytics.model.CandleData;
import com.cryptoanalytics.model.PriceEvent;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Aggregates raw price ticks into 1-minute OHLC (Open-High-Low-Close) candles
 * in real time.
 *
 * <p>When the minute boundary rolls over, the current candle is finalized,
 * appended to a per-symbol history buffer (capped at 200 entries), and a
 * new candle is started. Every candle update is broadcast to WebSocket
 * subscribers on {@code /topic/candles/{symbol}}.</p>
 */
@Slf4j
@Service
public class CandleAggregatorService {

    /** Maximum number of historical candles retained per symbol. */
    private static final int MAX_HISTORY_SIZE = 200;

    /** Duration of one candle in milliseconds (1 minute). */
    private static final long CANDLE_INTERVAL_MS = 60_000L;

    /** Current (in-progress) candles keyed by symbol. */
    private final Map<String, CandleData> currentCandles = new ConcurrentHashMap<>();

    /** Completed candle history keyed by symbol. */
    private final Map<String, List<CandleData>> candleHistory = new ConcurrentHashMap<>();

    private final SimpMessagingTemplate messagingTemplate;

    public CandleAggregatorService(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    // ────────────────────────────────────────────────────────────────────────
    // Tick Processing
    // ────────────────────────────────────────────────────────────────────────

    /**
     * Processes a single price tick, updating or rotating the current candle
     * as appropriate.
     *
     * @param event the incoming price tick
     */
    public void processTick(PriceEvent event) {
        String symbol = event.getSymbol();
        long minuteBucket = truncateToMinute(event.getTimestamp());

        CandleData current = currentCandles.get(symbol);

        if (current == null) {
            // First tick ever for this symbol — start a new candle
            CandleData newCandle = createNewCandle(symbol, minuteBucket, event);
            currentCandles.put(symbol, newCandle);
            broadcastCandle(newCandle);
            return;
        }

        if (current.getTime() == minuteBucket) {
            // Same minute — update high, low, close, volume
            updateCandle(current, event);
            broadcastCandle(current);
        } else {
            // New minute — finalize current candle and start a new one
            finalizeCandle(symbol, current);

            CandleData newCandle = createNewCandle(symbol, minuteBucket, event);
            currentCandles.put(symbol, newCandle);
            broadcastCandle(newCandle);
        }
    }

    // ────────────────────────────────────────────────────────────────────────
    // Candle Lifecycle
    // ────────────────────────────────────────────────────────────────────────

    private CandleData createNewCandle(String symbol, long minuteBucket, PriceEvent event) {
        return CandleData.builder()
                .symbol(symbol)
                .time(minuteBucket)
                .open(event.getPrice())
                .high(event.getPrice())
                .low(event.getPrice())
                .close(event.getPrice())
                .volume(event.getVolume())
                .build();
    }

    private void updateCandle(CandleData candle, PriceEvent event) {
        if (event.getPrice() > candle.getHigh()) {
            candle.setHigh(event.getPrice());
        }
        if (event.getPrice() < candle.getLow()) {
            candle.setLow(event.getPrice());
        }
        candle.setClose(event.getPrice());
        candle.setVolume(candle.getVolume() + event.getVolume());
    }

    private void finalizeCandle(String symbol, CandleData candle) {
        List<CandleData> history = candleHistory.computeIfAbsent(symbol, k -> new ArrayList<>());

        synchronized (history) {
            history.add(CandleData.builder()
                    .symbol(candle.getSymbol())
                    .time(candle.getTime())
                    .open(candle.getOpen())
                    .high(candle.getHigh())
                    .low(candle.getLow())
                    .close(candle.getClose())
                    .volume(candle.getVolume())
                    .build());

            // Evict oldest candles if exceeding max history size
            while (history.size() > MAX_HISTORY_SIZE) {
                history.removeFirst();
            }
        }

        log.debug("Finalized candle for {} at {} | O={} H={} L={} C={} V={}",
                symbol, candle.getTime(),
                candle.getOpen(), candle.getHigh(), candle.getLow(),
                candle.getClose(), candle.getVolume());
    }

    private void broadcastCandle(CandleData candle) {
        messagingTemplate.convertAndSend("/topic/candles/" + candle.getSymbol(), candle);
    }

    // ────────────────────────────────────────────────────────────────────────
    // Public Accessors
    // ────────────────────────────────────────────────────────────────────────

    /**
     * Returns the most recent completed candles for the given symbol.
     *
     * @param symbol the ticker symbol
     * @param limit  maximum number of candles to return (most recent first)
     * @return an unmodifiable list of candles, or an empty list if none exist
     */
    public List<CandleData> getCandleHistory(String symbol, int limit) {
        List<CandleData> history = candleHistory.get(symbol);
        if (history == null || history.isEmpty()) {
            return Collections.emptyList();
        }

        synchronized (history) {
            int fromIndex = Math.max(0, history.size() - limit);
            return List.copyOf(history.subList(fromIndex, history.size()));
        }
    }

    /**
     * Returns the current (in-progress) candle for a symbol, or {@code null}.
     */
    public CandleData getCurrentCandle(String symbol) {
        return currentCandles.get(symbol);
    }

    // ────────────────────────────────────────────────────────────────────────
    // Utility
    // ────────────────────────────────────────────────────────────────────────

    /** Truncates an epoch-millisecond timestamp to the start of its minute. */
    private static long truncateToMinute(long epochMs) {
        return (epochMs / CANDLE_INTERVAL_MS) * CANDLE_INTERVAL_MS;
    }
}
