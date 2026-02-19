const logger = require('../utils/logger');
const { recordHttpMetrics, trackActiveRequest } = require('../utils/metrics');

// Request tracking middleware
function requestTracker(req, res, next) {
  const startTime = Date.now();
  
  // Track active request - capture the route label now (before routing resolves it)
  // We use req.path at start so increment and decrement use the same label
  const activeLabel = { method: req.method, route: req.path };
  trackActiveRequest(req, true, activeLabel);

  // Log incoming request
  logger.info({
    message: 'Incoming request',
    method: req.method,
    path: req.path,
    ip: req.ip,
    userAgent: req.get('user-agent')
  });

  // Capture response finish event
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    
    // Track metrics
    recordHttpMetrics(req, res, duration);
    
    // Track active request (decrement) - use same label captured at start
    trackActiveRequest(req, false, activeLabel);
    
    // Log request completion
    logger.logRequest(req, res, duration);
  });

  next();
}

// Error handling middleware
function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || 500;
  
  // Log error with context
  logger.logError(err, {
    method: req.method,
    path: req.path,
    statusCode,
    ip: req.ip
  });

  // Send error response
  res.status(statusCode).json({
    error: {
      message: err.message || 'Internal Server Error',
      status: statusCode,
      timestamp: new Date().toISOString()
    }
  });
}

// 404 handler
function notFoundHandler(req, res) {
  logger.warn({
    message: 'Route not found',
    method: req.method,
    path: req.path,
    ip: req.ip
  });

  res.status(404).json({
    error: {
      message: 'Route not found',
      status: 404,
      path: req.path
    }
  });
}

module.exports = {
  requestTracker,
  errorHandler,
  notFoundHandler
};
