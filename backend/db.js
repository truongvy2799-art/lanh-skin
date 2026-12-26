const path = require('node:path');
const fs = require('node:fs');
const { DatabaseSync } = require('node:sqlite');

const DB_DIR = path.join(__dirname, '..', 'database');
const DB_PATH = path.join(DB_DIR, 'lanhskin.sqlite');

if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

const db = new DatabaseSync(DB_PATH);

db.exec(`PRAGMA journal_mode = WAL;`);
db.exec(`PRAGMA foreign_keys = ON;`);

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT DEFAULT '',
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer' CHECK(role IN ('customer', 'admin')),
      permissions_json TEXT NOT NULL DEFAULT '[]',
      address TEXT DEFAULT '',
      city TEXT DEFAULT '',
      avatar TEXT DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      description TEXT DEFAULT '',
      image TEXT DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS brands (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      slug TEXT UNIQUE NOT NULL,
      origin TEXT DEFAULT '',
      description TEXT DEFAULT '',
      logo TEXT DEFAULT '',
      is_featured INTEGER NOT NULL DEFAULT 1,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sku TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
      brand_id INTEGER REFERENCES brands(id) ON DELETE SET NULL,
      brand_name TEXT DEFAULT '',
      original_price REAL NOT NULL DEFAULT 0,
      sale_price REAL NOT NULL DEFAULT 0,
      stock INTEGER NOT NULL DEFAULT 0,
      sold_count INTEGER NOT NULL DEFAULT 0,
      short_description TEXT DEFAULT '',
      description TEXT DEFAULT '',
      ingredients TEXT DEFAULT '',
      usage_guide TEXT DEFAULT '',
      skin_type TEXT DEFAULT 'Mọi loại da',
      volume TEXT DEFAULT '',
      origin TEXT DEFAULT '',
      cover_image TEXT DEFAULT '',
      images_json TEXT NOT NULL DEFAULT '[]',
      video_url TEXT DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1,
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_bestseller INTEGER NOT NULL DEFAULT 0,
      is_new INTEGER NOT NULL DEFAULT 0,
      rating_avg REAL NOT NULL DEFAULT 5.0,
      review_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS coupons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      discount_type TEXT NOT NULL DEFAULT 'percent' CHECK(discount_type IN ('percent', 'fixed')),
      discount_value REAL NOT NULL DEFAULT 0,
      max_discount REAL,
      min_order_amount REAL NOT NULL DEFAULT 0,
      usage_limit INTEGER,
      used_count INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT UNIQUE NOT NULL,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      customer_name TEXT NOT NULL,
      customer_email TEXT DEFAULT '',
      customer_phone TEXT NOT NULL,
      shipping_address TEXT NOT NULL,
      shipping_city TEXT DEFAULT '',
      shipping_note TEXT DEFAULT '',
      payment_method TEXT NOT NULL DEFAULT 'cod' CHECK(payment_method IN ('cod', 'bank_transfer', 'momo', 'vnpay')),
      payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK(payment_status IN ('unpaid', 'paid')),
      subtotal REAL NOT NULL DEFAULT 0,
      discount_amount REAL NOT NULL DEFAULT 0,
      coupon_code TEXT DEFAULT '',
      shipping_fee REAL NOT NULL DEFAULT 0,
      total_amount REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'confirmed', 'shipping', 'delivered', 'cancelled')),
      admin_note TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
      product_name TEXT NOT NULL,
      product_sku TEXT DEFAULT '',
      product_image TEXT DEFAULT '',
      unit_price REAL NOT NULL,
      quantity INTEGER NOT NULL,
      line_total REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS wishlists (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      UNIQUE(user_id, product_id)
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      author_name TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
      comment TEXT NOT NULL,
      is_approved INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS blog_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      category TEXT DEFAULT 'Kiến thức da',
      excerpt TEXT DEFAULT '',
      content TEXT NOT NULL,
      cover_image TEXT DEFAULT '',
      author TEXT DEFAULT 'LÀNH SKIN Editorial',
      read_time TEXT DEFAULT '5 phút đọc',
      is_published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT DEFAULT '',
      subject TEXT DEFAULT '',
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new', 'read', 'replied')),
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS newsletter (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS background_themes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 0,
      bg_type TEXT NOT NULL DEFAULT 'gradient' CHECK(bg_type IN ('gradient', 'color', 'image')),
      bg_color_start TEXT DEFAULT '#FFF9F1',
      bg_color_end TEXT DEFAULT '#FCEEE1',
      bg_image TEXT DEFAULT '',
      bg_overlay_opacity REAL NOT NULL DEFAULT 0.25,
      accent_color TEXT DEFAULT '#B93129',
      gold_color TEXT DEFAULT '#D4A537',
      effect_type TEXT NOT NULL DEFAULT 'mixed_tet',
      particle_count INTEGER NOT NULL DEFAULT 32,
      particle_speed TEXT NOT NULL DEFAULT 'medium' CHECK(particle_speed IN ('slow', 'medium', 'fast')),
      particle_opacity REAL NOT NULL DEFAULT 0.85,
      show_lanterns INTEGER NOT NULL DEFAULT 1,
      show_corners INTEGER NOT NULL DEFAULT 1,
      show_greeting INTEGER NOT NULL DEFAULT 1,
      greeting_text TEXT DEFAULT 'Xuân An Lành – Chúc Mừng Năm Mới · Lì xì ngay mã LANH10 giảm 10%',
      custom_symbols TEXT DEFAULT '🌸,🌼,✨',
      category TEXT DEFAULT 'festival',
      color_shift INTEGER NOT NULL DEFAULT 1,
      shift_colors TEXT DEFAULT '#FFF9F0,#FBECE0,#FFF2DB,#F9E6E2',
      shift_speed TEXT DEFAULT 'slow',
      decor_items_json TEXT NOT NULL DEFAULT '[]',
      greeting_ticker_mode TEXT DEFAULT 'static',
      greeting_ticker_speed TEXT DEFAULT 'medium',
      header_ticker_mode TEXT DEFAULT 'static',
      header_ticker_speed TEXT DEFAULT 'medium',
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS gift_cards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      gift_code TEXT UNIQUE NOT NULL,
      recipient_name TEXT NOT NULL,
      sender_name TEXT DEFAULT '',
      occasion TEXT DEFAULT 'Tết',
      card_title TEXT DEFAULT 'Chúc mừng bạn',
      message TEXT NOT NULL,
      box_shape TEXT NOT NULL DEFAULT 'square',
      box_color TEXT NOT NULL DEFAULT '#385B40',
      ribbon_color TEXT NOT NULL DEFAULT '#D4A537',
      box_image TEXT DEFAULT '',
      box_decor_json TEXT NOT NULL DEFAULT '[]',
      card_style TEXT NOT NULL DEFAULT 'tet',
      card_shape TEXT NOT NULL DEFAULT 'classic',
      card_image TEXT DEFAULT '',
      card_decor_json TEXT NOT NULL DEFAULT '[]',
      font_style TEXT NOT NULL DEFAULT 'serif',
      wrap_fee REAL NOT NULL DEFAULT 0,
      items_json TEXT NOT NULL DEFAULT '[]',
      total_value REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
    CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);
    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
    CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
    CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);
  `);

  // Safe migrations for existing databases
  const themeCols = db.prepare(`PRAGMA table_info(background_themes)`).all().map(c => c.name);
  if (!themeCols.includes('category')) db.exec(`ALTER TABLE background_themes ADD COLUMN category TEXT DEFAULT 'festival'`);
  if (!themeCols.includes('color_shift')) db.exec(`ALTER TABLE background_themes ADD COLUMN color_shift INTEGER NOT NULL DEFAULT 1`);
  if (!themeCols.includes('shift_colors')) db.exec(`ALTER TABLE background_themes ADD COLUMN shift_colors TEXT DEFAULT '#FFF9F0,#FBECE0,#FFF2DB,#F9E6E2'`);
  if (!themeCols.includes('shift_speed')) db.exec(`ALTER TABLE background_themes ADD COLUMN shift_speed TEXT DEFAULT 'slow'`);
  if (!themeCols.includes('decor_items_json')) db.exec(`ALTER TABLE background_themes ADD COLUMN decor_items_json TEXT NOT NULL DEFAULT '[]'`);
  if (!themeCols.includes('greeting_ticker_mode')) db.exec(`ALTER TABLE background_themes ADD COLUMN greeting_ticker_mode TEXT DEFAULT 'static'`);
  if (!themeCols.includes('greeting_ticker_speed')) db.exec(`ALTER TABLE background_themes ADD COLUMN greeting_ticker_speed TEXT DEFAULT 'medium'`);
  if (!themeCols.includes('header_ticker_mode')) db.exec(`ALTER TABLE background_themes ADD COLUMN header_ticker_mode TEXT DEFAULT 'static'`);
  if (!themeCols.includes('header_ticker_speed')) db.exec(`ALTER TABLE background_themes ADD COLUMN header_ticker_speed TEXT DEFAULT 'medium'`);

  const userCols = db.prepare(`PRAGMA table_info(users)`).all().map(c => c.name);
  if (!userCols.includes('permissions_json')) db.exec(`ALTER TABLE users ADD COLUMN permissions_json TEXT NOT NULL DEFAULT '[]'`);
  // Ensure default super admin always has ["*"]
  db.prepare(`UPDATE users SET permissions_json = '["*"]' WHERE role = 'admin' AND email = 'admin@lanhskin.vn'`).run();

  const giftCols = db.prepare(`PRAGMA table_info(gift_cards)`).all().map(c => c.name);
  if (!giftCols.includes('box_image')) db.exec(`ALTER TABLE gift_cards ADD COLUMN box_image TEXT DEFAULT ''`);
  if (!giftCols.includes('box_decor_json')) db.exec(`ALTER TABLE gift_cards ADD COLUMN box_decor_json TEXT NOT NULL DEFAULT '[]'`);
  if (!giftCols.includes('card_shape')) db.exec(`ALTER TABLE gift_cards ADD COLUMN card_shape TEXT NOT NULL DEFAULT 'classic'`);
  if (!giftCols.includes('card_image')) db.exec(`ALTER TABLE gift_cards ADD COLUMN card_image TEXT DEFAULT ''`);
  if (!giftCols.includes('card_decor_json')) db.exec(`ALTER TABLE gift_cards ADD COLUMN card_decor_json TEXT NOT NULL DEFAULT '[]'`);
}

function slugify(str = '') {
  return String(str)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90) || `item-${Date.now()}`;
}

function getSettingsMap() {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const map = {};
  for (const r of rows) {
    map[r.key] = r.value;
  }
  return map;
}

function recalcProductRating(productId) {
  const stat = db.prepare(`
    SELECT COUNT(*) AS cnt, COALESCE(AVG(rating), 5.0) AS avg_rating
    FROM reviews
    WHERE product_id = ? AND is_approved = 1
  `).get(productId);
  const count = Number(stat.cnt || 0);
  const avg = count > 0 ? Math.round(Number(stat.avg_rating) * 10) / 10 : 5.0;
  db.prepare(`UPDATE products SET rating_avg = ?, review_count = ? WHERE id = ?`).run(avg, count, productId);
}

function formatProduct(row) {
  if (!row) return null;
  let images = [];
  try {
    images = JSON.parse(row.images_json || '[]');
    if (!Array.isArray(images)) images = [];
  } catch {
    images = [];
  }
  if (row.cover_image && !images.includes(row.cover_image)) {
    images.unshift(row.cover_image);
  }
  const orig = Number(row.original_price || 0);
  const sale = Number(row.sale_price || orig);
  const discountPercent = orig > sale && orig > 0 ? Math.round(((orig - sale) / orig) * 100) : 0;
  return {
    ...row,
    original_price: orig,
    sale_price: sale,
    discount_percent: discountPercent,
    stock: Number(row.stock || 0),
    sold_count: Number(row.sold_count || 0),
    images,
    is_active: Boolean(row.is_active),
    is_featured: Boolean(row.is_featured),
    is_bestseller: Boolean(row.is_bestseller),
    is_new: Boolean(row.is_new),
    rating_avg: Number(row.rating_avg || 5),
    review_count: Number(row.review_count || 0)
  };
}

initSchema();

module.exports = {
  db,
  DB_PATH,
  initSchema,
  slugify,
  getSettingsMap,
  recalcProductRating,
  formatProduct
};
