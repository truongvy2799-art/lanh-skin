const express = require('express');
const db = require('../db');
const {
  hashPassword,
  verifyPassword,
  signToken,
  requireAdmin,
  requirePermission,
  parsePermissions,
  setAuthCookie,
  clearAuthCookie,
  sanitizeUser
} = require('../auth');
const { upload, safeFolder, persistUpload } = require('../upload');

const router = express.Router();
const ah = db.asyncHandler;

// POST /api/admin/login
router.post('/login', ah(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!email || !password) {
    return res.status(400).json({ error: 'Vui lòng nhập email và mật khẩu quản trị.' });
  }
  const user = await db.get(`SELECT * FROM users WHERE LOWER(email) = ? AND role = 'admin'`, [email]);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Thông tin đăng nhập Admin không chính xác.' });
  }
  if (!user.is_active) {
    return res.status(403).json({ error: 'Tài khoản quản trị đang bị khóa.' });
  }
  const token = signToken({ uid: user.id, role: 'admin' }, 60 * 60 * 24 * 3);
  setAuthCookie(res, 'lanhskin_admin_token', token, 60 * 60 * 24 * 3);
  res.json({ admin: sanitizeUser(user), token });
}));

// POST /api/admin/logout
router.post('/logout', (req, res) => {
  clearAuthCookie(res, 'lanhskin_admin_token');
  res.json({ ok: true });
});

// All routes below require Admin auth
router.use(requireAdmin);

// Enforce granular RBAC permissions server-side
const ROUTE_PERMS = [
  ['/dashboard', 'dashboard'],
  ['/products', 'products'],
  ['/categories', 'categories'],
  ['/brands', 'categories'],
  ['/orders', 'orders'],
  ['/customers', 'customers'],
  ['/coupons', 'coupons'],
  ['/blog', 'blog'],
  ['/reviews', 'reviews'],
  ['/contacts', 'contacts'],
  ['/gifts', 'gifts'],
  ['/themes', 'themes'],
  ['/users', 'permissions'],
  ['/settings', 'settings']
];
router.use((req, res, next) => {
  const perms = req.admin?.permissions || [];
  if (perms.includes('*')) return next();
  if (req.path === '/me' || req.path === '/logout' || req.path === '/upload') return next();
  if (req.path.startsWith('/settings') && (perms.includes('settings') || perms.includes('interface') || perms.includes('socials') || perms.includes('contacts'))) {
    return next();
  }
  const hit = ROUTE_PERMS.find(([prefix]) => req.path === prefix || req.path.startsWith(prefix + '/'));
  if (!hit) return next();
  if (perms.includes(hit[1])) return next();
  if ((req.path.startsWith('/gift-catalog') || req.path.startsWith('/vip-birthdays')) && perms.includes('gifts')) return next();
  return res.status(403).json({ error: `Tài khoản của bạn chưa được cấp quyền truy cập mục này (${hit[1]}).` });
});

// GET /api/admin/me
router.get('/me', (req, res) => {
  res.json({ admin: req.admin });
});

// POST /api/admin/upload (local disk or Supabase Storage automatically)
router.post('/upload', (req, res) => {
  const folder = safeFolder(req.query.folder || 'products');
  upload.array('files', 12)(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Lỗi tải lên tệp tin.' });
    }
    try {
      const files = [];
      for (const f of (req.files || [])) {
        files.push(await persistUpload(f, folder));
      }
      res.json({ files, urls: files.map(f => f.url) });
    } catch (e) {
      res.status(500).json({ error: e.message || 'Lỗi lưu tệp tin.' });
    }
  });
});

// GET /api/admin/dashboard
router.get('/dashboard', ah(async (req, res) => {
  const todayStr = db.todayVn();
  const weekAgoStr = db.todayVn(-6);

  const totalRevRow = await db.get(`SELECT COALESCE(SUM(total_amount), 0) AS val FROM orders WHERE status != 'cancelled'`);
  const todayRevRow = await db.get(`SELECT COALESCE(SUM(total_amount), 0) AS val FROM orders WHERE status != 'cancelled' AND SUBSTR(created_at, 1, 10) = ?`, [todayStr]);

  const orderCounts = await db.get(`
    SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
      SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) AS confirmed,
      SUM(CASE WHEN status = 'shipping' THEN 1 ELSE 0 END) AS shipping,
      SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) AS delivered,
      SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled
    FROM orders
  `);

  const totalProducts = Number((await db.get(`SELECT COUNT(*) AS cnt FROM products`)).cnt || 0);
  const activeProducts = Number((await db.get(`SELECT COUNT(*) AS cnt FROM products WHERE is_active = 1`)).cnt || 0);
  const lowStockCount = Number((await db.get(`SELECT COUNT(*) AS cnt FROM products WHERE stock <= 10`)).cnt || 0);
  const totalCustomers = Number((await db.get(`SELECT COUNT(*) AS cnt FROM users WHERE role = 'customer'`)).cnt || 0);
  const unreadContacts = Number((await db.get(`SELECT COUNT(*) AS cnt FROM contacts WHERE status = 'new'`)).cnt || 0);

  const dailyRows = await db.all(`
    SELECT SUBSTR(created_at, 1, 10) AS day, COALESCE(SUM(total_amount), 0) AS revenue, COUNT(*) AS orders
    FROM orders
    WHERE status != 'cancelled' AND SUBSTR(created_at, 1, 10) >= ?
    GROUP BY SUBSTR(created_at, 1, 10)
    ORDER BY day ASC
  `, [weekAgoStr]);

  const dayMap = new Map(dailyRows.map(r => [r.day, r]));
  const chart = [];
  for (let i = 6; i >= 0; i--) {
    const iso = db.todayVn(-i);
    const label = db.labelVn(-i);
    const hit = dayMap.get(iso);
    chart.push({
      date: iso,
      label,
      revenue: hit ? Number(hit.revenue) : 0,
      orders: hit ? Number(hit.orders) : 0
    });
  }

  const lowStockProducts = await db.all(`
    SELECT id, sku, name, stock, sale_price, cover_image
    FROM products WHERE stock <= 10 ORDER BY stock ASC LIMIT 6
  `);
  const recentOrders = await db.all(`
    SELECT id, order_code, customer_name, customer_phone, total_amount, status, payment_method, created_at
    FROM orders ORDER BY id DESC LIMIT 6
  `);
  const topProducts = await db.all(`
    SELECT id, sku, name, sold_count, stock, sale_price, cover_image
    FROM products ORDER BY sold_count DESC LIMIT 5
  `);

  res.json({
    stats: {
      total_revenue: Number(totalRevRow?.val || 0),
      today_revenue: Number(todayRevRow?.val || 0),
      total_orders: Number(orderCounts?.total || 0),
      pending_orders: Number(orderCounts?.pending || 0),
      confirmed_orders: Number(orderCounts?.confirmed || 0),
      shipping_orders: Number(orderCounts?.shipping || 0),
      delivered_orders: Number(orderCounts?.delivered || 0),
      cancelled_orders: Number(orderCounts?.cancelled || 0),
      total_products: totalProducts,
      active_products: activeProducts,
      low_stock_count: lowStockCount,
      total_customers: totalCustomers,
      unread_contacts: unreadContacts
    },
    chart,
    low_stock_products: lowStockProducts,
    recent_orders: recentOrders,
    top_products: topProducts
  });
}));

