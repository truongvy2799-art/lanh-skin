const path = require('node:path');
const fs = require('node:fs');

const DB_DIR = path.join(__dirname, '..', 'database');
const DB_PATH = path.join(DB_DIR, 'lanhskin.sqlite');

const DATABASE_URL = (process.env.DATABASE_URL || '').trim();
const isPg = Boolean(DATABASE_URL && /^postgres(ql)?:\/\//i.test(DATABASE_URL));

let sqliteDb = null;
let pgPool = null;

function vnDateParts(dateObj = new Date()) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
  const parts = Object.fromEntries(fmt.formatToParts(dateObj).map(p => [p.type, p.value]));
  const hour = parts.hour === '24' ? '00' : parts.hour;
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    datetime: `${parts.year}-${parts.month}-${parts.day} ${hour}:${parts.minute}:${parts.second}`,
    label: `${parts.day}/${parts.month}`
  };
}

function nowVn(daysOffset = 0) {
  const d = new Date(Date.now() + daysOffset * 86400000);
  return vnDateParts(d).datetime;
}

function todayVn(daysOffset = 0) {
  const d = new Date(Date.now() + daysOffset * 86400000);
  return vnDateParts(d).date;
}

function labelVn(daysOffset = 0) {
  const d = new Date(Date.now() + daysOffset * 86400000);
  return vnDateParts(d).label;
}

function toPgSql(sql) {
  let out = '';
  let idx = 1;
  let inSingle = false;
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'") {
      if (inSingle && sql[i + 1] === "'") {
        out += "''";
        i++;
        continue;
      }
      inSingle = !inSingle;
      out += ch;
    } else if (ch === '?' && !inSingle) {
      out += `$${idx++}`;
    } else {
      out += ch;
    }
  }
  return out;
}

function greatestZero(expr) {
  return isPg ? `GREATEST(0, ${expr})` : `MAX(0, ${expr})`;
}

if (isPg) {
  const { Pool } = require('pg');
  const isLocalPg = /localhost|127\.0\.0\.1/i.test(DATABASE_URL);
  const sslDisabled = process.env.PGSSLMODE === 'disable' || isLocalPg;
  pgPool = new Pool({
    connectionString: DATABASE_URL,
    ssl: sslDisabled ? false : { rejectUnauthorized: false },
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 15000
  });
  pgPool.on('error', (err) => {
    console.error('[PG POOL ERROR]', err.message);
  });
} else {
  const { DatabaseSync } = require('node:sqlite');
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  sqliteDb = new DatabaseSync(DB_PATH);
  sqliteDb.exec(`PRAGMA journal_mode = WAL;`);
  sqliteDb.exec(`PRAGMA foreign_keys = ON;`);
}

function makeRunner(pgClient = null) {
  async function all(sql, params = []) {
    if (isPg) {
      const executor = pgClient || pgPool;
      const res = await executor.query(toPgSql(sql), params);
      return res.rows;
    }
    return sqliteDb.prepare(sql).all(...params);
  }

  async function get(sql, params = []) {
    if (isPg) {
      const executor = pgClient || pgPool;
      const res = await executor.query(toPgSql(sql), params);
      return res.rows[0] || null;
    }
    return sqliteDb.prepare(sql).get(...params) || null;
  }

  async function run(sql, params = []) {
    if (isPg) {
      const executor = pgClient || pgPool;
      const res = await executor.query(toPgSql(sql), params);
      return { changes: res.rowCount || 0, lastInsertRowid: res.rows?.[0]?.id ?? null };
    }
    const info = sqliteDb.prepare(sql).run(...params);
    return { changes: Number(info.changes || 0), lastInsertRowid: Number(info.lastInsertRowid || 0) };
  }

  async function insert(sql, params = []) {
    if (isPg) {
      const executor = pgClient || pgPool;
      const clean = sql.trim().replace(/;$/, '');
      const finalSql = /\bRETURNING\b/i.test(clean) ? clean : `${clean} RETURNING id`;
      const res = await executor.query(toPgSql(finalSql), params);
      return Number(res.rows?.[0]?.id || 0);
    }
    const info = sqliteDb.prepare(sql).run(...params);
    return Number(info.lastInsertRowid || 0);
  }

  return { all, get, run, insert };
}

const defaultRunner = makeRunner(null);

async function exec(sql) {
  if (isPg) {
    await pgPool.query(sql);
    return;
  }
  sqliteDb.exec(sql);
}

