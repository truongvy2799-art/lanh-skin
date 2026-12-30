const express = require('express');
const db = require('../db');
const {
  hashPassword,
  verifyPassword,
  signToken,
  requireCustomer,
  optionalCustomer,
  setAuthCookie,
  clearAuthCookie,
  sanitizeUser
} = require('../auth');

const router = express.Router();
const ah = db.asyncHandler;

// POST /api/auth/register
router.post('/register', ah(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const phone = String(req.body.phone || '').trim();
  const password = String(req.body.password || '');
  const address = String(req.body.address || '').trim();
  const city = String(req.body.city || '').trim();

  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Vui lòng nhập đầy đủ họ tên, email và mật khẩu.' });
  }
  if (!email.includes('@')) return res.status(400).json({ error: 'Email không hợp lệ.' });
  if (password.length < 6) return res.status(400).json({ error: 'Mật khẩu phải có ít nhất 6 ký tự.' });

  const existing = await db.get(`SELECT id FROM users WHERE LOWER(email) = ?`, [email]);
  if (existing) {
    return res.status(409).json({ error: 'Email này đã được đăng ký. Vui lòng đăng nhập.' });
  }

  const uid = await db.insert(`
    INSERT INTO users (name, email, phone, password_hash, role, address, city, created_at)
    VALUES (?, ?, ?, ?, 'customer', ?, ?, ?)
  `, [name, email, phone, hashPassword(password), address, city, db.nowVn()]);

  const user = await db.get(`SELECT id, name, email, phone, role, address, city, avatar, created_at FROM users WHERE id = ?`, [uid]);
  const token = signToken({ uid: user.id, role: user.role });
  setAuthCookie(res, 'lanhskin_token', token);
  res.status(201).json({ user, token });
}));

// POST /api/auth/login
router.post('/login', ah(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!email || !password) {
    return res.status(400).json({ error: 'Vui lòng nhập email và mật khẩu.' });
  }
  const user = await db.get(`SELECT * FROM users WHERE LOWER(email) = ?`, [email]);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Email hoặc mật khẩu không chính xác.' });
  }
  if (!user.is_active) return res.status(403).json({ error: 'Tài khoản của bạn đã tạm khóa.' });

  const token = signToken({ uid: user.id, role: user.role });
  setAuthCookie(res, 'lanhskin_token', token);
  res.json({ user: sanitizeUser(user), token });
}));

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  clearAuthCookie(res, 'lanhskin_token');
  res.json({ ok: true });
});

// GET /api/auth/session
router.get('/session', optionalCustomer, (req, res) => {
  res.json({ user: req.user || null });
});

// GET /api/auth/me
router.get('/me', requireCustomer, (req, res) => {
  res.json({ user: req.user });
});

// PUT /api/auth/profile
router.put('/profile', requireCustomer, ah(async (req, res) => {
  const name = String(req.body.name || req.user.name).trim();
  const phone = String(req.body.phone ?? req.user.phone).trim();
  const address = String(req.body.address ?? req.user.address).trim();
  const city = String(req.body.city ?? req.user.city).trim();
  const birthday = String(req.body.birthday ?? req.user.birthday ?? '').trim();
  if (!name) return res.status(400).json({ error: 'Họ tên không được để trống.' });

  await db.run(`UPDATE users SET name = ?, phone = ?, address = ?, city = ?, birthday = ? WHERE id = ?`, [name, phone, address, city, birthday, req.user.id]);
  const updated = await db.get(`SELECT id, name, email, phone, role, address, city, birthday, is_vip, vip_tier, avatar, created_at FROM users WHERE id = ?`, [req.user.id]);
  res.json({ user: updated, message: 'Cập nhật thông tin thành công!' });
}));

// PUT /api/auth/password
router.put('/password', requireCustomer, ah(async (req, res) => {
  const currentPassword = String(req.body.current_password || '');
  const newPassword = String(req.body.new_password || '');
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Vui lòng nhập mật khẩu hiện tại và mật khẩu mới.' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'Mật khẩu mới cần tối thiểu 6 ký tự.' });
  }
  const fullUser = await db.get(`SELECT * FROM users WHERE id = ?`, [req.user.id]);
  if (!verifyPassword(currentPassword, fullUser.password_hash)) {
    return res.status(400).json({ error: 'Mật khẩu hiện tại không đúng.' });
  }
  await db.run(`UPDATE users SET password_hash = ? WHERE id = ?`, [hashPassword(newPassword), req.user.id]);
  res.json({ message: 'Đổi mật khẩu thành công!' });
}));

module.exports = router;