// ==================== PRODUCTS CRUD ====================
router.get('/products', ah(async (req, res) => {
  const { q = '', category_id = '', status = '' } = req.query;
  const where = ['1=1'];
  const params = [];
  if (q && String(q).trim()) {
    const like = `%${String(q).trim().toLowerCase()}%`;
    where.push('(LOWER(p.name) LIKE ? OR LOWER(p.sku) LIKE ? OR LOWER(p.brand_name) LIKE ?)');
    params.push(like, like, like);
  }
  if (category_id) {
    where.push('p.category_id = ?');
    params.push(Number(category_id));
  }
  if (status === 'active') where.push('p.is_active = 1');
  if (status === 'hidden') where.push('p.is_active = 0');
  if (status === 'low') where.push('p.stock <= 10');

  const rows = await db.all(`
    SELECT p.*, c.name AS category_name
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    WHERE ${where.join(' AND ')}
    ORDER BY p.id DESC
  `, params);
  res.json({ products: rows.map(db.formatProduct) });
}));

router.get('/products/:id', ah(async (req, res) => {
  const row = await db.get(`SELECT * FROM products WHERE id = ?`, [Number(req.params.id)]);
  if (!row) return res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
  res.json({ product: db.formatProduct(row) });
}));

router.post('/products', ah(async (req, res) => {
  const b = req.body;
  const name = String(b.name || '').trim();
  const sku = String(b.sku || '').trim().toUpperCase();
  if (!name || !sku) return res.status(400).json({ error: 'Tên sản phẩm và mã SKU là bắt buộc.' });

  const dup = await db.get(`SELECT id FROM products WHERE UPPER(sku) = ?`, [sku]);
  if (dup) return res.status(409).json({ error: `Mã SKU "${sku}" đã tồn tại.` });

  let slug = db.slugify(name);
  if (await db.get(`SELECT id FROM products WHERE slug = ?`, [slug])) {
    slug = `${slug}-${Date.now().toString().slice(-5)}`;
  }

  const images = Array.isArray(b.images) ? b.images.filter(Boolean) : [];
  const coverImage = b.cover_image || images[0] || '/uploads/products/prod-serum-centella.jpg';
  if (coverImage && !images.includes(coverImage)) images.unshift(coverImage);

  let brandName = String(b.brand_name || '').trim();
  let brandId = b.brand_id ? Number(b.brand_id) : null;
  if (brandId) {
    const br = await db.get(`SELECT name FROM brands WHERE id = ?`, [brandId]);
    if (br) brandName = br.name;
  } else if (brandName) {
    const br = await db.get(`SELECT id FROM brands WHERE LOWER(name) = LOWER(?)`, [brandName]);
    if (br) brandId = br.id;
    else brandId = await db.insert(`INSERT INTO brands (name, slug, origin, created_at) VALUES (?, ?, ?, ?)`, [brandName, db.slugify(brandName), String(b.origin || ''), db.nowVn()]);
  }

  const origPrice = Math.max(0, Number(b.original_price || b.sale_price || 0));
  const salePrice = Math.max(0, Number(b.sale_price || origPrice));
  const ts = db.nowVn();

  const pid = await db.insert(`
    INSERT INTO products (
      sku, name, slug, category_id, brand_id, brand_name,
      original_price, sale_price, stock, short_description, description,
      ingredients, usage_guide, skin_type, volume, origin,
      cover_image, images_json, video_url,
      is_active, is_featured, is_bestseller, is_new, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    sku, name, slug,
    b.category_id ? Number(b.category_id) : null,
    brandId, brandName, origPrice, salePrice,
    Math.max(0, parseInt(b.stock, 10) || 0),
    String(b.short_description || ''),
    String(b.description || ''),
    String(b.ingredients || ''),
    String(b.usage_guide || ''),
    String(b.skin_type || 'Mọi loại da'),
    String(b.volume || ''),
    String(b.origin || ''),
    coverImage,
    JSON.stringify(images),
    String(b.video_url || ''),
    b.is_active === false || b.is_active === 0 ? 0 : 1,
    b.is_featured ? 1 : 0,
    b.is_bestseller ? 1 : 0,
    b.is_new ? 1 : 0,
    ts, ts
  ]);

  const created = await db.get(`SELECT p.*, c.name AS category_name FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE p.id = ?`, [pid]);
  res.status(201).json({ product: db.formatProduct(created), message: 'Đã thêm sản phẩm mới!' });
}));

router.put('/products/:id', ah(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await db.get(`SELECT * FROM products WHERE id = ?`, [id]);
  if (!existing) return res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });

  const b = req.body;
  const name = String(b.name ?? existing.name).trim();
  const sku = String(b.sku ?? existing.sku).trim().toUpperCase();
  if (!name || !sku) return res.status(400).json({ error: 'Tên sản phẩm và mã SKU là bắt buộc.' });

  const dup = await db.get(`SELECT id FROM products WHERE UPPER(sku) = ? AND id != ?`, [sku, id]);
  if (dup) return res.status(409).json({ error: `Mã SKU "${sku}" đã được sử dụng.` });

  let images = [];
  if (Array.isArray(b.images)) images = b.images.filter(Boolean);
  else { try { images = JSON.parse(existing.images_json || '[]'); } catch { images = []; } }
  const coverImage = b.cover_image !== undefined ? String(b.cover_image) : (existing.cover_image || images[0] || '');
  if (coverImage && !images.includes(coverImage)) images.unshift(coverImage);

  let brandName = b.brand_name !== undefined ? String(b.brand_name).trim() : existing.brand_name;
  let brandId = b.brand_id !== undefined ? (b.brand_id ? Number(b.brand_id) : null) : existing.brand_id;
  if (brandName && !brandId) {
    const br = await db.get(`SELECT id FROM brands WHERE LOWER(name) = LOWER(?)`, [brandName]);
    if (br) brandId = br.id;
  } else if (brandId && b.brand_name === undefined) {
    const br = await db.get(`SELECT name FROM brands WHERE id = ?`, [brandId]);
    if (br) brandName = br.name;
  }

  await db.run(`
    UPDATE products SET
      sku = ?, name = ?, category_id = ?, brand_id = ?, brand_name = ?,
      original_price = ?, sale_price = ?, stock = ?,
      short_description = ?, description = ?, ingredients = ?, usage_guide = ?,
      skin_type = ?, volume = ?, origin = ?,
      cover_image = ?, images_json = ?, video_url = ?,
      is_active = ?, is_featured = ?, is_bestseller = ?, is_new = ?,
      updated_at = ?
    WHERE id = ?
  `, [
    sku, name,
    b.category_id !== undefined ? (b.category_id ? Number(b.category_id) : null) : existing.category_id,
    brandId, brandName,
    b.original_price !== undefined ? Math.max(0, Number(b.original_price)) : existing.original_price,
    b.sale_price !== undefined ? Math.max(0, Number(b.sale_price)) : existing.sale_price,
    b.stock !== undefined ? Math.max(0, parseInt(b.stock, 10) || 0) : existing.stock,
    b.short_description !== undefined ? String(b.short_description) : existing.short_description,
    b.description !== undefined ? String(b.description) : existing.description,
    b.ingredients !== undefined ? String(b.ingredients) : existing.ingredients,
    b.usage_guide !== undefined ? String(b.usage_guide) : existing.usage_guide,
    b.skin_type !== undefined ? String(b.skin_type) : existing.skin_type,
    b.volume !== undefined ? String(b.volume) : existing.volume,
    b.origin !== undefined ? String(b.origin) : existing.origin,
    coverImage,
    JSON.stringify(images),
    b.video_url !== undefined ? String(b.video_url) : existing.video_url,
    b.is_active !== undefined ? (b.is_active ? 1 : 0) : existing.is_active,
    b.is_featured !== undefined ? (b.is_featured ? 1 : 0) : existing.is_featured,
    b.is_bestseller !== undefined ? (b.is_bestseller ? 1 : 0) : existing.is_bestseller,
    b.is_new !== undefined ? (b.is_new ? 1 : 0) : existing.is_new,
    db.nowVn(),
    id
  ]);

  const updated = await db.get(`SELECT p.*, c.name AS category_name FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE p.id = ?`, [id]);
  res.json({ product: db.formatProduct(updated), message: 'Đã cập nhật sản phẩm!' });
}));

router.patch('/products/:id/toggle', ah(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await db.get(`SELECT is_active FROM products WHERE id = ?`, [id]);
  if (!existing) return res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
  const next = existing.is_active ? 0 : 1;
  await db.run(`UPDATE products SET is_active = ?, updated_at = ? WHERE id = ?`, [next, db.nowVn(), id]);
  res.json({ is_active: Boolean(next), message: next ? 'Đã hiển thị sản phẩm.' : 'Đã ẩn sản phẩm.' });
}));

router.delete('/products/:id', ah(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await db.get(`SELECT id FROM products WHERE id = ?`, [id]);
  if (!existing) return res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
  await db.run(`DELETE FROM products WHERE id = ?`, [id]);
  res.json({ message: 'Đã xóa sản phẩm thành công.' });
}));

// ==================== CATEGORIES CRUD ====================
router.get('/categories', ah(async (req, res) => {
  const rows = await db.all(`
    SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS product_count
    FROM categories c ORDER BY c.sort_order ASC, c.id ASC
  `);
  res.json({ categories: rows.map(r => ({ ...r, product_count: Number(r.product_count || 0) })) });
}));

router.post('/categories', ah(async (req, res) => {
  const name = String(req.body.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Tên danh mục là bắt buộc.' });
  let slug = db.slugify(req.body.slug || name);
  if (await db.get(`SELECT id FROM categories WHERE slug = ?`, [slug])) {
    slug = `${slug}-${Date.now().toString().slice(-4)}`;
  }
  const cid = await db.insert(`
    INSERT INTO categories (name, slug, description, image, sort_order, is_active, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `, [
    name, slug,
    String(req.body.description || ''),
    String(req.body.image || '/uploads/products/prod-cleanser.jpg'),
    parseInt(req.body.sort_order, 10) || 0,
    req.body.is_active === false || req.body.is_active === 0 ? 0 : 1,
    db.nowVn()
  ]);
  const cat = await db.get(`SELECT * FROM categories WHERE id = ?`, [cid]);
  res.status(201).json({ category: cat, message: 'Đã thêm danh mục mới!' });
}));

router.put('/categories/:id', ah(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await db.get(`SELECT * FROM categories WHERE id = ?`, [id]);
  if (!existing) return res.status(404).json({ error: 'Không tìm thấy danh mục.' });
  const name = String(req.body.name ?? existing.name).trim();
  if (!name) return res.status(400).json({ error: 'Tên danh mục không được trống.' });
  await db.run(`
    UPDATE categories SET name = ?, description = ?, image = ?, sort_order = ?, is_active = ? WHERE id = ?
  `, [
    name,
    req.body.description !== undefined ? String(req.body.description) : existing.description,
    req.body.image !== undefined ? String(req.body.image) : existing.image,
    req.body.sort_order !== undefined ? (parseInt(req.body.sort_order, 10) || 0) : existing.sort_order,
    req.body.is_active !== undefined ? (req.body.is_active ? 1 : 0) : existing.is_active,
    id
  ]);
  const updated = await db.get(`SELECT * FROM categories WHERE id = ?`, [id]);
  res.json({ category: updated, message: 'Đã cập nhật danh mục!' });
}));

router.delete('/categories/:id', ah(async (req, res) => {
  await db.run(`DELETE FROM categories WHERE id = ?`, [Number(req.params.id)]);
  res.json({ message: 'Đã xóa danh mục.' });
}));

// ==================== BRANDS CRUD ====================
router.get('/brands', ah(async (req, res) => {
  const rows = await db.all(`
    SELECT b.*, (SELECT COUNT(*) FROM products p WHERE p.brand_id = b.id) AS product_count
    FROM brands b ORDER BY b.id DESC
  `);
  res.json({ brands: rows.map(r => ({ ...r, product_count: Number(r.product_count || 0) })) });
}));

router.post('/brands', ah(async (req, res) => {
  const name = String(req.body.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Tên thương hiệu là bắt buộc.' });
  const bid = await db.insert(`
    INSERT INTO brands (name, slug, origin, description, is_featured, is_active, created_at)
    VALUES (?, ?, ?, ?, ?, 1, ?)
  `, [name, db.slugify(name), String(req.body.origin || ''), String(req.body.description || ''), req.body.is_featured === false ? 0 : 1, db.nowVn()]);
  const brand = await db.get(`SELECT * FROM brands WHERE id = ?`, [bid]);
  res.status(201).json({ brand, message: 'Đã thêm thương hiệu!' });
}));

router.delete('/brands/:id', ah(async (req, res) => {
  await db.run(`DELETE FROM brands WHERE id = ?`, [Number(req.params.id)]);
  res.json({ message: 'Đã xóa thương hiệu.' });
}));

// ==================== ORDERS MANAGEMENT ====================
router.get('/orders', ah(async (req, res) => {
  const { status = '', q = '' } = req.query;
  const where = ['1=1'];
  const params = [];
  if (status && ['pending', 'confirmed', 'shipping', 'delivered', 'cancelled'].includes(status)) {
    where.push('status = ?');
    params.push(status);
  }
  if (q && String(q).trim()) {
    const like = `%${String(q).trim().toLowerCase()}%`;
    where.push('(LOWER(order_code) LIKE ? OR LOWER(customer_name) LIKE ? OR LOWER(customer_phone) LIKE ? OR LOWER(customer_email) LIKE ?)');
    params.push(like, like, like, like);
  }
  const orders = await db.all(`SELECT * FROM orders WHERE ${where.join(' AND ')} ORDER BY id DESC`, params);
  const full = [];
  for (const o of orders) {
    const items = await db.all(`SELECT * FROM order_items WHERE order_id = ?`, [o.id]);
    full.push({ ...o, items });
  }
  res.json({ orders: full });
}));

router.get('/orders/:id', ah(async (req, res) => {
  const order = await db.get(`SELECT * FROM orders WHERE id = ?`, [Number(req.params.id)]);
  if (!order) return res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });
  const items = await db.all(`SELECT * FROM order_items WHERE order_id = ?`, [order.id]);
  res.json({ order: { ...order, items } });
}));

router.patch('/orders/:id/status', ah(async (req, res) => {
  const id = Number(req.params.id);
  const order = await db.get(`SELECT * FROM orders WHERE id = ?`, [id]);
  if (!order) return res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });

  const nextStatus = String(req.body.status || '').trim();
  const validStatuses = ['pending', 'confirmed', 'shipping', 'delivered', 'cancelled'];
  if (!validStatuses.includes(nextStatus)) {
    return res.status(400).json({ error: 'Trạng thái đơn hàng không hợp lệ.' });
  }
  const nextPayStatus = req.body.payment_status
    ? (req.body.payment_status === 'paid' ? 'paid' : 'unpaid')
    : (nextStatus === 'delivered' ? 'paid' : order.payment_status);
  const adminNote = req.body.admin_note !== undefined ? String(req.body.admin_note) : order.admin_note;

  await db.transaction(async (tx) => {
    if (nextStatus === 'cancelled' && order.status !== 'cancelled') {
      const items = await tx.all(`SELECT product_id, quantity FROM order_items WHERE order_id = ?`, [id]);
      for (const it of items) {
        if (it.product_id) {
          await tx.run(`UPDATE products SET stock = stock + ?, sold_count = ${db.greatestZero('sold_count - ?')} WHERE id = ?`, [it.quantity, it.quantity, it.product_id]);
        }
      }
    }
    await tx.run(`UPDATE orders SET status = ?, payment_status = ?, admin_note = ?, updated_at = ? WHERE id = ?`, [nextStatus, nextPayStatus, adminNote, db.nowVn(), id]);
  });

  const updated = await db.get(`SELECT * FROM orders WHERE id = ?`, [id]);
  const items = await db.all(`SELECT * FROM order_items WHERE order_id = ?`, [id]);
  res.json({ order: { ...updated, items }, message: 'Đã cập nhật trạng thái đơn hàng!' });
}));

// ==================== CUSTOMERS MANAGEMENT ====================
router.get('/customers', ah(async (req, res) => {
  const { q = '' } = req.query;
  const where = ["u.role = 'customer'"];
  const params = [];
  if (q && String(q).trim()) {
    const like = `%${String(q).trim().toLowerCase()}%`;
    where.push('(LOWER(u.name) LIKE ? OR LOWER(u.email) LIKE ? OR LOWER(u.phone) LIKE ?)');
    params.push(like, like, like);
  }
  const rows = await db.all(`
    SELECT u.id, u.name, u.email, u.phone, u.address, u.city, u.birthday, u.is_vip, u.vip_tier, u.is_active, u.created_at,
      COUNT(o.id) AS order_count,
      COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN o.total_amount ELSE 0 END), 0) AS total_spent
    FROM users u
    LEFT JOIN orders o ON o.user_id = u.id
    WHERE ${where.join(' AND ')}
    GROUP BY u.id, u.name, u.email, u.phone, u.address, u.city, u.birthday, u.is_vip, u.vip_tier, u.is_active, u.created_at
    ORDER BY u.is_vip DESC, total_spent DESC, u.id DESC
  `, params);
  res.json({ customers: rows.map(r => ({ ...r, is_vip: Boolean(r.is_vip), order_count: Number(r.order_count || 0), total_spent: Number(r.total_spent || 0) })) });
}));

router.patch('/customers/:id/vip', ah(async (req, res) => {
  const id = Number(req.params.id);
  const tier = ['member', 'silver', 'gold', 'vip'].includes(req.body.vip_tier) ? req.body.vip_tier : 'vip';
  const isVip = req.body.is_vip !== undefined ? (req.body.is_vip ? 1 : 0) : (tier === 'member' ? 0 : 1);
  const birthday = req.body.birthday !== undefined ? String(req.body.birthday || '') : null;
  if (birthday !== null) {
    await db.run(`UPDATE users SET is_vip = ?, vip_tier = ?, birthday = ? WHERE id = ? AND role = 'customer'`, [isVip, tier, birthday, id]);
  } else {
    await db.run(`UPDATE users SET is_vip = ?, vip_tier = ? WHERE id = ? AND role = 'customer'`, [isVip, tier, id]);
  }
  res.json({ message: isVip ? `Đã nâng hạng ${tier.toUpperCase()} cho khách hàng!` : 'Đã cập nhật hạng thành viên.' });
}));

router.get('/customers/:id', ah(async (req, res) => {
  const id = Number(req.params.id);
  const customer = await db.get(`SELECT id, name, email, phone, address, city, is_active, created_at FROM users WHERE id = ? AND role = 'customer'`, [id]);
  if (!customer) return res.status(404).json({ error: 'Không tìm thấy khách hàng.' });
  const orders = await db.all(`SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC`, [id]);
  const full = [];
  for (const o of orders) {
    full.push({ ...o, items: await db.all(`SELECT * FROM order_items WHERE order_id = ?`, [o.id]) });
  }
  res.json({ customer, orders: full });
}));

// ==================== COUPONS CRUD ====================
router.get('/coupons', ah(async (req, res) => {
  res.json({ coupons: await db.all(`SELECT * FROM coupons ORDER BY id DESC`) });
}));

router.post('/coupons', ah(async (req, res) => {
  const b = req.body;
  const code = String(b.code || '').trim().toUpperCase();
  const title = String(b.title || code).trim();
  if (!code) return res.status(400).json({ error: 'Mã giảm giá không được trống.' });
  if (await db.get(`SELECT id FROM coupons WHERE UPPER(code) = ?`, [code])) {
    return res.status(409).json({ error: `Mã "${code}" đã tồn tại.` });
  }
  const type = b.discount_type === 'fixed' ? 'fixed' : 'percent';
  const value = Math.max(0, Number(b.discount_value || 0));
  if (value <= 0) return res.status(400).json({ error: 'Giá trị giảm phải lớn hơn 0.' });
  if (type === 'percent' && value > 100) return res.status(400).json({ error: 'Phần trăm giảm không được vượt quá 100%.' });

  const cid = await db.insert(`
    INSERT INTO coupons (code, title, description, discount_type, discount_value, max_discount, min_order_amount, usage_limit, expires_at, is_active, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    code, title, String(b.description || ''), type, value,
    b.max_discount ? Number(b.max_discount) : null,
    Math.max(0, Number(b.min_order_amount || 0)),
    b.usage_limit ? parseInt(b.usage_limit, 10) : null,
    b.expires_at || null,
    b.is_active === false || b.is_active === 0 ? 0 : 1,
    db.nowVn()
  ]);
  res.status(201).json({ coupon: await db.get(`SELECT * FROM coupons WHERE id = ?`, [cid]), message: 'Đã tạo mã khuyến mãi mới!' });
}));

