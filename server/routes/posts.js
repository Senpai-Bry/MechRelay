const express = require('express');
const router = express.Router();
const db = require('../db/database');
const verifyToken = require('../middleware/auth');

// GET all posts
router.get('/', (req, res) => {
  try {
    const posts = db.prepare(`
      SELECT p.*, COUNT(r.id) as reply_count
      FROM posts p
      LEFT JOIN replies r ON r.post_id = p.id
      GROUP BY p.id
      ORDER BY p.created_at DESC
    `).all();
    res.json(posts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET posts by username
router.get('/by/:username', (req, res) => {
  try {
    const posts = db.prepare(`
      SELECT p.*, COUNT(r.id) as reply_count
      FROM posts p
      LEFT JOIN replies r ON r.post_id = p.id
      WHERE p.user = ?
      GROUP BY p.id
      ORDER BY p.created_at DESC
    `).all(req.params.username);
    res.json(posts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET single post with replies
router.get('/:id', (req, res) => {
  try {
    const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    const replies = db.prepare('SELECT * FROM replies WHERE post_id = ? ORDER BY created_at ASC').all(req.params.id);
    res.json({ ...post, replies });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST new post
router.post('/', verifyToken, (req, res) => {
  try {
    const { question, tag } = req.body;
    const user = req.user.username;
    if (!question) return res.status(400).json({ error: 'Question is required' });
    const time = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const result = db.prepare(
      'INSERT INTO posts (user, question, tag, time) VALUES (?, ?, ?, ?)'
    ).run(user, question, tag || 'General', time);
    const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ ...post, replies: [], reply_count: 0 });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST reply to a post
router.post('/:id/replies', verifyToken, (req, res) => {
  try {
    const { text } = req.body;
    const user = req.user.username;
    if (!text) return res.status(400).json({ error: 'Text is required' });
    const time = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const result = db.prepare(
      'INSERT INTO replies (post_id, user, text, time) VALUES (?, ?, ?, ?)'
    ).run(req.params.id, user, text, time);
    const reply = db.prepare('SELECT * FROM replies WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(reply);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT (edit) a post — requires valid token + ownership
router.put('/:id', verifyToken, (req, res) => {
  try {
    const { question, tag } = req.body;
    if (!question) return res.status(400).json({ error: 'Question is required' });
    const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    if (post.user !== req.user.username) return res.status(403).json({ error: 'You can only edit your own posts.' });
    db.prepare('UPDATE posts SET question = ?, tag = ? WHERE id = ?')
      .run(question, tag || post.tag, req.params.id);
    const updated = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE a post — requires valid token + ownership
router.delete('/:id', verifyToken, (req, res) => {
  try {
    const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    if (post.user !== req.user.username) return res.status(403).json({ error: 'You can only delete your own posts.' });
    db.prepare('DELETE FROM replies WHERE post_id = ?').run(req.params.id);
    db.prepare('DELETE FROM posts WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;