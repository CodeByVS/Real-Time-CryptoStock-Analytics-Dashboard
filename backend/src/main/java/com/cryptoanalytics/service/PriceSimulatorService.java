package com.cryptoanalytics.service;

import com.cryptoanalytics.model.PriceEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;

/**
 * Simulates realistic market price movements using Geometric Brownian Motion (GBM)
 * with optional jump diffusion for crypto assets.
 *
 * <p>The simulator generates ~6,000 price events per second (one tick every 1 ms
 * cycling through 6 instruments) and publishes each event to Kafka via
 * {@link KafkaProducerService}.</p>
 *
 * <h3>GBM Formula</h3>
 * <pre>
 *   S(t+dt) = S(t) * exp((μ - σ²/2) * dt + σ * √dt * Z)
 * </pre>
 * where Z ~ N(0,1), μ = annualized drift, σ = annualized volatility.
 *
 * <h3>Jump Diffusion</h3>
 * Crypto assets have a 0.1 % chance per tick of a ±1–5 % jump to model
 * sudden flash crashes or pumps.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PriceSimulatorService {

    private final KafkaProducerService kafkaProducerService;

    // ── Asset definitions: symbol → (initialPrice, annualizedDrift, annualizedVolatility) ──
    private record AssetSpec(String symbol, double initialPrice, double drift, double volatility, boolean isCrypto) {}

    private static final List<AssetSpec> ASSETS = List.of(
            new AssetSpec("BTC",   68_000.0, 0.05, 0.80, true),
            new AssetSpec("ETH",    3_500.0, 0.08, 0.90, true),
            new AssetSpec("SOL",      150.0, 0.10, 1.20, true),
            new AssetSpec("AAPL",     195.0, 0.08, 0.25, false),
            new AssetSpec("TSLA",     250.0, 0.12, 0.55, false),
            new AssetSpec("GOOGL",    175.0, 0.06, 0.30, false)
    );

    /** Time step expressed as a fraction of one trading year (~252 days × 6.5 hours × 3600 seconds). */
    private static final double DT = 1.0 / (252.0 * 6.5 * 3600.0);
    private static final double SQRT_DT = Math.sqrt(DT);

    /** Jump diffusion probability per tick for crypto assets. */
    private static final double JUMP_PROBABILITY = 0.001;

    // ── Mutable state ──
    private final Map<String, Double> currentPrices = new ConcurrentHashMap<>();
    private final Map<String, Double> previousPrices = new ConcurrentHashMap<>();
    private final Map<String, Double> cumulativeVolumes = new ConcurrentHashMap<>();

    /** Running event counter since application start. */
    private final AtomicLong eventCounter = new AtomicLong(0);

    /** Timestamp (epoch ms) of the last throughput measurement window. */
    private volatile long lastThroughputTimestamp = System.currentTimeMillis();

    /** Event count snapshot at the start of the last measurement window. */
    private volatile long lastThroughputCount = 0;

    /** Cached throughput value so callers don't have to compute it. */
    private volatile long cachedEventsPerSecond = 0;

    private final AtomicInteger assetIndex = new AtomicInteger(0);

    // ────────────────────────────────────────────────────────────────────────
    // Tick Generation
    // ────────────────────────────────────────────────────────────────────────

    /**
     * Generates a single price tick every 1 ms, cycling through all assets
     * to produce ~6,000 events/second across 6 instruments.
     */
    @Scheduled(fixedRate = 1)
    public void generateTick() {
        int index = assetIndex.getAndUpdate(i -> (i + 1) % ASSETS.size());
        AssetSpec asset = ASSETS.get(index);

        double currentPrice = currentPrices.getOrDefault(asset.symbol(), asset.initialPrice());
        double newPrice = simulateGBM(currentPrice, asset.drift(), asset.volatility());

        // Jump diffusion for crypto assets
        if (asset.isCrypto() && ThreadLocalRandom.current().nextDouble() < JUMP_PROBABILITY) {
            double jumpMagnitude = 1.0 + ThreadLocalRandom.current().nextDouble(-0.05, 0.05);
            newPrice *= jumpMagnitude;
            log.debug("Jump diffusion applied to {}: factor={}", asset.symbol(), jumpMagnitude);
        }

        // Ensure price stays positive
        newPrice = Math.max(newPrice, 0.01);

        double prevPrice = previousPrices.getOrDefault(asset.symbol(), asset.initialPrice());
        double changePercent = ((newPrice - prevPrice) / prevPrice) * 100.0;

        // Simulate volume as a fraction of notional value with randomness
        double tickVolume = newPrice * ThreadLocalRandom.current().nextDouble(0.001, 0.05);
        double cumVolume = cumulativeVolumes.merge(asset.symbol(), tickVolume, Double::sum);

        // Bid/ask spread: tighter for large-cap, wider for smaller assets
        double spreadBps = asset.isCrypto() ? ThreadLocalRandom.current().nextDouble(1, 5) : ThreadLocalRandom.current().nextDouble(0.5, 2);
        double halfSpread = newPrice * spreadBps / 10_000.0;

        PriceEvent event = PriceEvent.builder()
                .symbol(asset.symbol())
                .price(round(newPrice))
                .timestamp(System.currentTimeMillis())
                .volume(round(cumVolume))
                .bid(round(newPrice - halfSpread))
                .ask(round(newPrice + halfSpread))
                .changePercent(round(changePercent))
                .build();

        previousPrices.put(asset.symbol(), currentPrice);
        currentPrices.put(asset.symbol(), newPrice);

        kafkaProducerService.sendPriceEvent(event);
        eventCounter.incrementAndGet();

        // Update throughput every 5 seconds (synchronized to prevent race between overlapping ticks)
        long now = System.currentTimeMillis();
        long elapsed = now - lastThroughputTimestamp;
        if (elapsed >= 5_000) {
            synchronized (this) {
                // Double-check after acquiring lock
                elapsed = System.currentTimeMillis() - lastThroughputTimestamp;
                if (elapsed >= 5_000) {
                    long currentCount = eventCounter.get();
                    cachedEventsPerSecond = (currentCount - lastThroughputCount) * 1000 / elapsed;
                    lastThroughputCount = currentCount;
                    lastThroughputTimestamp = System.currentTimeMillis();
                    log.info("Throughput: {} events/sec | Total events: {}", cachedEventsPerSecond, currentCount);
                }
            }
        }
    }

    // ────────────────────────────────────────────────────────────────────────
    // GBM Simulation
    // ────────────────────────────────────────────────────────────────────────

    /**
     * Computes the next price using the Geometric Brownian Motion formula:
     * {@code S(t+dt) = S(t) * exp((μ - σ²/2)*dt + σ*√dt*Z)}.
     */
    private double simulateGBM(double currentPrice, double drift, double volatility) {
        double z = ThreadLocalRandom.current().nextGaussian();
        double exponent = (drift - 0.5 * volatility * volatility) * DT + volatility * SQRT_DT * z;
        return currentPrice * Math.exp(exponent);
    }

    // ────────────────────────────────────────────────────────────────────────
    // Public Accessors
    // ────────────────────────────────────────────────────────────────────────

    /**
     * Returns the measured event throughput (events per second), updated every 5 s.
     */
    public long getEventsPerSecond() {
        return cachedEventsPerSecond;
    }

    /**
     * Returns the total number of events generated since application start.
     */
    public long getTotalEventCount() {
        return eventCounter.get();
    }

    // ────────────────────────────────────────────────────────────────────────
    // Utility
    // ────────────────────────────────────────────────────────────────────────

    /** Rounds a double to 2 decimal places. */
    private static double round(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}