router.put('/coupons/:id', ah(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await db.get(`SELECT * FROM coupons WHERE id = ?`, [id]);
  if (!existing) return res.status(404).json({ error: 'Không tìm thấy mã giảm giá.' });
  const b = req.body;
  const code = String(b.code ?? existing.code).trim().toUpperCase();
  const type = (b.discount_type ?? existing.discount_type) === 'fixed' ? 'fixed' : 'percent';
  await db.run(`
    UPDATE coupons SET code = ?, title = ?, description = ?, discount_type = ?, discount_value = ?,
      max_discount = ?, min_order_amount = ?, usage_limit = ?, expires_at = ?, is_active = ?
    WHERE id = ?
  `, [
    code,
    String(b.title ?? existing.title),
    String(b.description ?? existing.description),
    type,
    b.discount_value !== undefined ? Number(b.discount_value) : existing.discount_value,
    b.max_discount !== undefined ? (b.max_discount ? Number(b.max_discount) : null) : existing.max_discount,
    b.min_order_amount !== undefined ? Number(b.min_order_amount || 0) : existing.min_order_amount,
    b.usage_limit !== undefined ? (b.usage_limit ? parseInt(b.usage_limit, 10) : null) : existing.usage_limit,
    b.expires_at !== undefined ? (b.expires_at || null) : existing.expires_at,
    b.is_active !== undefined ? (b.is_active ? 1 : 0) : existing.is_active,
    id
  ]);
  res.json({ coupon: await db.get(`SELECT * FROM coupons WHERE id = ?`, [id]), message: 'Đã cập nhật mã khuyến mãi!' });
}));

