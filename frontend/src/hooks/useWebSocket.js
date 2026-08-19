// ============================================================
// useWebSocket — STOMP over SockJS with 60fps buffered updates
// ============================================================

import { useEffect, useRef, useState, useCallback } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { ASSETS, WS_URL } from '../utils/constants';

/**
 * Custom hook that manages a STOMP WebSocket connection to the backend.
 * Subscribes to price and candle topics for all configured assets.
 * Uses requestAnimationFrame to batch updates at ~60fps to avoid re-render storms.
 *
 * @returns {{ prices: Object, candles: Object, connected: boolean, reconnecting: boolean, eventsPerSecond: number }}
 */
export default function useWebSocket() {
  const [prices, setPrices] = useState({});
  const [candles, setCandles] = useState({});
  const [connected, setConnected] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const [eventsPerSecond, setEventsPerSecond] = useState(0);

  // Refs for buffering
  const clientRef = useRef(null);
  const priceBufferRef = useRef({});
  const candleBufferRef = useRef({});
  const rafIdRef = useRef(null);
  const eventCountRef = useRef(0);
  const epsIntervalRef = useRef(null);

  // Flush buffered updates to React state via rAF
  const flushBuffer = useCallback(() => {
    const priceBuf = priceBufferRef.current;
    const candleBuf = candleBufferRef.current;

    const hasPriceUpdates = Object.keys(priceBuf).length > 0;
    const hasCandleUpdates = Object.keys(candleBuf).length > 0;

    if (hasPriceUpdates) {
      const snapshot = { ...priceBuf };
      priceBufferRef.current = {};
      setPrices(prev => ({ ...prev, ...snapshot }));
    }

    if (hasCandleUpdates) {
      const snapshot = { ...candleBuf };
      candleBufferRef.current = {};
      setCandles(prev => {
        const next = { ...prev };
        for (const symbol of Object.keys(snapshot)) {
          const incoming = snapshot[symbol];
          const existing = next[symbol] || [];
          // Merge: if last candle has same time, update it; else append
          if (existing.length > 0 && incoming.time === existing[existing.length - 1].time) {
            next[symbol] = [...existing.slice(0, -1), incoming];
          } else {
            next[symbol] = [...existing, incoming];
          }
        }
        return next;
      });
    }

    rafIdRef.current = requestAnimationFrame(flushBuffer);
  }, []);

  useEffect(() => {
    // Start the rAF loop
    rafIdRef.current = requestAnimationFrame(flushBuffer);

    // Events-per-second counter
    epsIntervalRef.current = setInterval(() => {
      setEventsPerSecond(eventCountRef.current);
      eventCountRef.current = 0;
    }, 1000);

    // Create STOMP client
    const stompClient = new Client({
      webSocketFactory: () => new SockJS(WS_URL),
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
      debug: () => {}, // Silence debug logs

      onConnect: () => {
        setConnected(true);
        setReconnecting(false);

        // Subscribe to price topics for every asset
        ASSETS.forEach(({ symbol }) => {
          stompClient.subscribe(`/topic/prices/${symbol}`, (message) => {
            try {
              const data = JSON.parse(message.body);
              priceBufferRef.current[symbol] = data;
              eventCountRef.current += 1;
            } catch {
              // skip malformed messages
            }
          });

          // Subscribe to candle topics
          stompClient.subscribe(`/topic/candles/${symbol}`, (message) => {
            try {
              const data = JSON.parse(message.body);
              candleBufferRef.current[symbol] = data;
              eventCountRef.current += 1;
            } catch {
              // skip malformed messages
            }
          });
        });
      },

      onStompError: (frame) => {
        console.error('STOMP error:', frame.headers?.message);
        setConnected(false);
        setReconnecting(true);
      },

      onWebSocketClose: () => {
        setConnected(false);
        setReconnecting(true);
      },

      onDisconnect: () => {
        setConnected(false);
        setReconnecting(false);
      },
    });

    stompClient.activate();
    clientRef.current = stompClient;

    // Cleanup
    return () => {
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
      }
      if (epsIntervalRef.current) {
        clearInterval(epsIntervalRef.current);
      }
      if (clientRef.current) {
        clientRef.current.deactivate();
      }
    };
  }, [flushBuffer]);

  return { prices, candles, connected, reconnecting, eventsPerSecond };
}
