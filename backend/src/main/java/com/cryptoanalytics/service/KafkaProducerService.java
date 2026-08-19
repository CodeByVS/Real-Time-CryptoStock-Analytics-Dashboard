package com.cryptoanalytics.service;

import com.cryptoanalytics.config.KafkaTopicConfig;
import com.cryptoanalytics.model.PriceEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.support.SendResult;
import org.springframework.stereotype.Service;

import java.util.concurrent.CompletableFuture;

/**
 * Publishes {@link PriceEvent} messages to the Kafka {@code crypto-prices} topic.
 *
 * <p>The symbol is used as the message key so that all events for the same
 * instrument land on the same partition, preserving per-symbol ordering.</p>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class KafkaProducerService {

    private final KafkaTemplate<String, PriceEvent> kafkaTemplate;

    /**
     * Sends a price event to Kafka asynchronously.
     *
     * @param event the price tick to publish
     * @return a future that completes when the broker acknowledges the write
     */
    public CompletableFuture<SendResult<String, PriceEvent>> sendPriceEvent(PriceEvent event) {
        return kafkaTemplate.send(
                KafkaTopicConfig.CRYPTO_PRICES_TOPIC,
                event.getSymbol(),
                event
        ).whenComplete((result, ex) -> {
            if (ex != null) {
                log.error("Failed to send price event for symbol={}: {}",
                        event.getSymbol(), ex.getMessage(), ex);
            }
        });
    }
}
