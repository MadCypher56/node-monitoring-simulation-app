const express = require('express');
const logger = require('../utils/logger');
const { recordApplicationError } = require('../utils/metrics');
const { DatabaseService, CacheService } = require('../services/dataServices');

const router = express.Router();
const db = new DatabaseService();
const cache = new CacheService();

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Fast endpoint (low latency)
router.get('/fast', (req, res) => {
  res.json({
    message: 'This is a fast endpoint',
    timestamp: new Date().toISOString()
  });
});

// Slow endpoint (high latency) - simulates slow operations
router.get('/slow', async (req, res) => {
  const delay = parseInt(req.query.delay) || 2000;
  
  await new Promise(resolve => setTimeout(resolve, delay));
  
  res.json({
    message: 'This is a slow endpoint',
    delay: `${delay}ms`,
    timestamp: new Date().toISOString()
  });
});

// Endpoint with database operations
router.get('/users', async (req, res, next) => {
  try {
    // Check cache first
    const cacheKey = 'users:all';
    let users = await cache.get(cacheKey);
    
    if (!users) {
      // Cache miss - query database
      const result = await db.query('users', {});
      users = result.data;
      
      // Store in cache
      await cache.set(cacheKey, users);
    }
    
    res.json({
      users: users,
      cached: users !== null,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    next(error);
  }
});

// Create user endpoint
router.post('/users', async (req, res, next) => {
  try {
    const userData = req.body;
    
    // Validate input
    if (!userData.name || !userData.email) {
      const error = new Error('Name and email are required');
      error.statusCode = 400;
      throw error;
    }
    
    // Insert into database
    const result = await db.insert('users', userData);
    
    res.status(201).json({
      message: 'User created successfully',
      id: result.id,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    next(error);
  }
});

// Endpoint that randomly fails (to test error rates)
router.get('/flaky', async (req, res, next) => {
  try {
    const failureRate = parseFloat(req.query.failureRate) || 0.3;
    
    if (Math.random() < failureRate) {
      const errorType = Math.random();
      
      if (errorType < 0.5) {
        const error = new Error('Service temporarily unavailable');
        error.statusCode = 503;
        throw error;
      } else {
        const error = new Error('Internal server error');
        error.statusCode = 500;
        throw error;
      }
    }
    
    res.json({
      message: 'Request succeeded',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    recordApplicationError('flaky_endpoint_error', 'error');
    next(error);
  }
});

// 400 Bad Request
router.get('/bad-request', (req, res) => {
  res.status(400).json({
    error: 'Bad request example',
    timestamp: new Date().toISOString()
  });
});

// 401 Unauthorized
router.get('/unauthorized', (req, res) => {
  res.status(401).json({
    error: 'Unauthorized access',
    timestamp: new Date().toISOString()
  });
});

// Endpoint with mixed DB and Cache operations
router.get('/products/:id', async (req, res, next) => {
  try {
    const productId = req.params.id;
    const cacheKey = `product:${productId}`;
    
    // Try cache
    let product = await cache.get(cacheKey);
    
    if (!product) {
      // Query database
      const result = await db.query('products', { id: productId });
      product = result.data;
      
      // Cache result
      await cache.set(cacheKey, product);
    }
    
    // Simulate occasional slow queries
    if (Math.random() < 0.1) {
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    res.json({
      product: product,
      cached: product !== null,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    next(error);
  }
});

// Load testing endpoint - generates various latencies
router.get('/load-test', async (req, res) => {
  // Random latency between 10ms and 1000ms
  const latency = Math.floor(Math.random() * 990) + 10;
  await new Promise(resolve => setTimeout(resolve, latency));
  
  res.json({
    message: 'Load test response',
    latency: `${latency}ms`,
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
