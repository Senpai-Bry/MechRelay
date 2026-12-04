const express = require('express');
const router = express.Router();
const db = require('../db/database');
const verifyToken = require('../middleware/auth');

// GET all job logs for a user — requires valid token; users can only read their own log
router.get('/:user', verifyToken, (req, res) => {
  try {
    if (req.params.user !== req.user.username) {
      return res.status(403).json({ error: 'You can only view your own job log.' });
    }
    const logs = db.prepare(
      'SELECT * FROM job_logs WHERE user = ? ORDER BY created_at DESC'
    ).all(req.params.user);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST a new job log entry — requires valid token; entry is owned by the logged-in user
router.post('/', verifyToken, (req, res) => {
  try {
    const { vehicle, repair_type, notes, status, date } = req.body;
    const user = req.user.username;
    if (!vehicle || !repair_type || !date) {
      return res.status(400).json({ error: 'vehicle, repair_type, and date are required' });
    }
    const result = db.prepare(
      'INSERT INTO job_logs (user, vehicle, repair_type, notes, status, date) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(user, vehicle, repair_type, notes || '', status || 'completed', date);
    const entry = db.prepare('SELECT * FROM job_logs WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(entry);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE a job log entry — requires valid token + ownership
router.delete('/:id', verifyToken, (req, res) => {
  try {
    const entry = db.prepare('SELECT * FROM job_logs WHERE id = ?').get(req.params.id);
    if (!entry) return res.status(404).json({ error: 'Entry not found' });
    if (entry.user !== req.user.username) return res.status(403).json({ error: 'You can only delete your own entries.' });
    db.prepare('DELETE FROM job_logs WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
