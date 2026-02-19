const promClient = require('prom-client');

// Create a Registry
const register = new promClient.Registry();

// Add default Node.js metrics (CPU, memory, event loop lag, GC)
promClient.collectDefaultMetrics({ 
  register,
  gcDurationBuckets: [0.001, 0.01, 0.1, 1, 2, 5]
});

// Custom Metrics for Application Monitoring

// 1. HTTP Request Duration Histogram (for p50/p90/p95/p99 percentiles)
const httpRequestDuration = new promClient.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10]
});
register.registerMetric(httpRequestDuration);

// 2. HTTP Request Counter (for throughput/RPS)
const httpRequestTotal = new promClient.Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code']
});
register.registerMetric(httpRequestTotal);

// 3. HTTP Error Rate Counter
const httpErrorsTotal = new promClient.Counter({
  name: 'http_errors_total',
  help: 'Total number of HTTP errors',
  labelNames: ['method', 'route', 'status_code', 'error_type']
});
register.registerMetric(httpErrorsTotal);

// 4. Active Requests Gauge
const activeRequests = new promClient.Gauge({
  name: 'http_requests_active',
  help: 'Number of active HTTP requests',
  labelNames: ['method', 'route']
});
register.registerMetric(activeRequests);

// 5. Database Operation Duration
const dbOperationDuration = new promClient.Histogram({
  name: 'db_operation_duration_seconds',
  help: 'Duration of database operations in seconds',
  labelNames: ['operation', 'collection', 'status'],
  buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2, 5]
});
register.registerMetric(dbOperationDuration);

// 6. Cache Operation Duration
const cacheOperationDuration = new promClient.Histogram({
  name: 'cache_operation_duration_seconds',
  help: 'Duration of cache operations in seconds',
  labelNames: ['operation', 'status'],
  buckets: [0.0001, 0.0005, 0.001, 0.005, 0.01, 0.025, 0.05, 0.1]
});
register.registerMetric(cacheOperationDuration);

// 7. Application-specific errors
const applicationErrorsTotal = new promClient.Counter({
  name: 'application_errors_total',
  help: 'Total number of application errors',
  labelNames: ['error_type', 'severity']
});
register.registerMetric(applicationErrorsTotal);

// 8. Unhandled Rejections and Exceptions
const unhandledErrorsTotal = new promClient.Counter({
  name: 'unhandled_errors_total',
  help: 'Total number of unhandled errors',
  labelNames: ['type']
});
register.registerMetric(unhandledErrorsTotal);

// Helper Functions

function recordHttpMetrics(req, res, duration) {
  const labels = {
    method: req.method,
    route: req.route ? req.route.path : req.path,
    status_code: res.statusCode
  };

  // Record duration in seconds
  httpRequestDuration.observe(labels, duration / 1000);
  
  // Increment request counter
  httpRequestTotal.inc(labels);

  // Record errors
  if (res.statusCode >= 400) {
    const errorType = res.statusCode >= 500 ? 'server_error' : 'client_error';
    httpErrorsTotal.inc({
      ...labels,
      error_type: errorType
    });
  }
}

function trackActiveRequest(req, increment = true, labels = null) {
  if (!labels) {
    labels = {
      method: req.method,
      route: req.route ? req.route.path : req.path
    };
  }

  if (increment) {
    activeRequests.inc(labels);
  } else {
    activeRequests.dec(labels);
  }
}

function recordDbOperation(operation, collection, duration, success = true) {
  dbOperationDuration.observe({
    operation,
    collection,
    status: success ? 'success' : 'error'
  }, duration / 1000);
}

function recordCacheOperation(operation, duration, success = true) {
  cacheOperationDuration.observe({
    operation,
    status: success ? 'hit' : 'miss'
  }, duration / 1000);
}

function recordApplicationError(errorType, severity = 'error') {
  applicationErrorsTotal.inc({ error_type: errorType, severity });
}

function recordUnhandledError(type) {
  unhandledErrorsTotal.inc({ type });
}

module.exports = {
  register,
  recordHttpMetrics,
  trackActiveRequest,
  recordDbOperation,
  recordCacheOperation,
  recordApplicationError,
  recordUnhandledError
};
