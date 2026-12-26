const express = require('express');
const { db, getSettingsMap, formatProduct } = require('../db');
const { upload, toPublicUrl } = require('../upload');

const router = express.Router();

// GET /api/settings
router.get('/settings', (req, res) => {
  res.json({ settings: getSettingsMap() });
});

// GET /api/theme/active (active animated background & Tết decorations)
router.get('/theme/active', (req, res) => {
  const row = db.prepare(`SELECT * FROM background_themes WHERE is_active = 1 ORDER BY id DESC LIMIT 1`).get()
    || db.prepare(`SELECT * FROM background_themes ORDER BY id ASC LIMIT 1`).get()
    || null;
  if (!row) return res.json({ theme: null });
  let decorItems = [];
  try { decorItems = JSON.parse(row.decor_items_json || '[]'); } catch { decorItems = []; }
  res.json({
    theme: {
      ...row,
      is_active: Boolean(row.is_active),
      show_lanterns: Boolean(row.show_lanterns),
      show_corners: Boolean(row.show_corners),
      show_greeting: Boolean(row.show_greeting),
      color_shift: Boolean(row.color_shift),
      decor_items: Array.isArray(decorItems) ? decorItems : []
    }
  });
});

// POST /api/gifts/upload (customer uploads image for gift box or invitation card)
router.post('/gifts/upload', (req, res) => {
  req.query.folder = 'gifts';
  upload.single('file')(req, res, (err) => {
    if (err) return res.status(400).json({ error: err.message || 'Không thể tải ảnh lên.' });
    if (!req.file) return res.status(400).json({ error: 'Vui lòng chọn file ảnh.' });
    res.json({ url: toPublicUrl(req.file, 'gifts') });
  });
});

// ==================== GIFT BOX & CARD STUDIO ====================
function generateGiftCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'LSG-';
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