router.delete('/coupons/:id', ah(async (req, res) => {
  await db.run(`DELETE FROM coupons WHERE id = ?`, [Number(req.params.id)]);
  res.json({ message: 'Đã xóa mã giảm giá.' });
}));

// ==================== BLOG CRUD ====================
router.get('/blog', ah(async (req, res) => {
  res.json({ posts: await db.all(`SELECT * FROM blog_posts ORDER BY id DESC`) });
}));

router.post('/blog', ah(async (req, res) => {
  const b = req.body;
  const title = String(b.title || '').trim();
  const content = String(b.content || '').trim();
  if (!title || !content) return res.status(400).json({ error: 'Tiêu đề và nội dung bài viết là bắt buộc.' });
  let slug = db.slugify(title);
  if (await db.get(`SELECT id FROM blog_posts WHERE slug = ?`, [slug])) {
    slug = `${slug}-${Date.now().toString().slice(-4)}`;
  }
  const pid = await db.insert(`
    INSERT INTO blog_posts (title, slug, category, excerpt, content, cover_image, author, read_time, is_published, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    title, slug,
    String(b.category || 'Kiến thức da'),
    String(b.excerpt || content.slice(0, 140)),
    content,
    String(b.cover_image || '/uploads/banners/hero-banner-1.jpg'),
    String(b.author || 'LÀNH SKIN Editorial'),
    String(b.read_time || '4 phút đọc'),
    b.is_published === false || b.is_published === 0 ? 0 : 1,
    db.nowVn()
  ]);
  res.status(201).json({ post: await db.get(`SELECT * FROM blog_posts WHERE id = ?`, [pid]), message: 'Đã đăng bài viết!' });
}));

router.put('/blog/:id', ah(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await db.get(`SELECT * FROM blog_posts WHERE id = ?`, [id]);
  if (!existing) return res.status(404).json({ error: 'Không tìm thấy bài viết.' });
  const b = req.body;
  await db.run(`
    UPDATE blog_posts SET title = ?, category = ?, excerpt = ?, content = ?, cover_image = ?, read_time = ?, is_published = ?
    WHERE id = ?
  `, [
    String(b.title ?? existing.title),
    String(b.category ?? existing.category),
    String(b.excerpt ?? existing.excerpt),
    String(b.content ?? existing.content),
    String(b.cover_image ?? existing.cover_image),
    String(b.read_time ?? existing.read_time),
    b.is_published !== undefined ? (b.is_published ? 1 : 0) : existing.is_published,
    id
  ]);
  res.json({ post: await db.get(`SELECT * FROM blog_posts WHERE id = ?`, [id]), message: 'Đã cập nhật bài viết!' });
}));

router.delete('/blog/:id', ah(async (req, res) => {
  await db.run(`DELETE FROM blog_posts WHERE id = ?`, [Number(req.params.id)]);
  res.json({ message: 'Đã xóa bài viết.' });
}));

// ==================== CONTACTS & REVIEWS ====================
router.get('/contacts', ah(async (req, res) => {
  res.json({ contacts: await db.all(`SELECT * FROM contacts ORDER BY id DESC`) });
}));

router.patch('/contacts/:id', ah(async (req, res) => {
  const status = ['new', 'read', 'replied'].includes(req.body.status) ? req.body.status : 'read';
  await db.run(`UPDATE contacts SET status = ? WHERE id = ?`, [status, Number(req.params.id)]);
  res.json({ message: 'Đã cập nhật trạng thái liên hệ.' });
}));

router.get('/reviews', ah(async (req, res) => {
  const rows = await db.all(`
    SELECT r.*, p.name AS product_name
    FROM reviews r JOIN products p ON p.id = r.product_id
    ORDER BY r.id DESC
  `);
  res.json({ reviews: rows });
}));

router.delete('/reviews/:id', ah(async (req, res) => {
  const row = await db.get(`SELECT product_id FROM reviews WHERE id = ?`, [Number(req.params.id)]);
  if (row) {
    await db.run(`DELETE FROM reviews WHERE id = ?`, [Number(req.params.id)]);
    await db.recalcProductRating(row.product_id);
  }
  res.json({ message: 'Đã xóa đánh giá.' });
}));

// ==================== SETTINGS ====================
router.get('/settings', ah(async (req, res) => {
  res.json({ settings: await db.getSettingsMap() });
}));

// ==================== BACKGROUND THEMES & DECORATIONS ====================
function formatTheme(t) {
  if (!t) return null;
  let decorItems = [];
  try { decorItems = JSON.parse(t.decor_items_json || '[]'); } catch { decorItems = []; }
  return {
    ...t,
    is_active: Boolean(t.is_active),
    show_lanterns: Boolean(t.show_lanterns),
    show_corners: Boolean(t.show_corners),
    show_greeting: Boolean(t.show_greeting),
    color_shift: Boolean(t.color_shift),
    show_lights: t.show_lights === undefined ? true : Boolean(t.show_lights),
    lights_auto_match: t.lights_auto_match === undefined ? true : Boolean(t.lights_auto_match),
    decor_items: Array.isArray(decorItems) ? decorItems : []
  };
}

const VALID_THEME_CATS = ['season', 'festival', 'anime', 'gothic', 'cotrang', 'cute', 'character', 'landscape', 'custom'];

router.get('/themes', ah(async (req, res) => {
  const { category = '' } = req.query;
  const rows = category && VALID_THEME_CATS.includes(category)
    ? await db.all(`SELECT * FROM background_themes WHERE category = ? ORDER BY is_active DESC, id ASC`, [category])
    : await db.all(`SELECT * FROM background_themes ORDER BY is_active DESC, id ASC`);
  res.json({ themes: rows.map(formatTheme) });
}));

router.post('/themes', ah(async (req, res) => {
  const b = req.body;
  const name = String(b.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Vui lòng nhập tên giao diện nền.' });
  let slug = db.slugify(name);
  if (await db.get(`SELECT id FROM background_themes WHERE slug = ?`, [slug])) {
    slug = `${slug}-${Date.now().toString().slice(-4)}`;
  }
  const bgType = ['gradient', 'color', 'image'].includes(b.bg_type) ? b.bg_type : 'gradient';
  const speed = ['slow', 'medium', 'fast'].includes(b.particle_speed) ? b.particle_speed : 'medium';
  const shiftSpeed = ['slow', 'medium', 'fast'].includes(b.shift_speed) ? b.shift_speed : 'slow';
  const category = VALID_THEME_CATS.includes(b.category) ? b.category : 'custom';
  const count = Math.min(Math.max(parseInt(b.particle_count, 10) || 0, 0), 100);
  const opacity = Math.min(Math.max(Number(b.particle_opacity ?? 0.85), 0.1), 1);
  const overlay = Math.min(Math.max(Number(b.bg_overlay_opacity ?? 0.2), 0), 0.9);
  const activateNow = Boolean(b.is_active);
  const ts = db.nowVn();

  if (activateNow) await db.run(`UPDATE background_themes SET is_active = 0`);

  const tid = await db.insert(`
    INSERT INTO background_themes (
      name, slug, is_active, bg_type, bg_color_start, bg_color_end, bg_image,
      bg_overlay_opacity, accent_color, gold_color, effect_type,
      particle_count, particle_speed, particle_opacity,
      show_lanterns, show_corners, show_greeting, greeting_text, custom_symbols,
      category, color_shift, shift_colors, shift_speed,
      show_lights, lights_auto_match, lights_colors,
      decor_items_json, greeting_ticker_mode, greeting_ticker_speed,
      header_ticker_mode, header_ticker_speed, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    name, slug, activateNow ? 1 : 0, bgType,
    String(b.bg_color_start || '#FFF9F0'),
    String(b.bg_color_end || '#FBECE0'),
    String(b.bg_image || ''),
    overlay,
    String(b.accent_color || '#B8332A'),
    String(b.gold_color || '#D4A537'),
    String(b.effect_type || 'mixed_tet'),
    count, speed, opacity,
    b.show_lanterns ? 1 : 0,
    b.show_corners ? 1 : 0,
    b.show_greeting ? 1 : 0,
    String(b.greeting_text || ''),
    String(b.custom_symbols ?? '🌸,🌼,✨'),
    category,
    b.color_shift ? 1 : 0,
    String(b.shift_colors || '#FFF9F0,#FBECE0,#FFF2DB,#F9E6E2'),
    shiftSpeed,
    b.show_lights === false || b.show_lights === 0 ? 0 : 1,
    b.lights_auto_match === false || b.lights_auto_match === 0 ? 0 : 1,
    String(b.lights_colors || ''),
    JSON.stringify(Array.isArray(b.decor_items) ? b.decor_items : []),
    b.greeting_ticker_mode === 'marquee' ? 'marquee' : 'static',
    ['slow', 'medium', 'fast'].includes(b.greeting_ticker_speed) ? b.greeting_ticker_speed : 'medium',
    b.header_ticker_mode === 'marquee' ? 'marquee' : 'static',
    ['slow', 'medium', 'fast'].includes(b.header_ticker_speed) ? b.header_ticker_speed : 'medium',
    ts, ts
  ]);

  res.status(201).json({ theme: formatTheme(await db.get(`SELECT * FROM background_themes WHERE id = ?`, [tid])), message: 'Đã thêm nền trang trí mới!' });
}));

