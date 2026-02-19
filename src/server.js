const express = require('express');
const logger = require('./utils/logger');
const { register, recordUnhandledError } = require('./utils/metrics');
const { requestTracker, errorHandler, notFoundHandler } = require('./middleware/monitoring');
const apiRoutes = require('./routes/api');
const simulateRoutes = require('./routes/simulate');
const demoUI = require('./routes/demo-ui');


const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request tracking middleware (must be before routes)
app.use(requestTracker);

app.use('/simulate', simulateRoutes);
app.use('/demo', demoUI);
app.use('/', demoUI);


// Prometheus metrics endpoint - scrape this with Prometheus
app.get('/metrics', async (req, res) => {
  try {
    res.set('Content-Type', register.contentType);
    const metrics = await register.metrics();
    res.end(metrics);
  } catch (error) {
    res.status(500).end(error.message);
  }
});

// API routes
app.use('/api', apiRoutes);

// 404 handler (must be after all routes)
app.use(notFoundHandler);

// Error handler (must be last)
app.use(errorHandler);

// Global error handlers for unhandled errors
process.on('unhandledRejection', (reason, promise) => {
  logger.error({
    message: 'Unhandled Promise Rejection',
    reason: reason instanceof Error ? reason.message : reason,
    stack: reason instanceof Error ? reason.stack : undefined
  });
  recordUnhandledError('promise_rejection');
});

process.on('uncaughtException', (error) => {
  logger.error({
    message: 'Uncaught Exception',
    error: error.message,
    stack: error.stack
  });
  recordUnhandledError('uncaught_exception');
  
  // Give time to log before exiting
  setTimeout(() => {
    process.exit(1);
  }, 1000);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info({ message: 'SIGTERM received, shutting down gracefully' });
  server.close(() => {
    logger.info({ message: 'Server closed' });
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info({ message: 'SIGINT received, shutting down gracefully' });
  server.close(() => {
    logger.info({ message: 'Server closed' });
    process.exit(0);
  });
});

// Start server
const server = app.listen(PORT, () => {
  logger.info({
    message: 'Server started successfully',
    port: PORT,
    environment: process.env.NODE_ENV || 'development',
    nodeVersion: process.version
  });
  
  console.log(`
╔════════════════════════════════════════════════════════════╗
║  Node.js Monitoring Application                            ║
║  Server running on: http://localhost:${PORT}                   ║
║                                                            ║
║  Metrics Endpoint: http://localhost:${PORT}/metrics            ║
║  (Point your Prometheus to scrape this endpoint)           ║
║                                                            ║
║  Logs: JSON format to stdout                               ║
║  (Collect with Promtail, Fluentd, or Docker logs)          ║
║                                                            ║
║  Monitoring Features:                                      ║
║  ✓ Response time tracking (p50/p90/p95/p99)               ║
║  ✓ Error rate monitoring (4xx/5xx)                        ║
║  ✓ Structured JSON logging                                ║
║  ✓ Prometheus metrics export                              ║
║  ✓ DB & Cache operation tracking                          ║
║  ✓ Unhandled error tracking                               ║
╚════════════════════════════════════════════════════════════╝
  `);
});

module.exports = app;
