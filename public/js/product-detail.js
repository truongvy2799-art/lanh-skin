(async function () {
  await LS.init();
  const params = new URLSearchParams(location.search);
  const key = params.get('slug') || params.get('id');
  const root = document.getElementById('productDetailRoot');

  if (!key) {
    root.innerHTML = `<div class="empty-state" style="margin:60px 0"><h3>Chưa chọn sản phẩm</h3><a href="/products.html" class="btn btn-primary btn-sm">Xem danh sách sản phẩm</a></div>`;
    return;
  }

  let data;
  try {
    data = await LS.api(`/api/products/${encodeURIComponent(key)}`);
  } catch (e) {
    root.innerHTML = `<div class="empty-state" style="margin:60px 0"><h3>${LS.escapeHtml(e.message)}</h3><a href="/products.html" class="btn btn-primary btn-sm">Quay lại cửa hàng</a></div>`;
    return;
  }

  const p = data.product;
  document.title = `${p.name} | LÀNH SKIN`;
  const wished = LS.getWishlistIds().has(Number(p.id));
  const mediaItems = (p.images || [p.cover_image]).map(url => ({ type: 'image', url }));
  if (p.video_url) mediaItems.push({ type: 'video', url: p.video_url });

  function render() {
    root.innerHTML = `
      <div class="breadcrumb" style="padding-top:26px;">
        <a href="/index.html">Trang chủ</a> /
        <a href="/products.html">Sản phẩm</a> /
        ${p.category_slug ? `<a href="/products.html?category=${encodeURIComponent(p.category_slug)}">${LS.escapeHtml(p.category_name)}</a> /` : ''}
        <span>${LS.escapeHtml(p.name)}</span>
      </div>
      <div class="detail-grid">
        <div>
          <div class="gallery-main" id="galleryMain">
            <img src="${LS.escapeHtml(mediaItems[0]?.url || p.cover_image)}" alt="${LS.escapeHtml(p.name)}" />
          </div>
          <div class="gallery-thumbs">
            ${mediaItems.map((m, i) => `
              <button type="button" class="gallery-thumb ${i === 0 ? 'active' : ''}" data-media-idx="${i}" title="${m.type === 'video' ? 'Video sản phẩm' : 'Ảnh ' + (i + 1)}">
                ${m.type === 'video'
                  ? `<div style="width:100%;height:100%;display:grid;place-items:center;background:var(--color-primary);color:#fff;font-size:11px;font-weight:600">▶ VIDEO</div>`
                  : `<img src="${LS.escapeHtml(m.url)}" alt="Ảnh sản phẩm ${i + 1}" />`}
              </button>
            `).join('')}
          </div>
        </div>
        <div class="detail-info">
          <span class="eyebrow">${LS.escapeHtml(p.brand_name || 'LÀNH SKIN')}</span>
          <h1>${LS.escapeHtml(p.name)}</h1>
          <div class="product-rating" style="font-size:13.5px">
            <span class="stars">${LS.starsHtml(p.rating_avg)}</span>
            <strong>${p.rating_avg}</strong>
            <span>(${p.review_count} đánh giá) · Đã bán ${p.sold_count} · SKU: <code>${LS.escapeHtml(p.sku)}</code></span>
          </div>
          <div class="detail-price-box">
            <span class="price-sale">${LS.formatVND(p.sale_price)}</span>
            ${p.original_price > p.sale_price ? `<span class="price-orig" style="font-size:16px">${LS.formatVND(p.original_price)}</span><span class="p-badge p-badge-sale">Tiết kiệm ${p.discount_percent}%</span>` : ''}
          </div>
          <p style="color:var(--color-muted);margin:0 0 18px">${LS.escapeHtml(p.short_description || '')}</p>
          <div class="detail-meta-pills">
            ${p.volume ? `<span class="meta-pill">Dung tích: ${LS.escapeHtml(p.volume)}</span>` : ''}
            ${p.origin ? `<span class="meta-pill">Xuất xứ: ${LS.escapeHtml(p.origin)}</span>` : ''}
            ${p.skin_type ? `<span class="meta-pill">Loại da: ${LS.escapeHtml(p.skin_type)}</span>` : ''}
            <span class="meta-pill">${p.stock > 0 ? `Còn ${p.stock} sản phẩm` : 'Tạm hết hàng'}</span>
          </div>
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin:26px 0;">
            <div class="qty-stepper">
              <button type="button" id="qtyMinus">−</button>
              <input type="number" id="qtyInput" value="1" min="1" max="${Math.max(1, p.stock)}" />
              <button type="button" id="qtyPlus">+</button>
            </div>
            <button type="button" class="btn btn-primary" id="addToCartBtn" style="flex:1;min-width:180px" ${p.stock <= 0 ? 'disabled' : ''}>
              ${p.stock <= 0 ? 'Tạm hết hàng' : 'Thêm vào giỏ hàng'}
            </button>
            <button type="button" class="btn btn-outline" id="buyNowBtn" ${p.stock <= 0 ? 'disabled' : ''}>Mua ngay</button>
            <button type="button" class="icon-btn ${wished ? 'active' : ''}" id="wishDetailBtn" style="border:1px solid var(--color-border);width:46px;height:46px" title="Yêu thích">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="${wished ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8"><path d="M12 20s-7-4.5-9-9.5C1.5 6.8 4.4 4 7.7 4c1.9 0 3.3 1 4.3 2.4C13 5 14.4 4 16.3 4 19.6 4 22.5 6.8 21 10.5 19 15.5 12 20 12 20Z"/></svg>
            </button>
          </div>
          <div class="card" style="padding:16px 20px;background:var(--color-cream);border-style:dashed;font-size:13px;display:grid;gap:6px">
            <div>✓ Miễn phí giao hàng toàn quốc cho đơn từ 499.000đ</div>
            <div>✓ Cam kết 100% chính hãng, đầy đủ tem nhãn</div>
            <div>✓ Hỗ trợ đổi trả trong 14 ngày nếu kích ứng/lỗi NSX</div>
          </div>
        </div>
      </div>

      <!-- Tabs: Mô tả, Thành phần, Cách dùng, Đánh giá -->
      <section style="padding:10px 0 64px">
        <div class="tabs-bar">
          <button class="tab-btn active" data-tab="desc">Mô tả chi tiết</button>
          <button class="tab-btn" data-tab="ingredients">Bảng thành phần</button>
          <button class="tab-btn" data-tab="usage">Hướng dẫn sử dụng</button>
          <button class="tab-btn" data-tab="reviews">Đánh giá (${data.reviews.length})</button>
        </div>
        <div class="card">
          <div id="tab-desc" class="tab-pane" style="white-space:pre-line">${LS.escapeHtml(p.description || p.short_description || 'Đang cập nhật mô tả.')}</div>
          <div id="tab-ingredients" class="tab-pane" style="display:none;white-space:pre-line">${LS.escapeHtml(p.ingredients || 'Thành phần chiết xuất tự nhiên, lành tính cho da nhạy cảm.')}</div>
          <div id="tab-usage" class="tab-pane" style="display:none;white-space:pre-line">${LS.escapeHtml(p.usage_guide || 'Sử dụng sáng và tối theo chu trình dưỡng da cơ bản.')}</div>
          <div id="tab-reviews" class="tab-pane" style="display:none">
            <div id="reviewList" style="display:grid;gap:14px;margin-bottom:28px">
              ${data.reviews.length ? data.reviews.map(r => `
                <div style="padding:14px 18px;border:1px solid var(--color-light-green);border-radius:12px;background:var(--color-cream)">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
                    <strong>${LS.escapeHtml(r.author_name)}</strong>
                    <span class="stars">${LS.starsHtml(r.rating)}</span>
                  </div>
                  <p style="margin:0;font-size:14px">${LS.escapeHtml(r.comment)}</p>
                  <span style="font-size:11.5px;color:var(--color-muted)">${LS.escapeHtml(r.created_at || '')}</span>
                </div>
              `).join('') : '<p style="color:var(--color-muted)">Chưa có đánh giá nào. Hãy là người đầu tiên chia sẻ cảm nhận!</p>'}
            </div>
            <form id="reviewForm" style="border-top:1px solid var(--color-border);padding-top:22px">
              <h4 style="margin:0 0 14px">Viết đánh giá của bạn</h4>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label">Tên của bạn</label>
                  <input id="revAuthor" class="form-control" required value="${LS.escapeHtml(LS.getUser()?.name || '')}" />
                </div>
                <div class="form-group">
                  <label class="form-label">Số sao</label>
                  <select id="revRating" class="form-control">
                    <option value="5">5 sao – Tuyệt vời</option>
                    <option value="4">4 sao – Rất hài lòng</option>
                    <option value="3">3 sao – Khá ổn</option>
                    <option value="2">2 sao – Chưa hợp da</option>
                    <option value="1">1 sao – Không hài lòng</option>
                  </select>
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">Cảm nhận</label>
                <textarea id="revComment" class="form-control" placeholder="Chia sẻ trải nghiệm sử dụng sản phẩm..." required></textarea>
              </div>
              <button type="submit" class="btn btn-primary btn-sm">Gửi đánh giá</button>
            </form>
          </div>
        </div>
      </section>
    `;

    // Bind Gallery
    root.querySelectorAll('[data-media-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        root.querySelectorAll('.gallery-thumb').forEach(t => t.classList.remove('active'));
        btn.classList.add('active');
        const m = mediaItems[Number(btn.dataset.mediaIdx)];
        const main = document.getElementById('galleryMain');
        if (m.type === 'video') {
          main.innerHTML = `<video src="${LS.escapeHtml(m.url)}" controls autoplay muted playsinline style="width:100%;height:100%;object-fit:contain;background:#000"></video>`;
        } else {
          main.innerHTML = `<img src="${LS.escapeHtml(m.url)}" alt="${LS.escapeHtml(p.name)}" />`;
        }
      });
    });

    // Qty stepper
    const qtyInput = document.getElementById('qtyInput');
    document.getElementById('qtyMinus').addEventListener('click', () => {
      qtyInput.value = Math.max(1, Number(qtyInput.value || 1) - 1);
    });
    document.getElementById('qtyPlus').addEventListener('click', () => {
      qtyInput.value = Math.min(Math.max(1, p.stock), Number(qtyInput.value || 1) + 1);
    });

    // Cart / Buy Now / Wishlist
    document.getElementById('addToCartBtn').addEventListener('click', () => {
      LS.addToCart(p, Number(qtyInput.value || 1));
    });
    document.getElementById('buyNowBtn').addEventListener('click', () => {
      if (LS.addToCart(p, Number(qtyInput.value || 1))) {
        location.href = '/checkout.html';
      }
    });
    document.getElementById('wishDetailBtn').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      const w = await LS.toggleWishlist(p.id, btn);
      const svg = btn.querySelector('svg');
      if (svg) svg.setAttribute('fill', w ? 'currentColor' : 'none');
    });

    // Tabs
    root.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        root.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        root.querySelectorAll('.tab-pane').forEach(tp => tp.style.display = 'none');
        btn.classList.add('active');
        document.getElementById(`tab-${btn.dataset.tab}`).style.display = 'block';
      });
    });

    // Submit review
    document.getElementById('reviewForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await LS.api(`/api/products/${p.id}/reviews`, {
          method: 'POST',
          body: JSON.stringify({
            author_name: document.getElementById('revAuthor').value.trim(),
            rating: Number(document.getElementById('revRating').value),
            comment: document.getElementById('revComment').value.trim()
          })
        });
        LS.toast(res.message);
        data.reviews.unshift(res.review);
        render();
        root.querySelector('[data-tab="reviews"]').click();
      } catch (err) {
        LS.toast(err.message, 'error');
      }
    });
  }

  render();

  if (data.related && data.related.length) {
    document.getElementById('relatedSection').style.display = 'block';
    const relGrid = document.getElementById('relatedProducts');
    relGrid.innerHTML = data.related.map(LS.productCardHtml).join('');
    LS.bindProductGridEvents(relGrid);
  }
})();
