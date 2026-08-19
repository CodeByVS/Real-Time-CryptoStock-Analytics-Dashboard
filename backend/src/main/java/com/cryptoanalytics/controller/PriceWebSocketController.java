package com.cryptoanalytics.controller;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

import java.util.Map;

/**
 * STOMP WebSocket controller for client subscription management.
 *
 * <p>Clients can send messages to {@code /app/subscribe} and
 * {@code /app/unsubscribe} to signal their interest in specific symbols.
 * While the actual data streaming happens via the topic-based pub/sub model
 * (clients subscribe to {@code /topic/prices/{symbol}}), this controller
 * provides an application-level hook for logging, rate limiting, or
 * custom subscription logic.</p>
 */
@Slf4j
@Controller
@RequiredArgsConstructor
public class PriceWebSocketController {

    private final SimpMessagingTemplate messagingTemplate;

    /**
     * Handles client subscription requests for a specific symbol.
     *
     * <p>Clients send a JSON payload like {@code {"symbol": "BTC"}} to
     * {@code /app/subscribe}. The server acknowledges by sending a
     * confirmation message back to the user's private queue.</p>
     *
     * @param payload        the subscription request containing the symbol
     * @param headerAccessor STOMP message headers with session info
     */
    @MessageMapping("/subscribe")
    public void handleSubscription(
            @Payload Map<String, String> payload,
            SimpMessageHeaderAccessor headerAccessor) {

        String symbol = payload.getOrDefault("symbol", "UNKNOWN").toUpperCase();
        String sessionId = headerAccessor.getSessionId();

        log.info("Client session {} subscribed to symbol: {}", sessionId, symbol);

        // Send acknowledgment back to the specific client session
        Map<String, Object> ack = Map.of(
                "type", "SUBSCRIPTION_ACK",
                "symbol", symbol,
                "status", "SUBSCRIBED",
                "timestamp", System.currentTimeMillis()
        );

        messagingTemplate.convertAndSendToUser(
                sessionId,
                "/topic/notifications",
                ack
        );
    }

    /**
     * Handles client unsubscription requests for a specific symbol.
     *
     * @param payload        the unsubscription request containing the symbol
     * @param headerAccessor STOMP message headers with session info
     */
    @MessageMapping("/unsubscribe")
    public void handleUnsubscription(
            @Payload Map<String, String> payload,
            SimpMessageHeaderAccessor headerAccessor) {

        String symbol = payload.getOrDefault("symbol", "UNKNOWN").toUpperCase();
        String sessionId = headerAccessor.getSessionId();

        log.info("Client session {} unsubscribed from symbol: {}", sessionId, symbol);

        Map<String, Object> ack = Map.of(
                "type", "UNSUBSCRIPTION_ACK",
                "symbol", symbol,
                "status", "UNSUBSCRIBED",
                "timestamp", System.currentTimeMillis()
        );

        messagingTemplate.convertAndSendToUser(
                sessionId,
                "/topic/notifications",
                ack
        );
    }

    /**
     * Handles ping messages from clients for connection keep-alive.
     *
     * @param headerAccessor STOMP message headers with session info
     */
    @MessageMapping("/ping")
    public void handlePing(SimpMessageHeaderAccessor headerAccessor) {
        String sessionId = headerAccessor.getSessionId();
        log.debug("Ping received from session: {}", sessionId);

        Map<String, Object> pong = Map.of(
                "type", "PONG",
                "timestamp", System.currentTimeMillis()
        );

        messagingTemplate.convertAndSendToUser(
                sessionId,
                "/topic/notifications",
                pong
        );
    }
}
