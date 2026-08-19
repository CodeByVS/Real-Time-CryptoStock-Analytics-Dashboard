package com.cryptoanalytics.service;

import com.cryptoanalytics.config.KafkaTopicConfig;
import com.cryptoanalytics.model.PriceEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.List;
import java.util.concurrent.atomic.AtomicLong;

/**
 * Consumes batches of {@link PriceEvent} records from the Kafka
 * {@code crypto-prices} topic and performs three operations per event:
 *
 * <ol>
 *   <li>Caches the latest price in Redis under {@code price:{symbol}} with a 30-second TTL</li>
 *   <li>Feeds the tick into the {@link CandleAggregatorService} for OHLC candle construction</li>
 *   <li>Pushes the event to WebSocket subscribers on {@code /topic/prices/{symbol}}</li>
 * </ol>
 *
 * <p>Batch consumption is configured in {@code application.yml} for high throughput.</p>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class KafkaConsumerService {

    private static final String REDIS_PRICE_PREFIX = "price:";
    private static final Duration PRICE_TTL = Duration.ofSeconds(30);

    private final RedisTemplate<String, Object> redisTemplate;
    private final SimpMessagingTemplate messagingTemplate;
    private final CandleAggregatorService candleAggregatorService;

    /** Counter used to log batch sizes periodically. */
    private final AtomicLong batchCounter = new AtomicLong(0);

    /**
     * Batch listener for the {@code crypto-prices} topic.
     *
     * @param records batch of consumer records delivered by the Kafka listener container
     */
    @KafkaListener(
            topics = KafkaTopicConfig.CRYPTO_PRICES_TOPIC,
            groupId = "crypto-analytics-group"
    )
    public void consumePriceEvents(List<ConsumerRecord<String, PriceEvent>> records) {
        long batchNum = batchCounter.incrementAndGet();

        // Log batch size every 100 batches to avoid log flooding
        if (batchNum % 100 == 0) {
            log.info("Processing batch #{} with {} records", batchNum, records.size());
        }

        for (ConsumerRecord<String, PriceEvent> record : records) {
            PriceEvent event = record.value();
            if (event == null) {
                continue;
            }

            try {
                // 1. Cache latest price in Redis
                String redisKey = REDIS_PRICE_PREFIX + event.getSymbol();
                redisTemplate.opsForValue().set(redisKey, event, PRICE_TTL);

                // 2. Feed tick to candle aggregator
                candleAggregatorService.processTick(event);

                // 3. Push to WebSocket subscribers
                messagingTemplate.convertAndSend(
                        "/topic/prices/" + event.getSymbol(),
                        event
                );
            } catch (Exception ex) {
                log.error("Error processing price event for symbol={}: {}",
                        event.getSymbol(), ex.getMessage(), ex);
            }
        }
    }
}
