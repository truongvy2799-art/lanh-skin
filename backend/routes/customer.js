const express = require('express');
const db = require('../db');
const { requireCustomer, optionalCustomer } = require('../auth');

const router = express.Router();
const ah = db.asyncHandler;

function generateOrderCode() {
  const d = db.todayVn().replace(/-/g, '').slice(2);
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `LS${d}${rand}`;
}

// POST /api/orders
router.post('/orders', optionalCustomer, ah(async (req, res) => {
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
    const prod = await db.get(`SELECT * FROM products WHERE id = ? AND is_active = 1`, [pid]);
    if (!prod) {
      return res.status(400).json({ error: 'Một số sản phẩm trong giỏ không còn tồn tại hoặc đã tạm ẩn.' });
    }
    if (Number(prod.stock) < qty) {
      return res.status(400).json({ error: `Sản phẩm "${prod.name}" chỉ còn ${prod.stock} sản phẩm trong kho.` });
    }
    const unitPrice = Number(prod.sale_price || prod.original_price);
    const lineTotal = unitPrice * qty;
    subtotal += lineTotal;
    resolvedItems.push({ prod, qty, unitPrice, lineTotal });
  }

  let appliedCoupon = null;
  let discountAmount = 0;
  if (couponCode) {
    const coupon = await db.get(`SELECT * FROM coupons WHERE UPPER(code) = ? AND is_active = 1`, [couponCode]);
    const today = db.todayVn();
    if (coupon && (!coupon.expires_at || coupon.expires_at >= today)
      && (coupon.usage_limit === null || Number(coupon.used_count) < Number(coupon.usage_limit))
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

  const settings = await db.getSettingsMap();
  const baseFee = Number(settings.shipping_fee || 30000);
  const freeMin = Number(settings.free_shipping_min || 499000);
  const shippingFee = subtotal - discountAmount >= freeMin ? 0 : baseFee;
  const totalAmount = Math.max(0, subtotal - discountAmount + shippingFee);
  const orderCode = generateOrderCode();
  const ts = db.nowVn();

  const orderId = await db.transaction(async (tx) => {
    const oid = await tx.insert(`
      INSERT INTO orders (
        order_code, user_id, customer_name, customer_email, customer_phone,
        shipping_address, shipping_city, shipping_note, payment_method, payment_status,
        subtotal, discount_amount, coupon_code, shipping_fee, total_amount, status,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'unpaid', ?, ?, ?, ?, ?, 'pending', ?, ?)
    `, [
      orderCode, req.user ? req.user.id : null, customerName, customerEmail, customerPhone,
      shippingAddress, shippingCity, shippingNote, paymentMethod,
      subtotal, discountAmount, appliedCoupon ? appliedCoupon.code : '', shippingFee, totalAmount,
      ts, ts
    ]);

    for (const r of resolvedItems) {
      await tx.run(`
        INSERT INTO order_items (order_id, product_id, product_name, product_sku, product_image, unit_price, quantity, line_total)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `, [oid, r.prod.id, r.prod.name, r.prod.sku, r.prod.cover_image, r.unitPrice, r.qty, r.lineTotal]);
      await tx.run(`
        UPDATE products SET stock = ${db.greatestZero('stock - ?')}, sold_count = sold_count + ? WHERE id = ?
      `, [r.qty, r.qty, r.prod.id]);
    }

    if (appliedCoupon) {
      await tx.run(`UPDATE coupons SET used_count = used_count + 1 WHERE id = ?`, [appliedCoupon.id]);
    }
    return oid;
  });

  const order = await db.get(`SELECT * FROM orders WHERE id = ?`, [orderId]);
  const items = await db.all(`SELECT * FROM order_items WHERE order_id = ?`, [orderId]);
  res.status(201).json({
    order: { ...order, items },
    message: 'Đặt hàng thành công! Cảm ơn bạn đã tin chọn LÀNH SKIN.'
  });
}));

// GET /api/orders/mine
router.get('/orders/mine', requireCustomer, ah(async (req, res) => {
  const orders = await db.all(`
    SELECT * FROM orders
    WHERE user_id = ? OR (customer_email != '' AND LOWER(customer_email) = LOWER(?))
    ORDER BY id DESC
  `, [req.user.id, req.user.email]);

  const full = [];
  for (const o of orders) {
    const items = await db.all(`SELECT * FROM order_items WHERE order_id = ?`, [o.id]);
    full.push({ ...o, items });
  }
  res.json({ orders: full });
}));

// POST /api/orders/:id/cancel
router.post('/orders/:id/cancel', requireCustomer, ah(async (req, res) => {
  const id = Number(req.params.id);
  const order = await db.get(`SELECT * FROM orders WHERE id = ? AND user_id = ?`, [id, req.user.id]);
  if (!order) return res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });
  if (order.status !== 'pending') {
    return res.status(400).json({ error: 'Chỉ có thể hủy đơn khi đang ở trạng thái chờ xác nhận.' });
  }
  await db.transaction(async (tx) => {
    await tx.run(`UPDATE orders SET status = 'cancelled', updated_at = ? WHERE id = ?`, [db.nowVn(), id]);
    const items = await tx.all(`SELECT product_id, quantity FROM order_items WHERE order_id = ?`, [id]);
    for (const it of items) {
      if (it.product_id) {
        await tx.run(`UPDATE products SET stock = stock + ?, sold_count = ${db.greatestZero('sold_count - ?')} WHERE id = ?`, [it.quantity, it.quantity, it.product_id]);
      }
    }
  });
  res.json({ message: 'Đã hủy đơn hàng thành công.' });
}));

