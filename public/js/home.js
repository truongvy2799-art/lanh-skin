(async function () {
  const { settings } = await LS.init();

  function safeJson(raw, fallback) {
    if (!raw) return fallback;
    if (typeof raw === 'object') return raw;
    try { return JSON.parse(raw); } catch { return fallback; }
  }

  // ==================== HOMEPAGE SECTION VISIBILITY ====================
  const sectionFlags = safeJson(settings.home_sections_json, {});
  document.querySelectorAll('[data-home-sec]').forEach(el => {
    const key = el.dataset.homeSec;
    if (sectionFlags[key] === false) el.style.display = 'none';
  });

  // ==================== DYNAMIC HERO BANNER (6 INTERNATIONAL LAYOUTS) ====================
  const defaultSlides = [
    {
      slogan: settings.slogan || 'BEAUTY BEGINS WITH HEALTHY SKIN.',
      title: settings.banner_title || 'Vẻ đẹp bắt đầu từ làn da khỏe lành',
      subtitle: settings.banner_subtitle || 'Tuyển chọn mỹ phẩm thiên nhiên & dược mỹ phẩm dịu lành, minh bạch thành phần, nuôi dưỡng hàng rào bảo vệ da mỗi ngày.',
      cta: settings.banner_cta || 'Khám phá bộ sưu tập',
      link: settings.banner_link || '/products.html',
      image: settings.banner_image || '/uploads/banners/hero-banner-1.jpg',
      badge: settings.hero_badge_text || '100% Chính hãng'
    }
  ];
  const parsedSlides = safeJson(settings.hero_slides_json, []);
  const heroSlides = (Array.isArray(parsedSlides) && parsedSlides.length ? parsedSlides : defaultSlides).filter(s => s && (s.image || s.title));
  const layout = settings.hero_layout || 'split_framed';
  const secCta = settings.hero_secondary_cta || 'Xem danh mục';
  const secLink = settings.hero_secondary_link || '/categories.html';
  const overlayOp = Math.min(Math.max(Number(settings.hero_overlay_opacity ?? 0.72), 0.15), 0.95);
  const autoPlay = settings.hero_autoplay !== '0';
  const autoMs = Math.max(2000, Number(settings.hero_autoplay_ms || 4500));
  const secondaryImg = settings.banner_image_secondary || (heroSlides[1]?.image) || '/uploads/banners/hero-banner-2.jpg';

  function renderHero() {
    const root = document.getElementById('heroRoot');
    if (!root || !heroSlides.length) return;
    let idx = 0;
    let timer = null;
    let paused = false;

    const badgesHtml = `
      <div class="hero-badges">
        <div><strong>100% Chính hãng</strong>Kiểm định nguồn gốc rõ ràng</div>
        <div><strong>0% Cồn khô &amp; Paraben</strong>Dịu nhẹ cho da nhạy cảm</div>
        <div><strong>Giao nhanh 2H</strong>Nội thành TP.HCM &amp; Hà Nội</div>
      </div>`;

    const drawTextInner = (s, isDark = false) => `
      <span class="eyebrow" id="heroSlogan">${LS.escapeHtml(s.slogan || settings.slogan || 'BEAUTY BEGINS WITH HEALTHY SKIN.')}</span>
      <h1 id="heroTitle">${LS.escapeHtml(s.title || settings.banner_title || 'Vẻ đẹp bắt đầu từ làn da khỏe lành')}</h1>
      <p id="heroSubtitle">${LS.escapeHtml(s.subtitle || settings.banner_subtitle || '')}</p>
      <div class="hero-cta-row">
        <a id="heroCta" href="${LS.escapeHtml(s.link || '/products.html')}" class="btn ${isDark ? 'btn-white' : 'btn-primary'}">${LS.escapeHtml(s.cta || 'Khám phá ngay')}</a>
        ${secCta ? `<a href="${LS.escapeHtml(secLink)}" class="btn btn-outline">${LS.escapeHtml(secCta)}</a>` : ''}
      </div>
      ${heroSlides.length > 1 ? `
        <div class="hero-slide-controls">
          <button type="button" class="hero-nav-btn" id="heroPrevBtn" aria-label="Slide trước">‹</button>
          <div class="hero-dot-row">
            ${heroSlides.map((_, i) => `<button type="button" class="hero-dot ${i === idx ? 'active' : ''}" data-hdot="${i}"></button>`).join('')}
          </div>
          <button type="button" class="hero-nav-btn" id="heroNextBtn" aria-label="Slide sau">›</button>
        </div>` : ''}`;

    const paint = () => {
      const s = heroSlides[idx] || heroSlides[0];
      if (layout === 'slideshow') {
        root.innerHTML = `
          <section class="hero hero-slider" id="heroHoverZone">
            ${heroSlides.map((sl, i) => `
              <div class="hero-slider-layer ${i === idx ? 'active' : ''}">
                <img src="${LS.escapeHtml(sl.image || '/uploads/banners/hero-banner-1.jpg')}" alt="${LS.escapeHtml(sl.title || '')}" />
              </div>`).join('')}
            <div class="hero-overlay" style="background:linear-gradient(90deg, rgba(245,247,241,${overlayOp}) 0%, rgba(245,247,241,${Math.max(0.12, overlayOp - 0.35)}) 58%, rgba(245,247,241,0.08) 100%)"></div>
            ${heroSlides.length > 1 ? `<button type="button" class="hero-slider-arrow prev" id="heroPrevAbs">‹</button><button type="button" class="hero-slider-arrow next" id="heroNextAbs">›</button>` : ''}
            <div class="container" style="position:relative;z-index:3">
              <div class="hero-content">${drawTextInner(s, false)}${badgesHtml}</div>
            </div>
          </section>`;
      } else if (layout === 'classic_overlay') {
        root.innerHTML = `
          <section class="hero" id="heroHoverZone">
            <img id="heroBannerImg" class="hero-bg" src="${LS.escapeHtml(s.image || '/uploads/banners/hero-banner-1.jpg')}" alt="${LS.escapeHtml(s.title || '')}" />
            <div class="hero-overlay" style="background:linear-gradient(90deg, rgba(245,247,241,${overlayOp}) 0%, rgba(245,247,241,${Math.max(0.15, overlayOp - 0.3)}) 58%, rgba(245,247,241,0.08) 100%)"></div>
            <div class="container"><div class="hero-content">${drawTextInner(s, false)}${badgesHtml}</div></div>
          </section>`;
      } else if (layout === 'collage_editorial') {
        root.innerHTML = `
          <section class="hero-framed" id="heroHoverZone">
            <div class="container hero-framed-grid">
              <div class="hero-framed-text">${drawTextInner(s, false)}${badgesHtml}</div>
              <div class="hero-collage-wrap">
                <img class="hero-collage-main" src="${LS.escapeHtml(s.image || '/uploads/banners/hero-banner-1.jpg')}" alt="${LS.escapeHtml(s.title || '')}" />
                <img class="hero-collage-sub" src="${LS.escapeHtml(secondaryImg)}" alt="LÀNH SKIN Skincare" />
                <div class="hero-collage-float">✦ ${LS.escapeHtml(s.badge || settings.hero_badge_text || 'Botanical Skincare')}</div>
              </div>
            </div>
          </section>`;
      } else if (layout === 'arch_luxury') {
        root.innerHTML = `
          <section class="hero-framed" id="heroHoverZone">
            <div class="container hero-framed-grid">
              <div class="hero-framed-text">${drawTextInner(s, false)}${badgesHtml}</div>
              <div>
                <div class="hero-arch-frame">
                  <img src="${LS.escapeHtml(s.image || '/uploads/banners/hero-banner-1.jpg')}" alt="${LS.escapeHtml(s.title || '')}" />
                  ${s.badge || settings.hero_badge_text ? `<span class="hero-frame-badge" style="left:50%;transform:translateX(-50%);bottom:24px">${LS.escapeHtml(s.badge || settings.hero_badge_text)}</span>` : ''}
                </div>
              </div>
            </div>
          </section>`;
      } else if (layout === 'dark_spotlight') {
        root.innerHTML = `
          <section class="hero-framed hero-dark" id="heroHoverZone">
            <div class="container hero-framed-grid">
              <div class="hero-framed-text">${drawTextInner(s, true)}</div>
              <div class="hero-frame-card">
                <img src="${LS.escapeHtml(s.image || '/uploads/banners/hero-banner-1.jpg')}" alt="${LS.escapeHtml(s.title || '')}" />
                ${s.badge || settings.hero_badge_text ? `<span class="hero-frame-badge">${LS.escapeHtml(s.badge || settings.hero_badge_text)}</span>` : ''}
              </div>
            </div>
          </section>`;
      } else {
        // split_framed (Default Glossier / Aesop style)
        root.innerHTML = `
          <section class="hero-framed" id="heroHoverZone">
            <div class="container hero-framed-grid">
              <div class="hero-framed-text">${drawTextInner(s, false)}${badgesHtml}</div>
              <div class="hero-frame-card">
                <img src="${LS.escapeHtml(s.image || '/uploads/banners/hero-banner-1.jpg')}" alt="${LS.escapeHtml(s.title || '')}" />
                ${s.badge || settings.hero_badge_text ? `<span class="hero-frame-badge">✦ ${LS.escapeHtml(s.badge || settings.hero_badge_text)}</span>` : ''}
              </div>
            </div>
          </section>`;
      }

      const go = (nextIdx) => { idx = (nextIdx + heroSlides.length) % heroSlides.length; paint(); };
      root.querySelector('#heroPrevBtn')?.addEventListener('click', () => go(idx - 1));
      root.querySelector('#heroNextBtn')?.addEventListener('click', () => go(idx + 1));
      root.querySelector('#heroPrevAbs')?.addEventListener('click', () => go(idx - 1));
      root.querySelector('#heroNextAbs')?.addEventListener('click', () => go(idx + 1));
      root.querySelectorAll('[data-hdot]').forEach(d => d.addEventListener('click', () => go(Number(d.dataset.hdot))));
      root.querySelector('#heroHoverZone')?.addEventListener('mouseenter', () => { paused = true; });
      root.querySelector('#heroHoverZone')?.addEventListener('mouseleave', () => { paused = false; });
    };

    paint();
    if (autoPlay && heroSlides.length > 1) {
      timer = setInterval(() => {
        if (!paused) { idx = (idx + 1) % heroSlides.length; paint(); }
      }, autoMs);
    }
  }
  renderHero();

  // Promo banner settings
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

  // Blog section (bottom)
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

  // ==================== STORY STRIP (BELOW HERO, ABOVE CATEGORIES) ====================
  const stripSec = document.getElementById('storyStripSection');
  const stripEnabled = settings.story_strip_enabled !== '0' && sectionFlags.story_strip !== false;
  const customStory = safeJson(settings.story_custom_items_json, []);
  const storyItems = [
    ...(Array.isArray(customStory) ? customStory.filter(x => x && x.title) : []).map(it => ({
      title: it.title,
      category: it.category || 'Nổi bật',
      read_time: it.read_time || 'Xem ngay',
      cover_image: it.cover_image || '/uploads/banners/hero-banner-1.jpg',
      excerpt: it.excerpt || '',
      content: it.content || it.excerpt || '',
      url: it.url || '/blog.html'
    })),
    ...(settings.story_include_blog !== '0' ? posts.map(p => ({
      title: p.title,
      category: p.category || 'Cẩm nang skincare',
      read_time: p.read_time || '4 phút đọc',
      cover_image: p.cover_image || '/uploads/banners/hero-banner-1.jpg',
      excerpt: p.excerpt || '',
      content: p.content || p.excerpt || '',
      url: `/blog.html?slug=${encodeURIComponent(p.slug)}`
    })) : []),
    ...(settings.story_include_promo !== '0' ? [{
      title: settings.promo_banner_title || 'Tuần lễ Dưỡng Lành · Ưu đãi đến 30%',
      category: 'Khuyến mãi',
      read_time: 'Hot',
      cover_image: settings.promo_banner_image || '/uploads/banners/hero-banner-2.jpg',
      excerpt: settings.promo_banner_subtitle || 'Khám phá combo dưỡng lành ưu đãi đặc biệt tuần này.',
      content: settings.promo_banner_subtitle || 'Kết hợp bộ đôi Serum Phục Hồi & Kem Dưỡng Ẩm để tối ưu chu trình skincare tối giản chuẩn spa tại nhà.',
      url: '/products.html?sort=discount'
    }] : []),
    ...(settings.story_include_gifts !== '0' ? [{
      title: 'Xưởng Quà & Thiệp Tết · Câu đối & Bao lì xì',
      category: 'Quà & Thiệp',
      read_time: 'Mới ra mắt',
      cover_image: '/uploads/banners/hero-banner-1.jpg',
      excerpt: 'Thiết kế hộp quà theo mùa từ Miễn phí đến Luxury, viết thiệp câu đối đỏ gửi người thương.',
      content: 'Tự chọn hộp quà theo mùa/dịp lễ (Tết, 20/10, 20/11, Giáng Sinh, Sinh nhật VIP), kéo thả sticker & ảnh riêng, kèm câu đối đỏ và bao lì xì chúc Xuân!',
      url: '/gifts.html'
    }] : [])
  ];

  const track = document.getElementById('storyTrack');
  const dotsEl = document.getElementById('storyDots');
  const viewport = document.getElementById('storyViewport');
  const liftModal = document.getElementById('storyLiftModal');

  if (stripSec && track && stripEnabled && storyItems.length) {
    stripSec.style.display = 'block';
    const headingEl = document.getElementById('storyStripHeading');
    if (headingEl) headingEl.textContent = settings.story_strip_title || 'Bài viết & Cẩm nang nổi bật';
    const cntEl = document.getElementById('storyStripCountBadge');
    if (cntEl) cntEl.textContent = `${storyItems.length} bài`;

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
    const speedMs = Math.max(1800, Number(settings.story_strip_speed || 3500));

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
      if (timer) clearInterval(timer);
      timer = setInterval(() => { if (!paused) slideTo(cur + 1); }, speedMs);
    };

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