router.put('/themes/:id', ah(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await db.get(`SELECT * FROM background_themes WHERE id = ?`, [id]);
  if (!existing) return res.status(404).json({ error: 'Không tìm thấy giao diện nền.' });
  const b = req.body;
  const bgType = ['gradient', 'color', 'image'].includes(b.bg_type) ? b.bg_type : existing.bg_type;
  const speed = ['slow', 'medium', 'fast'].includes(b.particle_speed) ? b.particle_speed : existing.particle_speed;
  const shiftSpeed = ['slow', 'medium', 'fast'].includes(b.shift_speed) ? b.shift_speed : (existing.shift_speed || 'slow');
  const category = VALID_THEME_CATS.includes(b.category) ? b.category : (existing.category || 'festival');
  const count = b.particle_count !== undefined ? Math.min(Math.max(parseInt(b.particle_count, 10) || 0, 0), 100) : existing.particle_count;
  const opacity = b.particle_opacity !== undefined ? Math.min(Math.max(Number(b.particle_opacity), 0.1), 1) : existing.particle_opacity;
  const overlay = b.bg_overlay_opacity !== undefined ? Math.min(Math.max(Number(b.bg_overlay_opacity), 0), 0.9) : existing.bg_overlay_opacity;

  await db.run(`
    UPDATE background_themes SET
      name = ?, bg_type = ?, bg_color_start = ?, bg_color_end = ?, bg_image = ?,
      bg_overlay_opacity = ?, accent_color = ?, gold_color = ?, effect_type = ?,
      particle_count = ?, particle_speed = ?, particle_opacity = ?,
      show_lanterns = ?, show_corners = ?, show_greeting = ?, greeting_text = ?, custom_symbols = ?,
      category = ?, color_shift = ?, shift_colors = ?, shift_speed = ?,
      show_lights = ?, lights_auto_match = ?, lights_colors = ?,
      decor_items_json = ?, greeting_ticker_mode = ?, greeting_ticker_speed = ?,
      header_ticker_mode = ?, header_ticker_speed = ?, updated_at = ?
    WHERE id = ?
  `, [
    String(b.name ?? existing.name).trim() || existing.name,
    bgType,
    String(b.bg_color_start ?? existing.bg_color_start),
    String(b.bg_color_end ?? existing.bg_color_end),
    String(b.bg_image ?? existing.bg_image),
    overlay,
    String(b.accent_color ?? existing.accent_color),
    String(b.gold_color ?? existing.gold_color),
    String(b.effect_type ?? existing.effect_type),
    count, speed, opacity,
    b.show_lanterns !== undefined ? (b.show_lanterns ? 1 : 0) : existing.show_lanterns,
    b.show_corners !== undefined ? (b.show_corners ? 1 : 0) : existing.show_corners,
    b.show_greeting !== undefined ? (b.show_greeting ? 1 : 0) : existing.show_greeting,
    String(b.greeting_text ?? existing.greeting_text),
    String(b.custom_symbols ?? existing.custom_symbols),
    category,
    b.color_shift !== undefined ? (b.color_shift ? 1 : 0) : existing.color_shift,
    String(b.shift_colors ?? existing.shift_colors),
    shiftSpeed,
    b.show_lights !== undefined ? (b.show_lights ? 1 : 0) : (existing.show_lights ?? 1),
    b.lights_auto_match !== undefined ? (b.lights_auto_match ? 1 : 0) : (existing.lights_auto_match ?? 1),
    b.lights_colors !== undefined ? String(b.lights_colors || '') : (existing.lights_colors || ''),
    b.decor_items !== undefined ? JSON.stringify(Array.isArray(b.decor_items) ? b.decor_items : []) : (existing.decor_items_json || '[]'),
    b.greeting_ticker_mode !== undefined ? (b.greeting_ticker_mode === 'marquee' ? 'marquee' : 'static') : (existing.greeting_ticker_mode || 'static'),
    b.greeting_ticker_speed !== undefined ? (['slow', 'medium', 'fast'].includes(b.greeting_ticker_speed) ? b.greeting_ticker_speed : 'medium') : (existing.greeting_ticker_speed || 'medium'),
    b.header_ticker_mode !== undefined ? (b.header_ticker_mode === 'marquee' ? 'marquee' : 'static') : (existing.header_ticker_mode || 'static'),
    b.header_ticker_speed !== undefined ? (['slow', 'medium', 'fast'].includes(b.header_ticker_speed) ? b.header_ticker_speed : 'medium') : (existing.header_ticker_speed || 'medium'),
    db.nowVn(),
    id
  ]);

  res.json({ theme: formatTheme(await db.get(`SELECT * FROM background_themes WHERE id = ?`, [id])), message: 'Đã cập nhật hiệu ứng nền & chi tiết trang trí!' });
}));

