# Node.js Application with Prometheus Metrics & Structured Logging

A production-ready Node.js application that exports Prometheus metrics and structured JSON logs for external monitoring tools.

## 🎯 Features

### **Prometheus Metrics Export**
- **Response Time Tracking**: Histogram metrics for calculating p50/p90/p95/p99 percentiles
- **Error Rate Monitoring**: Counters for 4xx and 5xx errors
- **Throughput Tracking**: Request count metrics for calculating RPS
- **Database & Cache Metrics**: Operation latency tracking
- **Node.js Runtime Metrics**: CPU, memory, GC, event loop lag
- **Active Requests**: Current in-flight requests gauge

### **Structured JSON Logging**
- All logs output in JSON format to stdout
- Easy to parse with log aggregation tools (Promtail, Fluentd, Filebeat)
- Includes context: timestamp, level, service name, environment
- Error logs include stack traces

## 📊 Metrics Endpoint

**Endpoint**: `http://localhost:3000/metrics`

Configure your Prometheus to scrape this endpoint:

```yaml
scrape_configs:
  - job_name: 'nodejs-app'
    static_configs:
      - targets: ['localhost:3000']
    metrics_path: '/metrics'
    scrape_interval: 15s
```

### Available Metrics

| Metric Name | Type | Description |
|-------------|------|-------------|
| `http_request_duration_seconds` | Histogram | Request latency (use for p50/p90/p95/p99) |
| `http_requests_total` | Counter | Total requests by route/status |
| `http_errors_total` | Counter | Total errors by type (4xx/5xx) |
| `http_requests_active` | Gauge | Current active requests |
| `db_operation_duration_seconds` | Histogram | Database operation latency |
| `cache_operation_duration_seconds` | Histogram | Cache operation latency |
| `application_errors_total` | Counter | Application-level errors |
| `unhandled_errors_total` | Counter | Unhandled rejections/exceptions |
| `nodejs_*` | Various | Node.js runtime metrics |

## 🚀 Quick Start

### Using Docker Compose (Recommended)

```bash
# Start the application
docker-compose up -d

# View logs
docker-compose logs -f app

# Stop the application
docker-compose down
```

### Using Docker

```bash
# Build the image
docker build -t nodejs-monitoring-app .

# Run the container
docker run -d \
  --name nodejs-monitoring-app \
  -p 3000:3000 \
  -e NODE_ENV=production \
  -e SERVICE_NAME=my-app \
  nodejs-monitoring-app

# View logs
docker logs -f nodejs-monitoring-app
```

### Local Development (without Docker)

```bash
# Install dependencies
npm install

# Start the application
npm start

# Or with hot reload
npm run dev
```

## 🧪 Test Endpoints

```bash
# Health check
curl http://localhost:3000/api/health

# Fast endpoint (low latency)
curl http://localhost:3000/api/fast

# Slow endpoint (high latency)
curl http://localhost:3000/api/slow?delay=3000

# Endpoint with 50% failure rate
curl http://localhost:3000/api/flaky?failureRate=0.5

# Load test endpoint (random latency)
for i in {1..100}; do curl http://localhost:3000/api/load-test & done; wait

# View metrics
curl http://localhost:3000/metrics
```

## 📈 Prometheus Queries

Once Prometheus is scraping the metrics, use these queries:

**p95 Response Time:**
```promql
histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket[5m])) by (le, route))
```

**p99 Response Time:**
```promql
histogram_quantile(0.99, sum(rate(http_request_duration_seconds_bucket[5m])) by (le, route))
```

**Error Rate (%):**
```promql
(sum(rate(http_errors_total[5m])) / sum(rate(http_requests_total[5m]))) * 100
```

**5xx Error Rate:**
```promql
sum(rate(http_errors_total{error_type="server_error"}[5m]))
```

**Request Throughput (RPS):**
```promql
sum(rate(http_requests_total[5m]))
```

**Database p95 Latency:**
```promql
histogram_quantile(0.95, sum(rate(db_operation_duration_seconds_bucket[5m])) by (le, operation))
```

## 📝 Log Collection

Logs are output to stdout in JSON format. Collect them with:

### Promtail (for Loki)

```yaml
scrape_configs:
  - job_name: nodejs-app
    docker_sd_configs:
      - host: unix:///var/run/docker.sock
        filters:
          - name: name
            values: ['nodejs-monitoring-app']
    pipeline_stages:
      - json:
          expressions:
            level: level
            message: message
            timestamp: timestamp
```

