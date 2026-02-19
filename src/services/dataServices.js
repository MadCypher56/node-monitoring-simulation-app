const { recordDbOperation, recordCacheOperation, recordApplicationError } = require('../utils/metrics');
const logger = require('../utils/logger');

// Simulated database service
class DatabaseService {
  async query(collection, query) {
    const startTime = Date.now();
    const operation = 'find';
    
    try {
      // Simulate DB query with random latency (5-50ms)
      await this._simulateLatency(5, 50);
      
      // Simulate occasional DB errors (2% failure rate)
      if (Math.random() < 0.02) {
        throw new Error('Database connection timeout');
      }
      
      const duration = Date.now() - startTime;
      recordDbOperation(operation, collection, duration, true);
      
      return { success: true, data: [] };
    } catch (error) {
      const duration = Date.now() - startTime;
      recordDbOperation(operation, collection, duration, false);
      recordApplicationError('database_error', 'critical');
      
      logger.logError(error, { operation, collection });
      throw error;
    }
  }

  async insert(collection, document) {
    const startTime = Date.now();
    const operation = 'insert';
    
    try {
      await this._simulateLatency(10, 100);
      
      if (Math.random() < 0.01) {
        throw new Error('Document validation failed');
      }
      
      const duration = Date.now() - startTime;
      recordDbOperation(operation, collection, duration, true);
      
      return { success: true, id: 'mock-id-' + Date.now() };
    } catch (error) {
      const duration = Date.now() - startTime;
      recordDbOperation(operation, collection, duration, false);
      recordApplicationError('database_error', 'error');
      
      logger.logError(error, { operation, collection });
      throw error;
    }
  }

  _simulateLatency(min, max) {
    const delay = Math.floor(Math.random() * (max - min + 1)) + min;
    return new Promise(resolve => setTimeout(resolve, delay));
  }
}

// Simulated cache service
class CacheService {
  constructor() {
    this.cache = new Map();
  }

  async get(key) {
    const startTime = Date.now();
    const operation = 'get';
    
    try {
      // Simulate cache lookup latency (1-5ms)
      await this._simulateLatency(1, 5);
      
      const hasKey = this.cache.has(key);
      const duration = Date.now() - startTime;
      
      recordCacheOperation(operation, duration, hasKey);
      
      if (hasKey) {
        logger.debug({ message: 'Cache hit', key });
        return this.cache.get(key);
      } else {
        logger.debug({ message: 'Cache miss', key });
        return null;
      }
    } catch (error) {
      const duration = Date.now() - startTime;
      recordCacheOperation(operation, duration, false);
      recordApplicationError('cache_error', 'warning');
      
      logger.logError(error, { operation, key });
      throw error;
    }
  }

  async set(key, value, ttl = 300) {
    const startTime = Date.now();
    const operation = 'set';
    
    try {
      await this._simulateLatency(1, 5);
      
      this.cache.set(key, value);
      
      const duration = Date.now() - startTime;
      recordCacheOperation(operation, duration, true);
      
      logger.debug({ message: 'Cache set', key, ttl });
      return true;
    } catch (error) {
      const duration = Date.now() - startTime;
      recordCacheOperation(operation, duration, false);
      recordApplicationError('cache_error', 'warning');
      
      logger.logError(error, { operation, key });
      throw error;
    }
  }

  _simulateLatency(min, max) {
    const delay = Math.floor(Math.random() * (max - min + 1)) + min;
    return new Promise(resolve => setTimeout(resolve, delay));
  }
}

module.exports = {
  DatabaseService,
  CacheService
};
