package com.cryptoanalytics;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Main entry point for the Real-Time Crypto/Stock Analytics Dashboard.
 *
 * <p>Enables scheduling for the price simulator's tick generation and
 * caching for Redis-backed market data lookups.</p>
 */
@SpringBootApplication
@EnableScheduling
@EnableCaching
public class CryptoAnalyticsApplication {

    public static void main(String[] args) {
        SpringApplication.run(CryptoAnalyticsApplication.class, args);
    }
}
