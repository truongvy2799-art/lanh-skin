require('dotenv').config();
const path = require('node:path');
const express = require('express');
const cors = require('cors');

const db = require('./db');
const { seedIfEmpty } = require('./seed');
const { UPLOAD_ROOT, storageMode } = require('./upload');

const publicRoutes = require('./routes/public');
const authRoutes = require('./routes/auth');
const customerRoutes = require('./routes/customer');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = Number(process.env.PORT || 3000);

// Trust reverse proxy headers (Render, Railway, Cloudflare, Nginx) for HTTPS cookies
app.set('trust proxy', 1);

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

if (process.env.CORS_ORIGIN) {
  app.use(cors({ origin: process.env.CORS_ORIGIN.split(','), credentials: true }));
}

app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

// Static assets
const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const ADMIN_DIR = path.join(__dirname, '..', 'admin');

app.use('/uploads', express.static(UPLOAD_ROOT, { maxAge: '7d' }));

// Separate Admin entry cleanly at /admin/admin.html
app.get(['/admin', '/admin/', '/admin/index.html'], (req, res) => {
  res.redirect(302, '/admin/admin.html');
});
const noCacheStatic = {
  etag: false,
  lastModified: false,
  setHeaders(res, filePath) {
    if (/\.(html|js|css)$/i.test(filePath)) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
    }
  }
};
app.use('/admin', express.static(ADMIN_DIR, noCacheStatic));
app.use(express.static(PUBLIC_DIR, noCacheStatic));

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', publicRoutes);
app.use('/api', customerRoutes);

// Health check (reports active storage & DB mode without leaking credentials)
app.get('/api/health', async (req, res) => {
  try {
    const ok = await db.pingDb();
    res.json({
      status: 'ok',
      brand: 'LÀNH SKIN',
      db: ok,
      dbMode: db.dbMode,
      storageMode
    });
  } catch (err) {
    res.status(500).json({
      status: 'error',
      brand: 'LÀNH SKIN',
      db: false,
      dbMode: db.dbMode,
      storageMode,
      error: err.message
    });
  }
});

// Clean fallback for /admin/* -> admin/admin.html
app.get('/admin/*', (req, res) => {
  res.sendFile(path.join(ADMIN_DIR, 'admin.html'));
});

// 404 for unknown API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: 'API endpoint không tồn tại.' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('[SERVER ERROR]', err);
  if (req.path.startsWith('/api/')) {
    return res.status(500).json({ error: err.message || 'Đã xảy ra lỗi máy chủ.' });
  }
  res.status(500).send('Internal Server Error');
});

async function start() {
  await db.initSchema();
  await seedIfEmpty();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n🌿 LÀNH SKIN E-Commerce Server đang chạy!`);
    console.log(`   • Website khách hàng : http://localhost:${PORT}/`);
    console.log(`   • Website dự phòng   : http://127.0.0.1:${PORT}/`);
    console.log(`   • Website quản trị   : http://localhost:${PORT}/admin/admin.html`);
    console.log(`   • Database mode      : ${db.dbMode}${db.isPg ? ' (vĩnh viễn)' : ` (${db.DB_PATH})`}`);
    console.log(`   • Storage mode       : ${storageMode}${storageMode === 'supabase-storage' ? ' (vĩnh viễn)' : ' (/uploads)'}\n`);
  });
}

start().catch(err => {
  console.error('❌ Không thể khởi động server:', err);
  process.exit(1);
});
