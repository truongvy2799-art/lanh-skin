(async function () {
  const { settings } = await LS.init();

  // Apply dynamic hero & promo banners from Admin settings
  if (settings.slogan) document.getElementById('heroSlogan').textContent = settings.slogan;
  if (settings.banner_title) document.getElementById('heroTitle').textContent = settings.banner_title;
  if (settings.banner_subtitle) document.getElementById('heroSubtitle').textContent = settings.banner_subtitle;
  if (settings.banner_cta) document.getElementById('heroCta').textContent = settings.banner_cta;
  if (settings.banner_link) document.getElementById('heroCta').href = settings.banner_link;
  if (settings.banner_image) document.getElementById('heroBannerImg').src = settings.banner_image;

  if (settings.promo_banner_title) document.getElementById('promoBannerTitle').textContent = settings.promo_banner_title;
  if (settings.promo_banner_subtitle) document.getElementById('promoBannerSubtitle').textContent = settings.promo_banner_subtitle;
  if (settings.promo_banner_cta) document.getElementById('promoBannerCta').textContent = settings.promo_banner_cta;
  if (settings.promo_banner_image) document.getElementById('promoBannerImg').src = settings.promo_banner_image;

  if (settings.brand_name) {
    document.title = `${settings.brand_name} – ${settings.brand_subtitle || 'Beauty & Skincare'}`;
  }

  // Load sections in parallel
  const [catsRes, featRes, bestRes, newRes, coupRes, brandRes, revRes, blogRes] = await Promise.all([
    LS.api('/api/categories'),
    LS.api('/api/products?featured=1&limit=4'),
    LS.api('/api/products?bestseller=1&limit=4&sort=bestseller'),
    LS.api('/api/products?is_new=1&limit=4'),
    LS.api('/api/coupons'),
    LS.api('/api/brands'),
    LS.api('/api/reviews/featured'),
    LS.api('/api/blog')
  ]);

  // Categories
  document.getElementById('homeCategories').innerHTML = (catsRes.categories || []).slice(0, 6).map(c => `
    <a href="/products.html?category=${encodeURIComponent(c.slug)}" class="cat-card">
      <div class="cat-card-img"><img src="${LS.escapeHtml(c.image || '/uploads/products/prod-cleanser.jpg')}" alt="${LS.escapeHtml(c.name)}" loading="lazy" /></div>
      <div class="cat-card-body">
        <h3>${LS.escapeHtml(c.name)}</h3>
        <span>${c.product_count || 0} sản phẩm</span>
      </div>
    </a>
  `).join('');

  // Product grids
  const featEl = document.getElementById('featuredProducts');
  featEl.innerHTML = (featRes.products || []).map(LS.productCardHtml).join('');
  LS.bindProductGridEvents(featEl);

  const bestEl = document.getElementById('bestsellerProducts');
  bestEl.innerHTML = (bestRes.products || []).map(LS.productCardHtml).join('');
  LS.bindProductGridEvents(bestEl);

  const newEl = document.getElementById('newProducts');
  newEl.innerHTML = (newRes.products || []).map(LS.productCardHtml).join('');
  LS.bindProductGridEvents(newEl);

  // Coupons
  const couponsEl = document.getElementById('homeCoupons');
  const activeCoupons = (coupRes.coupons || []).slice(0, 4);
  if (activeCoupons.length) {
    couponsEl.innerHTML = activeCoupons.map(c => `
      <div class="coupon-card">
        <div class="coupon-code-pill">
          <span>${LS.escapeHtml(c.code)}</span>
          <button class="coupon-copy" data-copy="${LS.escapeHtml(c.code)}">Sao chép</button>
        </div>
        <h4>${LS.escapeHtml(c.title)}</h4>
        <p>${LS.escapeHtml(c.description || '')}</p>
        <p style="font-size:11.5px;color:var(--color-primary)">Đơn từ ${LS.formatVND(c.min_order_amount)}</p>
      </div>
    `).join('');
    couponsEl.querySelectorAll('[data-copy]').forEach(btn => {
      btn.addEventListener('click', () => {
        navigator.clipboard?.writeText(btn.dataset.copy).catch(() => {});
        LS.toast(`Đã sao chép mã ${btn.dataset.copy}! Dùng tại trang Giỏ hàng.`);
      });
    });
  } else {
    couponsEl.style.display = 'none';
  }

  // Brands
  document.getElementById('homeBrands').innerHTML = (brandRes.brands || []).slice(0, 6).map(b => `
    <a href="/products.html?brand=${encodeURIComponent(b.slug)}" class="brand-card">
      <h3>${LS.escapeHtml(b.name)}</h3>
      <span>${LS.escapeHtml(b.origin || 'Chính hãng')}</span>
    </a>
  `).join('');

  // Reviews
  document.getElementById('homeReviews').innerHTML = (revRes.reviews || []).slice(0, 3).map(r => `
    <div class="review-card">
      <div class="stars">${LS.starsHtml(r.rating)}</div>
      <div class="review-text">“${LS.escapeHtml(r.comment)}”</div>
      <div class="review-author">
        <strong>${LS.escapeHtml(r.author_name)}</strong>
        <a href="/product.html?slug=${encodeURIComponent(r.product_slug)}" style="color:var(--color-primary);font-size:12px;">Xem sản phẩm →</a>
      </div>
    </div>
  `).join('');

  // Blog
  document.getElementById('homeBlog').innerHTML = (blogRes.posts || []).slice(0, 3).map(p => `
    <a href="/blog.html?slug=${encodeURIComponent(p.slug)}" class="blog-card">
      <img src="${LS.escapeHtml(p.cover_image || '/uploads/banners/hero-banner-1.jpg')}" alt="${LS.escapeHtml(p.title)}" loading="lazy" />
      <div class="blog-card-body">
        <span class="blog-meta">${LS.escapeHtml(p.category)} · ${LS.escapeHtml(p.read_time)}</span>
        <h3>${LS.escapeHtml(p.title)}</h3>
        <p>${LS.escapeHtml(p.excerpt || '')}</p>
        <span class="link-arrow" style="width:fit-content">Đọc bài viết →</span>
      </div>
    </a>
  `).join('');
})();
