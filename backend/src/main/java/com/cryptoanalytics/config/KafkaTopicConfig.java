package com.cryptoanalytics.config;

import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;

/**
 * Kafka topic configuration for the crypto analytics pipeline.
 *
 * <p>Creates the {@code crypto-prices} topic with settings optimized
 * for high-throughput price event streaming:</p>
 * <ul>
 *   <li>6 partitions — enables parallel consumption across consumer group members</li>
 *   <li>1 replica — suitable for development; increase in production</li>
 *   <li>24-hour retention — keeps a full day of price history on the broker</li>
 * </ul>
 */
@Configuration
public class KafkaTopicConfig {

    public static final String CRYPTO_PRICES_TOPIC = "crypto-prices";
    private static final int PARTITION_COUNT = 6;
    private static final int REPLICA_COUNT = 1;
    private static final String RETENTION_MS = "86400000"; // 24 hours

    @Bean
    public NewTopic cryptoPricesTopic() {
        return TopicBuilder.name(CRYPTO_PRICES_TOPIC)
                .partitions(PARTITION_COUNT)
                .replicas(REPLICA_COUNT)
                .config("retention.ms", RETENTION_MS)
                .build();
    }
}
