(async function () {
  const { settings, user } = await LS.init();
  const COUPON_SESSION_KEY = 'lanhskin_active_coupon';
  const freeMin = Number(settings.free_shipping_min || 499000);
  const baseShip = Number(settings.shipping_fee || 30000);

  const cart = LS.getCart();
  const root = document.getElementById('checkoutRoot');
  if (!cart.length) {
    root.innerHTML = `<div class="empty-state" style="margin:56px 0"><h3>Chưa có sản phẩm để thanh toán</h3><p>Vui lòng thêm sản phẩm vào giỏ hàng trước.</p><a href="/products.html" class="btn btn-primary">Quay lại cửa hàng</a></div>`;
    return;
  }

  // Prefill from logged-in user
  if (user) {
    document.getElementById('custName').value = user.name || '';
    document.getElementById('custPhone').value = user.phone || '';
    document.getElementById('custEmail').value = user.email || '';
    document.getElementById('custCity').value = user.city || '';
    document.getElementById('custAddress').value = user.address || '';
  }

  // Payment radio highlighting
  document.querySelectorAll('.payment-option').forEach(lbl => {
    lbl.addEventListener('click', () => {
      document.querySelectorAll('.payment-option').forEach(x => x.classList.remove('selected'));
      lbl.classList.add('selected');
      lbl.querySelector('input').checked = true;
    });
  });

  // Render items
  document.getElementById('checkoutItems').innerHTML = cart.map(it => `
    <div style="display:flex;gap:12px;align-items:center;padding:10px 0;border-bottom:1px solid var(--color-light-green)">
      <img src="${LS.escapeHtml(it.cover_image)}" style="width:56px;height:56px;object-fit:cover;border-radius:8px" />
      <div style="flex:1;min-width:0">
        <div style="font-size:13.5px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${LS.escapeHtml(it.name)}</div>
        <div style="font-size:12px;color:var(--color-muted)">SL: ${it.quantity} × ${LS.formatVND(it.sale_price)}</div>
      </div>
      <strong style="font-size:13.5px;color:var(--color-primary)">${LS.formatVND(it.sale_price * it.quantity)}</strong>
    </div>
  `).join('');

  let activeCoupon = null;
  try { activeCoupon = JSON.parse(sessionStorage.getItem(COUPON_SESSION_KEY) || 'null'); } catch { activeCoupon = null; }

  function renderTotals() {
    const subtotal = LS.getCartSubtotal();
    const discount = activeCoupon ? Number(activeCoupon.discount_amount || 0) : 0;
    const afterDisc = Math.max(0, subtotal - discount);
    const ship = afterDisc >= freeMin ? 0 : baseShip;
    const total = afterDisc + ship;
    if (activeCoupon) {
      document.getElementById('ckCouponInput').value = activeCoupon.code;
      document.getElementById('ckCouponMsg').innerHTML = `<span style="color:var(--color-primary)">✓ Đã áp dụng ${LS.escapeHtml(activeCoupon.code)} (-${LS.formatVND(discount)})</span>`;
    }
    document.getElementById('ckSubtotal').textContent = LS.formatVND(subtotal);
    document.getElementById('ckDiscount').textContent = discount > 0 ? `-${LS.formatVND(discount)}` : '0đ';
    document.getElementById('ckShip').textContent = ship === 0 ? 'Miễn phí' : LS.formatVND(ship);
    document.getElementById('ckTotal').textContent = LS.formatVND(total);
  }
  renderTotals();

  document.getElementById('ckApplyCoupon').addEventListener('click', async () => {
    const code = document.getElementById('ckCouponInput').value.trim().toUpperCase();
    try {
      const res = await LS.api('/api/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code, subtotal: LS.getCartSubtotal() })
      });
      activeCoupon = { code: res.coupon.code, discount_amount: res.discount_amount };
      sessionStorage.setItem(COUPON_SESSION_KEY, JSON.stringify(activeCoupon));
      LS.toast(`Đã áp dụng mã ${res.coupon.code}!`);
      renderTotals();
    } catch (err) {
      activeCoupon = null;
      sessionStorage.removeItem(COUPON_SESSION_KEY);
      document.getElementById('ckCouponMsg').innerHTML = `<span style="color:var(--color-danger)">${LS.escapeHtml(err.message)}</span>`;
      renderTotals();
    }
  });

  document.getElementById('checkoutForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('placeOrderBtn');
    btn.disabled = true;
    btn.textContent = 'Đang xử lý đơn hàng...';
    try {
      const payMethod = document.querySelector('input[name="payment_method"]:checked')?.value || 'cod';
      const payload = {
        customer_name: document.getElementById('custName').value.trim(),
        customer_phone: document.getElementById('custPhone').value.trim(),
        customer_email: document.getElementById('custEmail').value.trim(),
        shipping_city: document.getElementById('custCity').value.trim(),
        shipping_address: document.getElementById('custAddress').value.trim(),
        shipping_note: document.getElementById('custNote').value.trim(),
        payment_method: payMethod,
        coupon_code: activeCoupon ? activeCoupon.code : '',
        items: cart.map(it => ({ product_id: it.id, quantity: it.quantity }))
      };
      const res = await LS.api('/api/orders', { method: 'POST', body: JSON.stringify(payload) });
      const order = res.order;
      LS.clearCart();
      sessionStorage.removeItem(COUPON_SESSION_KEY);
      LS.toast('Đặt hàng thành công!');

      const extraPay = order.payment_method === 'bank_transfer'
        ? `<div style="margin:18px auto;max-width:420px;padding:16px;background:var(--color-light-green);border-radius:12px;font-size:13.5px;text-align:left">
             <strong>Thông tin chuyển khoản VietQR:</strong><br/>
             Ngân hàng: <strong>Vietcombank</strong> · STK: <strong>0071001234567</strong><br/>
             Chủ TK: <strong>CONG TY TNHH LANH SKIN</strong><br/>
             Số tiền: <strong>${LS.formatVND(order.total_amount)}</strong><br/>
             Nội dung: <strong>${LS.escapeHtml(order.order_code)}</strong>
           </div>`
        : '';

      root.innerHTML = `
        <div class="card" style="max-width:680px;margin:52px auto;text-align:center;padding:44px 32px">
          <div style="width:64px;height:64px;border-radius:50%;background:var(--color-light-green);color:var(--color-primary);display:grid;place-items:center;margin:0 auto 16px;font-size:30px">✓</div>
          <h2 style="font-family:var(--font-serif);font-size:36px;margin:0 0 8px">Cảm ơn bạn đã đặt hàng!</h2>
          <p style="color:var(--color-muted);margin:0 0 18px">Mã đơn hàng của bạn là <strong style="color:var(--color-primary);font-size:18px">${LS.escapeHtml(order.order_code)}</strong></p>
          <div style="text-align:left;background:var(--color-cream);padding:18px 20px;border-radius:12px;font-size:14px;margin-bottom:16px">
            <div><strong>Người nhận:</strong> ${LS.escapeHtml(order.customer_name)} · ${LS.escapeHtml(order.customer_phone)}</div>
            <div><strong>Địa chỉ:</strong> ${LS.escapeHtml(order.shipping_address)}${order.shipping_city ? ', ' + LS.escapeHtml(order.shipping_city) : ''}</div>
            <div><strong>Thanh toán:</strong> ${LS.paymentLabel(order.payment_method)}</div>
            <div><strong>Tổng tiền:</strong> <strong style="color:var(--color-primary)">${LS.formatVND(order.total_amount)}</strong></div>
            <div><strong>Trạng thái:</strong> <span class="status-badge st-${order.status}">${LS.statusLabel(order.status)}</span></div>
          </div>
          ${extraPay}
          <div style="display:flex;justify-content:center;flex-wrap:wrap;gap:12px;margin-top:20px">
            <a href="/orders.html?code=${encodeURIComponent(order.order_code)}&phone=${encodeURIComponent(order.customer_phone)}" class="btn btn-primary">Theo dõi đơn hàng</a>
            <a href="/products.html" class="btn btn-outline">Tiếp tục mua sắm</a>
          </div>
        </div>
      `;
    } catch (err) {
      LS.toast(err.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Xác nhận đặt hàng';
    }
  });
})();
