const express = require('express');
const { db, getSettingsMap, formatProduct, recalcProductRating } = require('../db');
const { requireCustomer, optionalCustomer } = require('../auth');

const router = express.Router();

function generateOrderCode() {
  const d = new Date();
  const y = String(d.getFullYear()).slice(-2);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `LS${y}${m}${day}${rand}`;
}

// POST /api/orders (create order - supports logged-in or guest checkout)
router.post('/orders', optionalCustomer, (req, res) => {
  const customerName = String(req.body.customer_name || '').trim();
  const customerEmail = String(req.body.customer_email || (req.user ? req.user.email : '')).trim();
  const customerPhone = String(req.body.customer_phone || '').trim();
  const shippingAddress = String(req.body.shipping_address || '').trim();
  const shippingCity = String(req.body.shipping_city || '').trim();
  const shippingNote = String(req.body.shipping_note || '').trim();
  const paymentMethod = ['cod', 'bank_transfer', 'momo', 'vnpay'].includes(req.body.payment_method)
    ? req.body.payment_method
    : 'cod';
  const couponCode = String(req.body.coupon_code || '').trim().toUpperCase();
  const itemsInput = Array.isArray(req.body.items) ? req.body.items : [];

  if (!customerName || !customerPhone || !shippingAddress) {
    return res.status(400).json({ error: 'Vui lòng điền đầy đủ họ tên, số điện thoại và địa chỉ giao hàng.' });
  }
  if (itemsInput.length === 0) {
    return res.status(400).json({ error: 'Giỏ hàng đang trống. Vui lòng chọn sản phẩm trước khi đặt hàng.' });
  }

  let subtotal = 0;
  const resolvedItems = [];

  for (const it of itemsInput) {
    const pid = Number(it.product_id || it.id);
    const qty = Math.max(parseInt(it.quantity, 10) || 1, 1);
    const prod = db.prepare(`SELECT * FROM products WHERE id = ? AND is_active = 1`).get(pid);
    if (!prod) {
      return res.status(400).json({ error: 'Một số sản phẩm trong giỏ không còn tồn tại hoặc đã tạm ẩn.' });
    }
    if (prod.stock < qty) {
      return res.status(400).json({ error: `Sản phẩm "${prod.name}" chỉ còn ${prod.stock} sản phẩm trong kho.` });
    }
    const unitPrice = Number(prod.sale_price || prod.original_price);
    const lineTotal = unitPrice * qty;
    subtotal += lineTotal;
    resolvedItems.push({ prod, qty, unitPrice, lineTotal });
  }

  // Validate coupon if provided
  let appliedCoupon = null;
  let discountAmount = 0;
  if (couponCode) {
    const coupon = db.prepare(`SELECT * FROM coupons WHERE UPPER(code) = ? AND is_active = 1`).get(couponCode);
    const today = new Date().toISOString().slice(0, 10);
    if (coupon && (!coupon.expires_at || coupon.expires_at >= today)
      && (coupon.usage_limit === null || coupon.used_count < coupon.usage_limit)
      && subtotal >= Number(coupon.min_order_amount || 0)) {
      if (coupon.discount_type === 'percent') {
        discountAmount = Math.round(subtotal * (Number(coupon.discount_value) / 100));
        if (coupon.max_discount !== null && Number(coupon.max_discount) > 0) {
          discountAmount = Math.min(discountAmount, Number(coupon.max_discount));
        }
      } else {
        discountAmount = Math.round(Number(coupon.discount_value));
      }
      discountAmount = Math.min(discountAmount, subtotal);
      appliedCoupon = coupon;
    }
  }

  const settings = getSettingsMap();
  const baseFee = Number(settings.shipping_fee || 30000);
  const freeMin = Number(settings.free_shipping_min || 499000);
  const shippingFee = subtotal - discountAmount >= freeMin ? 0 : baseFee;
  const totalAmount = Math.max(0, subtotal - discountAmount + shippingFee);

  const orderCode = generateOrderCode();
  const paymentStatus = 'unpaid';

  let orderId;
  db.exec('BEGIN TRANSACTION');
  try {
    const info = db.prepare(`
      INSERT INTO orders (
        order_code, user_id, customer_name, customer_email, customer_phone,
        shipping_address, shipping_city, shipping_note, payment_method, payment_status,
        subtotal, discount_amount, coupon_code, shipping_fee, total_amount, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
    `).run(
      orderCode,
      req.user ? req.user.id : null,
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      shippingCity,
      shippingNote,
      paymentMethod,
      paymentStatus,
      subtotal,
      discountAmount,
      appliedCoupon ? appliedCoupon.code : '',
      shippingFee,
      totalAmount
    );
    orderId = Number(info.lastInsertRowid);

    const insItem = db.prepare(`
      INSERT INTO order_items (order_id, product_id, product_name, product_sku, product_image, unit_price, quantity, line_total)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const updStock = db.prepare(`
      UPDATE products SET stock = MAX(0, stock - ?), sold_count = sold_count + ? WHERE id = ?
    `);

    for (const r of resolvedItems) {
      insItem.run(orderId, r.prod.id, r.prod.name, r.prod.sku, r.prod.cover_image, r.unitPrice, r.qty, r.lineTotal);
      updStock.run(r.qty, r.qty, r.prod.id);
    }

    if (appliedCoupon) {
      db.prepare(`UPDATE coupons SET used_count = used_count + 1 WHERE id = ?`).run(appliedCoupon.id);
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  const order = db.prepare(`SELECT * FROM orders WHERE id = ?`).get(orderId);
  const items = db.prepare(`SELECT * FROM order_items WHERE order_id = ?`).all(orderId);

  res.status(201).json({
    order: { ...order, items },
    message: 'Đặt hàng thành công! Cảm ơn bạn đã tin chọn LÀNH SKIN.'
  });
});

// GET /api/orders/mine
router.get('/orders/mine', requireCustomer, (req, res) => {
  const orders = db.prepare(`
    SELECT * FROM orders
    WHERE user_id = ? OR (customer_email != '' AND LOWER(customer_email) = LOWER(?))
    ORDER BY id DESC
  `).all(req.user.id, req.user.email);

  const itemsStmt = db.prepare(`SELECT * FROM order_items WHERE order_id = ?`);
  const full = orders.map(o => ({ ...o, items: itemsStmt.all(o.id) }));
  res.json({ orders: full });
});

// POST /api/orders/:id/cancel (customer can cancel while pending)
router.post('/orders/:id/cancel', requireCustomer, (req, res) => {
  const id = Number(req.params.id);
  const order = db.prepare(`SELECT * FROM orders WHERE id = ? AND user_id = ?`).get(id, req.user.id);
  if (!order) return res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });
  if (order.status !== 'pending') {
    return res.status(400).json({ error: 'Chỉ có thể hủy đơn khi đang ở trạng thái chờ xác nhận.' });
  }
  db.exec('BEGIN TRANSACTION');
  try {
    db.prepare(`UPDATE orders SET status = 'cancelled', updated_at = datetime('now', 'localtime') WHERE id = ?`).run(id);
    const items = db.prepare(`SELECT product_id, quantity FROM order_items WHERE order_id = ?`).all(id);
    for (const it of items) {
      if (it.product_id) {
        db.prepare(`UPDATE products SET stock = stock + ?, sold_count = MAX(0, sold_count - ?) WHERE id = ?`)
          .run(it.quantity, it.quantity, it.product_id);
      }
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  res.json({ message: 'Đã hủy đơn hàng thành công.' });
});

// GET /api/wishlist
router.get('/wishlist', requireCustomer, (req, res) => {
  const rows = db.prepare(`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM wishlists w
    JOIN products p ON p.id = w.product_id
    LEFT JOIN categories c ON c.id = p.category_id
    WHERE w.user_id = ? AND p.is_active = 1
    ORDER BY w.id DESC
  `).all(req.user.id);
  res.json({ products: rows.map(formatProduct) });
});

// POST /api/wishlist/toggle
router.post('/wishlist/toggle', requireCustomer, (req, res) => {
  const productId = Number(req.body.product_id);
  const existing = db.prepare(`SELECT id FROM wishlists WHERE user_id = ? AND product_id = ?`).get(req.user.id, productId);
  if (existing) {
    db.prepare(`DELETE FROM wishlists WHERE id = ?`).run(existing.id);
    return res.json({ wished: false, message: 'Đã xóa khỏi danh sách yêu thích.' });
  }
  db.prepare(`INSERT INTO wishlists (user_id, product_id) VALUES (?, ?)`).run(req.user.id, productId);
  res.json({ wished: true, message: 'Đã thêm vào danh sách yêu thích!' });
});

// POST /api/products/:id/reviews
router.post('/products/:id/reviews', optionalCustomer, (req, res) => {
  const productId = Number(req.params.id);
  const prod = db.prepare(`SELECT id FROM products WHERE id = ? AND is_active = 1`).get(productId);
  if (!prod) return res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });

  const rating = Math.min(Math.max(parseInt(req.body.rating, 10) || 5, 1), 5);
  const comment = String(req.body.comment || '').trim();
  const authorName = String(req.body.author_name || (req.user ? req.user.name : '')).trim();
  if (!authorName || !comment) {
    return res.status(400).json({ error: 'Vui lòng nhập tên và cảm nhận của bạn.' });
  }

  const info = db.prepare(`
    INSERT INTO reviews (product_id, user_id, author_name, rating, comment, is_approved)
    VALUES (?, ?, ?, ?, ?, 1)
  `).run(productId, req.user ? req.user.id : null, authorName, rating, comment);
  recalcProductRating(productId);

  const review = db.prepare(`SELECT id, author_name, rating, comment, created_at FROM reviews WHERE id = ?`).get(Number(info.lastInsertRowid));
  res.status(201).json({ review, message: 'Cảm ơn bạn đã gửi đánh giá!' });
});

module.exports = router;