async function transaction(fn) {
  if (isPg) {
    const client = await pgPool.connect();
    const tx = makeRunner(client);
    try {
      await client.query('BEGIN');
      const result = await fn(tx);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      throw err;
    } finally {
      client.release();
    }
  } else {
    sqliteDb.exec('BEGIN TRANSACTION');
    try {
      const result = await fn(defaultRunner);
      sqliteDb.exec('COMMIT');
      return result;
    } catch (err) {
      sqliteDb.exec('ROLLBACK');
      throw err;
    }
  }
}

async function initSchema() {
  if (isPg) {
    await pgPool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        phone TEXT DEFAULT '',
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'customer' CHECK(role IN ('customer', 'admin')),
        permissions_json TEXT NOT NULL DEFAULT '[]',
        address TEXT DEFAULT '',
        city TEXT DEFAULT '',
        birthday TEXT DEFAULT '',
        is_vip INTEGER NOT NULL DEFAULT 0,
        vip_tier TEXT DEFAULT 'member',
        avatar TEXT DEFAULT '',
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI:SS')
      );

      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT DEFAULT '',
        updated_at TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI:SS')
      );

      CREATE TABLE IF NOT EXISTS categories (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        slug TEXT UNIQUE NOT NULL,
        description TEXT DEFAULT '',
        image TEXT DEFAULT '',
        sort_order INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI:SS')
      );

      CREATE TABLE IF NOT EXISTS brands (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        slug TEXT UNIQUE NOT NULL,
        origin TEXT DEFAULT '',
        description TEXT DEFAULT '',
        logo TEXT DEFAULT '',
        is_featured INTEGER NOT NULL DEFAULT 1,
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI:SS')
      );

      CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        sku TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        slug TEXT UNIQUE NOT NULL,
        category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
        brand_id INTEGER REFERENCES brands(id) ON DELETE SET NULL,
        brand_name TEXT DEFAULT '',
        original_price DOUBLE PRECISION NOT NULL DEFAULT 0,
        sale_price DOUBLE PRECISION NOT NULL DEFAULT 0,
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
        rating_avg DOUBLE PRECISION NOT NULL DEFAULT 5.0,
        review_count INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI:SS'),
        updated_at TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI:SS')
      );

      CREATE TABLE IF NOT EXISTS coupons (
        id SERIAL PRIMARY KEY,
        code TEXT UNIQUE NOT NULL,
        title TEXT NOT NULL,
        description TEXT DEFAULT '',
        discount_type TEXT NOT NULL DEFAULT 'percent' CHECK(discount_type IN ('percent', 'fixed')),
        discount_value DOUBLE PRECISION NOT NULL DEFAULT 0,
        max_discount DOUBLE PRECISION,
        min_order_amount DOUBLE PRECISION NOT NULL DEFAULT 0,
        usage_limit INTEGER,
        used_count INTEGER NOT NULL DEFAULT 0,
        expires_at TEXT,
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI:SS')
      );

      CREATE TABLE IF NOT EXISTS orders (
        id SERIAL PRIMARY KEY,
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
        subtotal DOUBLE PRECISION NOT NULL DEFAULT 0,
        discount_amount DOUBLE PRECISION NOT NULL DEFAULT 0,
        coupon_code TEXT DEFAULT '',
        shipping_fee DOUBLE PRECISION NOT NULL DEFAULT 0,
        total_amount DOUBLE PRECISION NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'confirmed', 'shipping', 'delivered', 'cancelled')),
        admin_note TEXT DEFAULT '',
        created_at TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI:SS'),
        updated_at TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI:SS')
      );

      CREATE TABLE IF NOT EXISTS order_items (
        id SERIAL PRIMARY KEY,
        order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
        product_name TEXT NOT NULL,
        product_sku TEXT DEFAULT '',
        product_image TEXT DEFAULT '',
        unit_price DOUBLE PRECISION NOT NULL,
        quantity INTEGER NOT NULL,
        line_total DOUBLE PRECISION NOT NULL
      );

      CREATE TABLE IF NOT EXISTS wishlists (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        created_at TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI:SS'),
        UNIQUE(user_id, product_id)
      );

      CREATE TABLE IF NOT EXISTS reviews (
        id SERIAL PRIMARY KEY,
        product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        author_name TEXT NOT NULL,
        rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
        comment TEXT NOT NULL,
        is_approved INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI:SS')
      );

      CREATE TABLE IF NOT EXISTS blog_posts (
        id SERIAL PRIMARY KEY,
        title TEXT NOT NULL,
        slug TEXT UNIQUE NOT NULL,
        category TEXT DEFAULT 'Kiến thức da',
        excerpt TEXT DEFAULT '',
        content TEXT NOT NULL,
        cover_image TEXT DEFAULT '',
        author TEXT DEFAULT 'LÀNH SKIN Editorial',
        read_time TEXT DEFAULT '5 phút đọc',
        is_published INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI:SS')
      );

      CREATE TABLE IF NOT EXISTS contacts (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT DEFAULT '',
        subject TEXT DEFAULT '',
        message TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new', 'read', 'replied')),
        created_at TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI:SS')
      );

      CREATE TABLE IF NOT EXISTS newsletter (
        id SERIAL PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        created_at TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI:SS')
      );

      CREATE TABLE IF NOT EXISTS background_themes (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        slug TEXT UNIQUE NOT NULL,
        is_active INTEGER NOT NULL DEFAULT 0,
        bg_type TEXT NOT NULL DEFAULT 'gradient' CHECK(bg_type IN ('gradient', 'color', 'image')),
        bg_color_start TEXT DEFAULT '#FFF9F1',
        bg_color_end TEXT DEFAULT '#FCEEE1',
        bg_image TEXT DEFAULT '',
        bg_overlay_opacity DOUBLE PRECISION NOT NULL DEFAULT 0.25,
        accent_color TEXT DEFAULT '#B93129',
        gold_color TEXT DEFAULT '#D4A537',
        effect_type TEXT NOT NULL DEFAULT 'mixed_tet',
        particle_count INTEGER NOT NULL DEFAULT 32,
        particle_speed TEXT NOT NULL DEFAULT 'medium' CHECK(particle_speed IN ('slow', 'medium', 'fast')),
        particle_opacity DOUBLE PRECISION NOT NULL DEFAULT 0.85,
        show_lanterns INTEGER NOT NULL DEFAULT 1,
        show_corners INTEGER NOT NULL DEFAULT 1,
        show_greeting INTEGER NOT NULL DEFAULT 1,
        greeting_text TEXT DEFAULT 'Xuân An Lành – Chúc Mừng Năm Mới · Lì xì ngay mã LANH10 giảm 10%',
        custom_symbols TEXT DEFAULT '🌸,🌼,✨',
        category TEXT DEFAULT 'festival',
        color_shift INTEGER NOT NULL DEFAULT 1,
        shift_colors TEXT DEFAULT '#FFF9F0,#FBECE0,#FFF2DB,#F9E6E2',
        shift_speed TEXT DEFAULT 'slow',
        show_lights INTEGER NOT NULL DEFAULT 1,
        lights_auto_match INTEGER NOT NULL DEFAULT 1,
        lights_colors TEXT DEFAULT '',
        decor_items_json TEXT NOT NULL DEFAULT '[]',
        greeting_ticker_mode TEXT DEFAULT 'static',
        greeting_ticker_speed TEXT DEFAULT 'medium',
        header_ticker_mode TEXT DEFAULT 'static',
        header_ticker_speed TEXT DEFAULT 'medium',
        created_at TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI:SS'),
        updated_at TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI:SS')
      );

      CREATE TABLE IF NOT EXISTS gift_cards (
        id SERIAL PRIMARY KEY,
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
        wrap_fee DOUBLE PRECISION NOT NULL DEFAULT 0,
        items_json TEXT NOT NULL DEFAULT '[]',
        total_value DOUBLE PRECISION NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI:SS')
      );

      CREATE TABLE IF NOT EXISTS gift_catalog (
        id SERIAL PRIMARY KEY,
        item_type TEXT NOT NULL DEFAULT 'box' CHECK(item_type IN ('box', 'card')),
        name TEXT NOT NULL,
        shape TEXT NOT NULL DEFAULT 'square',
        tier TEXT NOT NULL DEFAULT 'free',
        price DOUBLE PRECISION NOT NULL DEFAULT 0,
        occasion TEXT DEFAULT 'all',
        default_color TEXT DEFAULT '#385B40',
        ribbon_color TEXT DEFAULT '#D4A537',
        image_url TEXT DEFAULT '',
        description TEXT DEFAULT '',
        sample_wish TEXT DEFAULT '',
        couplet_left TEXT DEFAULT '',
        couplet_right TEXT DEFAULT '',
        decor_preset_json TEXT NOT NULL DEFAULT '[]',
        is_active INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI:SS')
      );

      CREATE TABLE IF NOT EXISTS vip_birthday_gifts (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        gift_code TEXT DEFAULT '',
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        voucher_code TEXT DEFAULT '',
        gift_box_name TEXT DEFAULT '',
        gift_image TEXT DEFAULT '',
        status TEXT NOT NULL DEFAULT 'sent',
        created_at TEXT NOT NULL DEFAULT to_char(NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD HH24:MI:SS')
      );

      CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
      CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);
      CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
      CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
      CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
      CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);
    `);

    await pgPool.query(`UPDATE users SET permissions_json = '["*"]' WHERE role = 'admin' AND email = 'admin@lanhskin.vn'`);
    // Safe PostgreSQL migrations for existing Supabase databases
    await pgPool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS birthday TEXT DEFAULT ''`);
    await pgPool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS is_vip INTEGER NOT NULL DEFAULT 0`);
    await pgPool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS vip_tier TEXT DEFAULT 'member'`);
    await pgPool.query(`ALTER TABLE background_themes ADD COLUMN IF NOT EXISTS show_lights INTEGER NOT NULL DEFAULT 1`);
    await pgPool.query(`ALTER TABLE background_themes ADD COLUMN IF NOT EXISTS lights_auto_match INTEGER NOT NULL DEFAULT 1`);
    await pgPool.query(`ALTER TABLE background_themes ADD COLUMN IF NOT EXISTS lights_colors TEXT DEFAULT ''`);
    return;
  }

  // SQLite local fallback schema
  sqliteDb.exec(`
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
      birthday TEXT DEFAULT '',
      is_vip INTEGER NOT NULL DEFAULT 0,
      vip_tier TEXT DEFAULT 'member',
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
      show_lights INTEGER NOT NULL DEFAULT 1,
      lights_auto_match INTEGER NOT NULL DEFAULT 1,
      lights_colors TEXT DEFAULT '',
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

    CREATE TABLE IF NOT EXISTS gift_catalog (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_type TEXT NOT NULL DEFAULT 'box' CHECK(item_type IN ('box', 'card')),
      name TEXT NOT NULL,
      shape TEXT NOT NULL DEFAULT 'square',
      tier TEXT NOT NULL DEFAULT 'free',
      price REAL NOT NULL DEFAULT 0,
      occasion TEXT DEFAULT 'all',
      default_color TEXT DEFAULT '#385B40',
      ribbon_color TEXT DEFAULT '#D4A537',
      image_url TEXT DEFAULT '',
      description TEXT DEFAULT '',
      sample_wish TEXT DEFAULT '',
      couplet_left TEXT DEFAULT '',
      couplet_right TEXT DEFAULT '',
      decor_preset_json TEXT NOT NULL DEFAULT '[]',
      is_active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS vip_birthday_gifts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      gift_code TEXT DEFAULT '',
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      voucher_code TEXT DEFAULT '',
      gift_box_name TEXT DEFAULT '',
      gift_image TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'sent',
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
    CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);
    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
    CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
    CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);
  `);

  // Safe migrations for existing local SQLite databases
  const themeCols = sqliteDb.prepare(`PRAGMA table_info(background_themes)`).all().map(c => c.name);
  if (!themeCols.includes('category')) sqliteDb.exec(`ALTER TABLE background_themes ADD COLUMN category TEXT DEFAULT 'festival'`);
  if (!themeCols.includes('color_shift')) sqliteDb.exec(`ALTER TABLE background_themes ADD COLUMN color_shift INTEGER NOT NULL DEFAULT 1`);
  if (!themeCols.includes('shift_colors')) sqliteDb.exec(`ALTER TABLE background_themes ADD COLUMN shift_colors TEXT DEFAULT '#FFF9F0,#FBECE0,#FFF2DB,#F9E6E2'`);
  if (!themeCols.includes('shift_speed')) sqliteDb.exec(`ALTER TABLE background_themes ADD COLUMN shift_speed TEXT DEFAULT 'slow'`);
  if (!themeCols.includes('decor_items_json')) sqliteDb.exec(`ALTER TABLE background_themes ADD COLUMN decor_items_json TEXT NOT NULL DEFAULT '[]'`);
  if (!themeCols.includes('greeting_ticker_mode')) sqliteDb.exec(`ALTER TABLE background_themes ADD COLUMN greeting_ticker_mode TEXT DEFAULT 'static'`);
  if (!themeCols.includes('greeting_ticker_speed')) sqliteDb.exec(`ALTER TABLE background_themes ADD COLUMN greeting_ticker_speed TEXT DEFAULT 'medium'`);
  if (!themeCols.includes('header_ticker_mode')) sqliteDb.exec(`ALTER TABLE background_themes ADD COLUMN header_ticker_mode TEXT DEFAULT 'static'`);
  if (!themeCols.includes('header_ticker_speed')) sqliteDb.exec(`ALTER TABLE background_themes ADD COLUMN header_ticker_speed TEXT DEFAULT 'medium'`);
  if (!themeCols.includes('show_lights')) sqliteDb.exec(`ALTER TABLE background_themes ADD COLUMN show_lights INTEGER NOT NULL DEFAULT 1`);
  if (!themeCols.includes('lights_auto_match')) sqliteDb.exec(`ALTER TABLE background_themes ADD COLUMN lights_auto_match INTEGER NOT NULL DEFAULT 1`);
  if (!themeCols.includes('lights_colors')) sqliteDb.exec(`ALTER TABLE background_themes ADD COLUMN lights_colors TEXT DEFAULT ''`);

  const userCols = sqliteDb.prepare(`PRAGMA table_info(users)`).all().map(c => c.name);
  if (!userCols.includes('permissions_json')) sqliteDb.exec(`ALTER TABLE users ADD COLUMN permissions_json TEXT NOT NULL DEFAULT '[]'`);
  if (!userCols.includes('birthday')) sqliteDb.exec(`ALTER TABLE users ADD COLUMN birthday TEXT DEFAULT ''`);
  if (!userCols.includes('is_vip')) sqliteDb.exec(`ALTER TABLE users ADD COLUMN is_vip INTEGER NOT NULL DEFAULT 0`);
  if (!userCols.includes('vip_tier')) sqliteDb.exec(`ALTER TABLE users ADD COLUMN vip_tier TEXT DEFAULT 'member'`);
  sqliteDb.prepare(`UPDATE users SET permissions_json = '["*"]' WHERE role = 'admin' AND email = 'admin@lanhskin.vn'`).run();

  const giftCols = sqliteDb.prepare(`PRAGMA table_info(gift_cards)`).all().map(c => c.name);
  if (!giftCols.includes('box_image')) sqliteDb.exec(`ALTER TABLE gift_cards ADD COLUMN box_image TEXT DEFAULT ''`);
  if (!giftCols.includes('box_decor_json')) sqliteDb.exec(`ALTER TABLE gift_cards ADD COLUMN box_decor_json TEXT NOT NULL DEFAULT '[]'`);
  if (!giftCols.includes('card_shape')) sqliteDb.exec(`ALTER TABLE gift_cards ADD COLUMN card_shape TEXT NOT NULL DEFAULT 'classic'`);
  if (!giftCols.includes('card_image')) sqliteDb.exec(`ALTER TABLE gift_cards ADD COLUMN card_image TEXT DEFAULT ''`);
  if (!giftCols.includes('card_decor_json')) sqliteDb.exec(`ALTER TABLE gift_cards ADD COLUMN card_decor_json TEXT NOT NULL DEFAULT '[]'`);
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

