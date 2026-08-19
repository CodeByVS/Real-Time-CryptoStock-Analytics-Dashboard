package com.cryptoanalytics.config;

import org.springframework.cache.CacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.cache.RedisCacheConfiguration;
import org.springframework.data.redis.cache.RedisCacheManager;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.serializer.GenericJackson2JsonRedisSerializer;
import org.springframework.data.redis.serializer.RedisSerializationContext;
import org.springframework.data.redis.serializer.StringRedisSerializer;

import java.time.Duration;
import java.util.Map;

/**
 * Redis cache configuration providing three distinct cache tiers
 * optimized for different data freshness requirements.
 *
 * <p>Cache tiers:</p>
 * <ul>
 *   <li><b>priceCache</b> — 30-second TTL for real-time price snapshots</li>
 *   <li><b>candleCache</b> — 5-minute TTL for OHLC candle aggregates</li>
 *   <li><b>historicalCache</b> — 30-minute TTL for historical price data</li>
 * </ul>
 *
 * <p>All caches use {@link GenericJackson2JsonRedisSerializer} for
 * human-readable JSON storage and cross-service compatibility.</p>
 */
@Configuration
public class RedisCacheConfig {

    private static final Duration PRICE_CACHE_TTL = Duration.ofSeconds(30);
    private static final Duration CANDLE_CACHE_TTL = Duration.ofMinutes(5);
    private static final Duration HISTORICAL_CACHE_TTL = Duration.ofMinutes(30);

    @Bean
    public CacheManager cacheManager(RedisConnectionFactory connectionFactory) {
        GenericJackson2JsonRedisSerializer jsonSerializer = new GenericJackson2JsonRedisSerializer();

        RedisCacheConfiguration defaultConfig = RedisCacheConfiguration.defaultCacheConfig()
                .serializeKeysWith(RedisSerializationContext.SerializationPair
                        .fromSerializer(new StringRedisSerializer()))
                .serializeValuesWith(RedisSerializationContext.SerializationPair
                        .fromSerializer(jsonSerializer))
                .disableCachingNullValues();

        Map<String, RedisCacheConfiguration> cacheConfigurations = Map.of(
                "priceCache", defaultConfig.entryTtl(PRICE_CACHE_TTL),
                "candleCache", defaultConfig.entryTtl(CANDLE_CACHE_TTL),
                "historicalCache", defaultConfig.entryTtl(HISTORICAL_CACHE_TTL)
        );

        return RedisCacheManager.builder(connectionFactory)
                .cacheDefaults(defaultConfig.entryTtl(Duration.ofMinutes(10)))
                .withInitialCacheConfigurations(cacheConfigurations)
                .transactionAware()
                .build();
    }

    @Bean
    public RedisTemplate<String, Object> redisTemplate(RedisConnectionFactory connectionFactory) {
        RedisTemplate<String, Object> template = new RedisTemplate<>();
        template.setConnectionFactory(connectionFactory);
        template.setKeySerializer(new StringRedisSerializer());
        template.setHashKeySerializer(new StringRedisSerializer());
        template.setValueSerializer(new GenericJackson2JsonRedisSerializer());
        template.setHashValueSerializer(new GenericJackson2JsonRedisSerializer());
        template.afterPropertiesSet();
        return template;
    }
}
