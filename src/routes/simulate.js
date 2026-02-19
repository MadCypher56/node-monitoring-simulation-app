const express = require('express');
const router = express.Router();

// 🔴 Force 5xx errors
router.get('/error', (req, res) => {
  res.status(500).json({ message: 'Simulated Internal Server Error' });
});

// 🐢 Slow response (latency injection)
router.get('/slow', async (req, res) => {
  const delay = parseInt(req.query.delay || 3000);

  await new Promise(resolve => setTimeout(resolve, delay));

  res.json({ message: `Responded after ${delay}ms delay` });
});

// 🔥 Random chaos (latency + occasional failure)
router.get('/chaos', async (req, res) => {
  const delay = Math.random() * 2000;
  await new Promise(r => setTimeout(r, delay));

  if (Math.random() < 0.4) {
    return res.status(500).send('Random failure injected');
  }

  res.send('OK (chaos mode)');
});

// 📈 Generate burst traffic internally
router.get('/burst', async (req, res) => {
  const requests = parseInt(req.query.count || 50);

  const promises = [];
  for (let i = 0; i < requests; i++) {
    promises.push(
      new Promise(r => setTimeout(r, Math.random() * 200))
    );
  }

  await Promise.all(promises);

  res.json({ message: `Burst of ${requests} synthetic operations completed` });
});

module.exports = router;