### Docker Logs Driver

```bash
# View JSON logs
docker logs nodejs-monitoring-app --tail 100 | jq

# Stream logs
docker logs -f nodejs-monitoring-app | jq -r '.message'
```

### Fluentd / Filebeat

Configure your log shipper to collect from Docker container logs and parse JSON.

## ⚙️ Configuration

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | 3000 | Application port |
| `NODE_ENV` | development | Environment (development/production) |
| `SERVICE_NAME` | nodejs-app | Service identifier in logs |
| `LOG_LEVEL` | info | Logging level (debug/info/warn/error) |

### Example

```bash
docker run -d \
  -p 3000:3000 \
  -e NODE_ENV=production \
  -e SERVICE_NAME=payment-service \
  -e LOG_LEVEL=debug \
  nodejs-monitoring-app
```

## 📁 Project Structure

```
.
├── src/
│   ├── server.js              # Main Express application
│   ├── routes/
│   │   └── api.js             # API routes with test endpoints
│   ├── middleware/
│   │   └── monitoring.js      # Request tracking & error handling
│   ├── services/
│   │   └── dataServices.js    # Simulated DB & cache services
│   └── utils/
│       ├── logger.js          # Winston structured logging
│       └── metrics.js         # Prometheus metrics
├── docker-compose.yml         # Docker Compose configuration
├── Dockerfile                 # Application container
├── package.json               # Node.js dependencies
└── README.md                  # This file
```

## 🔧 Integration with Monitoring Stack

### Prometheus Setup

Add this to your `prometheus.yml`:

```yaml
scrape_configs:
  - job_name: 'nodejs-app'
    static_configs:
      - targets: ['app:3000']  # Use container name if in same network
    metrics_path: '/metrics'
    scrape_interval: 15s
```

### Grafana Dashboard

Import a dashboard or create panels with:
1. **Response Time Panel**: Use the histogram_quantile queries above
2. **Error Rate Panel**: Use error rate query
3. **Throughput Panel**: Use RPS query
4. **Logs Panel**: Connect to Loki and query `{service="nodejs-app"}`

### Alert Rules

Example Prometheus alert rules:

```yaml
groups:
  - name: nodejs_alerts
    rules:
      - alert: HighP95ResponseTime
        expr: histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket[5m])) by (le, route)) > 1
        for: 5m
        annotations:
          summary: "High p95 response time"
          
      - alert: HighErrorRate
        expr: (sum(rate(http_errors_total[5m])) / sum(rate(http_requests_total[5m]))) * 100 > 5
        for: 5m
        annotations:
          summary: "Error rate above 5%"
```

## 🐛 Troubleshooting

**Metrics not appearing?**
- Check that Prometheus is scraping: `curl http://localhost:3000/metrics`
- Verify Prometheus targets: http://localhost:9090/targets

**Logs not showing up?**
- Check container logs: `docker logs nodejs-monitoring-app`
- Verify log format: `docker logs nodejs-monitoring-app | jq`

**Application not starting?**
- Check port availability: `lsof -i :3000`
- View container logs: `docker-compose logs app`

## 📚 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | API documentation |
| GET | `/metrics` | Prometheus metrics |
| GET | `/api/health` | Health check |
| GET | `/api/fast` | Fast endpoint (low latency) |
| GET | `/api/slow?delay=2000` | Slow endpoint (configurable) |
| GET | `/api/users` | Get users (with cache) |
| POST | `/api/users` | Create user |
| GET | `/api/products/:id` | Get product (DB + cache) |
| GET | `/api/flaky?failureRate=0.3` | Randomly failing endpoint |
| GET | `/api/load-test` | Random latency endpoint |
| GET | `/api/bad-request` | Returns 400 |
| GET | `/api/unauthorized` | Returns 401 |

## 🎓 Next Steps

1. ✅ Deploy the application
2. ✅ Point Prometheus to the `/metrics` endpoint
3. ✅ Configure your log aggregator (Promtail/Fluentd/Filebeat)
4. ✅ Create Grafana dashboards
5. ✅ Set up alerting rules in Prometheus
6. ✅ Test with load to verify metrics

## 📝 License

MIT

---

**Ready to monitor!** This application exports all necessary metrics and logs for comprehensive observability with your existing Prometheus and log aggregation infrastructure.