router.patch('/themes/:id/activate', ah(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await db.get(`SELECT * FROM background_themes WHERE id = ?`, [id]);
  if (!existing) return res.status(404).json({ error: 'Không tìm thấy giao diện nền.' });
  await db.transaction(async (tx) => {
    await tx.run(`UPDATE background_themes SET is_active = 0`);
    await tx.run(`UPDATE background_themes SET is_active = 1, updated_at = ? WHERE id = ?`, [db.nowVn(), id]);
  });
  const active = await db.get(`SELECT * FROM background_themes WHERE id = ?`, [id]);
  res.json({ theme: formatTheme(active), message: `Đã kích hoạt nền "${active.name}" ra website khách hàng!` });
}));

router.delete('/themes/:id', ah(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await db.get(`SELECT * FROM background_themes WHERE id = ?`, [id]);
  if (!existing) return res.status(404).json({ error: 'Không tìm thấy giao diện nền.' });
  if (existing.is_active) {
    return res.status(400).json({ error: 'Không thể xóa nền đang kích hoạt. Hãy chuyển sang nền khác trước!' });
  }
  await db.run(`DELETE FROM background_themes WHERE id = ?`, [id]);
  res.json({ message: 'Đã xóa nền trang trí.' });
}));

// ==================== GIFT CATALOG CRUD (FREE & TIERED BOXES/CARDS) ====================
router.get('/gift-catalog', ah(async (req, res) => {
  const rows = await db.all(`SELECT * FROM gift_catalog ORDER BY item_type ASC, sort_order ASC, price ASC, id ASC`);
  res.json({
    items: rows.map(r => {
      let decor_preset = [];
      try { decor_preset = JSON.parse(r.decor_preset_json || '[]'); } catch { decor_preset = []; }
      return { ...r, price: Number(r.price || 0), is_active: Boolean(r.is_active), decor_preset };
    })
  });
}));

