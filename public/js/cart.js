(async function () {
  const { settings } = await LS.init();
  const COUPON_SESSION_KEY = 'lanhskin_active_coupon';
  const freeMin = Number(settings.free_shipping_min || 499000);
  const baseShip = Number(settings.shipping_fee || 30000);

  let activeCoupon = null;
  try {
    activeCoupon = JSON.parse(sessionStorage.getItem(COUPON_SESSION_KEY) || 'null');
  } catch { activeCoupon = null; }

  function renderCart() {
    const cart = LS.getCart();
    const root = document.getElementById('cartRoot');
    if (!cart.length) {
      root.innerHTML = `
        <div class="empty-state" style="margin:56px 0">
          <div style="font-size:44px">🌿</div>
          <h3>Giỏ hàng đang trống</h3>
          <p>Hãy khám phá các dòng mỹ phẩm thiên nhiên dịu lành tại LÀNH SKIN nhé.</p>
          <a href="/products.html" class="btn btn-primary">Khám phá sản phẩm</a>
        </div>
      `;
      return;
    }

    const box = document.getElementById('cartItemsBox');
    box.innerHTML = cart.map((it, idx) => `
      <div class="cart-row">
        <a href="/product.html?slug=${encodeURIComponent(it.slug || '')}">
          <img src="${LS.escapeHtml(it.cover_image)}" alt="${LS.escapeHtml(it.name)}" />
        </a>
        <div>
          <a href="/product.html?slug=${encodeURIComponent(it.slug || '')}" style="font-weight:600;font-size:15px">${LS.escapeHtml(it.name)}</a>
          <div style="font-size:12.5px;color:var(--color-muted);margin:3px 0">SKU: ${LS.escapeHtml(it.sku || 'N/A')}</div>
          <div style="display:flex;align-items:center;gap:8px">
            <span class="price-sale" style="font-size:15px">${LS.formatVND(it.sale_price)}</span>
            ${it.original_price > it.sale_price ? `<span class="price-orig">${LS.formatVND(it.original_price)}</span>` : ''}
          </div>
        </div>
        <div class="cart-row-actions" style="display:flex;flex-direction:column;align-items:flex-end;gap:10px">
          <div class="qty-stepper" style="height:36px">
            <button type="button" data-dec="${idx}" style="width:32px">−</button>
            <input type="text" readonly value="${it.quantity}" style="width:36px;font-size:13.5px" />
            <button type="button" data-inc="${idx}" style="width:32px">+</button>
          </div>
          <div style="display:flex;align-items:center;gap:12px">
            <strong style="color:var(--color-primary)">${LS.formatVND(it.sale_price * it.quantity)}</strong>
            <button type="button" data-rm="${idx}" style="border:none;background:none;color:var(--color-danger);font-size:12.5px;text-decoration:underline">Xóa</button>
          </div>
        </div>
      </div>
    `).join('');

    box.querySelectorAll('[data-dec]').forEach(b => b.addEventListener('click', () => {
      const i = Number(b.dataset.dec);
      if (cart[i].quantity > 1) cart[i].quantity--;
      else cart.splice(i, 1);
      LS.saveCart(cart);
      revalidateAndRender();
    }));
    box.querySelectorAll('[data-inc]').forEach(b => b.addEventListener('click', () => {
      const i = Number(b.dataset.inc);
      if (cart[i].quantity < (cart[i].stock || 99)) cart[i].quantity++;
      else LS.toast('Đã đạt số lượng tối đa trong kho.', 'error');
      LS.saveCart(cart);
      revalidateAndRender();
    }));
    box.querySelectorAll('[data-rm]').forEach(b => b.addEventListener('click', () => {
      cart.splice(Number(b.dataset.rm), 1);
      LS.saveCart(cart);
      revalidateAndRender();
    }));

    updateTotals();
  }

  function updateTotals() {
    const subtotal = LS.getCartSubtotal();
    let discount = 0;
    const msgEl = document.getElementById('couponMessage');
    if (activeCoupon) {
      document.getElementById('couponInput').value = activeCoupon.code;
      discount = Number(activeCoupon.discount_amount || 0);
      msgEl.innerHTML = `<span style="color:var(--color-primary)">✓ Đã áp dụng mã <strong>${LS.escapeHtml(activeCoupon.code)}</strong> (-${LS.formatVND(discount)})</span> <button id="clearCoupon" type="button" style="border:none;background:none;color:var(--color-danger);text-decoration:underline;font-size:12px">Gỡ</button>`;
      document.getElementById('clearCoupon')?.addEventListener('click', () => {
        activeCoupon = null;
        sessionStorage.removeItem(COUPON_SESSION_KEY);
        document.getElementById('couponInput').value = '';
        msgEl.textContent = '';
        updateTotals();
      });
    }
    const afterDisc = Math.max(0, subtotal - discount);
    const ship = afterDisc >= freeMin || subtotal === 0 ? 0 : baseShip;
    const total = afterDisc + ship;

    document.getElementById('subTotalText').textContent = LS.formatVND(subtotal);
    document.getElementById('discountText').textContent = discount > 0 ? `-${LS.formatVND(discount)}` : '0đ';
    document.getElementById('shipText').textContent = ship === 0 ? 'Miễn phí' : LS.formatVND(ship);
    document.getElementById('grandTotalText').textContent = LS.formatVND(total);

    const note = document.getElementById('freeShipNote');
    if (afterDisc >= freeMin) {
      note.textContent = '🎉 Chúc mừng! Đơn hàng của bạn đã được Miễn phí vận chuyển.';
    } else {
      note.textContent = `Mua thêm ${LS.formatVND(freeMin - afterDisc)} để được Miễn phí vận chuyển toàn quốc.`;
    }
  }

  async function revalidateAndRender() {
    const subtotal = LS.getCartSubtotal();
    if (activeCoupon && subtotal > 0) {
      try {
        const res = await LS.api('/api/coupons/validate', {
          method: 'POST',
          body: JSON.stringify({ code: activeCoupon.code, subtotal })
        });
        activeCoupon = { code: res.coupon.code, discount_amount: res.discount_amount };
        sessionStorage.setItem(COUPON_SESSION_KEY, JSON.stringify(activeCoupon));
      } catch {
        activeCoupon = null;
        sessionStorage.removeItem(COUPON_SESSION_KEY);
        document.getElementById('couponMessage').textContent = '';
      }
    }
    renderCart();
  }

  document.getElementById('applyCouponBtn')?.addEventListener('click', async () => {
    const code = document.getElementById('couponInput').value.trim().toUpperCase();
    const msgEl = document.getElementById('couponMessage');
    try {
      const res = await LS.api('/api/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code, subtotal: LS.getCartSubtotal() })
      });
      activeCoupon = { code: res.coupon.code, discount_amount: res.discount_amount };
      sessionStorage.setItem(COUPON_SESSION_KEY, JSON.stringify(activeCoupon));
      LS.toast(`Áp dụng mã ${res.coupon.code} thành công!`);
      updateTotals();
    } catch (err) {
      activeCoupon = null;
      sessionStorage.removeItem(COUPON_SESSION_KEY);
      msgEl.innerHTML = `<span style="color:var(--color-danger)">${LS.escapeHtml(err.message)}</span>`;
      updateTotals();
    }
  });

  renderCart();
})();
