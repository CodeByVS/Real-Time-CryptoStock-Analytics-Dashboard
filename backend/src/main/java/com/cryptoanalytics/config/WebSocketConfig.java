package com.cryptoanalytics.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

/**
 * WebSocket configuration for real-time price streaming via STOMP over SockJS.
 *
 * <p>Clients connect to {@code /ws} and subscribe to destinations under
 * {@code /topic} (e.g., {@code /topic/prices/BTC}, {@code /topic/candles/ETH}).
 * Application-bound messages use the {@code /app} prefix.</p>
 *
 * <p>CORS is configured for typical React (CRA on port 3000) and
 * Vite (port 5173) development servers.</p>
 */
@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @Override
    public void configureMessageBroker(MessageBrokerRegistry config) {
        config.enableSimpleBroker("/topic");
        config.setApplicationDestinationPrefixes("/app");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws")
                .setAllowedOriginPatterns("*")
                .withSockJS();
    }
}