// GET /api/birthday-gifts/mine (customer views VIP birthday gifts received)
router.get('/birthday-gifts/mine', requireCustomer, ah(async (req, res) => {
  const rows = await db.all(`SELECT * FROM vip_birthday_gifts WHERE user_id = ? ORDER BY id DESC`, [req.user.id]);
  res.json({ gifts: rows });
}));

// GET /api/wishlist
router.get('/wishlist', requireCustomer, ah(async (req, res) => {
  const rows = await db.all(`
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM wishlists w
    JOIN products p ON p.id = w.product_id
    LEFT JOIN categories c ON c.id = p.category_id
    WHERE w.user_id = ? AND p.is_active = 1
    ORDER BY w.id DESC
  `, [req.user.id]);
  res.json({ products: rows.map(db.formatProduct) });
}));

// POST /api/wishlist/toggle
router.post('/wishlist/toggle', requireCustomer, ah(async (req, res) => {
  const productId = Number(req.body.product_id);
  const existing = await db.get(`SELECT id FROM wishlists WHERE user_id = ? AND product_id = ?`, [req.user.id, productId]);
  if (existing) {
    await db.run(`DELETE FROM wishlists WHERE id = ?`, [existing.id]);
    return res.json({ wished: false, message: 'Đã xóa khỏi danh sách yêu thích.' });
  }
  await db.run(`INSERT INTO wishlists (user_id, product_id, created_at) VALUES (?, ?, ?) ON CONFLICT (user_id, product_id) DO NOTHING`, [req.user.id, productId, db.nowVn()]);
  res.json({ wished: true, message: 'Đã thêm vào danh sách yêu thích!' });
}));

// POST /api/products/:id/reviews
router.post('/products/:id/reviews', optionalCustomer, ah(async (req, res) => {
  const productId = Number(req.params.id);
  const prod = await db.get(`SELECT id FROM products WHERE id = ? AND is_active = 1`, [productId]);
  if (!prod) return res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });

  const rating = Math.min(Math.max(parseInt(req.body.rating, 10) || 5, 1), 5);
  const comment = String(req.body.comment || '').trim();
  const authorName = String(req.body.author_name || (req.user ? req.user.name : '')).trim();
  if (!authorName || !comment) {
    return res.status(400).json({ error: 'Vui lòng nhập tên và cảm nhận của bạn.' });
  }

  const rid = await db.insert(`
    INSERT INTO reviews (product_id, user_id, author_name, rating, comment, is_approved, created_at)
    VALUES (?, ?, ?, ?, ?, 1, ?)
  `, [productId, req.user ? req.user.id : null, authorName, rating, comment, db.nowVn()]);
  await db.recalcProductRating(productId);

  const review = await db.get(`SELECT id, author_name, rating, comment, created_at FROM reviews WHERE id = ?`, [rid]);
  res.status(201).json({ review, message: 'Cảm ơn bạn đã gửi đánh giá!' });
}));

module.exports = router;
