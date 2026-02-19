const winston = require('winston');

// JSON format for easy parsing by log aggregation tools (Loki, ELK, etc.)
const jsonFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: jsonFormat,
  defaultMeta: { 
    service: process.env.SERVICE_NAME || 'nodejs-app',
    environment: process.env.NODE_ENV || 'development',
    host: process.env.HOSTNAME || 'localhost'
  },
  transports: [
    // Console output (stdout) - can be collected by Docker logs, Promtail, Fluentd, etc.
    new winston.transports.Console()
  ]
});

// Helper to log errors with context
logger.logError = (error, context = {}) => {
  logger.error({
    message: error.message,
    stack: error.stack,
    errorType: error.constructor.name,
    ...context
  });
};

// Helper to log requests
logger.logRequest = (req, res, responseTime) => {
  const logData = {
    method: req.method,
    path: req.path,
    statusCode: res.statusCode,
    responseTime: `${responseTime}ms`,
    userAgent: req.get('user-agent'),
    ip: req.ip
  };

  if (res.statusCode >= 500) {
    logger.error({ message: 'Server error', ...logData });
  } else if (res.statusCode >= 400) {
    logger.warn({ message: 'Client error', ...logData });
  } else {
    logger.info({ message: 'Request completed', ...logData });
  }
};

module.exports = logger;
