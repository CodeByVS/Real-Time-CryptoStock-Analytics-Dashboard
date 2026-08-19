# 📊 CryptoFlow Analytics — Real-Time Crypto/Stock Dashboard

A high-throughput, event-driven analytics platform that simulates **5,000+ financial transactions per second**, processes them in real-time through Apache Kafka, caches volatile metrics in Redis, and pushes live candlestick charts to a React dashboard via WebSockets — all with zero lag.

![Architecture](https://img.shields.io/badge/Architecture-Event--Driven-blue?style=flat-square)
![Java](https://img.shields.io/badge/Java-21-orange?style=flat-square)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.4-green?style=flat-square)
![Kafka](https://img.shields.io/badge/Kafka-KRaft-red?style=flat-square)
![Redis](https://img.shields.io/badge/Redis-7-red?style=flat-square)
![React](https://img.shields.io/badge/React-18-blue?style=flat-square)
![Docker](https://img.shields.io/badge/Docker-Compose-blue?style=flat-square)

---

## 🏗️ Architecture

```
┌──────────────────┐    ┌─────────────┐    ┌──────────────────┐
│  Price Simulator  │───▶│   Apache    │───▶│  Kafka Consumer  │
│  (GBM Engine)     │    │   Kafka     │    │  (Batch Listener)│
│  5000+ events/sec │    │  6 partitions│    │  3 threads       │
└──────────────────┘    └─────────────┘    └────────┬─────────┘
                                                     │
                                    ┌────────────────┼────────────────┐
                                    │                │                │
                                    ▼                ▼                ▼
                            ┌──────────┐    ┌──────────────┐  ┌──────────┐
                            │  Redis   │    │   Candle      │  │ WebSocket│
                            │  Cache   │    │  Aggregator   │  │  (STOMP) │
                            │ 30s TTL  │    │  1-min OHLC   │  │  Push    │
                            └────┬─────┘    └──────┬───────┘  └────┬─────┘
                                 │                 │               │
                                 ▼                 │               ▼
                            ┌──────────┐           │       ┌──────────────┐
                            │ REST API │           └──────▶│    React     │
                            │ /api/*   │                   │  Dashboard   │
                            └────┬─────┘                   │  (Live UI)  │
                                 └─────────────────────────▶              │
                                                           └──────────────┘
```

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Backend** | Java 21 + Spring Boot 3.4 | REST API, business logic, orchestration |
| **Streaming** | Apache Kafka (KRaft) | High-throughput event ingestion & distribution |
| **Caching** | Redis 7 | Sub-millisecond price lookups, TTL-based eviction |
| **Real-Time** | WebSocket + STOMP | Persistent bi-directional client connection |
| **Frontend** | React 18 + Vite | Modern SPA dashboard |
| **Charting** | TradingView lightweight-charts | Professional-grade candlestick charts |
| **Infrastructure** | Docker Compose | Single-command deployment |

## 📈 Simulated Assets

| Symbol | Asset | Type | Volatility |
|--------|-------|------|-----------|
| BTC | Bitcoin | Crypto | σ = 0.80 |
| ETH | Ethereum | Crypto | σ = 0.90 |
| SOL | Solana | Crypto | σ = 1.20 |
| AAPL | Apple Inc. | Stock | σ = 0.25 |
| TSLA | Tesla Inc. | Stock | σ = 0.55 |
| GOOGL | Alphabet Inc. | Stock | σ = 0.30 |

Price movements are simulated using **Geometric Brownian Motion (GBM)** with jump diffusion for crypto assets.

---

## 🚀 Quick Start

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (running)
- [Java 21 JDK](https://adoptium.net/) (for local backend development)
- [Node.js 18+](https://nodejs.org/) (for local frontend development)

### Option 1: Docker Compose (Recommended)

```bash
# Clone and start all services
docker-compose up --build

# Services will be available at:
# - Frontend:  http://localhost:3000
# - Backend:   http://localhost:8080
# - Kafka:     localhost:29092 (external)
# - Redis:     localhost:6379
```

### Option 2: Local Development

**Terminal 1 — Infrastructure:**
```bash
docker-compose up kafka redis
```

**Terminal 2 — Backend:**
```bash
cd backend
./mvnw spring-boot:run
```

**Terminal 3 — Frontend:**
```bash
cd frontend
npm install
npm run dev
# Opens at http://localhost:5173
```

---

## 📡 API Reference

### REST Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Health check with uptime |
| `GET` | `/api/prices` | All current asset prices |
| `GET` | `/api/prices/{symbol}` | Single asset price |
| `GET` | `/api/candles/{symbol}?limit=60` | Historical OHLC candles |
| `GET` | `/api/market/summary` | Aggregated market statistics |

### WebSocket Topics (STOMP)

| Endpoint | Subscribe Topic | Description |
|----------|----------------|-------------|
| `/ws` | `/topic/prices/{symbol}` | Real-time price ticks |
| `/ws` | `/topic/candles/{symbol}` | Real-time OHLC candle updates |

**WebSocket Connection Example:**
```javascript
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

const client = new Client({
  webSocketFactory: () => new SockJS('http://localhost:8080/ws'),
  onConnect: () => {
    client.subscribe('/topic/prices/BTC', (msg) => {
      console.log(JSON.parse(msg.body));
    });
  },
});
client.activate();
```

---

## 📁 Project Structure

```
├── backend/                        # Spring Boot application
│   ├── src/main/java/com/cryptoanalytics/
│   │   ├── config/                 # Kafka, Redis, WebSocket configs
│   │   ├── model/                  # PriceEvent, CandleData, MarketSummary
│   │   ├── service/                # Simulator, Producer, Consumer, Aggregator
│   │   └── controller/             # REST + WebSocket controllers
│   ├── src/main/resources/
│   │   └── application.yml         # Application configuration
│   ├── Dockerfile
│   └── pom.xml
│
├── frontend/                       # React.js dashboard
│   ├── src/
│   │   ├── components/             # Dashboard, Charts, Cards, Ticker
│   │   ├── hooks/                  # useWebSocket custom hook
│   │   ├── utils/                  # Formatters, constants
│   │   └── index.css               # Design system (dark theme)
│   ├── Dockerfile
│   └── package.json
│
├── docker-compose.yml              # Infrastructure orchestration
└── README.md
```

---

## ⚙️ Configuration

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `SPRING_KAFKA_BOOTSTRAP_SERVERS` | `localhost:9092` | Kafka broker address |
| `SPRING_DATA_REDIS_HOST` | `localhost` | Redis host |
| `SPRING_DATA_REDIS_PORT` | `6379` | Redis port |
| `SPRING_PROFILES_ACTIVE` | `default` | Spring profile |

### Redis Cache Tiers

| Cache | TTL | Purpose |
|-------|-----|---------|
| `priceCache` | 30 seconds | Volatile tick data |
| `candleCache` | 5 minutes | OHLC candle data |
| `historicalCache` | 30 minutes | Historical aggregations |

---

## 🧪 Verification

```bash
# Check Kafka topics
docker exec crypto-kafka /opt/kafka/bin/kafka-topics.sh \
  --list --bootstrap-server localhost:9092

# Check Redis cache
docker exec crypto-redis redis-cli KEYS "price:*"

# Test REST API
curl http://localhost:8080/api/health
curl http://localhost:8080/api/prices
curl http://localhost:8080/api/prices/BTC
curl http://localhost:8080/api/candles/BTC?limit=10
curl http://localhost:8080/api/market/summary

# Monitor Kafka consumer lag
docker exec crypto-kafka /opt/kafka/bin/kafka-consumer-groups.sh \
  --bootstrap-server localhost:9092 \
  --describe --group crypto-analytics-group
```

---

## 📜 License

This project is for educational and portfolio purposes.