router.post('/gift-catalog', ah(async (req, res) => {
  const b = req.body;
  const name = String(b.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Vui lòng nhập tên hộp quà / mẫu thiệp.' });
  const itemType = b.item_type === 'card' ? 'card' : 'box';
  const price = Math.max(0, Number(b.price || 0));
  const tier = price === 0 ? 'free' : (['free', 'standard', 'premium', 'luxury'].includes(b.tier) ? b.tier : 'standard');
  const decorArr = Array.isArray(b.decor_preset) ? b.decor_preset : String(b.decor_preset || '').split(',').map(s => s.trim()).filter(Boolean);
  const id = await db.insert(`
    INSERT INTO gift_catalog (
      item_type, name, shape, tier, price, occasion, default_color, ribbon_color,
      image_url, description, sample_wish, couplet_left, couplet_right, decor_preset_json, is_active, sort_order, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    itemType, name, String(b.shape || (itemType === 'card' ? 'classic' : 'square')),
    tier, price, String(b.occasion || 'all'),
    String(b.default_color || '#385B40'), String(b.ribbon_color || '#D4A537'),
    String(b.image_url || ''), String(b.description || ''),
    String(b.sample_wish || ''), String(b.couplet_left || ''), String(b.couplet_right || ''),
    JSON.stringify(decorArr),
    b.is_active === false || b.is_active === 0 ? 0 : 1,
    parseInt(b.sort_order, 10) || 0,
    db.nowVn()
  ]);
  res.status(201).json({ item: await db.get(`SELECT * FROM gift_catalog WHERE id = ?`, [id]), message: 'Đã thêm mẫu hộp quà / thiệp mới!' });
}));

router.put('/gift-catalog/:id', ah(async (req, res) => {
  const id = Number(req.params.id);
  const ex = await db.get(`SELECT * FROM gift_catalog WHERE id = ?`, [id]);
  if (!ex) return res.status(404).json({ error: 'Không tìm thấy mẫu này.' });
  const b = req.body;
  const price = b.price !== undefined ? Math.max(0, Number(b.price || 0)) : Number(ex.price);
  const tier = price === 0 ? 'free' : (b.tier || ex.tier || 'standard');
  const decorArr = b.decor_preset !== undefined
    ? (Array.isArray(b.decor_preset) ? b.decor_preset : String(b.decor_preset || '').split(',').map(s => s.trim()).filter(Boolean))
    : JSON.parse(ex.decor_preset_json || '[]');
  await db.run(`
    UPDATE gift_catalog SET
      item_type = ?, name = ?, shape = ?, tier = ?, price = ?, occasion = ?,
      default_color = ?, ribbon_color = ?, image_url = ?, description = ?,
      sample_wish = ?, couplet_left = ?, couplet_right = ?, decor_preset_json = ?, is_active = ?, sort_order = ?
    WHERE id = ?
  `, [
    b.item_type === 'card' ? 'card' : (b.item_type === 'box' ? 'box' : ex.item_type),
    String(b.name ?? ex.name).trim(),
    String(b.shape ?? ex.shape),
    tier, price,
    String(b.occasion ?? ex.occasion),
    String(b.default_color ?? ex.default_color),
    String(b.ribbon_color ?? ex.ribbon_color),
    String(b.image_url ?? ex.image_url),
    String(b.description ?? ex.description),
    String(b.sample_wish ?? ex.sample_wish),
    String(b.couplet_left ?? ex.couplet_left),
    String(b.couplet_right ?? ex.couplet_right),
    JSON.stringify(decorArr),
    b.is_active !== undefined ? (b.is_active ? 1 : 0) : ex.is_active,
    b.sort_order !== undefined ? (parseInt(b.sort_order, 10) || 0) : ex.sort_order,
    id
  ]);
  res.json({ item: await db.get(`SELECT * FROM gift_catalog WHERE id = ?`, [id]), message: 'Đã cập nhật mẫu hộp quà / thiệp!' });
}));

router.delete('/gift-catalog/:id', ah(async (req, res) => {
  await db.run(`DELETE FROM gift_catalog WHERE id = ?`, [Number(req.params.id)]);
  res.json({ message: 'Đã xóa mẫu hộp quà / thiệp.' });
}));

// ==================== VIP BIRTHDAY GIFTS ====================
router.get('/vip-birthdays', ah(async (req, res) => {
  const gifts = await db.all(`
    SELECT g.*, u.name AS customer_name, u.email AS customer_email, u.birthday, u.vip_tier, u.is_vip
    FROM vip_birthday_gifts g
    JOIN users u ON u.id = g.user_id
    ORDER BY g.id DESC
  `);
  const customers = await db.all(`
    SELECT u.id, u.name, u.email, u.phone, u.birthday, u.is_vip, u.vip_tier,
      COUNT(o.id) AS order_count,
      COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN o.total_amount ELSE 0 END), 0) AS total_spent
    FROM users u
    LEFT JOIN orders o ON o.user_id = u.id
    WHERE u.role = 'customer'
    GROUP BY u.id, u.name, u.email, u.phone, u.birthday, u.is_vip, u.vip_tier
    ORDER BY u.is_vip DESC, total_spent DESC
  `);
  res.json({
    gifts,
    customers: customers.map(c => ({ ...c, is_vip: Boolean(c.is_vip), order_count: Number(c.order_count || 0), total_spent: Number(c.total_spent || 0) }))
  });
}));

router.post('/vip-birthdays/send', ah(async (req, res) => {
  const b = req.body;
  const userId = Number(b.user_id);
  const cust = await db.get(`SELECT * FROM users WHERE id = ? AND role = 'customer'`, [userId]);
  if (!cust) return res.status(404).json({ error: 'Không tìm thấy khách hàng.' });

  const title = String(b.title || `Chúc mừng sinh nhật VIP ${cust.name}!`).trim();
  const message = String(b.message || 'Cảm ơn bạn đã luôn đồng hành cùng LÀNH SKIN! Chúc bạn tuổi mới thật nhiều sức khỏe, bình an và rạng rỡ.').trim();
  const voucherCode = String(b.voucher_code || 'SKIN20').trim().toUpperCase();
  const giftBoxName = String(b.gift_box_name || 'Hộp Ngôi Sao Sinh Nhật VIP').trim();
  const giftImage = String(b.gift_image || '').trim();
  const giftCode = `BDAY-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;

  // Create real shareable birthday card in gift_cards too!
  await db.run(`
    INSERT INTO gift_cards (
      gift_code, recipient_name, sender_name, occasion, card_title, message,
      box_shape, box_color, ribbon_color, box_image, box_decor_json,
      card_style, card_shape, card_image, card_decor_json, font_style, wrap_fee, items_json, total_value, created_at
    ) VALUES (?, ?, 'LÀNH SKIN VIP Care', 'Sinh nhật', ?, ?, 'star', '#5C4A8A', '#E5C062', ?, ?, 'cream', 'rounded', ?, ?, 'serif', 0, '[]', 0, ?)
  `, [
    giftCode, cust.name, title,
    `${message}${voucherCode ? `\n\n🎁 Mã quà tặng VIP của bạn: ${voucherCode}` : ''}`,
    giftImage, JSON.stringify([{ kind: 'emoji', content: '🎂', x: 50, y: 24, size: 30 }]),
    giftImage, JSON.stringify([{ kind: 'emoji', content: '✨', x: 14, y: 18, size: 22 }, { kind: 'emoji', content: '💖', x: 86, y: 20, size: 22 }]),
    db.nowVn()
  ]);

  const id = await db.insert(`
    INSERT INTO vip_birthday_gifts (user_id, gift_code, title, message, voucher_code, gift_box_name, gift_image, status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'sent', ?)
  `, [userId, giftCode, title, message, voucherCode, giftBoxName, giftImage, db.nowVn()]);

  // Auto-mark customer as VIP if admin sends a VIP birthday gift
  if (!cust.is_vip) {
    await db.run(`UPDATE users SET is_vip = 1, vip_tier = 'vip' WHERE id = ?`, [userId]);
  }
  res.status(201).json({ gift: await db.get(`SELECT * FROM vip_birthday_gifts WHERE id = ?`, [id]), share_url: `/gifts.html?view=${giftCode}`, message: `Đã gửi quà sinh nhật VIP tới ${cust.name}!` });
}));

router.delete('/vip-birthdays/:id', ah(async (req, res) => {
  await db.run(`DELETE FROM vip_birthday_gifts WHERE id = ?`, [Number(req.params.id)]);
  res.json({ message: 'Đã xóa quà sinh nhật.' });
}));

