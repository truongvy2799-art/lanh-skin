const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const db = require('./db');

const SECRET_FILE = path.join(__dirname, '..', 'database', '.auth_secret');

function loadSecret() {
  if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 16) {
    return process.env.AUTH_SECRET;
  }
  try {
    if (fs.existsSync(SECRET_FILE)) {
      const existing = fs.readFileSync(SECRET_FILE, 'utf8').trim();
      if (existing.length >= 32) return existing;
    }
  } catch {
    // ignore read error and regenerate
  }
  const generated = crypto.randomBytes(48).toString('hex');
  try {
    fs.mkdirSync(path.dirname(SECRET_FILE), { recursive: true });
    fs.writeFileSync(SECRET_FILE, generated, { encoding: 'utf8', mode: 0o600 });
  } catch {
    // fallback in memory
  }
  return generated;
}

const AUTH_SECRET = loadSecret();

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const derived = crypto.scryptSync(String(password), salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function base64UrlEncode(input) {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input) {
  return Buffer.from(input, 'base64url').toString('utf8');
}

function signToken(payload, expiresInSeconds = 60 * 60 * 24 * 7) {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const body = base64UrlEncode(JSON.stringify({ ...payload, iat: now, exp: now + expiresInSeconds }));
  const data = `${header}.${body}`;
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const data = `${header}.${body}`;
  const expected = crypto.createHmac('sha256', AUTH_SECRET).update(data).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(base64UrlDecode(body));
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < now) return null;
    return payload;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader = '') {
  const out = {};
  if (!cookieHeader) return out;
  for (const pair of cookieHeader.split(';')) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const k = pair.slice(0, idx).trim();
    const v = pair.slice(idx + 1).trim();
    out[k] = decodeURIComponent(v);
  }
  return out;
}

function extractToken(req, cookieName = 'lanhskin_token') {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie || '');
  return cookies[cookieName] || null;
}

function parsePermissions(user) {
  if (!user) return [];
  if (user.email === 'admin@lanhskin.vn') return ['*'];
  try {
    const arr = JSON.parse(user.permissions_json || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

async function getUserFromRequest(req, cookieName = 'lanhskin_token') {
  const token = extractToken(req, cookieName);
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload || !payload.uid) return null;
  const user = await db.get(`
    SELECT id, name, email, phone, role, permissions_json, address, city, birthday, is_vip, vip_tier, avatar, is_active, created_at
    FROM users WHERE id = ?
  `, [payload.uid]);
  if (!user || !user.is_active) return null;
  user.permissions = parsePermissions(user);
  return user;
}

async function requireCustomer(req, res, next) {
  try {
    const user = await getUserFromRequest(req, 'lanhskin_token');
    if (!user) {
      return res.status(401).json({ error: 'Vui lòng đăng nhập để tiếp tục.' });
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

async function optionalCustomer(req, res, next) {
  try {
    req.user = (await getUserFromRequest(req, 'lanhskin_token')) || null;
    next();
  } catch (err) {
    next(err);
  }
}

async function requireAdmin(req, res, next) {
  try {
    const user = await getUserFromRequest(req, 'lanhskin_admin_token');
    if (!user || user.role !== 'admin') {
      return res.status(401).json({ error: 'Phiên đăng nhập quản trị không hợp lệ hoặc đã hết hạn.' });
    }
    req.admin = user;
    next();
  } catch (err) {
    next(err);
  }
}

function requirePermission(perm) {
  return (req, res, next) => {
    const perms = req.admin?.permissions || [];
    if (perms.includes('*') || perms.includes(perm)) return next();
    return res.status(403).json({ error: `Tài khoản của bạn chưa được cấp quyền truy cập mục "${perm}".` });
  };
}

function setAuthCookie(res, name, token, maxAgeSeconds = 60 * 60 * 24 * 7) {
  const isHttps = Boolean(res.req?.secure || res.req?.headers?.['x-forwarded-proto'] === 'https');
  res.cookie(name, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production' && isHttps,
    maxAge: maxAgeSeconds * 1000,
    path: '/'
  });
}

function clearAuthCookie(res, name) {
  res.clearCookie(name, { path: '/' });
}

function sanitizeUser(u) {
  if (!u) return null;
  const { password_hash, ...rest } = u;
  rest.permissions = parsePermissions(u);
  return rest;
}

module.exports = {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  requireCustomer,
  optionalCustomer,
  requireAdmin,
  requirePermission,
  parsePermissions,
  setAuthCookie,
  clearAuthCookie,
  sanitizeUser
};
