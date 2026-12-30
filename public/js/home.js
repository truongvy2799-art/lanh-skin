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
  const frameMode = settings.hero_frame_mode || 'framed';
  const frameShape = settings.hero_frame_shape || 'rounded';
  const frameBorder = settings.hero_frame_border || 'thin';
  const imgEffect = settings.hero_img_effect || 'none';
  const frameColor = settings.hero_frame_color || '#385B40';
  const imgBlur = Math.min(Math.max(Number(settings.hero_img_blur ?? 0), 0), 12);
  const effect3d = settings.hero_3d_effect || 'none';
  const rippleOn = settings.hero_ripple_on === '1' || imgEffect === 'bleed_water';
  const heroFont = settings.hero_font_style || 'editorial';
  const heroTextFx = settings.hero_text_effect || 'none';
  const heroTitleColor = settings.hero_title_color || '';
  const secCta = settings.hero_secondary_cta || 'Xem danh mục';
  const secLink = settings.hero_secondary_link || '/categories.html';
  const overlayOp = Math.min(Math.max(Number(settings.hero_overlay_opacity ?? 0.72), 0.15), 0.95);
  const autoPlay = settings.hero_autoplay !== '0';
  const autoMs = Math.max(2000, Number(settings.hero_autoplay_ms || 4500));
  const secondaryImg = settings.banner_image_secondary || (heroSlides[1]?.image) || '/uploads/banners/hero-banner-2.jpg';

  function heroSvgDefs() {
    return `
      <svg width="0" height="0" style="position:absolute;pointer-events:none" aria-hidden="true">
        <defs>
          <clipPath id="hfClipInk" clipPathUnits="objectBoundingBox">
            <path d="M0.11,0.14 C0.22,0.02 0.48,0.07 0.65,0.03 C0.82,-0.01 0.96,0.16 0.94,0.34 C0.99,0.52 0.93,0.74 0.81,0.86 C0.72,0.96 0.56,0.92 0.43,0.97 C0.28,1.02 0.11,0.92 0.06,0.75 C-0.01,0.56 0.01,0.27 0.11,0.14 Z"/>
          </clipPath>
          <clipPath id="hfClipWatercolor" clipPathUnits="objectBoundingBox">
            <path d="M0.08,0.22 C0.14,0.05 0.36,0.02 0.54,0.05 C0.74,0.01 0.92,0.12 0.95,0.30 C1.01,0.48 0.95,0.70 0.86,0.85 C0.76,0.98 0.54,0.94 0.38,0.97 C0.20,0.99 0.05,0.86 0.04,0.68 C0.01,0.52 0.02,0.36 0.08,0.22 Z"/>
          </clipPath>
          <clipPath id="hfClipDrip" clipPathUnits="objectBoundingBox">
            <path d="M0.05,0.05 Q0.5,0 0.95,0.05 Q0.98,0.48 0.95,0.72 C0.92,0.76 0.88,0.72 0.86,0.82 C0.84,0.92 0.78,0.92 0.76,0.80 C0.74,0.70 0.68,0.72 0.66,0.88 C0.64,1.0 0.55,1.0 0.53,0.86 C0.51,0.74 0.44,0.72 0.41,0.82 C0.38,0.94 0.31,0.94 0.29,0.80 C0.27,0.70 0.20,0.72 0.18,0.84 C0.16,0.92 0.10,0.90 0.08,0.78 C0.04,0.64 0.02,0.34 0.05,0.05 Z"/>
          </clipPath>
        </defs>
      </svg>`;
  }

  function laceOverlaySvg(col = '#F7F1E8') {
    // Realistic scalloped eyelet garment lace trim with pierced holes & picot embroidery
    const sc = (cx, cy, r = 13) => `
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="rgba(255,253,249,0.96)" stroke="${LS.escapeHtml(col)}" stroke-width="1.2"/>
      <circle cx="${cx}" cy="${cy}" r="${Math.max(2.5, r * 0.34)}" fill="rgba(160,145,132,0.22)" stroke="${LS.escapeHtml(col)}" stroke-width="0.9"/>
      <circle cx="${cx}" cy="${cy - r * 0.62}" r="1.4" fill="${LS.escapeHtml(col)}"/>`;
    const topBot = Array.from({ length: 14 }).map((_, i) => {
      const x = 32 + i * 26;
      return sc(x, 16, 12.5) + sc(x, 304, 12.5);
    }).join('');
    const leftRight = Array.from({ length: 10 }).map((_, i) => {
      const y = 40 + i * 26;
      return sc(16, y, 12.5) + sc(384, y, 12.5);
    }).join('');
    return `
      <svg viewBox="0 0 400 320" class="hf-lace-garment" preserveAspectRatio="none" aria-hidden="true">
        <rect x="18" y="18" width="364" height="284" rx="18" fill="none" stroke="rgba(255,253,249,0.96)" stroke-width="11"/>
        <rect x="22" y="22" width="356" height="276" rx="14" fill="none" stroke="${LS.escapeHtml(col)}" stroke-width="1.3" stroke-dasharray="3 4"/>
        ${topBot}
        ${leftRight}
        ${sc(20, 20, 14)}${sc(380, 20, 14)}${sc(20, 300, 14)}${sc(380, 300, 14)}
      </svg>`;
  }

  function vineOverlaySvg(col = '#385B40') {
    return `
      <svg viewBox="0 0 400 340" class="hf-deco-overlay" preserveAspectRatio="none" aria-hidden="true">
        <path d="M18,220 C8,120 18,45 92,22 C135,10 185,18 225,10" fill="none" stroke="${LS.escapeHtml(col)}" stroke-width="3" stroke-linecap="round"/>
        <path d="M382,120 C392,220 382,295 308,318 C265,330 215,322 175,330" fill="none" stroke="${LS.escapeHtml(col)}" stroke-width="3" stroke-linecap="round"/>
        <g fill="#6D9B6E" opacity="0.92">
          <ellipse cx="28" cy="148" rx="14" ry="7" transform="rotate(-35 28 148)"/>
          <ellipse cx="22" cy="96" rx="15" ry="7" transform="rotate(28 22 96)"/>
          <ellipse cx="64" cy="36" rx="14" ry="7" transform="rotate(-18 64 36)"/>
          <ellipse cx="122" cy="18" rx="13" ry="6" transform="rotate(20 122 18)"/>
          <ellipse cx="372" cy="192" rx="14" ry="7" transform="rotate(-35 372 192)"/>
          <ellipse cx="378" cy="244" rx="15" ry="7" transform="rotate(28 378 244)"/>
          <ellipse cx="336" cy="304" rx="14" ry="7" transform="rotate(-18 336 304)"/>
          <ellipse cx="278" cy="322" rx="13" ry="6" transform="rotate(20 278 322)"/>
        </g>
        <g fill="#F6C8D4">
          <circle cx="44" cy="60" r="6"/><circle cx="356" cy="280" r="6"/>
        </g>
        <g fill="#E8BE54">
          <circle cx="44" cy="60" r="2.5"/><circle cx="356" cy="280" r="2.5"/>
          <circle cx="158" cy="16" r="3"/><circle cx="242" cy="324" r="3"/>
        </g>
      </svg>`;
  }

  function renderHeroArtImage(imgSrc, title, badgeText) {
    const modeCls = frameMode === 'frameless' ? 'hf-frameless' : 'hf-framed';
    const fxCls = `hf-fx-${imgEffect}`;
    const shapeCls = `hf-shape-${frameShape}`;
    const wrapCls = `hf-wrap-${frameShape}`;
    const borderCls = `hf-border-${frameBorder}`;
    const d3Cls = effect3d && effect3d !== 'none' ? `hf-3d-${effect3d}` : '';
    const deco = frameBorder === 'lace' ? laceOverlaySvg(frameColor) : (frameBorder === 'vine' ? vineOverlaySvg(frameColor) : '');
    const rippleHtml = rippleOn
      ? `<div class="hf-ripple-layer"><span class="hf-ripple-ring r1"></span><span class="hf-ripple-ring r2"></span><span class="hf-ripple-ring r3"></span></div>`
      : '';
    const styleVars = `--hf-color:${LS.escapeHtml(frameColor)};--hf-blur:${imgBlur}`;
    return `
      <div class="hf-3d-wrap">
        <div class="hf-stage ${modeCls} ${wrapCls} ${fxCls} ${d3Cls}" id="hero3dStage" style="${styleVars}">
          ${rippleHtml}
          <div class="hf-img-box ${shapeCls} ${borderCls}">
            <img src="${LS.escapeHtml(imgSrc)}" alt="${LS.escapeHtml(title || '')}" />
          </div>
          ${deco}
          ${badgeText ? `<span class="hero-frame-badge">✦ ${LS.escapeHtml(badgeText)}</span>` : ''}
        </div>
      </div>`;
  }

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

    const drawTextInner = (s, isDark = false) => {
      const fCls = `hero-font-${heroFont}`;
      const tfxCls = heroTextFx && heroTextFx !== 'none' ? `hero-tfx-${heroTextFx}` : '';
      const tStyle = heroTitleColor && heroTextFx !== 'gradient' && heroTextFx !== 'outline'
        ? `style="color:${LS.escapeHtml(heroTitleColor)};--hero-tcol:${LS.escapeHtml(heroTitleColor)}"`
        : (heroTitleColor ? `style="--hero-tcol:${LS.escapeHtml(heroTitleColor)}"` : '');
      return `
      <span class="eyebrow" id="heroSlogan">${LS.escapeHtml(s.slogan || settings.slogan || 'BEAUTY BEGINS WITH HEALTHY SKIN.')}</span>
      <h1 id="heroTitle" class="${fCls} ${tfxCls}" ${tStyle}>${LS.escapeHtml(s.title || settings.banner_title || 'Vẻ đẹp bắt đầu từ làn da khỏe lành')}</h1>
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
    };

    const paint = () => {
      const s = heroSlides[idx] || heroSlides[0];
      const slideImg = s.image || '/uploads/banners/hero-banner-1.jpg';
      const slideBadge = s.badge || settings.hero_badge_text || '';
      const bgFilter = imgBlur > 0 || imgEffect === 'blur_soft'
        ? `style="filter:blur(${imgEffect === 'blur_soft' ? Math.max(2, imgBlur) : imgBlur}px);transform:scale(1.04)"`
        : '';

      if (layout === 'slideshow') {
        root.innerHTML = `${heroSvgDefs()}
          <section class="hero hero-slider" id="heroHoverZone">
            ${heroSlides.map((sl, i) => `
              <div class="hero-slider-layer ${i === idx ? 'active' : ''}">
                <img src="${LS.escapeHtml(sl.image || '/uploads/banners/hero-banner-1.jpg')}" alt="${LS.escapeHtml(sl.title || '')}" ${bgFilter} />
              </div>`).join('')}
            <div class="hero-overlay" style="background:linear-gradient(90deg, rgba(245,247,241,${overlayOp}) 0%, rgba(245,247,241,${Math.max(0.12, overlayOp - 0.35)}) 58%, rgba(245,247,241,0.08) 100%)"></div>
            ${heroSlides.length > 1 ? `<button type="button" class="hero-slider-arrow prev" id="heroPrevAbs">‹</button><button type="button" class="hero-slider-arrow next" id="heroNextAbs">›</button>` : ''}
            <div class="container" style="position:relative;z-index:3">
              <div class="hero-content">${drawTextInner(s, false)}${badgesHtml}</div>
            </div>
          </section>`;
      } else if (layout === 'classic_overlay') {
        root.innerHTML = `${heroSvgDefs()}
          <section class="hero" id="heroHoverZone">
            <img id="heroBannerImg" class="hero-bg" src="${LS.escapeHtml(slideImg)}" alt="${LS.escapeHtml(s.title || '')}" ${bgFilter} />
            <div class="hero-overlay" style="background:linear-gradient(90deg, rgba(245,247,241,${overlayOp}) 0%, rgba(245,247,241,${Math.max(0.15, overlayOp - 0.3)}) 58%, rgba(245,247,241,0.08) 100%)"></div>
            <div class="container"><div class="hero-content">${drawTextInner(s, false)}${badgesHtml}</div></div>
          </section>`;
      } else if (layout === 'collage_editorial') {
        root.innerHTML = `${heroSvgDefs()}
          <section class="hero-framed" id="heroHoverZone">
            <div class="container hero-framed-grid">
              <div class="hero-framed-text">${drawTextInner(s, false)}${badgesHtml}</div>
              <div class="hero-collage-wrap">
                <img class="hero-collage-main" src="${LS.escapeHtml(slideImg)}" alt="${LS.escapeHtml(s.title || '')}" ${bgFilter} style="border:${frameMode === 'frameless' ? 'none' : `8px solid ${frameBorder === 'gold' ? '#D4A537' : '#fff'}`}" />
                <img class="hero-collage-sub" src="${LS.escapeHtml(secondaryImg)}" alt="LÀNH SKIN Skincare" ${bgFilter} style="border:${frameMode === 'frameless' ? 'none' : '7px solid #fff'}" />
                <div class="hero-collage-float">✦ ${LS.escapeHtml(slideBadge || 'Botanical Skincare')}</div>
              </div>
            </div>
          </section>`;
      } else if (layout === 'arch_luxury') {
        root.innerHTML = `${heroSvgDefs()}
          <section class="hero-framed" id="heroHoverZone">
            <div class="container hero-framed-grid">
              <div class="hero-framed-text">${drawTextInner(s, false)}${badgesHtml}</div>
              <div style="text-align:center">${renderHeroArtImage(slideImg, s.title, slideBadge)}</div>
            </div>
          </section>`;
      } else if (layout === 'dark_spotlight') {
        root.innerHTML = `${heroSvgDefs()}
          <section class="hero-framed hero-dark" id="heroHoverZone">
            <div class="container hero-framed-grid">
              <div class="hero-framed-text">${drawTextInner(s, true)}</div>
              <div style="text-align:center">${renderHeroArtImage(slideImg, s.title, slideBadge)}</div>
            </div>
          </section>`;
      } else {
        // split_framed (Default Glossier / Aesop style)
        root.innerHTML = `${heroSvgDefs()}
          <section class="hero-framed" id="heroHoverZone">
            <div class="container hero-framed-grid">
              <div class="hero-framed-text">${drawTextInner(s, false)}${badgesHtml}</div>
              <div style="text-align:center">${renderHeroArtImage(slideImg, s.title, slideBadge)}</div>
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

      // Real interactive mouse-follow 3D tilt effect
      if (effect3d === 'tilt_mouse') {
        const st = root.querySelector('#hero3dStage');
        const zone = root.querySelector('#heroHoverZone');
        if (st && zone) {
          zone.addEventListener('pointermove', (e) => {
            const r = st.getBoundingClientRect();
            const px = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
            const py = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
            const ry = Math.max(-14, Math.min(14, px * 11));
            const rx = Math.max(-12, Math.min(12, -py * 9));
            st.style.transform = `perspective(1000px) rotateY(${ry.toFixed(1)}deg) rotateX(${rx.toFixed(1)}deg) scale(1.02)`;
          });
          zone.addEventListener('pointerleave', () => {
            st.style.transform = 'perspective(1000px) rotateY(0deg) rotateX(0deg) scale(1)';
          });
        }
      }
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
