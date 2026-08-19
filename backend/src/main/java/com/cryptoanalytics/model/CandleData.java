package com.cryptoanalytics.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serial;
import java.io.Serializable;

/**
 * Represents a single OHLC (Open-High-Low-Close) candlestick for a given symbol
 * and time bucket.
 *
 * <p>Candles are aggregated in real time by
 * {@link com.cryptoanalytics.service.CandleAggregatorService} from raw price ticks
 * and streamed to WebSocket subscribers.</p>
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CandleData implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    /** Ticker symbol (e.g. BTC, AAPL). */
    private String symbol;

    /** Start-of-minute epoch millisecond timestamp for this candle. */
    private long time;

    /** Opening price at the start of the candle period. */
    private double open;

    /** Highest price during the candle period. */
    private double high;

    /** Lowest price during the candle period. */
    private double low;

    /** Closing (most recent) price during the candle period. */
    private double close;

    /** Total volume traded during the candle period. */
    private double volume;
}