// POST /api/gifts (save custom gift box + invitation card and generate shareable code)
router.post('/gifts', (req, res) => {
  const b = req.body;
  const recipientName = String(b.recipient_name || '').trim();
  const message = String(b.message || '').trim();
  if (!recipientName || !message) {
    return res.status(400).json({ error: 'Vui lòng nhập tên người nhận và lời chúc trên thiệp.' });
  }
  const allowedShapes = ['square', 'rect', 'round', 'heart', 'hexagon', 'bag', 'basket', 'star'];
  const boxShape = allowedShapes.includes(b.box_shape) ? b.box_shape : 'square';
  const allowedCardShapes = ['classic', 'arch', 'rounded', 'heart_card', 'ticket', 'fold'];
  const cardShape = allowedCardShapes.includes(b.card_shape) ? b.card_shape : 'classic';
  const items = Array.isArray(b.items) ? b.items : [];
  let totalValue = Number(b.wrap_fee || 0);
  const resolved = [];
  for (const it of items) {
    const pid = Number(it.id || it.product_id);
    const qty = Math.max(parseInt(it.quantity, 10) || 1, 1);
    const p = db.prepare(`SELECT id, name, slug, sale_price, cover_image FROM products WHERE id = ? AND is_active = 1`).get(pid);
    if (p) {
      resolved.push({ id: p.id, name: p.name, slug: p.slug, sale_price: Number(p.sale_price), cover_image: p.cover_image, quantity: qty });
      totalValue += Number(p.sale_price) * qty;
    }
  }
  let code = generateGiftCode();
  while (db.prepare(`SELECT id FROM gift_cards WHERE gift_code = ?`).get(code)) {
    code = generateGiftCode();
  }

  db.prepare(`
    INSERT INTO gift_cards (
      gift_code, recipient_name, sender_name, occasion, card_title, message,
      box_shape, box_color, ribbon_color, box_image, box_decor_json,
      card_style, card_shape, card_image, card_decor_json,
      font_style, wrap_fee, items_json, total_value
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    code,
    recipientName,
    String(b.sender_name || '').trim(),
    String(b.occasion || 'Tết').trim(),
    String(b.card_title || 'Gửi trọn yêu thương').trim(),
    message,
    boxShape,
    String(b.box_color || '#385B40'),
    String(b.ribbon_color || '#D4A537'),
    String(b.box_image || ''),
    JSON.stringify(Array.isArray(b.box_decor) ? b.box_decor : []),
    String(b.card_style || 'tet'),
    cardShape,
    String(b.card_image || ''),
    JSON.stringify(Array.isArray(b.card_decor) ? b.card_decor : []),
    b.font_style === 'sans' ? 'sans' : 'serif',
    Math.max(0, Number(b.wrap_fee || 0)),
    JSON.stringify(resolved),
    totalValue
  );

  res.status(201).json({
    gift_code: code,
    share_url: `/gifts.html?view=${encodeURIComponent(code)}`,
    message: 'Đã lưu hộp quà & tạo link thiệp mời thành công!'
  });
});

// GET /api/gifts/:code (recipient opens the shared gift card)
router.get('/gifts/:code', (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const row = db.prepare(`SELECT * FROM gift_cards WHERE UPPER(gift_code) = ?`).get(code);
  if (!row) return res.status(404).json({ error: 'Không tìm thấy thiệp quà với mã này.' });
  let items = [], boxDecor = [], cardDecor = [];
  try { items = JSON.parse(row.items_json || '[]'); } catch { items = []; }
  try { boxDecor = JSON.parse(row.box_decor_json || '[]'); } catch { boxDecor = []; }
  try { cardDecor = JSON.parse(row.card_decor_json || '[]'); } catch { cardDecor = []; }
  res.json({ gift: { ...row, items, box_decor: boxDecor, card_decor: cardDecor } });
});

// GET /api/categories
router.get('/categories', (req, res) => {
  const rows = db.prepare(`
    SELECT c.*,
      (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_active = 1) AS product_count
    FROM categories c
    WHERE c.is_active = 1
    ORDER BY c.sort_order ASC, c.id ASC
  `).all();
  res.json({ categories: rows });
});

// GET /api/brands
router.get('/brands', (req, res) => {
  const rows = db.prepare(`
    SELECT b.*,
      (SELECT COUNT(*) FROM products p WHERE p.brand_id = b.id AND p.is_active = 1) AS product_count
    FROM brands b
    WHERE b.is_active = 1
    ORDER BY b.is_featured DESC, b.name ASC
  `).all();
  res.json({ brands: rows });
});

// GET /api/products
router.get('/products', (req, res) => {
  const {
    q = '',
    category = '',
    brand = '',
    skin_type = '',
    min_price,
    max_price,
    featured,
    bestseller,
    is_new,
    sort = 'newest',
    limit = 50,
    page = 1
  } = req.query;

  const where = ['p.is_active = 1'];
  const params = [];

  if (q && String(q).trim()) {
    const like = `%${String(q).trim()}%`;
    where.push('(p.name LIKE ? OR p.sku LIKE ? OR p.brand_name LIKE ? OR p.short_description LIKE ? OR c.name LIKE ?)');
    params.push(like, like, like, like, like);
  }
  if (category && String(category).trim()) {
    if (/^\d+$/.test(String(category))) {
      where.push('p.category_id = ?');
      params.push(Number(category));
    } else {
      where.push('c.slug = ?');
      params.push(String(category).trim());
    }
  }
  if (brand && String(brand).trim()) {
    if (/^\d+$/.test(String(brand))) {
      where.push('p.brand_id = ?');
      params.push(Number(brand));
    } else {
      where.push('(b.slug = ? OR p.brand_name = ?)');
      params.push(String(brand).trim(), String(brand).trim());
    }
  }
  if (skin_type && String(skin_type).trim()) {
    const stKey = String(skin_type).trim().toLowerCase();
    const skinKeywords = {
      dau: ['dầu', 'mụn', 'lỗ chân lông', 'mọi loại da'],
      kho: ['khô', 'thiếu ẩm', 'treatment', 'mọi loại da'],
      'nhay-cam': ['nhạy cảm', 'ửng đỏ', 'dịu', 'mọi loại da'],
      'hon-hop': ['hỗn hợp', 'dầu', 'mọi loại da'],
      'xin-mau': ['xỉn màu', 'thâm', 'sáng', 'đều màu', 'sần sùi', 'nám'],
      'lao-hoa': ['lão hóa', 'mệt mỏi', 'đàn hồi', 'treatment', 'peptides', 'bakuchiol']
    };
    const terms = skinKeywords[stKey] || [stKey];
    const allActive = db.prepare(`
      SELECT p.id, p.skin_type, p.name, p.short_description, c.slug AS cat_slug
      FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      WHERE p.is_active = 1
    `).all();
    const matchedIds = allActive
      .filter(r => {
        if (r.cat_slug === 'cham-soc-co-the') return false;
        const stHay = String(r.skin_type || '').toLowerCase();
        const extraHay = `${r.name || ''} ${r.short_description || ''}`.toLowerCase();
        if (terms.some(t => stHay.includes(t))) return true;
        if (stKey === 'xin-mau' && ['sáng', 'thâm', 'phổ rộng', 'pha', 'vitamin c', 'niacinamide'].some(t => extraHay.includes(t))) return true;
        if (stKey === 'lao-hoa' && ['bakuchiol', 'peptide', 'ceramide', 'đàn hồi'].some(t => extraHay.includes(t))) return true;
        return false;
      })
      .map(r => r.id);
    if (!matchedIds.length) {
      return res.json({ products: [], pagination: { total: 0, page: 1, limit: 24, pages: 0 } });
    }
    where.push(`p.id IN (${matchedIds.map(() => '?').join(',')})`);
    params.push(...matchedIds);
  }
  if (min_price !== undefined && min_price !== '' && !Number.isNaN(Number(min_price))) {
    where.push('p.sale_price >= ?');
    params.push(Number(min_price));
  }
  if (max_price !== undefined && max_price !== '' && !Number.isNaN(Number(max_price))) {
    where.push('p.sale_price <= ?');
    params.push(Number(max_price));
  }
  if (featured === '1' || featured === 'true') where.push('p.is_featured = 1');
  if (bestseller === '1' || bestseller === 'true') where.push('p.is_bestseller = 1');
  if (is_new === '1' || is_new === 'true') where.push('p.is_new = 1');

  let orderBy = 'p.created_at DESC, p.id DESC';
  switch (sort) {
    case 'price_asc': orderBy = 'p.sale_price ASC'; break;
    case 'price_desc': orderBy = 'p.sale_price DESC'; break;
    case 'bestseller': orderBy = 'p.sold_count DESC, p.id DESC'; break;
    case 'rating': orderBy = 'p.rating_avg DESC, p.review_count DESC'; break;
    case 'discount': orderBy = '(p.original_price - p.sale_price) DESC'; break;
    default: orderBy = 'p.id DESC'; break;
  }

  const lim = Math.min(Math.max(parseInt(limit, 10) || 24, 1), 100);
  const pg = Math.max(parseInt(page, 10) || 1, 1);
  const offset = (pg - 1) * lim;

  const whereSql = where.join(' AND ');
  const total = db.prepare(`
    SELECT COUNT(*) AS cnt
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    LEFT JOIN brands b ON b.id = p.brand_id
    WHERE ${whereSql}
  `).get(...params).cnt;

  const rows = db.prepare(`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug, b.slug AS brand_slug
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    LEFT JOIN brands b ON b.id = p.brand_id
    WHERE ${whereSql}
    ORDER BY ${orderBy}
    LIMIT ? OFFSET ?
  `).all(...params, lim, offset);

  res.json({
    products: rows.map(formatProduct),
    pagination: {
      total: Number(total),
      page: pg,
      limit: lim,
      pages: Math.ceil(Number(total) / lim)
    }
  });
});

// GET /api/products/:idOrSlug
router.get('/products/:idOrSlug', (req, res) => {
  const key = req.params.idOrSlug;
  const isNum = /^\d+$/.test(key);
  const row = db.prepare(`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug, b.slug AS brand_slug
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    LEFT JOIN brands b ON b.id = p.brand_id
    WHERE ${isNum ? 'p.id = ?' : 'p.slug = ?'} AND p.is_active = 1
  `).get(isNum ? Number(key) : key);

  if (!row) {
    return res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
  }

  const reviews = db.prepare(`
    SELECT id, author_name, rating, comment, created_at
    FROM reviews
    WHERE product_id = ? AND is_approved = 1
    ORDER BY id DESC
  `).all(row.id);

  const related = db.prepare(`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    WHERE p.is_active = 1 AND p.id != ? AND p.category_id = ?
    ORDER BY p.sold_count DESC
    LIMIT 4
  `).all(row.id, row.category_id);

  res.json({
    product: formatProduct(row),
    reviews,
    related: related.map(formatProduct)
  });
});

// GET /api/coupons (public active coupons for promo display)
router.get('/coupons', (req, res) => {
  const rows = db.prepare(`
    SELECT id, code, title, description, discount_type, discount_value, max_discount, min_order_amount, expires_at
    FROM coupons
    WHERE is_active = 1
      AND (expires_at IS NULL OR expires_at = '' OR date(expires_at) >= date('now', 'localtime'))
      AND (usage_limit IS NULL OR used_count < usage_limit)
    ORDER BY id DESC
  `).all();
  res.json({ coupons: rows });
});

// POST /api/coupons/validate
router.post('/coupons/validate', (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  const subtotal = Number(req.body.subtotal || 0);
  if (!code) {
    return res.status(400).json({ error: 'Vui lòng nhập mã giảm giá.' });
  }
  const coupon = db.prepare(`SELECT * FROM coupons WHERE UPPER(code) = ?`).get(code);
  if (!coupon || !coupon.is_active) {
    return res.status(404).json({ error: 'Mã giảm giá không tồn tại hoặc đã ngừng áp dụng.' });
  }
  if (coupon.expires_at) {
    const today = new Date().toISOString().slice(0, 10);
    if (coupon.expires_at < today) {
      return res.status(400).json({ error: 'Mã giảm giá đã hết hạn sử dụng.' });
    }
  }
  if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) {
    return res.status(400).json({ error: 'Mã giảm giá đã hết lượt sử dụng.' });
  }
  if (subtotal < Number(coupon.min_order_amount || 0)) {
    return res.status(400).json({
      error: `Đơn hàng tối thiểu ${Number(coupon.min_order_amount).toLocaleString('vi-VN')}đ để áp dụng mã này.`
    });
  }

  let discount = 0;
  if (coupon.discount_type === 'percent') {
    discount = Math.round(subtotal * (Number(coupon.discount_value) / 100));
    if (coupon.max_discount !== null && Number(coupon.max_discount) > 0) {
      discount = Math.min(discount, Number(coupon.max_discount));
    }
  } else {
    discount = Math.round(Number(coupon.discount_value));
  }
  discount = Math.min(discount, subtotal);

  res.json({
    valid: true,
    coupon: {
      code: coupon.code,
      title: coupon.title,
      discount_type: coupon.discount_type,
      discount_value: coupon.discount_value,
      min_order_amount: coupon.min_order_amount,
      max_discount: coupon.max_discount
    },
    discount_amount: discount
  });
});

// GET /api/reviews/featured (for homepage testimonials)
router.get('/reviews/featured', (req, res) => {
  const rows = db.prepare(`
    SELECT r.id, r.author_name, r.rating, r.comment, r.created_at, p.name AS product_name, p.slug AS product_slug, p.cover_image AS product_image
    FROM reviews r
    JOIN products p ON p.id = r.product_id
    WHERE r.is_approved = 1 AND r.rating >= 4
    ORDER BY r.id DESC
    LIMIT 6
  `).all();
  res.json({ reviews: rows });
});

// GET /api/blog
router.get('/blog', (req, res) => {
  const rows = db.prepare(`
    SELECT * FROM blog_posts
    WHERE is_published = 1
    ORDER BY id DESC
  `).all();
  res.json({ posts: rows });
});

// GET /api/blog/:slug
router.get('/blog/:slug', (req, res) => {
  const key = req.params.slug;
  const post = /^\d+$/.test(key)
    ? db.prepare(`SELECT * FROM blog_posts WHERE id = ? AND is_published = 1`).get(Number(key))
    : db.prepare(`SELECT * FROM blog_posts WHERE slug = ? AND is_published = 1`).get(key);
  if (!post) return res.status(404).json({ error: 'Không tìm thấy bài viết.' });
  res.json({ post });
});

// POST /api/contact
router.post('/contact', (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim();
  const phone = String(req.body.phone || '').trim();
  const subject = String(req.body.subject || 'Tư vấn chăm sóc da').trim();
  const message = String(req.body.message || '').trim();

  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Vui lòng điền đầy đủ họ tên, email và nội dung liên hệ.' });
  }
  const info = db.prepare(`
    INSERT INTO contacts (name, email, phone, subject, message)
    VALUES (?, ?, ?, ?, ?)
  `).run(name, email, phone, subject, message);

  res.status(201).json({
    id: Number(info.lastInsertRowid),
    message: 'Cảm ơn bạn đã liên hệ! Đội ngũ LÀNH SKIN sẽ phản hồi trong thời gian sớm nhất.'
  });
});

// POST /api/newsletter
router.post('/newsletter', (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'Địa chỉ email không hợp lệ.' });
  }
  db.prepare(`INSERT OR IGNORE INTO newsletter (email) VALUES (?)`).run(email);
  res.json({ message: 'Đăng ký nhận bản tin dưỡng lành thành công!' });
});

// POST /api/orders/track (public order tracking by order_code + phone)
router.post('/orders/track', (req, res) => {
  const code = String(req.body.order_code || '').trim().toUpperCase();
  const phone = String(req.body.phone || '').replace(/\s+/g, '');
  if (!code || !phone) {
    return res.status(400).json({ error: 'Vui lòng nhập mã đơn hàng và số điện thoại.' });
  }
  const order = db.prepare(`
    SELECT id, order_code, customer_name, customer_phone, shipping_address, shipping_city,
           payment_method, payment_status, subtotal, discount_amount, coupon_code, shipping_fee,
           total_amount, status, created_at, updated_at
    FROM orders
    WHERE UPPER(order_code) = ? AND REPLACE(customer_phone, ' ', '') = ?
  `).get(code, phone);

  if (!order) {
    return res.status(404).json({ error: 'Không tìm thấy đơn hàng khớp với mã đơn và số điện thoại.' });
  }
  const items = db.prepare(`SELECT * FROM order_items WHERE order_id = ?`).all(order.id);
  res.json({ order: { ...order, items } });
});

module.exports = router;
