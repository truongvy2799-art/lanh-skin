// Shared runtime for LÀNH SKIN Customer Storefront
window.LS = (function () {
  const CART_KEY = 'lanhskin_cart_v1';
  const WISH_KEY = 'lanhskin_wish_v1';
  const TOKEN_KEY = 'lanhskin_user_token';
  const VIEW_MODE_KEY = 'lanhskin_view_mode';

  function getViewMode() {
    const saved = localStorage.getItem(VIEW_MODE_KEY);
    if (saved === 'mobile' || saved === 'desktop') return saved;
    return 'auto';
  }
  function applyViewMode(mode = getViewMode()) {
    if (mode === 'mobile' || mode === 'desktop') {
      document.documentElement.setAttribute('data-view-mode', mode);
    } else {
      document.documentElement.removeAttribute('data-view-mode');
    }
    const effective = mode === 'auto' ? (window.innerWidth <= 720 ? 'mobile' : 'desktop') : mode;
    document.querySelectorAll('.ls-mode-btn[data-mode]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === effective);
    });
    // Notify any responsive charts/canvas
    window.dispatchEvent(new Event('resize'));
  }
  function setViewMode(mode) {
    localStorage.setItem(VIEW_MODE_KEY, mode);
    applyViewMode(mode);
    // If desktop mode toggled on a small phone screen, update viewport meta
    const vp = document.querySelector('meta[name="viewport"]');
    if (vp) {
      vp.setAttribute('content', mode === 'desktop'
        ? 'width=1200, initial-scale=0.33, user-scalable=yes'
        : 'width=device-width, initial-scale=1.0');
    }
    toast(mode === 'mobile' ? '📱 Đã chuyển sang giao diện Điện thoại' : '💻 Đã chuyển sang giao diện Máy tính');
  }
  function renderModeControls() {
    // 1. Floating Desktop / Mobile toggle pill
    document.getElementById('ls-mode-switcher')?.remove();
    const sw = document.createElement('div');
    sw.id = 'ls-mode-switcher';
    sw.className = 'ls-mode-switcher';
    sw.innerHTML = `
      <button type="button" class="ls-mode-btn" data-mode="desktop" title="Chế độ giao diện Máy tính">💻 Máy tính</button>
      <button type="button" class="ls-mode-btn" data-mode="mobile" title="Chế độ giao diện Điện thoại">📱 Điện thoại</button>
    `;
    sw.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => setViewMode(b.dataset.mode)));
    document.body.appendChild(sw);

    // 2. Mobile bottom navigation bar
    document.getElementById('ls-mobile-bottom-nav')?.remove();
    const path = location.pathname;
    const act = (p) => (p === '/' ? (path === '/' || path.endsWith('/index.html')) : path.includes(p)) ? 'active' : '';
    const bn = document.createElement('nav');
    bn.id = 'ls-mobile-bottom-nav';
    bn.className = 'ls-mobile-bottom-nav';
    bn.innerHTML = `
      <a href="/index.html" class="ls-mbn-item ${act('/')}"><span>🏠</span><span>Trang chủ</span></a>
      <a href="/products.html" class="ls-mbn-item ${act('products.html')}"><span>🧴</span><span>Sản phẩm</span></a>
      <a href="/skin-guide.html" class="ls-mbn-item ${act('skin-guide.html')}"><span>🌿</span><span>Tư vấn da</span></a>
      <a href="/gifts.html" class="ls-mbn-item ${act('gifts.html')}"><span>🎁</span><span>Quà</span></a>
      <a href="/cart.html" class="ls-mbn-item ${act('cart.html')}"><span>🛍</span><span>Giỏ hàng</span></a>
    `;
    document.body.appendChild(bn);

    applyViewMode(getViewMode());
  }
  // Apply saved mode immediately before DOM paint finishes
  applyViewMode(getViewMode());

  let settings = {};
  let currentUser = null;
  let wishlistIds = new Set();

  function escapeHtml(str = '') {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatVND(num) {
    return `${Math.round(Number(num || 0)).toLocaleString('vi-VN')}đ`;
  }

  function starsHtml(rating = 5) {
    const r = Math.round(Number(rating || 5));
    return '★'.repeat(Math.max(1, Math.min(5, r))) + '☆'.repeat(Math.max(0, 5 - r));
  }

  const STATUS_LABELS = {
    pending: 'Chờ xác nhận',
    confirmed: 'Đã xác nhận',
    shipping: 'Đang giao hàng',
    delivered: 'Đã giao thành công',
    cancelled: 'Đã hủy'
  };

  const PAYMENT_LABELS = {
    cod: 'Thanh toán khi nhận hàng (COD)',
    bank_transfer: 'Chuyển khoản ngân hàng (VietQR)',
    momo: 'Ví điện tử MoMo',
    vnpay: 'Cổng thanh toán VNPAY'
  };

  function statusLabel(s) { return STATUS_LABELS[s] || s; }
  function paymentLabel(p) { return PAYMENT_LABELS[p] || p; }

  function toast(message, type = 'success') {
    let wrap = document.querySelector('.toast-container');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'toast-container';
      document.body.appendChild(wrap);
    }
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    wrap.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(10px)';
      setTimeout(() => el.remove(), 220);
    }, 3200);
  }

  async function api(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    const token = localStorage.getItem(TOKEN_KEY);
    if (token && !headers.Authorization) {
      headers.Authorization = `Bearer ${token}`;
    }
    const res = await fetch(path, {
      ...options,
      headers,
      credentials: 'same-origin',
      cache: 'no-store'
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Lỗi kết nối (${res.status})`);
    }
    return data;
  }

  // Cart helpers
  function getCart() {
    try {
      const raw = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  }
  function saveCart(items) {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    updateHeaderBadges();
  }
  function addToCart(product, qty = 1) {
    const cart = getCart();
    const pid = Number(product.id);
    const idx = cart.findIndex(i => Number(i.id) === pid);
    const maxStock = Number(product.stock ?? 999);
    if (maxStock <= 0) {
      toast('Sản phẩm hiện đang tạm hết hàng.', 'error');
      return false;
    }
    if (idx >= 0) {
      cart[idx].quantity = Math.min(maxStock, cart[idx].quantity + qty);
      cart[idx].sale_price = Number(product.sale_price || product.original_price);
      cart[idx].name = product.name;
      cart[idx].cover_image = product.cover_image;
    } else {
      cart.push({
        id: pid,
        sku: product.sku || '',
        name: product.name,
        slug: product.slug || '',
        cover_image: product.cover_image || '/uploads/products/prod-serum-centella.jpg',
        sale_price: Number(product.sale_price || product.original_price),
        original_price: Number(product.original_price || product.sale_price),
        stock: maxStock,
        quantity: Math.min(maxStock, Math.max(1, qty))
      });
    }
    saveCart(cart);
    toast(`Đã thêm "${product.name}" vào giỏ hàng!`);
    return true;
  }
  function getCartCount() {
    return getCart().reduce((sum, i) => sum + Number(i.quantity || 0), 0);
  }
  function getCartSubtotal() {
    return getCart().reduce((sum, i) => sum + Number(i.sale_price || 0) * Number(i.quantity || 0), 0);
  }
  function clearCart() {
    saveCart([]);
  }

  // Wishlist helpers
  function loadLocalWishlist() {
    try {
      return new Set(JSON.parse(localStorage.getItem(WISH_KEY) || '[]').map(Number));
    } catch {
      return new Set();
    }
  }
  async function toggleWishlist(productId, btnEl) {
    const pid = Number(productId);
    if (currentUser) {
      try {
        const res = await api('/api/wishlist/toggle', {
          method: 'POST',
          body: JSON.stringify({ product_id: pid })
        });
        if (res.wished) wishlistIds.add(pid);
        else wishlistIds.delete(pid);
        if (btnEl) btnEl.classList.toggle('active', res.wished);
        toast(res.message);
        updateHeaderBadges();
        return res.wished;
      } catch (e) {
        toast(e.message, 'error');
        return false;
      }
    } else {
      const local = loadLocalWishlist();
      const wished = !local.has(pid);
      if (wished) local.add(pid); else local.delete(pid);
      localStorage.setItem(WISH_KEY, JSON.stringify([...local]));
      wishlistIds = local;
      if (btnEl) btnEl.classList.toggle('active', wished);
      toast(wished ? 'Đã lưu vào mục yêu thích!' : 'Đã bỏ yêu thích.');
      updateHeaderBadges();
      return wished;
    }
  }

  function applyTheme(s) {
    const root = document.documentElement.style;
    if (s.primary_color) root.setProperty('--color-primary', s.primary_color);
    if (s.sage_color) root.setProperty('--color-sage', s.sage_color);
    if (s.light_green_color) root.setProperty('--color-light-green', s.light_green_color);
    if (s.cream_color) root.setProperty('--color-cream', s.cream_color);
    if (s.white_color) root.setProperty('--color-white', s.white_color);
    // Sync browser tab favicon with brand logo
    if (s.logo_url) {
      let icon = document.querySelector('link[rel="icon"]');
      if (!icon) {
        icon = document.createElement('link');
        icon.rel = 'icon';
        document.head.appendChild(icon);
      }
      icon.href = s.logo_url;
    }
  }

  function socialIconHtml(network, customVal = '', size = 18) {
    const val = String(customVal || '').trim();
    if (val) {
      if (val.startsWith('/') || val.startsWith('http')) {
        return `<img src="${escapeHtml(val)}" alt="${escapeHtml(network)}" style="width:${size}px;height:${size}px;object-fit:contain;border-radius:4px;display:inline-block;vertical-align:middle" />`;
      }
      return `<span style="font-size:${size}px;line-height:1;display:inline-block;vertical-align:middle">${escapeHtml(val)}</span>`;
    }
    const svgs = {
      instagram: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle;flex-shrink:0"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4.5"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>`,
      tiktok: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" style="display:inline-block;vertical-align:middle;flex-shrink:0"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1Z"/></svg>`,
      facebook: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" style="display:inline-block;vertical-align:middle;flex-shrink:0"><path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.46H15.2c-1.24 0-1.63.77-1.63 1.56V12h2.77l-.44 2.89h-2.33v6.99A10 10 0 0 0 22 12Z"/></svg>`,
      gmail: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block;vertical-align:middle;flex-shrink:0"><rect x="2" y="4" width="20" height="16" rx="2.5"/><path d="m2 7 10 6.5L22 7"/></svg>`
    };
    return svgs[network] || '';
  }

  function brandLogoHtml() {
    const name = escapeHtml(settings.brand_name || 'LÀNH SKIN');
    const sub = escapeHtml(settings.brand_subtitle || 'BEAUTY & SKINCARE');
    if (settings.logo_url) {
      return `
        <img src="${escapeHtml(settings.logo_url)}" alt="${name}" class="brand-logo-img" />
        <span class="brand-text">
          <span class="brand-name">${name}</span>
          <span class="brand-sub">${sub}</span>
        </span>`;
    }
    return `
      <span class="brand-mark" aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
          <path d="M12 21c0-5.5-4.5-9.5-9-10 1.5-5 6.5-8 11-8 5 0 8 4 7 9-1 5-5 8-9 9Z"/>
          <path d="M12 21c0-4 2-8 6-11"/>
        </svg>
      </span>
      <span class="brand-text">
        <span class="brand-name">${name}</span>
        <span class="brand-sub">${sub}</span>
      </span>`;
  }

  function renderHeader() {
    const el = document.getElementById('site-header-root');
    if (!el) return;
    const path = location.pathname;
    const isActive = (p) => (p === '/' ? (path === '/' || path.endsWith('/index.html')) : path.includes(p)) ? 'active' : '';
    const ann = escapeHtml(settings.announcement_text || 'Miễn phí vận chuyển cho đơn từ 499.000đ');
    const annMode = settings.header_ticker_mode === 'marquee' ? 'marquee' : 'static';
    const annSpeed = settings.header_ticker_speed === 'fast' ? '14s' : settings.header_ticker_speed === 'slow' ? '34s' : '22s';
    const showAnn = settings.header_show_announcement !== '0';
    const showSearch = settings.header_show_search !== '0';

    el.innerHTML = `
      ${showAnn ? `<div class="announcement-bar ${annMode === 'marquee' ? 'ls-ticker-marquee' : ''}">
        ${annMode === 'marquee'
          ? `<div class="ls-ticker-track" style="animation-duration:${annSpeed}"><span>${ann}</span><span>✦</span><span>${ann}</span><span>✦</span><span>${ann}</span></div>`
          : ann}
      </div>` : ''}
      <header class="site-header">
        <div class="container header-inner">
          <button class="icon-btn mobile-menu-btn" id="openMobileMenu" aria-label="Mở menu">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
          </button>
          <a href="/index.html" class="brand-logo">${brandLogoHtml()}</a>
          <nav class="main-nav" aria-label="Menu chính">
            <a href="/index.html" class="${isActive('/')}">Trang chủ</a>
            <a href="/products.html" class="${isActive('products.html')}">Sản phẩm</a>
            <a href="/skin-guide.html" class="${isActive('skin-guide.html')}">Tư vấn da</a>
            <a href="/gifts.html" class="${isActive('gifts.html')}">Quà &amp; Thiệp</a>
            <a href="/blog.html" class="${isActive('blog.html')}">Blog</a>
            <a href="/about.html" class="${isActive('about.html')}">Giới thiệu</a>
            <a href="/contact.html" class="${isActive('contact.html')}">Liên hệ</a>
          </nav>
          ${showSearch ? `<form class="header-search" id="headerSearchForm" autocomplete="off">
            <input type="search" id="headerSearchInput" placeholder="Tìm serum, sữa rửa mặt..." />
            <button type="submit" aria-label="Tìm kiếm">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            </button>
            <div class="search-dropdown" id="searchDropdown"></div>
          </form>` : '<div style="flex:1"></div>'}
          <div class="header-actions">
            <a href="/account.html#wishlist" class="icon-btn" title="Sản phẩm yêu thích" aria-label="Yêu thích">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 20s-7-4.5-9-9.5C1.5 6.8 4.4 4 7.7 4c1.9 0 3.3 1 4.3 2.4C13 5 14.4 4 16.3 4 19.6 4 22.5 6.8 21 10.5 19 15.5 12 20 12 20Z"/></svg>
              <span class="badge-count" id="wishBadge" style="display:none">0</span>
            </a>
            <a href="${currentUser ? '/account.html' : '/login.html'}" class="icon-btn" title="${currentUser ? escapeHtml(currentUser.name) : 'Đăng nhập'}" aria-label="Tài khoản">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.6-4 5-6 8-6s6.4 2 8 6"/></svg>
            </a>
            <a href="/cart.html" class="icon-btn" title="Giỏ hàng" aria-label="Giỏ hàng">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M6 7h12l1 13H5L6 7Z"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/></svg>
              <span class="badge-count" id="cartBadge">0</span>
            </a>
          </div>
        </div>
      </header>
      <div class="mobile-drawer" id="mobileDrawer">
        <div class="mobile-drawer-panel">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong style="font-family:var(--font-serif);font-size:24px;color:var(--color-primary)">${escapeHtml(settings.brand_name || 'LÀNH SKIN')}</strong>
            <button id="closeMobileMenu" class="icon-btn">✕</button>
          </div>
          <form id="mobileSearchForm" style="display:flex;gap:8px;margin-bottom:8px;">
            <input class="form-control" style="height:40px" id="mobileSearchInput" placeholder="Tìm sản phẩm..." />
            <button class="btn btn-primary btn-sm" type="submit">Tìm</button>
          </form>
          <a href="/index.html">Trang chủ</a>
          <a href="/products.html">Tất cả sản phẩm</a>
          <a href="/categories.html">Danh mục</a>
          <a href="/skin-guide.html">Các loại da &amp; Tư vấn da</a>
          <a href="/gifts.html">Quà &amp; Thiệp mời</a>
          <a href="/blog.html">Blog skincare</a>
          <a href="/orders.html">Theo dõi đơn hàng</a>
          <a href="/about.html">Giới thiệu</a>
          <a href="/contact.html">Liên hệ</a>
          <a href="${currentUser ? '/account.html' : '/login.html'}">${currentUser ? 'Tài khoản (' + escapeHtml(currentUser.name) + ')' : 'Đăng nhập / Đăng ký'}</a>
        </div>
      </div>
    `;

    // Bind mobile menu
    const drawer = document.getElementById('mobileDrawer');
    document.getElementById('openMobileMenu')?.addEventListener('click', () => drawer.classList.add('open'));
    document.getElementById('closeMobileMenu')?.addEventListener('click', () => drawer.classList.remove('open'));
    drawer?.addEventListener('click', (e) => { if (e.target === drawer) drawer.classList.remove('open'); });

    // Bind mobile search
    document.getElementById('mobileSearchForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = document.getElementById('mobileSearchInput').value.trim();
      location.href = q ? `/products.html?q=${encodeURIComponent(q)}` : '/products.html';
    });

    // Bind live search
    const form = document.getElementById('headerSearchForm');
    const input = document.getElementById('headerSearchInput');
    const dropdown = document.getElementById('searchDropdown');
    let timer;
    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = input.value.trim();
      location.href = q ? `/products.html?q=${encodeURIComponent(q)}` : '/products.html';
    });
    input?.addEventListener('input', () => {
      clearTimeout(timer);
      const q = input.value.trim();
      if (q.length < 2) {
        dropdown.classList.remove('open');
        return;
      }
      timer = setTimeout(async () => {
        try {
          const res = await api(`/api/products?q=${encodeURIComponent(q)}&limit=5`);
          if (!res.products.length) {
            dropdown.innerHTML = `<div style="padding:14px;font-size:13px;color:var(--color-muted)">Không tìm thấy sản phẩm cho "${escapeHtml(q)}".</div>`;
          } else {
            dropdown.innerHTML = res.products.map(p => `
              <a href="/product.html?slug=${encodeURIComponent(p.slug)}" class="search-item">
                <img src="${escapeHtml(p.cover_image)}" alt="${escapeHtml(p.name)}" />
                <div>
                  <div class="search-item-title">${escapeHtml(p.name)}</div>
                  <div class="search-item-price">${formatVND(p.sale_price)}</div>
                </div>
              </a>
            `).join('') + `<a href="/products.html?q=${encodeURIComponent(q)}" style="display:block;text-align:center;padding:10px;font-size:12.5px;font-weight:600;color:var(--color-primary);background:var(--color-cream)">Xem tất cả kết quả →</a>`;
          }
          dropdown.classList.add('open');
        } catch {
          dropdown.classList.remove('open');
        }
      }, 220);
    });
    document.addEventListener('click', (e) => {
      if (form && !form.contains(e.target)) dropdown?.classList.remove('open');
    });

    updateHeaderBadges();
  }

  function updateHeaderBadges() {
    const cartBadge = document.getElementById('cartBadge');
    if (cartBadge) {
      const c = getCartCount();
      cartBadge.textContent = c;
      cartBadge.style.display = c > 0 ? 'grid' : 'none';
    }
    const wishBadge = document.getElementById('wishBadge');
    if (wishBadge) {
      const w = wishlistIds.size;
      wishBadge.textContent = w;
      wishBadge.style.display = w > 0 ? 'grid' : 'none';
    }
  }

  function renderFooter() {
    const el = document.getElementById('site-footer-root');
    if (!el) return;
    const brand = escapeHtml(settings.brand_name || 'LÀNH SKIN');
    const slogan = escapeHtml(settings.slogan || 'BEAUTY BEGINS WITH HEALTHY SKIN.');
    el.innerHTML = `
      <footer class="site-footer">
        <div class="container">
          <div class="footer-grid">
            <div>
              <div class="footer-logo-row">
                ${settings.logo_url ? `<img src="${escapeHtml(settings.logo_url)}" alt="${brand}" class="footer-logo-img" />` : ''}
                <div>
                  <div class="footer-brand">${brand}</div>
                  <div class="footer-slogan" style="margin:2px 0 0">${slogan}</div>
                </div>
              </div>
              <p style="font-size:13.5px;max-width:300px;margin:10px 0 14px;color:rgba(255,255,255,0.75)">
                Mỹ phẩm thiên nhiên &amp; dược mỹ phẩm lành tính, đồng hành cùng vẻ đẹp khỏe mạnh bền vững của làn da Việt.
              </p>
              <div style="font-size:13px;display:flex;flex-direction:column;gap:5px;">
                <a href="${escapeHtml(settings.contact_map_url || ('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(settings.contact_address || '128 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh')))}" target="_blank" rel="noopener" style="text-decoration:underline;text-underline-offset:3px">📍 ${escapeHtml(settings.contact_address || 'TP. Hồ Chí Minh')} ↗</a>
                <span>📞 Hotline: ${escapeHtml(settings.contact_phone || '1900 6868')}</span>
                <span>✉ ${escapeHtml((settings.social_gmail_label && settings.social_gmail_label !== 'hello@lanhskin.vn') ? settings.social_gmail_label : ((settings.social_gmail && !settings.social_gmail.startsWith('http')) ? settings.social_gmail.replace(/^mailto:/i, '') : (settings.contact_email || 'hello@lanhskin.vn')))}</span>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
                ${settings.social_instagram ? `<a href="${escapeHtml(settings.social_instagram)}" target="_blank" rel="noopener" class="footer-social-pill">${socialIconHtml('instagram', settings.social_instagram_icon, 15)} Instagram</a>` : ''}
                ${settings.social_tiktok ? `<a href="${escapeHtml(settings.social_tiktok)}" target="_blank" rel="noopener" class="footer-social-pill">${socialIconHtml('tiktok', settings.social_tiktok_icon, 15)} TikTok</a>` : ''}
                ${settings.social_facebook ? `<a href="${escapeHtml(settings.social_facebook)}" target="_blank" rel="noopener" class="footer-social-pill">${socialIconHtml('facebook', settings.social_facebook_icon, 15)} Facebook</a>` : ''}
                ${(settings.social_gmail || settings.contact_email) ? `<a href="${escapeHtml(((settings.social_gmail || settings.contact_email).startsWith('http') || (settings.social_gmail || settings.contact_email).startsWith('mailto:')) ? (settings.social_gmail || settings.contact_email) : 'mailto:' + (settings.social_gmail || settings.contact_email))}" ${(settings.social_gmail || '').startsWith('http') ? 'target="_blank" rel="noopener"' : ''} class="footer-social-pill">${socialIconHtml('gmail', settings.social_gmail_icon, 15)} Gmail</a>` : ''}
              </div>
            </div>
            <div>
              <h4>Khám phá</h4>
              <div class="footer-links">
                <a href="/products.html">Tất cả sản phẩm</a>
                <a href="/categories.html">Danh mục skincare</a>
                <a href="/skin-guide.html">Các loại da &amp; Tư vấn da</a>
                <a href="/gifts.html">Thiết kế hộp quà &amp; thiệp mời</a>
                <a href="/products.html?bestseller=1">Sản phẩm bán chạy</a>
                <a href="/products.html?is_new=1">Hàng mới về</a>
                <a href="/blog.html">Blog chăm sóc da</a>
              </div>
            </div>
            <div>
              <h4>Hỗ trợ khách hàng</h4>
              <div class="footer-links">
                <a href="/orders.html">Theo dõi đơn hàng</a>
                <a href="/cart.html">Giỏ hàng của tôi</a>
                <a href="/account.html">Tài khoản &amp; Yêu thích</a>
                <a href="/about.html">Về ${brand}</a>
                <a href="/contact.html">Liên hệ tư vấn da</a>
              </div>
            </div>
            <div>
              <h4>Nhận bản tin dưỡng lành</h4>
              <p style="font-size:13px;margin:0;color:rgba(255,255,255,0.75)">Đăng ký để nhận ưu đãi độc quyền và cẩm nang skincare từ chuyên gia.</p>
              <form class="newsletter-form" id="newsletterForm">
                <input type="email" id="newsletterEmail" placeholder="Email của bạn..." required />
                <button class="btn btn-white btn-sm" type="submit">Gửi</button>
              </form>
              <div style="margin-top:16px;font-size:12px;color:rgba(255,255,255,0.65)">
                Giờ hoạt động: ${escapeHtml(settings.contact_hours || '08:30 – 21:30')}
              </div>
            </div>
          </div>
          <div class="footer-bottom">
            <span>© ${new Date().getFullYear()} ${brand}. Bảo lưu mọi quyền.</span>
            <span>Nature – Luxury – Minimalist</span>
          </div>
        </div>
      </footer>
    `;
    document.getElementById('newsletterForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const inp = document.getElementById('newsletterEmail');
      try {
        const res = await api('/api/newsletter', {
          method: 'POST',
          body: JSON.stringify({ email: inp.value.trim() })
        });
        toast(res.message);
        inp.value = '';
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }

  function productCardHtml(p) {
    const wished = wishlistIds.has(Number(p.id));
    const badges = [];
    if (p.discount_percent > 0) badges.push(`<span class="p-badge p-badge-sale">-${p.discount_percent}%</span>`);
    if (p.is_new) badges.push(`<span class="p-badge p-badge-new">Mới</span>`);
    else if (p.is_bestseller) badges.push(`<span class="p-badge p-badge-hot">Bán chạy</span>`);

    const jsonData = escapeHtml(JSON.stringify({
      id: p.id, sku: p.sku, name: p.name, slug: p.slug,
      cover_image: p.cover_image, sale_price: p.sale_price,
      original_price: p.original_price, stock: p.stock
    }));

    return `
      <article class="product-card">
        <div class="product-badges">${badges.join('')}</div>
        <button class="p-wish ${wished ? 'active' : ''}" data-wish-id="${p.id}" title="Yêu thích" aria-label="Thêm vào yêu thích">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="${wished ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.9"><path d="M12 20s-7-4.5-9-9.5C1.5 6.8 4.4 4 7.7 4c1.9 0 3.3 1 4.3 2.4C13 5 14.4 4 16.3 4 19.6 4 22.5 6.8 21 10.5 19 15.5 12 20 12 20Z"/></svg>
        </button>
        <a href="/product.html?slug=${encodeURIComponent(p.slug)}" class="product-thumb">
          <img src="${escapeHtml(p.cover_image)}" alt="${escapeHtml(p.name)}" loading="lazy" />
        </a>
        <div class="product-body">
          <span class="product-brand">${escapeHtml(p.brand_name || p.category_name || 'LÀNH SKIN')}</span>
          <a href="/product.html?slug=${encodeURIComponent(p.slug)}" class="product-title">${escapeHtml(p.name)}</a>
          <div class="product-rating">
            <span class="stars">${starsHtml(p.rating_avg)}</span>
            <span>(${p.review_count || 0}) · Đã bán ${p.sold_count || 0}</span>
          </div>
          <div class="product-price-row">
            <span class="price-sale">${formatVND(p.sale_price)}</span>
            ${p.original_price > p.sale_price ? `<span class="price-orig">${formatVND(p.original_price)}</span>` : ''}
          </div>
          <button class="product-add-btn" data-add-product="${jsonData}" ${p.stock <= 0 ? 'disabled' : ''}>
            ${p.stock <= 0 ? 'Tạm hết hàng' : 'Thêm vào giỏ'}
          </button>
        </div>
      </article>
    `;
  }

  function bindProductGridEvents(root = document) {
    root.querySelectorAll('[data-add-product]').forEach(btn => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', () => {
        try {
          const prod = JSON.parse(btn.dataset.addProduct);
          addToCart(prod, 1);
        } catch (e) { console.error(e); }
      });
    });
    root.querySelectorAll('[data-wish-id]').forEach(btn => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = '1';
      btn.addEventListener('click', async () => {
        const wished = await toggleWishlist(btn.dataset.wishId, btn);
        const svg = btn.querySelector('svg');
        if (svg) svg.setAttribute('fill', wished ? 'currentColor' : 'none');
      });
    });
  }

  async function init() {
    if (location.protocol === 'file:') {
      const fileName = location.pathname.split('/').pop() || 'index.html';
      const target = `http://localhost:3000/${fileName}${location.search}${location.hash}`;
      location.replace(target);
      return { settings: {}, user: null, wishlistIds: new Set() };
    }

    try {
      const sRes = await api('/api/settings');
      settings = sRes.settings || {};
      // Live draft preview from Admin Interface editor (?preview=1 or ?theme_preview=1)
      const qs = new URLSearchParams(location.search);
      if (qs.get('settings_preview') === '1') {
        try {
          const draft = JSON.parse(localStorage.getItem('lanhskin_settings_preview') || 'null');
          if (draft) settings = { ...settings, ...draft };
        } catch {}
      }
      applyTheme(settings);
    } catch {
      settings = {};
    }

    try {
      const me = await api('/api/auth/session');
      currentUser = me.user || null;
      if (currentUser) {
        const wRes = await api('/api/wishlist');
        wishlistIds = new Set((wRes.products || []).map(p => Number(p.id)));
      } else {
        wishlistIds = loadLocalWishlist();
      }
    } catch {
      currentUser = null;
      wishlistIds = loadLocalWishlist();
    }

    renderHeader();
    renderFooter();
    renderModeControls();
    // Auto-load animated theme & decorations on EVERY storefront page
    if (!window.LSThemeFX) {
      await new Promise((resolve) => {
        const s = document.createElement('script');
        s.src = '/js/theme-fx.js';
        s.onload = resolve;
        s.onerror = resolve;
        document.head.appendChild(s);
      });
    }
    window.LSThemeFX?.init();
    return { settings, user: currentUser, wishlistIds };
  }

  return {
    init,
    api,
    escapeHtml,
    formatVND,
    starsHtml,
    statusLabel,
    paymentLabel,
    toast,
    getCart,
    saveCart,
    addToCart,
    getCartCount,
    getCartSubtotal,
    clearCart,
    toggleWishlist,
    productCardHtml,
    bindProductGridEvents,
    updateHeaderBadges,
    socialIconHtml,
    setViewMode,
    getViewMode,
    getSettings: () => settings,
    getUser: () => currentUser,
    getWishlistIds: () => wishlistIds,
    setToken: (t) => t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY)
  };
})();
