package com.cryptoanalytics.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serial;
import java.io.Serializable;

/**
 * Snapshot of overall market conditions computed from the latest cached prices.
 *
 * <p>Returned by the {@code /api/market/summary} REST endpoint and
 * includes throughput metrics from the price simulator.</p>
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MarketSummary implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    /** Sum of volumes across all actively tracked assets. */
    private double totalVolume;

    /** Symbol of the asset with the largest positive change. */
    private String topGainer;

    /** Change percentage of the top gainer. */
    private double topGainerChange;

    /** Symbol of the asset with the largest negative (or smallest) change. */
    private String topLoser;

    /** Change percentage of the top loser. */
    private double topLoserChange;

    /** Number of assets currently being tracked. */
    private int activeAssets;

    /** Average change percentage across all tracked assets. */
    private double avgChangePercent;

    /** Measured event throughput from the price simulator (events/second). */
    private long eventsPerSecond;

    /** Epoch millisecond timestamp when this summary was generated. */
    private long timestamp;
}