// ==================== GIFT CARDS LIST ====================
router.get('/gifts', ah(async (req, res) => {
  const rows = await db.all(`SELECT * FROM gift_cards ORDER BY id DESC`);
  res.json({
    gifts: rows.map(r => {
      let items = [];
      try { items = JSON.parse(r.items_json || '[]'); } catch { items = []; }
      return { ...r, items };
    })
  });
}));

router.delete('/gifts/:id', ah(async (req, res) => {
  await db.run(`DELETE FROM gift_cards WHERE id = ?`, [Number(req.params.id)]);
  res.json({ message: 'Đã xóa thiệp quà.' });
}));

// ==================== ADMIN USERS & PERMISSIONS (RBAC) ====================
const ALL_PERMISSIONS = [
  'dashboard', 'products', 'categories', 'orders', 'customers',
  'coupons', 'blog', 'reviews', 'contacts', 'gifts', 'themes',
  'interface', 'socials', 'permissions', 'settings'
];

router.get('/users', requirePermission('permissions'), ah(async (req, res) => {
  const rows = await db.all(`
    SELECT id, name, email, phone, role, permissions_json, is_active, created_at
    FROM users WHERE role = 'admin' ORDER BY id ASC
  `);
  res.json({
    admins: rows.map(u => ({ ...u, is_active: Boolean(u.is_active), permissions: parsePermissions(u) })),
    available_permissions: ALL_PERMISSIONS
  });
}));

router.post('/users', requirePermission('permissions'), ah(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const name = String(req.body.name || email.split('@')[0]).trim();
  const password = String(req.body.password || '');
  const perms = Array.isArray(req.body.permissions) ? req.body.permissions.filter(p => p === '*' || ALL_PERMISSIONS.includes(p)) : [];

  if (!email || !email.includes('@')) return res.status(400).json({ error: 'Vui lòng nhập Gmail / email hợp lệ.' });
  if (password.length < 6) return res.status(400).json({ error: 'Mật khẩu phải có ít nhất 6 ký tự.' });
  if (!perms.length) return res.status(400).json({ error: 'Vui lòng chọn ít nhất 1 quyền truy cập.' });

  const existing = await db.get(`SELECT id FROM users WHERE LOWER(email) = ?`, [email]);
  if (existing) {
    await db.run(`UPDATE users SET name = ?, password_hash = ?, role = 'admin', permissions_json = ?, is_active = 1 WHERE id = ?`, [name, hashPassword(password), JSON.stringify(perms), existing.id]);
    const updated = await db.get(`SELECT id, name, email, role, permissions_json, is_active, created_at FROM users WHERE id = ?`, [existing.id]);
    return res.json({ admin: { ...updated, permissions: parsePermissions(updated) }, message: `Đã cấp quyền Admin cho ${email}!` });
  }

  const uid = await db.insert(`
    INSERT INTO users (name, email, phone, password_hash, role, permissions_json, is_active, created_at)
    VALUES (?, ?, ?, ?, 'admin', ?, 1, ?)
  `, [name, email, String(req.body.phone || ''), hashPassword(password), JSON.stringify(perms), db.nowVn()]);
  const created = await db.get(`SELECT id, name, email, role, permissions_json, is_active, created_at FROM users WHERE id = ?`, [uid]);
  res.status(201).json({ admin: { ...created, permissions: parsePermissions(created) }, message: `Đã tạo tài khoản Admin ${email}!` });
}));

router.put('/users/:id', requirePermission('permissions'), ah(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await db.get(`SELECT * FROM users WHERE id = ? AND role = 'admin'`, [id]);
  if (!existing) return res.status(404).json({ error: 'Không tìm thấy tài khoản Admin.' });
  if (existing.email === 'admin@lanhskin.vn') {
    return res.status(400).json({ error: 'Không thể hạ quyền hoặc khóa tài khoản Super Admin gốc.' });
  }
  const perms = Array.isArray(req.body.permissions) ? req.body.permissions.filter(p => p === '*' || ALL_PERMISSIONS.includes(p)) : parsePermissions(existing);
  const name = String(req.body.name ?? existing.name).trim();
  const isActive = req.body.is_active !== undefined ? (req.body.is_active ? 1 : 0) : existing.is_active;

  if (req.body.password && String(req.body.password).length >= 6) {
    await db.run(`UPDATE users SET name = ?, permissions_json = ?, is_active = ?, password_hash = ? WHERE id = ?`, [name, JSON.stringify(perms), isActive, hashPassword(req.body.password), id]);
  } else {
    await db.run(`UPDATE users SET name = ?, permissions_json = ?, is_active = ? WHERE id = ?`, [name, JSON.stringify(perms), isActive, id]);
  }
  const updated = await db.get(`SELECT id, name, email, role, permissions_json, is_active, created_at FROM users WHERE id = ?`, [id]);
  res.json({ admin: { ...updated, is_active: Boolean(updated.is_active), permissions: parsePermissions(updated) }, message: 'Đã cập nhật quyền truy cập!' });
}));

router.delete('/users/:id', requirePermission('permissions'), ah(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await db.get(`SELECT * FROM users WHERE id = ? AND role = 'admin'`, [id]);
  if (!existing) return res.status(404).json({ error: 'Không tìm thấy tài khoản Admin.' });
  if (existing.email === 'admin@lanhskin.vn') {
    return res.status(400).json({ error: 'Không thể xóa tài khoản Super Admin gốc.' });
  }
  await db.run(`DELETE FROM users WHERE id = ?`, [id]);
  res.json({ message: 'Đã xóa tài khoản Admin.' });
}));

router.put('/settings', ah(async (req, res) => {
  const allowedKeys = [
    'brand_name', 'brand_subtitle', 'slogan', 'announcement_text', 'logo_url',
    'header_ticker_mode', 'header_ticker_speed', 'header_show_announcement', 'header_show_search',
    'primary_color', 'sage_color', 'light_green_color', 'cream_color', 'white_color',
    'banner_title', 'banner_subtitle', 'banner_cta', 'banner_link', 'banner_image', 'banner_image_secondary',
    'hero_layout', 'hero_badge_text', 'hero_secondary_cta', 'hero_secondary_link',
    'hero_overlay_opacity', 'hero_autoplay', 'hero_autoplay_ms', 'hero_slides_json',
    'hero_frame_mode', 'hero_frame_shape', 'hero_frame_border', 'hero_img_effect', 'hero_frame_color', 'hero_img_blur',
    'hero_3d_effect', 'hero_ripple_on', 'hero_font_style', 'hero_text_effect', 'hero_title_color',
    'story_strip_enabled', 'story_strip_title', 'story_strip_speed',
    'story_include_blog', 'story_include_promo', 'story_include_gifts', 'story_custom_items_json',
    'home_sections_json',
    'promo_banner_title', 'promo_banner_subtitle', 'promo_banner_cta', 'promo_banner_image',
    'contact_phone', 'contact_email', 'contact_address', 'contact_map_url', 'contact_map_embed', 'contact_hours',
    'social_facebook', 'social_instagram', 'social_tiktok', 'social_gmail',
    'social_facebook_label', 'social_instagram_label', 'social_tiktok_label', 'social_gmail_label',
    'social_facebook_icon', 'social_instagram_icon', 'social_tiktok_icon', 'social_gmail_icon',
    'about_title', 'about_lead', 'about_story', 'about_mission', 'about_values',
    'shipping_fee', 'free_shipping_min'
  ];
  const ts = db.nowVn();
  for (const key of allowedKeys) {
    if (Object.prototype.hasOwnProperty.call(req.body, key)) {
      await db.run(`
        INSERT INTO settings (key, value, updated_at)
        VALUES (?, ?, ?)
        ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
      `, [key, String(req.body[key] ?? ''), ts]);
    }
  }
  res.json({ settings: await db.getSettingsMap(), message: 'Đã lưu cài đặt website! Thay đổi đã đồng bộ ra trang khách hàng.' });
}));

module.exports = router;