async function getSettingsMap() {
  const rows = await defaultRunner.all('SELECT key, value FROM settings');
  const map = {};
  for (const r of rows) {
    map[r.key] = r.value;
  }
  return map;
}

async function recalcProductRating(productId) {
  const stat = await defaultRunner.get(`
    SELECT COUNT(*) AS cnt, COALESCE(AVG(rating), 5.0) AS avg_rating
    FROM reviews
    WHERE product_id = ? AND is_approved = 1
  `, [productId]);
  const count = Number(stat?.cnt || 0);
  const avg = count > 0 ? Math.round(Number(stat.avg_rating) * 10) / 10 : 5.0;
  await defaultRunner.run(`UPDATE products SET rating_avg = ?, review_count = ? WHERE id = ?`, [avg, count, productId]);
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

function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

async function pingDb() {
  if (isPg) {
    await pgPool.query('SELECT 1');
    return true;
  }
  return fs.existsSync(DB_PATH);
}

module.exports = {
  isPg,
  dbMode: isPg ? 'supabase-postgres' : 'sqlite',
  DB_PATH,
  all: defaultRunner.all,
  get: defaultRunner.get,
  run: defaultRunner.run,
  insert: defaultRunner.insert,
  exec,
  transaction,
  initSchema,
  slugify,
  getSettingsMap,
  recalcProductRating,
  formatProduct,
  toPgSql,
  greatestZero,
  nowVn,
  todayVn,
  labelVn,
  asyncHandler,
  pingDb
};
