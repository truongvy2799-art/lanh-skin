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
  const posts = blogRes.posts || [];
  document.getElementById('homeBlog').innerHTML = posts.slice(0, 3).map(p => `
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

  // Auto-sliding Featured Articles Carousel at top of Homepage (click lifts image & opens spotlight)
  const storyItems = [
    ...posts.map(p => ({
      title: p.title,
      category: p.category || 'Cẩm nang skincare',
      read_time: p.read_time || '4 phút đọc',
      cover_image: p.cover_image || '/uploads/banners/hero-banner-1.jpg',
      excerpt: p.excerpt || '',
      content: p.content || p.excerpt || '',
      url: `/blog.html?slug=${encodeURIComponent(p.slug)}`
    })),
    {
      title: settings.promo_banner_title || 'Tuần lễ Dưỡng Lành · Ưu đãi đến 30%',
      category: 'Khuyến mãi',
      read_time: 'Nổi bật',
      cover_image: settings.promo_banner_image || '/uploads/banners/hero-banner-2.jpg',
      excerpt: settings.promo_banner_subtitle || 'Khám phá combo dưỡng lành ưu đãi đặc biệt tuần này.',
      content: settings.promo_banner_subtitle || 'Kết hợp bộ đôi Serum Phục Hồi & Kem Dưỡng Ẩm để tối ưu chu trình skincare tối giản chuẩn spa tại nhà.',
      url: '/products.html?sort=discount'
    },
    {
      title: 'Xưởng Quà & Thiệp Tết · Câu đối & Bao lì xì',
      category: 'Quà & Thiệp',
      read_time: 'Mới ra mắt',
      cover_image: '/uploads/banners/hero-banner-1.jpg',
      excerpt: 'Thiết kế hộp quà theo mùa từ Miễn phí đến Luxury, viết thiệp câu đối đỏ gửi người thương.',
      content: 'Tự chọn hộp quà theo mùa/dịp lễ (Tết, 20/10, 20/11, Giáng Sinh, Sinh nhật VIP), kéo thả sticker & ảnh riêng, kèm câu đối đỏ và bao lì xì chúc Xuân!',
      url: '/gifts.html'
    }
  ];

  const stripSec = document.getElementById('storyStripSection');
  const track = document.getElementById('storyTrack');
  const dotsEl = document.getElementById('storyDots');
  const viewport = document.getElementById('storyViewport');
  const liftModal = document.getElementById('storyLiftModal');

  if (stripSec && track && storyItems.length) {
    stripSec.style.display = 'block';
    track.innerHTML = storyItems.map((it, idx) => `
      <button type="button" class="story-slide-card ${idx === 0 ? 'is-active' : ''}" data-sidx="${idx}">
        <div class="story-slide-thumb"><img src="${LS.escapeHtml(it.cover_image)}" alt="${LS.escapeHtml(it.title)}" /></div>
        <div style="flex:1;min-width:0">
          <div class="story-slide-meta">${LS.escapeHtml(it.category)} · ${LS.escapeHtml(it.read_time)}</div>
          <div class="story-slide-title">${LS.escapeHtml(it.title)}</div>
          <div class="story-slide-sub">Nhấp để nâng ảnh &amp; xem →</div>
        </div>
      </button>
    `).join('');

    let cur = 0;
    let paused = false;
    let timer = null;

    const getVisible = () => {
      if (document.documentElement.getAttribute('data-view-mode') === 'mobile' || window.innerWidth <= 640) return 1;
      if (window.innerWidth <= 960) return 2;
      return 3;
    };

    const renderDots = () => {
      dotsEl.innerHTML = storyItems.map((_, i) => `<button type="button" class="story-dot ${i === cur ? 'active' : ''}" data-sdot="${i}" aria-label="Bài ${i + 1}"></button>`).join('');
      dotsEl.querySelectorAll('[data-sdot]').forEach(d => d.addEventListener('click', () => {
        cur = Number(d.dataset.sdot);
        slideTo(cur);
      }));
    };

    const slideTo = (idx) => {
      const cards = track.querySelectorAll('.story-slide-card');
      if (!cards.length) return;
      cur = (idx + storyItems.length) % storyItems.length;
      const vis = getVisible();
      const maxStart = Math.max(0, storyItems.length - vis);
      const offsetIdx = cur > maxStart ? 0 : cur;
      const stepPx = cards[0].offsetWidth + 18;
      track.style.transform = `translateX(-${offsetIdx * stepPx}px)`;
      cards.forEach((c, i) => c.classList.toggle('is-active', i === cur));
      dotsEl.querySelectorAll('.story-dot').forEach((d, i) => d.classList.toggle('active', i === cur));
    };

    const startAuto = () => {
      stopAuto();
      timer = setInterval(() => {
        if (!paused) slideTo(cur + 1);
      }, 3600);
    };
    const stopAuto = () => { if (timer) { clearInterval(timer); timer = null; } };

    const openLiftModal = (item, cardEl) => {
      paused = true;
      track.querySelectorAll('.story-slide-card').forEach(c => c.classList.remove('is-lifted'));
      cardEl?.classList.add('is-lifted');
      setTimeout(() => {
        document.getElementById('storyLiftImg').src = item.cover_image;
        document.getElementById('storyLiftMeta').textContent = `${item.category} · ${item.read_time}`;
        document.getElementById('storyLiftTitle').textContent = item.title;
        document.getElementById('storyLiftContent').textContent = item.content || item.excerpt || '';
        document.getElementById('storyLiftLink').href = item.url;
        liftModal.classList.add('open');
      }, 170);
    };

    const closeLiftModal = () => {
      liftModal.classList.remove('open');
      track.querySelectorAll('.story-slide-card').forEach(c => c.classList.remove('is-lifted'));
      paused = false;
    };

    track.querySelectorAll('[data-sidx]').forEach(card => {
      card.addEventListener('click', () => {
        const i = Number(card.dataset.sidx);
        cur = i;
        slideTo(cur);
        openLiftModal(storyItems[i], card);
      });
    });

    document.getElementById('storyPrevBtn').addEventListener('click', () => slideTo(cur - 1));
    document.getElementById('storyNextBtn').addEventListener('click', () => slideTo(cur + 1));
    document.getElementById('storyLiftClose').addEventListener('click', closeLiftModal);
    document.getElementById('storyLiftClose2').addEventListener('click', closeLiftModal);
    liftModal.addEventListener('click', (e) => { if (e.target === liftModal) closeLiftModal(); });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && liftModal.classList.contains('open')) closeLiftModal(); });
    viewport.addEventListener('mouseenter', () => { paused = true; });
    viewport.addEventListener('mouseleave', () => { if (!liftModal.classList.contains('open')) paused = false; });
    window.addEventListener('resize', () => slideTo(cur));

    renderDots();
    slideTo(0);
    startAuto();
  }
})();
