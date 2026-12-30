(async function () {
  const viewRoot = document.getElementById('viewRoot');
  const heading = document.getElementById('pageHeading');
  const sidebar = document.getElementById('sidebar');
  const loginGate = document.getElementById('adminLoginGate');
  const appShell = document.getElementById('adminAppShell');
  const loginForm = document.getElementById('adminLoginForm');
  const loginErrMsg = document.getElementById('loginErrMsg');
  const loginSubmitBtn = document.getElementById('loginSubmitBtn');

  let currentAdmin = null;
  let adminPerms = [];
  function hasPerm(view) {
    return adminPerms.includes('*') || adminPerms.includes(view);
  }

  function showLoginGate(msg = '') {
    if (loginGate) loginGate.style.display = 'grid';
    if (appShell) appShell.style.display = 'none';
    if (loginErrMsg) loginErrMsg.textContent = msg;
    const pw = document.getElementById('loginPassword');
    if (pw) pw.value = '';
  }
  window.showAdminLogin = showLoginGate;

  function showAdminShell(admin) {
    currentAdmin = admin;
    adminPerms = admin.permissions || ['*'];
    document.getElementById('adminName').textContent = `${admin.name} (${admin.email})`;
    document.querySelectorAll('.nav-item[data-view]').forEach(btn => {
      btn.style.display = hasPerm(btn.dataset.view) ? '' : 'none';
    });
    if (loginGate) loginGate.style.display = 'none';
    if (appShell) appShell.style.display = 'flex';
    const firstAllowed = [...document.querySelectorAll('.nav-item[data-view]')].find(b => hasPerm(b.dataset.view));
    switchView(hasPerm('dashboard') ? 'dashboard' : (firstAllowed?.dataset.view || 'dashboard'));
  }

  // Handle direct login inside admin.html
  loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginErrMsg.textContent = '';
    loginSubmitBtn.disabled = true;
    loginSubmitBtn.textContent = 'Đang kiểm tra...';
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          email: document.getElementById('loginEmail').value.trim(),
          password: document.getElementById('loginPassword').value
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Email hoặc mật khẩu không đúng.');
      ADM.setToken(data.token);
      ADM.toast(`Chào mừng ${data.admin.name}!`);
      showAdminShell(data.admin);
    } catch (err) {
      loginErrMsg.textContent = err.message;
    } finally {
      loginSubmitBtn.disabled = false;
      loginSubmitBtn.textContent = 'Đăng nhập vào trang quản trị';
    }
  });

  // Always require entering email & password whenever admin.html is opened
  async function bootstrapAdmin() {
    if (location.protocol === 'file:') {
      location.replace('http://localhost:3000/admin/admin.html');
      return;
    }
    ADM.clearToken();
    await fetch('/api/admin/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
    showLoginGate();
  }

  function openLivePreview(url, title = 'Xem trước trực tiếp website') {
    ADM.openModal(title, `
      <div style="margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
        <span style="font-size:12.5px;color:var(--muted)">Đây là giao diện thật khách hàng sẽ thấy (bao gồm mọi hiệu ứng động &amp; chữ chạy).</span>
        <a href="${ADM.esc(url)}" target="_blank" class="btn btn-soft btn-xs">↗ Mở toàn màn hình ở tab mới</a>
      </div>
      <iframe src="${ADM.esc(url)}" style="width:100%;height:70vh;border:1px solid var(--border);border-radius:12px;background:#fff"></iframe>
    `, true);
  }

  // Modal & sidebar bindings
  document.getElementById('closeModalBtn').addEventListener('click', ADM.closeModal);
  document.getElementById('adminModal').addEventListener('click', (e) => {
    if (e.target.id === 'adminModal') ADM.closeModal();
  });
  document.getElementById('menuToggle').addEventListener('click', () => sidebar.classList.toggle('open'));

  // Admin Desktop / Mobile view mode switcher
  const ADM_MODE_KEY = 'lanhskin_admin_view_mode';
  function applyAdminMode(mode) {
    if (mode === 'mobile' || mode === 'desktop') {
      document.documentElement.setAttribute('data-admin-mode', mode);
    } else {
      document.documentElement.removeAttribute('data-admin-mode');
    }
    const eff = mode === 'auto' ? (window.innerWidth <= 860 ? 'mobile' : 'desktop') : mode;
    document.querySelectorAll('.adm-mode-btn[data-adm-mode]').forEach(b => b.classList.toggle('active', b.dataset.admMode === eff));
  }
  applyAdminMode(localStorage.getItem(ADM_MODE_KEY) || 'auto');
  document.querySelectorAll('.adm-mode-btn[data-adm-mode]').forEach(b => b.addEventListener('click', () => {
    const mode = b.dataset.admMode;
    localStorage.setItem(ADM_MODE_KEY, mode);
    applyAdminMode(mode);
    ADM.toast(mode === 'mobile' ? '📱 Đã chuyển Admin sang chế độ Điện thoại' : '💻 Đã chuyển Admin sang chế độ Máy tính');
  }));
  document.getElementById('adminLogoutBtn').addEventListener('click', async () => {
    await fetch('/api/admin/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
    ADM.clearToken();
    ADM.toast('Đã đăng xuất khỏi Admin.');
    showLoginGate();
  });

  const TITLES = {
    dashboard: 'Dashboard tổng quan',
    products: 'Quản lý sản phẩm',
    categories: 'Quản lý danh mục',
    orders: 'Quản lý đơn hàng',
    customers: 'Quản lý khách hàng',
    coupons: 'Quản lý khuyến mãi',
    blog: 'Quản lý Blog chăm sóc da',
    reviews: 'Quản lý đánh giá',
    contacts: 'Liên hệ, Mạng xã hội & Gmail',
    gifts: 'Hộp quà, Thiệp mời & Quà sinh nhật VIP',
    interface: 'Điều chỉnh Giao diện (Header, Banner, Chữ chạy)',
    themes: 'Nền động & Chi tiết trang trí',
    permissions: 'Phân quyền truy cập Admin theo Gmail',
    settings: 'Cài đặt website'
  };

  let activeView = 'dashboard';
  function switchView(view) {
    if (view === 'socials') view = 'contacts';
    if (!hasPerm(view)) {
      const firstAllowed = [...document.querySelectorAll('.nav-item[data-view]')].find(b => hasPerm(b.dataset.view));
      if (!firstAllowed) {
        viewRoot.innerHTML = `<div class="panel"><h3>Tài khoản chưa được cấp quyền mục nào</h3><p>Vui lòng liên hệ quản trị viên chính để được phân quyền.</p></div>`;
        return;
      }
      view = firstAllowed.dataset.view;
    }
    activeView = view;
    heading.textContent = TITLES[view] || view;
    document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === view));
    sidebar.classList.remove('open');
    const loaders = {
      dashboard: renderDashboard,
      products: renderProducts,
      categories: renderCategories,
      orders: renderOrders,
      customers: renderCustomers,
      coupons: renderCoupons,
      blog: renderBlog,
      reviews: renderReviews,
      contacts: renderContacts,
      gifts: renderGifts,
      interface: renderInterfaceEditor,
      themes: renderThemes,
      socials: renderSocials,
      permissions: renderPermissions,
      settings: renderSettings
    };
    (loaders[view] || renderDashboard)();
  }

  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  function updateSidebarBadges(stats) {
    const p = document.getElementById('navPendingBadge');
    if (p) {
      p.textContent = stats.pending_orders || 0;
      p.style.display = stats.pending_orders > 0 ? 'inline-block' : 'none';
    }
    const c = document.getElementById('navContactBadge');
    if (c) {
      c.textContent = stats.unread_contacts || 0;
      c.style.display = stats.unread_contacts > 0 ? 'inline-block' : 'none';
    }
  }

  // ==================== 1. DASHBOARD ====================
  function buildRevenueChartSvg(chart) {
    const maxVal = Math.max(100000, ...chart.map(d => d.revenue));
    const w = 640, h = 230, padL = 62, padR = 16, padT = 20, padB = 34;
    const innerW = w - padL - padR;
    const innerH = h - padT - padB;
    const step = innerW / chart.length;
    const barW = Math.min(46, step * 0.56);

    const gridLines = [0, 0.25, 0.5, 0.75, 1].map(ratio => {
      const y = padT + innerH - innerH * ratio;
      const val = Math.round(maxVal * ratio);
      const label = val >= 1000000 ? `${(val / 1000000).toFixed(1)}tr` : `${Math.round(val / 1000)}k`;
      return `
        <line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#e6ece2" stroke-dasharray="3 3" />
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="#6d7c6f" font-size="11">${label}</text>`;
    }).join('');

    const bars = chart.map((d, i) => {
      const bh = Math.max(d.revenue > 0 ? 6 : 2, (d.revenue / maxVal) * innerH);
      const x = padL + i * step + (step - barW) / 2;
      const y = padT + innerH - bh;
      const valText = d.revenue > 0 ? (d.revenue >= 1000000 ? `${(d.revenue / 1000000).toFixed(2)}tr` : `${Math.round(d.revenue / 1000)}k`) : '0';
      return `
        <g>
          <rect x="${x}" y="${y}" width="${barW}" height="${bh}" rx="6" fill="${d.revenue > 0 ? '#385B40' : '#dce4d8'}">
            <title>${d.label}: ${ADM.vnd(d.revenue)} (${d.orders} đơn)</title>
          </rect>
          <text x="${x + barW / 2}" y="${y - 6}" text-anchor="middle" fill="#385B40" font-size="10.5" font-weight="600">${valText}</text>
          <text x="${x + barW / 2}" y="${h - 10}" text-anchor="middle" fill="#58675a" font-size="11.5">${d.label}</text>
        </g>`;
    }).join('');

    return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block">${gridLines}${bars}</svg>`;
  }

  async function renderDashboard() {
    const res = await ADM.api('/api/admin/dashboard');
    const s = res.stats;
    updateSidebarBadges(s);

    viewRoot.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card accent">
          <span class="kpi-label">Tổng doanh thu (không tính đơn hủy)</span>
          <div class="kpi-value">${ADM.vnd(s.total_revenue)}</div>
          <span class="kpi-sub">Hôm nay: ${ADM.vnd(s.today_revenue)}</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Tổng đơn hàng</span>
          <div class="kpi-value">${s.total_orders}</div>
          <span class="kpi-sub">${s.pending_orders} đơn đang chờ xác nhận</span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Tổng sản phẩm</span>
          <div class="kpi-value">${s.total_products}</div>
          <span class="kpi-sub">${s.active_products} đang hiển thị · <span style="color:var(--danger)">${s.low_stock_count} sắp hết hàng</span></span>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Khách hàng thành viên</span>
          <div class="kpi-value">${s.total_customers}</div>
          <span class="kpi-sub">${s.unread_contacts} liên hệ mới</span>
        </div>
      </div>

      <div class="mini-stats-row">
        <div class="mini-stat"><span>Chờ xác nhận</span><strong style="color:#9c6f19">${s.pending_orders}</strong></div>
        <div class="mini-stat"><span>Đã xác nhận</span><strong style="color:#245b88">${s.confirmed_orders}</strong></div>
        <div class="mini-stat"><span>Đang giao</span><strong style="color:#2e5d3a">${s.shipping_orders}</strong></div>
        <div class="mini-stat"><span>Đã giao</span><strong style="color:var(--primary)">${s.delivered_orders}</strong></div>
        <div class="mini-stat"><span>Đã hủy</span><strong style="color:var(--danger)">${s.cancelled_orders}</strong></div>
      </div>

      <div class="dash-two-col">
        <div class="panel">
          <div class="panel-head">
            <h3>Biểu đồ doanh thu 7 ngày gần nhất</h3>
            <span style="font-size:12px;color:var(--muted)">Tự động cập nhật từ đơn hàng thực tế</span>
          </div>
          ${buildRevenueChartSvg(res.chart)}
        </div>
        <div class="panel">
          <div class="panel-head">
            <h3>Sản phẩm sắp hết hàng (≤ 10)</h3>
            <button class="btn btn-soft btn-xs" id="goProdLow">Xem tất cả</button>
          </div>
          ${res.low_stock_products.length ? `
            <table>
              <thead><tr><th>Sản phẩm</th><th>Tồn</th><th></th></tr></thead>
              <tbody>
                ${res.low_stock_products.map(p => `
                  <tr>
                    <td>
                      <div style="display:flex;align-items:center;gap:10px">
                        <img src="${ADM.esc(p.cover_image)}" class="thumb-sm" style="width:36px;height:36px" />
                        <div><div style="font-weight:600;font-size:12.5px">${ADM.esc(p.name)}</div><div style="font-size:11px;color:var(--muted)">${ADM.esc(p.sku)}</div></div>
                      </div>
                    </td>
                    <td><span class="badge b-low">${p.stock} sp</span></td>
                    <td><button class="btn btn-outline btn-xs" data-edit-low="${p.id}">Nhập</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          ` : '<p style="color:var(--muted)">Tất cả sản phẩm đều còn tồn kho dồi dào!</p>'}
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <h3>Đơn hàng mới nhất</h3>
          <button class="btn btn-soft btn-xs" id="goOrdersBtn">Quản lý đơn hàng →</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Mã đơn</th><th>Khách hàng</th><th>Thanh toán</th><th>Tổng tiền</th><th>Trạng thái</th><th>Thời gian</th></tr></thead>
            <tbody>
              ${res.recent_orders.map(o => `
                <tr>
                  <td><strong style="color:var(--primary)">#${ADM.esc(o.order_code)}</strong></td>
                  <td>${ADM.esc(o.customer_name)}<div style="font-size:11.5px;color:var(--muted)">${ADM.esc(o.customer_phone)}</div></td>
                  <td>${ADM.payLabel(o.payment_method)}</td>
                  <td><strong>${ADM.vnd(o.total_amount)}</strong></td>
                  <td><span class="badge b-${o.status}">${ADM.statusLabel(o.status)}</span></td>
                  <td style="font-size:12px;color:var(--muted)">${ADM.esc(o.created_at)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('goProdLow')?.addEventListener('click', () => switchView('products'));
    document.getElementById('goOrdersBtn')?.addEventListener('click', () => switchView('orders'));
    viewRoot.querySelectorAll('[data-edit-low]').forEach(btn => {
      btn.addEventListener('click', () => openProductModal(Number(btn.dataset.editLow)));
    });
  }

  // ==================== 2. PRODUCTS CRUD ====================
  async function renderProducts(filter = {}) {
    const qs = new URLSearchParams();
    if (filter.q) qs.set('q', filter.q);
    if (filter.status) qs.set('status', filter.status);
    const [pRes, cRes] = await Promise.all([
      ADM.api(`/api/admin/products?${qs.toString()}`),
      ADM.api('/api/admin/categories')
    ]);
    const list = pRes.products || [];

    viewRoot.innerHTML = `
      <div class="panel">
        <div class="panel-head">
          <h3>Danh sách sản phẩm (${list.length})</h3>
          <button class="btn btn-primary btn-sm" id="addProdBtn">+ Thêm sản phẩm mới</button>
        </div>
        <div class="toolbar">
          <input id="prodSearch" class="form-control" style="max-width:280px;height:36px" placeholder="Tìm tên, SKU, thương hiệu..." value="${ADM.esc(filter.q || '')}" />
          <div class="filter-pills">
            <button class="pill-btn ${!filter.status ? 'active' : ''}" data-ps="">Tất cả</button>
            <button class="pill-btn ${filter.status === 'active' ? 'active' : ''}" data-ps="active">Đang hiển thị</button>
            <button class="pill-btn ${filter.status === 'hidden' ? 'active' : ''}" data-ps="hidden">Đang ẩn</button>
            <button class="pill-btn ${filter.status === 'low' ? 'active' : ''}" data-ps="low">Sắp hết hàng</button>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Sản phẩm</th><th>SKU</th><th>Danh mục</th><th>Giá gốc</th><th>Giá bán</th><th>Kho</th><th>Hiển thị</th><th>Thao tác</th></tr>
            </thead>
            <tbody>
              ${list.map(p => `
                <tr>
                  <td>
                    <div style="display:flex;align-items:center;gap:12px">
                      <img src="${ADM.esc(p.cover_image)}" class="thumb-sm" />
                      <div>
                        <div style="font-weight:600;max-width:240px">${ADM.esc(p.name)}</div>
                        <div style="font-size:11.5px;color:var(--muted)">${ADM.esc(p.brand_name || '')} ${p.is_featured ? '· Nổi bật' : ''} ${p.is_bestseller ? '· Bán chạy' : ''}</div>
                      </div>
                    </div>
                  </td>
                  <td><code>${ADM.esc(p.sku)}</code></td>
                  <td>${ADM.esc(p.category_name || '—')}</td>
                  <td style="color:var(--muted)">${ADM.vnd(p.original_price)}</td>
                  <td><strong style="color:var(--primary)">${ADM.vnd(p.sale_price)}</strong></td>
                  <td><span class="badge ${p.stock <= 10 ? 'b-low' : 'b-ok'}">${p.stock}</span></td>
                  <td>
                    <button class="btn btn-xs ${p.is_active ? 'btn-soft' : 'btn-outline'}" data-toggle-prod="${p.id}">
                      ${p.is_active ? 'Đang hiện' : 'Đang ẩn'}
                    </button>
                  </td>
                  <td>
                    <div style="display:flex;gap:6px">
                      <button class="btn btn-outline btn-xs" data-edit-prod="${p.id}">Sửa</button>
                      <button class="btn btn-danger btn-xs" data-del-prod="${p.id}">Xóa</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('addProdBtn').addEventListener('click', () => openProductModal(null, cRes.categories));
    document.getElementById('prodSearch').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') renderProducts({ ...filter, q: e.target.value.trim() });
    });
    viewRoot.querySelectorAll('[data-ps]').forEach(btn => {
      btn.addEventListener('click', () => renderProducts({ q: document.getElementById('prodSearch').value.trim(), status: btn.dataset.ps }));
    });
    viewRoot.querySelectorAll('[data-edit-prod]').forEach(btn => {
      btn.addEventListener('click', () => openProductModal(Number(btn.dataset.editProd), cRes.categories));
    });
    viewRoot.querySelectorAll('[data-toggle-prod]').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          const r = await ADM.api(`/api/admin/products/${btn.dataset.toggleProd}/toggle`, { method: 'PATCH' });
          ADM.toast(r.message);
          renderProducts(filter);
        } catch (e) { ADM.toast(e.message, 'error'); }
      });
    });
    viewRoot.querySelectorAll('[data-del-prod]').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('Xác nhận xóa vĩnh viễn sản phẩm này?')) return;
        try {
          const r = await ADM.api(`/api/admin/products/${btn.dataset.delProd}`, { method: 'DELETE' });
          ADM.toast(r.message);
          renderProducts(filter);
        } catch (e) { ADM.toast(e.message, 'error'); }
      });
    });
  }

  async function openProductModal(productId = null, cachedCats = null) {
    const [cats, existing] = await Promise.all([
      cachedCats ? Promise.resolve(cachedCats) : ADM.api('/api/admin/categories').then(r => r.categories),
      productId ? ADM.api(`/api/admin/products/${productId}`).then(r => r.product) : Promise.resolve(null)
    ]);

    let images = existing ? [...(existing.images || [])] : [];
    let coverImage = existing ? (existing.cover_image || images[0] || '') : '';
    let videoUrl = existing ? (existing.video_url || '') : '';

    ADM.openModal(existing ? `Chỉnh sửa sản phẩm: ${existing.sku}` : 'Thêm sản phẩm mới', `
      <form id="prodForm">
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">Tên sản phẩm *</label>
            <input name="name" class="form-control" required value="${ADM.esc(existing?.name || '')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Mã SKU *</label>
            <input name="sku" class="form-control" required style="text-transform:uppercase" value="${ADM.esc(existing?.sku || '')}" placeholder="VD: LS-SRM-015" />
          </div>
        </div>
        <div class="form-grid-3">
          <div class="form-group">
            <label class="form-label">Danh mục</label>
            <select name="category_id" class="form-control">
              <option value="">-- Chọn danh mục --</option>
              ${cats.map(c => `<option value="${c.id}" ${existing?.category_id === c.id ? 'selected' : ''}>${ADM.esc(c.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Thương hiệu</label>
            <input name="brand_name" class="form-control" value="${ADM.esc(existing?.brand_name || 'LÀNH Botanics')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Xuất xứ</label>
            <input name="origin" class="form-control" value="${ADM.esc(existing?.origin || 'Việt Nam')}" />
          </div>
        </div>
        <div class="form-grid-3">
          <div class="form-group">
            <label class="form-label">Giá gốc (VNĐ)</label>
            <input name="original_price" type="number" min="0" class="form-control" value="${existing?.original_price ?? 350000}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Giá bán (VNĐ) *</label>
            <input name="sale_price" type="number" min="0" class="form-control" value="${existing?.sale_price ?? 299000}" required />
          </div>
          <div class="form-group">
            <label class="form-label">Số lượng tồn kho *</label>
            <input name="stock" type="number" min="0" class="form-control" value="${existing?.stock ?? 30}" required />
          </div>
        </div>
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">Dung tích / Quy cách</label>
            <input name="volume" class="form-control" value="${ADM.esc(existing?.volume || '50ml')}" />
          </div>
          <div class="form-group">
            <label class="form-label">Loại da phù hợp</label>
            <input name="skin_type" class="form-control" value="${ADM.esc(existing?.skin_type || 'Mọi loại da')}" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Mô tả ngắn</label>
          <input name="short_description" class="form-control" value="${ADM.esc(existing?.short_description || '')}" />
        </div>
        <div class="form-group">
          <label class="form-label">Mô tả chi tiết</label>
          <textarea name="description" class="form-control">${ADM.esc(existing?.description || '')}</textarea>
        </div>
        <div class="form-grid-2">
          <div class="form-group">
            <label class="form-label">Bảng thành phần</label>
            <textarea name="ingredients" class="form-control" style="min-height:70px">${ADM.esc(existing?.ingredients || '')}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label">Hướng dẫn sử dụng</label>
            <textarea name="usage_guide" class="form-control" style="min-height:70px">${ADM.esc(existing?.usage_guide || '')}</textarea>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Hình ảnh sản phẩm (Tải lên nhiều ảnh &amp; nhấn ngôi sao ★ để chọn ảnh bìa)</label>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <input type="file" id="prodImgUpload" accept="image/*" multiple class="form-control" style="max-width:340px;padding:7px" />
            <span style="font-size:12px;color:var(--muted)">Hỗ trợ JPG, PNG, WebP</span>
          </div>
          <div class="media-grid" id="prodMediaGrid"></div>
        </div>

        <div class="form-group">
          <label class="form-label">Video sản phẩm (URL hoặc tải lên .mp4/.webm)</label>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <input id="prodVideoUrl" class="form-control" style="flex:1" placeholder="/uploads/products/... hoặc URL video" value="${ADM.esc(videoUrl)}" />
            <label class="btn btn-outline btn-sm" style="height:40px;cursor:pointer">
              Tải video
              <input type="file" id="prodVideoUpload" accept="video/*" style="display:none" />
            </label>
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:18px;margin:16px 0;padding:12px 16px;background:var(--cream);border-radius:10px">
          <label><input type="checkbox" name="is_active" ${!existing || existing.is_active ? 'checked' : ''} /> Hiển thị trên website</label>
          <label><input type="checkbox" name="is_featured" ${existing?.is_featured ? 'checked' : ''} /> Sản phẩm nổi bật</label>
          <label><input type="checkbox" name="is_bestseller" ${existing?.is_bestseller ? 'checked' : ''} /> Bán chạy</label>
          <label><input type="checkbox" name="is_new" ${!existing || existing.is_new ? 'checked' : ''} /> Sản phẩm mới</label>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:10px">
          <button type="button" class="btn btn-outline" id="cancelProdModal">Hủy</button>
          <button type="submit" class="btn btn-primary">${existing ? 'Lưu thay đổi' : 'Tạo sản phẩm'}</button>
        </div>
      </form>
    `, true);

    function renderMediaTiles() {
      const grid = document.getElementById('prodMediaGrid');
      if (!images.length) {
        grid.innerHTML = `<span style="font-size:12px;color:var(--muted)">Chưa có ảnh. Khi lưu sẽ dùng ảnh mặc định nếu để trống.</span>`;
        return;
      }
      grid.innerHTML = images.map((url, idx) => `
        <div class="media-tile ${url === coverImage ? 'cover' : ''}">
          <img src="${ADM.esc(url)}" />
          ${url === coverImage ? '<span class="cover-tag">Ảnh bìa</span>' : ''}
          <div class="media-tile-actions">
            <button type="button" data-set-cover="${idx}" title="Đặt làm ảnh bìa">★</button>
            <button type="button" data-rm-img="${idx}" title="Xóa ảnh">✕</button>
          </div>
        </div>
      `).join('');
      grid.querySelectorAll('[data-set-cover]').forEach(b => b.addEventListener('click', () => {
        coverImage = images[Number(b.dataset.setCover)];
        renderMediaTiles();
      }));
      grid.querySelectorAll('[data-rm-img]').forEach(b => b.addEventListener('click', () => {
        const i = Number(b.dataset.rmImg);
        const removed = images.splice(i, 1)[0];
        if (coverImage === removed) coverImage = images[0] || '';
        renderMediaTiles();
      }));
    }
    renderMediaTiles();

    document.getElementById('prodImgUpload').addEventListener('change', async (e) => {
      try {
        const urls = await ADM.uploadFiles(e.target.files, 'products');
        images.push(...urls);
        if (!coverImage && urls[0]) coverImage = urls[0];
        renderMediaTiles();
        ADM.toast(`Đã tải lên ${urls.length} hình ảnh!`);
      } catch (err) { ADM.toast(err.message, 'error'); }
      e.target.value = '';
    });

    document.getElementById('prodVideoUpload').addEventListener('change', async (e) => {
      try {
        const urls = await ADM.uploadFiles(e.target.files, 'products');
        if (urls[0]) {
          videoUrl = urls[0];
          document.getElementById('prodVideoUrl').value = videoUrl;
          ADM.toast('Đã tải lên video sản phẩm!');
        }
      } catch (err) { ADM.toast(err.message, 'error'); }
    });

    document.getElementById('cancelProdModal').addEventListener('click', ADM.closeModal);
    document.getElementById('prodForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = {
        name: fd.get('name'),
        sku: fd.get('sku'),
        category_id: fd.get('category_id') || null,
        brand_name: fd.get('brand_name'),
        origin: fd.get('origin'),
        original_price: Number(fd.get('original_price')),
        sale_price: Number(fd.get('sale_price')),
        stock: Number(fd.get('stock')),
        volume: fd.get('volume'),
        skin_type: fd.get('skin_type'),
        short_description: fd.get('short_description'),
        description: fd.get('description'),
        ingredients: fd.get('ingredients'),
        usage_guide: fd.get('usage_guide'),
        cover_image: coverImage || images[0] || '/uploads/products/prod-serum-centella.jpg',
        images,
        video_url: document.getElementById('prodVideoUrl').value.trim(),
        is_active: Boolean(fd.get('is_active')),
        is_featured: Boolean(fd.get('is_featured')),
        is_bestseller: Boolean(fd.get('is_bestseller')),
        is_new: Boolean(fd.get('is_new'))
      };
      try {
        const r = existing
          ? await ADM.api(`/api/admin/products/${existing.id}`, { method: 'PUT', body: JSON.stringify(payload) })
          : await ADM.api('/api/admin/products', { method: 'POST', body: JSON.stringify(payload) });
        ADM.toast(r.message);
        ADM.closeModal();
        if (activeView === 'dashboard') renderDashboard();
        else renderProducts();
      } catch (err) { ADM.toast(err.message, 'error'); }
    });
  }

  // ==================== 3. CATEGORIES CRUD ====================
  async function renderCategories() {
    const res = await ADM.api('/api/admin/categories');
    const cats = res.categories || [];
    viewRoot.innerHTML = `
      <div class="panel">
        <div class="panel-head">
          <h3>Danh mục sản phẩm (${cats.length})</h3>
          <button class="btn btn-primary btn-sm" id="addCatBtn">+ Thêm danh mục</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Hình ảnh</th><th>Tên danh mục</th><th>Slug</th><th>Số SP</th><th>Thứ tự</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
            <tbody>
              ${cats.map(c => `
                <tr>
                  <td><img src="${ADM.esc(c.image)}" class="thumb-sm" /></td>
                  <td><strong>${ADM.esc(c.name)}</strong><div style="font-size:12px;color:var(--muted)">${ADM.esc(c.description || '')}</div></td>
                  <td><code>${ADM.esc(c.slug)}</code></td>
                  <td>${c.product_count || 0}</td>
                  <td>${c.sort_order}</td>
                  <td><span class="badge ${c.is_active ? 'b-ok' : 'b-hidden'}">${c.is_active ? 'Hiển thị' : 'Ẩn'}</span></td>
                  <td>
                    <div style="display:flex;gap:6px">
                      <button class="btn btn-outline btn-xs" data-edit-cat="${c.id}">Sửa</button>
                      <button class="btn btn-danger btn-xs" data-del-cat="${c.id}">Xóa</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    function openCatModal(cat = null) {
      let imgUrl = cat?.image || '/uploads/products/prod-cleanser.jpg';
      ADM.openModal(cat ? 'Sửa danh mục' : 'Thêm danh mục mới', `
        <form id="catForm">
          <div class="form-group"><label class="form-label">Tên danh mục *</label><input name="name" class="form-control" required value="${ADM.esc(cat?.name || '')}" /></div>
          <div class="form-group"><label class="form-label">Mô tả</label><textarea name="description" class="form-control">${ADM.esc(cat?.description || '')}</textarea></div>
          <div class="form-grid-2">
            <div class="form-group"><label class="form-label">Thứ tự hiển thị</label><input name="sort_order" type="number" class="form-control" value="${cat?.sort_order ?? 0}" /></div>
            <div class="form-group" style="display:flex;align-items:flex-end;padding-bottom:10px"><label><input type="checkbox" name="is_active" ${!cat || cat.is_active ? 'checked' : ''} /> Hiển thị danh mục</label></div>
          </div>
          <div class="form-group">
            <label class="form-label">Hình ảnh danh mục</label>
            <div style="display:flex;gap:12px;align-items:center">
              <img id="catImgPreview" src="${ADM.esc(imgUrl)}" class="thumb-sm" style="width:72px;height:72px" />
              <input type="file" id="catImgUpload" accept="image/*" class="form-control" style="padding:7px" />
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:10px">
            <button type="button" class="btn btn-outline" onclick="ADM.closeModal()">Hủy</button>
            <button type="submit" class="btn btn-primary">Lưu danh mục</button>
          </div>
        </form>
      `);
      document.getElementById('catImgUpload').addEventListener('change', async (e) => {
        const urls = await ADM.uploadFiles(e.target.files, 'categories');
        if (urls[0]) { imgUrl = urls[0]; document.getElementById('catImgPreview').src = imgUrl; }
      });
      document.getElementById('catForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const body = { name: fd.get('name'), description: fd.get('description'), sort_order: Number(fd.get('sort_order')), is_active: Boolean(fd.get('is_active')), image: imgUrl };
        const r = cat
          ? await ADM.api(`/api/admin/categories/${cat.id}`, { method: 'PUT', body: JSON.stringify(body) })
          : await ADM.api('/api/admin/categories', { method: 'POST', body: JSON.stringify(body) });
        ADM.toast(r.message);
        ADM.closeModal();
        renderCategories();
      });
    }

    document.getElementById('addCatBtn').addEventListener('click', () => openCatModal(null));
    viewRoot.querySelectorAll('[data-edit-cat]').forEach(b => b.addEventListener('click', () => openCatModal(cats.find(x => x.id === Number(b.dataset.editCat)))));
    viewRoot.querySelectorAll('[data-del-cat]').forEach(b => b.addEventListener('click', async () => {
      if (!confirm('Xóa danh mục này?')) return;
      const r = await ADM.api(`/api/admin/categories/${b.dataset.delCat}`, { method: 'DELETE' });
      ADM.toast(r.message);
      renderCategories();
    }));
  }

  // ==================== 4. ORDERS MANAGEMENT ====================
  async function renderOrders(filter = {}) {
    const qs = new URLSearchParams();
    if (filter.status) qs.set('status', filter.status);
    if (filter.q) qs.set('q', filter.q);
    const res = await ADM.api(`/api/admin/orders?${qs.toString()}`);
    const orders = res.orders || [];

    viewRoot.innerHTML = `
      <div class="panel">
        <div class="panel-head">
          <h3>Quản lý đơn hàng (${orders.length})</h3>
        </div>
        <div class="toolbar">
          <input id="orderSearch" class="form-control" style="max-width:260px;height:36px" placeholder="Tìm mã đơn, tên, SĐT..." value="${ADM.esc(filter.q || '')}" />
          <div class="filter-pills">
            ${[['', 'Tất cả'], ['pending', 'Chờ xác nhận'], ['confirmed', 'Đã xác nhận'], ['shipping', 'Đang giao'], ['delivered', 'Đã giao'], ['cancelled', 'Đã hủy']].map(([k, lbl]) =>
              `<button class="pill-btn ${(filter.status || '') === k ? 'active' : ''}" data-os="${k}">${lbl}</button>`
            ).join('')}
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Mã đơn</th><th>Khách hàng</th><th>SP</th><th>Tổng tiền</th><th>Thanh toán</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
            <tbody>
              ${orders.length ? orders.map(o => `
                <tr>
                  <td><strong style="color:var(--primary)">#${ADM.esc(o.order_code)}</strong><div style="font-size:11px;color:var(--muted)">${ADM.esc(o.created_at)}</div></td>
                  <td><strong>${ADM.esc(o.customer_name)}</strong><div style="font-size:12px;color:var(--muted)">${ADM.esc(o.customer_phone)}</div></td>
                  <td>${(o.items || []).reduce((s, i) => s + i.quantity, 0)} sp</td>
                  <td><strong>${ADM.vnd(o.total_amount)}</strong></td>
                  <td>${ADM.payLabel(o.payment_method)}<div style="font-size:11px;color:var(--muted)">${o.payment_status === 'paid' ? 'Đã thanh toán' : 'Chưa thanh toán'}</div></td>
                  <td><span class="badge b-${o.status}">${ADM.statusLabel(o.status)}</span></td>
                  <td>
                    <div style="display:flex;gap:6px;flex-wrap:wrap">
                      <button class="btn btn-outline btn-xs" data-view-ord="${o.id}">Chi tiết</button>
                      ${o.status === 'pending' ? `<button class="btn btn-primary btn-xs" data-quick="${o.id}:confirmed">Xác nhận</button>` : ''}
                      ${o.status === 'confirmed' ? `<button class="btn btn-soft btn-xs" data-quick="${o.id}:shipping">Giao hàng</button>` : ''}
                      ${o.status === 'shipping' ? `<button class="btn btn-primary btn-xs" data-quick="${o.id}:delivered">Hoàn tất</button>` : ''}
                    </div>
                  </td>
                </tr>
              `).join('') : '<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:32px">Chưa có đơn hàng nào khớp bộ lọc.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('orderSearch').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') renderOrders({ ...filter, q: e.target.value.trim() });
    });
    viewRoot.querySelectorAll('[data-os]').forEach(b => b.addEventListener('click', () => renderOrders({ q: document.getElementById('orderSearch').value.trim(), status: b.dataset.os })));
    viewRoot.querySelectorAll('[data-quick]').forEach(b => b.addEventListener('click', async () => {
      const [id, status] = b.dataset.quick.split(':');
      const r = await ADM.api(`/api/admin/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
      ADM.toast(r.message);
      renderOrders(filter);
    }));
    viewRoot.querySelectorAll('[data-view-ord]').forEach(b => b.addEventListener('click', () => {
      const o = orders.find(x => x.id === Number(b.dataset.viewOrd));
      if (!o) return;
      ADM.openModal(`Chi tiết đơn hàng #${o.order_code}`, `
        <div style="display:grid;gap:14px">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;background:var(--cream);padding:16px;border-radius:12px;font-size:13.5px">
            <div>
              <strong>Thông tin khách hàng</strong><br/>
              ${ADM.esc(o.customer_name)}<br/>
              SĐT: ${ADM.esc(o.customer_phone)}<br/>
              Email: ${ADM.esc(o.customer_email || '—')}<br/>
              Địa chỉ: ${ADM.esc(o.shipping_address)}${o.shipping_city ? ', ' + ADM.esc(o.shipping_city) : ''}
            </div>
            <div>
              <strong>Thanh toán &amp; Vận chuyển</strong><br/>
              Phương thức: ${ADM.payLabel(o.payment_method)}<br/>
              Ghi chú khách: ${ADM.esc(o.shipping_note || 'Không có')}<br/>
              Tạm tính: ${ADM.vnd(o.subtotal)}<br/>
              Giảm giá (${ADM.esc(o.coupon_code || '—')}): -${ADM.vnd(o.discount_amount)}<br/>
              Phí ship: ${ADM.vnd(o.shipping_fee)}<br/>
              <strong style="color:var(--primary);font-size:16px">Tổng: ${ADM.vnd(o.total_amount)}</strong>
            </div>
          </div>
          <table>
            <thead><tr><th>Sản phẩm</th><th>Đơn giá</th><th>SL</th><th>Thành tiền</th></tr></thead>
            <tbody>
              ${(o.items || []).map(it => `
                <tr>
                  <td><div style="display:flex;align-items:center;gap:10px"><img src="${ADM.esc(it.product_image)}" class="thumb-sm" style="width:38px;height:38px" />${ADM.esc(it.product_name)}</div></td>
                  <td>${ADM.vnd(it.unit_price)}</td>
                  <td>${it.quantity}</td>
                  <td><strong>${ADM.vnd(it.line_total)}</strong></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <form id="ordStatusForm" style="background:var(--cream);padding:16px;border-radius:12px">
            <div class="form-grid-2">
              <div class="form-group">
                <label class="form-label">Cập nhật trạng thái đơn hàng</label>
                <select name="status" class="form-control">
                  ${['pending', 'confirmed', 'shipping', 'delivered', 'cancelled'].map(st => `<option value="${st}" ${o.status === st ? 'selected' : ''}>${ADM.statusLabel(st)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Trạng thái thanh toán</label>
                <select name="payment_status" class="form-control">
                  <option value="unpaid" ${o.payment_status === 'unpaid' ? 'selected' : ''}>Chưa thanh toán</option>
                  <option value="paid" ${o.payment_status === 'paid' ? 'selected' : ''}>Đã thanh toán</option>
                </select>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Ghi chú nội bộ Admin</label>
              <input name="admin_note" class="form-control" value="${ADM.esc(o.admin_note || '')}" placeholder="VD: Đã gửi GHTK mã..." />
            </div>
            <div style="display:flex;justify-content:flex-end;gap:10px">
              <button type="button" class="btn btn-outline" onclick="ADM.closeModal()">Đóng</button>
              <button type="submit" class="btn btn-primary">Lưu cập nhật</button>
            </div>
          </form>
        </div>
      `, true);
      document.getElementById('ordStatusForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const r = await ADM.api(`/api/admin/orders/${o.id}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status: fd.get('status'), payment_status: fd.get('payment_status'), admin_note: fd.get('admin_note') })
        });
        ADM.toast(r.message);
        ADM.closeModal();
        renderOrders(filter);
      });
    }));
  }

  // ==================== 5. CUSTOMERS ====================
  async function renderCustomers(q = '') {
    const res = await ADM.api(`/api/admin/customers${q ? '?q=' + encodeURIComponent(q) : ''}`);
    const list = res.customers || [];
    viewRoot.innerHTML = `
      <div class="panel">
        <div class="panel-head"><h3>Danh sách khách hàng (${list.length})</h3></div>
        <div class="toolbar">
          <input id="custSearch" class="form-control" style="max-width:300px;height:36px" placeholder="Tìm tên, email, số điện thoại..." value="${ADM.esc(q)}" />
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Khách hàng</th><th>Liên hệ</th><th>Địa chỉ</th><th>Số đơn</th><th>Tổng chi tiêu</th><th>Ngày tham gia</th><th></th></tr></thead>
            <tbody>
              ${list.map(c => `
                <tr>
                  <td><strong>${ADM.esc(c.name)}</strong></td>
                  <td>${ADM.esc(c.email)}<div style="font-size:12px;color:var(--muted)">${ADM.esc(c.phone || '—')}</div></td>
                  <td>${ADM.esc(c.address || '—')} ${c.city ? '· ' + ADM.esc(c.city) : ''}</td>
                  <td>${c.order_count}</td>
                  <td><strong style="color:var(--primary)">${ADM.vnd(c.total_spent)}</strong></td>
                  <td style="font-size:12px;color:var(--muted)">${ADM.esc(c.created_at)}</td>
                  <td><button class="btn btn-outline btn-xs" data-view-cust="${c.id}">Lịch sử mua</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    document.getElementById('custSearch').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') renderCustomers(e.target.value.trim());
    });
    viewRoot.querySelectorAll('[data-view-cust]').forEach(b => b.addEventListener('click', async () => {
      const d = await ADM.api(`/api/admin/customers/${b.dataset.viewCust}`);
      const c = d.customer;
      ADM.openModal(`Khách hàng: ${c.name}`, `
        <div style="background:var(--cream);padding:14px 16px;border-radius:10px;margin-bottom:16px;font-size:13.5px">
          <strong>Email:</strong> ${ADM.esc(c.email)} · <strong>SĐT:</strong> ${ADM.esc(c.phone || '—')}<br/>
          <strong>Địa chỉ:</strong> ${ADM.esc(c.address || '—')} ${ADM.esc(c.city || '')}
        </div>
        <h4>Lịch sử mua hàng (${d.orders.length} đơn)</h4>
        ${d.orders.length ? `<table>
          <thead><tr><th>Mã đơn</th><th>Tổng tiền</th><th>Trạng thái</th><th>Ngày đặt</th></tr></thead>
          <tbody>
            ${d.orders.map(o => `<tr><td><strong>#${ADM.esc(o.order_code)}</strong></td><td>${ADM.vnd(o.total_amount)}</td><td><span class="badge b-${o.status}">${ADM.statusLabel(o.status)}</span></td><td>${ADM.esc(o.created_at)}</td></tr>`).join('')}
          </tbody>
        </table>` : '<p style="color:var(--muted)">Khách chưa phát sinh đơn hàng.</p>'}
      `);
    }));
  }

  // ==================== 6. COUPONS ====================
  async function renderCoupons() {
    const res = await ADM.api('/api/admin/coupons');
    const list = res.coupons || [];
    viewRoot.innerHTML = `
      <div class="panel">
        <div class="panel-head">
          <h3>Mã giảm giá &amp; Khuyến mãi (${list.length})</h3>
          <button class="btn btn-primary btn-sm" id="addCouponBtn">+ Tạo mã giảm giá</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Mã</th><th>Chương trình</th><th>Mức giảm</th><th>Đơn tối thiểu</th><th>Đã dùng</th><th>Hết hạn</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
            <tbody>
              ${list.map(c => `
                <tr>
                  <td><strong style="color:var(--primary);letter-spacing:.05em">${ADM.esc(c.code)}</strong></td>
                  <td>${ADM.esc(c.title)}<div style="font-size:11.5px;color:var(--muted)">${ADM.esc(c.description || '')}</div></td>
                  <td>${c.discount_type === 'percent' ? `${c.discount_value}%${c.max_discount ? ` (tối đa ${ADM.vnd(c.max_discount)})` : ''}` : ADM.vnd(c.discount_value)}</td>
                  <td>${ADM.vnd(c.min_order_amount)}</td>
                  <td>${c.used_count}${c.usage_limit ? ` / ${c.usage_limit}` : ''}</td>
                  <td>${ADM.esc(c.expires_at || 'Không giới hạn')}</td>
                  <td><span class="badge ${c.is_active ? 'b-ok' : 'b-hidden'}">${c.is_active ? 'Đang chạy' : 'Tạm ngưng'}</span></td>
                  <td>
                    <div style="display:flex;gap:6px">
                      <button class="btn btn-outline btn-xs" data-edit-cp="${c.id}">Sửa</button>
                      <button class="btn btn-danger btn-xs" data-del-cp="${c.id}">Xóa</button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    function openCouponModal(cp = null) {
      ADM.openModal(cp ? `Sửa mã ${cp.code}` : 'Tạo mã khuyến mãi mới', `
        <form id="cpForm">
          <div class="form-grid-2">
            <div class="form-group"><label class="form-label">Mã code *</label><input name="code" class="form-control" required style="text-transform:uppercase" value="${ADM.esc(cp?.code || '')}" placeholder="VD: SUMMER15" /></div>
            <div class="form-group"><label class="form-label">Tên chương trình *</label><input name="title" class="form-control" required value="${ADM.esc(cp?.title || '')}" /></div>
          </div>
          <div class="form-grid-3">
            <div class="form-group">
              <label class="form-label">Loại giảm</label>
              <select name="discount_type" class="form-control">
                <option value="percent" ${cp?.discount_type === 'percent' ? 'selected' : ''}>Phần trăm (%)</option>
                <option value="fixed" ${cp?.discount_type === 'fixed' ? 'selected' : ''}>Số tiền (VNĐ)</option>
              </select>
            </div>
            <div class="form-group"><label class="form-label">Giá trị giảm *</label><input name="discount_value" type="number" min="1" class="form-control" required value="${cp?.discount_value ?? 10}" /></div>
            <div class="form-group"><label class="form-label">Giảm tối đa (VNĐ)</label><input name="max_discount" type="number" class="form-control" value="${cp?.max_discount ?? ''}" placeholder="Bỏ trống nếu không giới hạn" /></div>
          </div>
          <div class="form-grid-3">
            <div class="form-group"><label class="form-label">Đơn tối thiểu (VNĐ)</label><input name="min_order_amount" type="number" min="0" class="form-control" value="${cp?.min_order_amount ?? 0}" /></div>
            <div class="form-group"><label class="form-label">Giới hạn lượt dùng</label><input name="usage_limit" type="number" class="form-control" value="${cp?.usage_limit ?? ''}" /></div>
            <div class="form-group"><label class="form-label">Hết hạn ngày</label><input name="expires_at" type="date" class="form-control" value="${ADM.esc(cp?.expires_at || '')}" /></div>
          </div>
          <div class="form-group"><label class="form-label">Mô tả điều kiện</label><input name="description" class="form-control" value="${ADM.esc(cp?.description || '')}" /></div>
          <label style="display:block;margin-bottom:16px"><input type="checkbox" name="is_active" ${!cp || cp.is_active ? 'checked' : ''} /> Kích hoạt mã giảm giá</label>
          <div style="display:flex;justify-content:flex-end;gap:10px">
            <button type="button" class="btn btn-outline" onclick="ADM.closeModal()">Hủy</button>
            <button type="submit" class="btn btn-primary">Lưu mã</button>
          </div>
        </form>
      `);
      document.getElementById('cpForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const body = {
          code: fd.get('code'), title: fd.get('title'), description: fd.get('description'),
          discount_type: fd.get('discount_type'), discount_value: Number(fd.get('discount_value')),
          max_discount: fd.get('max_discount') ? Number(fd.get('max_discount')) : null,
          min_order_amount: Number(fd.get('min_order_amount') || 0),
          usage_limit: fd.get('usage_limit') ? Number(fd.get('usage_limit')) : null,
          expires_at: fd.get('expires_at') || null,
          is_active: Boolean(fd.get('is_active'))
        };
        try {
          const r = cp
            ? await ADM.api(`/api/admin/coupons/${cp.id}`, { method: 'PUT', body: JSON.stringify(body) })
            : await ADM.api('/api/admin/coupons', { method: 'POST', body: JSON.stringify(body) });
          ADM.toast(r.message); ADM.closeModal(); renderCoupons();
        } catch (err) { ADM.toast(err.message, 'error'); }
      });
    }

    document.getElementById('addCouponBtn').addEventListener('click', () => openCouponModal(null));
    viewRoot.querySelectorAll('[data-edit-cp]').forEach(b => b.addEventListener('click', () => openCouponModal(list.find(x => x.id === Number(b.dataset.editCp)))));
    viewRoot.querySelectorAll('[data-del-cp]').forEach(b => b.addEventListener('click', async () => {
      if (!confirm('Xóa mã giảm giá này?')) return;
      const r = await ADM.api(`/api/admin/coupons/${b.dataset.delCp}`, { method: 'DELETE' });
      ADM.toast(r.message); renderCoupons();
    }));
  }

  // ==================== 7. BLOG / REVIEWS / CONTACTS ====================
  async function renderBlog() {
    const res = await ADM.api('/api/admin/blog');
    const posts = res.posts || [];
    viewRoot.innerHTML = `
      <div class="panel">
        <div class="panel-head"><h3>Bài viết Blog (${posts.length})</h3><button class="btn btn-primary btn-sm" id="addBlogBtn">+ Viết bài mới</button></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Ảnh</th><th>Tiêu đề</th><th>Chuyên mục</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
            <tbody>
              ${posts.map(p => `
                <tr>
                  <td><img src="${ADM.esc(p.cover_image)}" class="thumb-sm" style="width:68px" /></td>
                  <td><strong>${ADM.esc(p.title)}</strong></td>
                  <td>${ADM.esc(p.category)}</td>
                  <td><span class="badge ${p.is_published ? 'b-ok' : 'b-hidden'}">${p.is_published ? 'Đã đăng' : 'Nháp'}</span></td>
                  <td>
                    <button class="btn btn-outline btn-xs" data-edit-b="${p.id}">Sửa</button>
                    <button class="btn btn-danger btn-xs" data-del-b="${p.id}">Xóa</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
    function openBlogModal(post = null) {
      let cover = post?.cover_image || '/uploads/banners/hero-banner-1.jpg';
      ADM.openModal(post ? 'Sửa bài viết' : 'Đăng bài blog mới', `
        <form id="blogForm">
          <div class="form-group"><label class="form-label">Tiêu đề *</label><input name="title" class="form-control" required value="${ADM.esc(post?.title || '')}" /></div>
          <div class="form-grid-2">
            <div class="form-group"><label class="form-label">Chuyên mục</label><input name="category" class="form-control" value="${ADM.esc(post?.category || 'Kiến thức da')}" /></div>
            <div class="form-group"><label class="form-label">Thời gian đọc</label><input name="read_time" class="form-control" value="${ADM.esc(post?.read_time || '4 phút đọc')}" /></div>
          </div>
          <div class="form-group"><label class="form-label">Tóm tắt</label><input name="excerpt" class="form-control" value="${ADM.esc(post?.excerpt || '')}" /></div>
          <div class="form-group"><label class="form-label">Nội dung *</label><textarea name="content" class="form-control" style="min-height:180px" required>${ADM.esc(post?.content || '')}</textarea></div>
          <div class="form-group"><label class="form-label">Ảnh bìa</label><div style="display:flex;gap:10px;align-items:center"><img id="blogPrev" src="${ADM.esc(cover)}" class="thumb-sm" style="width:90px;height:56px" /><input type="file" id="blogImgUp" accept="image/*" class="form-control" style="padding:7px" /></div></div>
          <label style="display:block;margin-bottom:14px"><input type="checkbox" name="is_published" ${!post || post.is_published ? 'checked' : ''} /> Xuất bản ngay</label>
          <div style="display:flex;justify-content:flex-end;gap:10px"><button type="button" class="btn btn-outline" onclick="ADM.closeModal()">Hủy</button><button type="submit" class="btn btn-primary">Lưu bài viết</button></div>
        </form>
      `, true);
      document.getElementById('blogImgUp').addEventListener('change', async (e) => {
        const urls = await ADM.uploadFiles(e.target.files, 'blog');
        if (urls[0]) { cover = urls[0]; document.getElementById('blogPrev').src = cover; }
      });
      document.getElementById('blogForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const body = { title: fd.get('title'), category: fd.get('category'), read_time: fd.get('read_time'), excerpt: fd.get('excerpt'), content: fd.get('content'), cover_image: cover, is_published: Boolean(fd.get('is_published')) };
        const r = post
          ? await ADM.api(`/api/admin/blog/${post.id}`, { method: 'PUT', body: JSON.stringify(body) })
          : await ADM.api('/api/admin/blog', { method: 'POST', body: JSON.stringify(body) });
        ADM.toast(r.message); ADM.closeModal(); renderBlog();
      });
    }
    document.getElementById('addBlogBtn').addEventListener('click', () => openBlogModal(null));
    viewRoot.querySelectorAll('[data-edit-b]').forEach(b => b.addEventListener('click', () => openBlogModal(posts.find(x => x.id === Number(b.dataset.editB)))));
    viewRoot.querySelectorAll('[data-del-b]').forEach(b => b.addEventListener('click', async () => {
      if (!confirm('Xóa bài viết này?')) return;
      const r = await ADM.api(`/api/admin/blog/${b.dataset.delB}`, { method: 'DELETE' });
      ADM.toast(r.message); renderBlog();
    }));
  }

  async function renderReviews() {
    const res = await ADM.api('/api/admin/reviews');
    const list = res.reviews || [];
    viewRoot.innerHTML = `
      <div class="panel">
        <div class="panel-head"><h3>Đánh giá sản phẩm (${list.length})</h3></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Khách hàng</th><th>Sản phẩm</th><th>Số sao</th><th>Nội dung</th><th>Ngày</th><th></th></tr></thead>
            <tbody>
              ${list.map(r => `
                <tr>
                  <td><strong>${ADM.esc(r.author_name)}</strong></td>
                  <td>${ADM.esc(r.product_name)}</td>
                  <td style="color:#c99a3b">${'★'.repeat(r.rating)}</td>
                  <td style="max-width:340px">${ADM.esc(r.comment)}</td>
                  <td style="font-size:12px;color:var(--muted)">${ADM.esc(r.created_at)}</td>
                  <td><button class="btn btn-danger btn-xs" data-del-r="${r.id}">Xóa</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
    viewRoot.querySelectorAll('[data-del-r]').forEach(b => b.addEventListener('click', async () => {
      if (!confirm('Xóa đánh giá này?')) return;
      const r = await ADM.api(`/api/admin/reviews/${b.dataset.delR}`, { method: 'DELETE' });
      ADM.toast(r.message); renderReviews();
    }));
  }

  async function renderContacts() {
    const [res, setRes] = await Promise.all([
      ADM.api('/api/admin/contacts'),
      ADM.api('/api/admin/settings')
    ]);
    const list = res.contacts || [];
    const s = setRes.settings || {};

    const toMailHref = (val = '') => {
      const v = String(val).trim();
      if (!v) return '';
      if (v.startsWith('http://') || v.startsWith('https://') || v.startsWith('mailto:')) return v;
      return `mailto:${v}`;
    };

    const curAddr = s.contact_address || '128 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh';
    const curMapUrl = s.contact_map_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(curAddr)}`;

    viewRoot.innerHTML = `
      <form id="socialContactForm" class="panel">
        <div class="panel-head">
          <div>
            <h3>Kênh liên hệ, Google Maps &amp; Mạng xã hội</h3>
            <span style="font-size:12.5px;color:var(--muted)">Chỉnh sửa địa chỉ liên thông Google Maps, Instagram, TikTok, Facebook &amp; Gmail — tự động đồng bộ ra trang Liên hệ và Footer.</span>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <a href="/contact.html" target="_blank" class="btn btn-outline btn-sm">↗ Xem trang Liên hệ</a>
            <button type="submit" class="btn btn-primary btn-sm">Lưu tất cả</button>
          </div>
        </div>

        <div style="background:#f3f7f0;border:1px solid var(--border);border-radius:12px;padding:14px;margin-bottom:16px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;flex-wrap:wrap">
            <strong style="font-size:14.5px">📍 Địa chỉ Showroom liên thông Google Maps</strong>
            <a href="${ADM.esc(curMapUrl)}" target="_blank" rel="noopener" class="btn btn-soft btn-xs">↗ Mở thử trên Google Maps</a>
          </div>
          <div class="form-grid-2">
            <div class="form-group" style="margin-bottom:8px">
              <label class="form-label">Địa chỉ hiển thị</label>
              <input name="contact_address" class="form-control" value="${ADM.esc(curAddr)}" placeholder="VD: 128 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh" />
            </div>
            <div class="form-group" style="margin-bottom:8px">
              <label class="form-label">Link Google Maps (để trống = tự tìm theo địa chỉ)</label>
              <input name="contact_map_url" class="form-control" value="${ADM.esc(s.contact_map_url || '')}" placeholder="https://maps.google.com/..." />
            </div>
          </div>
          <div class="form-group" style="margin:0">
            <label class="form-label">Link nhúng iframe Google Maps (tùy chọn — để trống = tự tạo bản đồ từ địa chỉ)</label>
            <input name="contact_map_embed" class="form-control" value="${ADM.esc(s.contact_map_embed || '')}" placeholder="https://www.google.com/maps/embed?pb=..." />
          </div>
        </div>

        <div class="form-grid-2">
          ${[
            ['social_instagram', 'social_instagram_label', 'social_instagram_icon', 'Instagram', 'https://instagram.com/lanhskin.vn', '@lanhskin.vn', s.social_instagram || ''],
            ['social_tiktok', 'social_tiktok_label', 'social_tiktok_icon', 'TikTok', 'https://tiktok.com/@lanhskin.beauty', '@lanhskin.beauty', s.social_tiktok || ''],
            ['social_facebook', 'social_facebook_label', 'social_facebook_icon', 'Facebook', 'https://facebook.com/lanhskin.vn', 'LÀNH SKIN Official', s.social_facebook || ''],
            ['social_gmail', 'social_gmail_label', 'social_gmail_icon', 'Gmail / Email', 'hello@lanhskin.vn hoặc https://mail.google.com/...', 'hello@lanhskin.vn', toMailHref(s.social_gmail || s.contact_email || '')]
          ].map(([k, lk, ik, title, ph, lph, testHref]) => `
            <div style="background:var(--cream);border:1px solid var(--border);border-radius:12px;padding:14px">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
                <strong style="font-size:14.5px">${title}</strong>
                ${testHref ? `<a href="${ADM.esc(testHref)}" target="_blank" rel="noopener" class="btn btn-soft btn-xs">↗ Mở thử</a>` : ''}
              </div>
              <div class="form-group" style="margin-bottom:8px"><label class="form-label">Đường link / Gmail</label><input name="${k}" class="form-control" value="${ADM.esc(s[k] || (k === 'social_gmail' ? (s.contact_email || '') : ''))}" placeholder="${ph}" /></div>
              <div class="form-group" style="margin-bottom:8px"><label class="form-label">Tên hiển thị</label><input name="${lk}" class="form-control" value="${ADM.esc(s[lk] || '')}" placeholder="${lph}" /></div>
              <div class="form-group" style="margin:0">
                <label class="form-label">Icon (để trống = logo chuẩn hãng, hoặc tải ảnh / gõ emoji)</label>
                <div style="display:flex;gap:6px;align-items:center">
                  <input name="${ik}" id="inp_${ik}" class="form-control" style="height:34px;flex:1" value="${ADM.esc(s[ik] || '')}" placeholder="Để trống dùng logo chuẩn" />
                  <label class="btn btn-outline btn-xs" style="height:34px;cursor:pointer">Tải ảnh<input type="file" accept="image/*" data-social-icon-up="${ik}" style="display:none" /></label>
                  <button type="button" class="btn btn-soft btn-xs" style="height:34px" data-social-icon-reset="${ik}" title="Dùng lại logo chuẩn">↺</button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </form>

      <div class="panel">
        <div class="panel-head"><h3>Tin nhắn liên hệ &amp; tư vấn từ khách (${list.length})</h3></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Khách hàng</th><th>Chủ đề</th><th>Nội dung</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
            <tbody>
              ${list.length ? list.map(c => `
                <tr>
                  <td><strong>${ADM.esc(c.name)}</strong><div style="font-size:12px;color:var(--muted)">${ADM.esc(c.email)} · ${ADM.esc(c.phone || '')}</div></td>
                  <td>${ADM.esc(c.subject)}</td>
                  <td style="max-width:340px">${ADM.esc(c.message)}</td>
                  <td><span class="badge ${c.status === 'new' ? 'b-pending' : (c.status === 'replied' ? 'b-ok' : 'b-confirmed')}">${c.status === 'new' ? 'Mới' : (c.status === 'replied' ? 'Đã phản hồi' : 'Đã đọc')}</span></td>
                  <td><button class="btn btn-soft btn-xs" data-mark-ct="${c.id}:replied">Đánh dấu đã trả lời</button></td>
                </tr>
              `).join('') : '<tr><td colspan="5" style="text-align:center;padding:28px;color:var(--muted)">Chưa có tin nhắn liên hệ nào.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>`;

    viewRoot.querySelectorAll('[data-social-icon-up]').forEach(inp => inp.addEventListener('change', async (e) => {
      try {
        const urls = await ADM.uploadFiles(e.target.files, 'brand');
        if (urls[0]) {
          document.getElementById(`inp_${inp.dataset.socialIconUp}`).value = urls[0];
          ADM.toast('Đã tải ảnh icon! Bấm "Lưu các kênh" để áp dụng.');
        }
      } catch (err) { ADM.toast(err.message, 'error'); }
    }));
    viewRoot.querySelectorAll('[data-social-icon-reset]').forEach(btn => btn.addEventListener('click', () => {
      document.getElementById(`inp_${btn.dataset.socialIconReset}`).value = '';
      ADM.toast('Đã đặt về logo chuẩn hãng! Bấm "Lưu các kênh" để áp dụng.');
    }));

    document.getElementById('socialContactForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const body = Object.fromEntries(new FormData(e.target).entries());
      const rawGmail = String(body.social_gmail || '').trim();
      const rawLabel = String(body.social_gmail_label || '').trim();
      // Always sync the visible email across Footer & Contact page!
      if (rawGmail && rawGmail.includes('@') && !rawGmail.startsWith('http')) {
        const cleanMail = rawGmail.replace(/^mailto:/i, '').trim();
        body.contact_email = cleanMail;
        if (!rawLabel || rawLabel === 'hello@lanhskin.vn') {
          body.social_gmail_label = cleanMail;
        }
      } else if (rawLabel && rawLabel.includes('@')) {
        body.contact_email = rawLabel.replace(/^mailto:/i, '').trim();
      } else if (rawLabel) {
        body.contact_email = rawLabel;
      }
      try {
        await ADM.api('/api/admin/settings', { method: 'PUT', body: JSON.stringify(body) });
        ADM.toast('Đã lưu Instagram, TikTok, Facebook & Gmail! Website đã cập nhật.');
        renderContacts();
      } catch (err) { ADM.toast(err.message, 'error'); }
    });

    viewRoot.querySelectorAll('[data-mark-ct]').forEach(b => b.addEventListener('click', async () => {
      const [id, status] = b.dataset.markCt.split(':');
      await ADM.api(`/api/admin/contacts/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      ADM.toast('Đã cập nhật trạng thái liên hệ.'); renderContacts();
    }));
  }

  // ==================== 7.4 GIFT CATALOG, USER CARDS & VIP BIRTHDAYS ====================
  async function renderGifts(subTab = 'catalog') {
    const TIER_MAP = {
      free: { lbl: 'Miễn phí', cls: 'b-ok' },
      standard: { lbl: 'Tiêu chuẩn', cls: 'b-confirmed' },
      premium: { lbl: 'Cao cấp', cls: 'b-pending' },
      luxury: { lbl: 'Luxury', cls: 'b-delivered' }
    };
    const OCC_OPTIONS = ['all', 'Tết', 'Mùa Xuân', 'Mùa Hạ', 'Mùa Thu', 'Mùa Đông', '20/10', '20/11', 'Giáng sinh', 'Halloween', 'Thất tịch', 'Sinh nhật', 'Kỷ niệm'];
    const BOX_SHAPES = [['square', 'Vuông'], ['rect', 'Chữ nhật'], ['round', 'Tròn'], ['heart', 'Trái tim'], ['hexagon', 'Lục giác'], ['bag', 'Túi quà'], ['basket', 'Giỏ Tết'], ['star', 'Ngôi sao']];
    const CARD_SHAPES = [['classic', 'Cổ điển'], ['arch', 'Vòm cửa sổ'], ['rounded', 'Bo tròn mềm'], ['heart_card', 'Trái tim'], ['ticket', 'Vé mời'], ['fold', 'Gấp đôi']];

    const headTabs = `
      <div class="toolbar" style="margin-bottom:16px">
        <div class="filter-pills">
          <button class="pill-btn ${subTab === 'catalog' ? 'active' : ''}" data-gsub="catalog">📦 Kho Hộp quà &amp; Thiệp (Miễn phí / Có phí)</button>
          <button class="pill-btn ${subTab === 'sent' ? 'active' : ''}" data-gsub="sent">💌 Thiệp khách đã tạo</button>
          <button class="pill-btn ${subTab === 'vip' ? 'active' : ''}" data-gsub="vip">🎂 Quà sinh nhật khách VIP</button>
        </div>
      </div>`;

    if (subTab === 'catalog') {
      const res = await ADM.api('/api/admin/gift-catalog');
      const items = res.items || [];
      viewRoot.innerHTML = `
        <div class="panel">
          <div class="panel-head">
            <div>
              <h3>Kho Hộp quà &amp; Thiệp mời (${items.length} mẫu)</h3>
              <span style="font-size:12.5px;color:var(--muted)">Tự thêm ảnh, chọn kiểu dáng, phân loại Miễn phí (0đ) hoặc từng mức giá, gắn dịp lễ/mùa &amp; câu đối Tết.</span>
            </div>
            <button class="btn btn-primary btn-sm" id="addGiftCatBtn">+ Thêm mẫu Hộp / Thiệp</button>
          </div>
          ${headTabs}
          <div class="table-wrap">
            <table>
              <thead><tr><th>Mẫu</th><th>Loại</th><th>Dịp / Mùa</th><th>Giá &amp; Hạng</th><th>Câu đối / Lời chúc</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
              <tbody>
                ${items.length ? items.map(it => {
                  const tr = TIER_MAP[it.tier] || TIER_MAP.standard;
                  return `
                    <tr>
                      <td>
                        <div style="display:flex;align-items:center;gap:10px">
                          ${it.image_url
                            ? `<img src="${ADM.esc(it.image_url)}" class="thumb-sm" style="width:44px;height:44px" />`
                            : `<div style="width:44px;height:44px;border-radius:8px;background:${ADM.esc(it.default_color || '#E8EFE3')};border:1px solid var(--border);display:grid;place-items:center;font-size:18px">${it.item_type === 'box' ? '🎁' : '💌'}</div>`}
                          <div><strong>${ADM.esc(it.name)}</strong><div style="font-size:11.5px;color:var(--muted)">Dáng: ${ADM.esc(it.shape)}</div></div>
                        </div>
                      </td>
                      <td>${it.item_type === 'box' ? '🎁 Hộp quà' : '💌 Thiệp'}</td>
                      <td>${it.occasion === 'all' ? 'Mọi dịp' : ADM.esc(it.occasion)}</td>
                      <td><strong>${it.price > 0 ? ADM.vnd(it.price) : 'Miễn phí'}</strong><div><span class="badge ${tr.cls}">${tr.lbl}</span></div></td>
                      <td style="max-width:220px;font-size:12px;color:var(--muted)">
                        ${it.couplet_left || it.couplet_right ? `<div>🧧 ${ADM.esc(it.couplet_left)} / ${ADM.esc(it.couplet_right)}</div>` : ''}
                        <div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${ADM.esc(it.sample_wish || '—')}</div>
                      </td>
                      <td><span class="badge ${it.is_active ? 'b-ok' : 'b-hidden'}">${it.is_active ? 'Hiển thị' : 'Ẩn'}</span></td>
                      <td>
                        <button class="btn btn-outline btn-xs" data-edit-gc="${it.id}">Sửa</button>
                        <button class="btn btn-danger btn-xs" data-del-gc="${it.id}">Xóa</button>
                      </td>
                    </tr>`;
                }).join('') : '<tr><td colspan="7" style="text-align:center;padding:28px;color:var(--muted)">Chưa có mẫu hộp quà nào.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>`;

      const openCatalogModal = (ex = null) => {
        let imgUrl = ex?.image_url || '';
        const initType = ex?.item_type || 'box';
        ADM.openModal(ex ? `Sửa mẫu: ${ex.name}` : 'Thêm mẫu Hộp quà / Thiệp mới', `
          <form id="gcForm">
            <div class="form-grid-3">
              <div class="form-group">
                <label class="form-label">Loại mẫu</label>
                <select name="item_type" id="gcType" class="form-control">
                  <option value="box" ${initType === 'box' ? 'selected' : ''}>🎁 Hộp quà</option>
                  <option value="card" ${initType === 'card' ? 'selected' : ''}>💌 Thiệp chúc</option>
                </select>
              </div>
              <div class="form-group" style="grid-column:span 2">
                <label class="form-label">Tên mẫu *</label>
                <input name="name" class="form-control" required value="${ADM.esc(ex?.name || '')}" placeholder="VD: Giỏ Quà Tết Phú Quý (Kèm Lì Xì)" />
              </div>
            </div>
            <div class="form-grid-3">
              <div class="form-group">
                <label class="form-label">Kiểu dáng</label>
                <select name="shape" id="gcShape" class="form-control">
                  ${(initType === 'card' ? CARD_SHAPES : BOX_SHAPES).map(([v, l]) => `<option value="${v}" ${ex?.shape === v ? 'selected' : ''}>${l}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Dịp / Mùa đề xuất</label>
                <select name="occasion" class="form-control">
                  ${OCC_OPTIONS.map(o => `<option value="${o}" ${(ex?.occasion || 'all') === o ? 'selected' : ''}>${o === 'all' ? 'Mọi dịp' : o}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Phân hạng giá</label>
                <select name="tier" class="form-control">
                  <option value="free" ${ex?.tier === 'free' ? 'selected' : ''}>Miễn phí</option>
                  <option value="standard" ${(!ex || ex.tier === 'standard') ? 'selected' : ''}>Tiêu chuẩn</option>
                  <option value="premium" ${ex?.tier === 'premium' ? 'selected' : ''}>Cao cấp</option>
                  <option value="luxury" ${ex?.tier === 'luxury' ? 'selected' : ''}>Luxury</option>
                </select>
              </div>
            </div>
            <div class="form-grid-3">
              <div class="form-group"><label class="form-label">Giá (VNĐ · 0 = Miễn phí)</label><input name="price" type="number" min="0" class="form-control" value="${ex?.price ?? 0}" /></div>
              <div class="form-group"><label class="form-label">Màu chủ đạo</label><input name="default_color" type="color" class="form-control" style="padding:4px" value="${ADM.esc(ex?.default_color || '#385B40')}" /></div>
              <div class="form-group"><label class="form-label">Màu nơ / viền</label><input name="ribbon_color" type="color" class="form-control" style="padding:4px" value="${ADM.esc(ex?.ribbon_color || '#D4A537')}" /></div>
            </div>
            <div class="form-group">
              <label class="form-label">Hình ảnh mẫu (tải lên hoặc dán URL)</label>
              <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
                <img id="gcImgPrev" src="${ADM.esc(imgUrl)}" style="width:58px;height:58px;object-fit:cover;border-radius:10px;border:1px solid var(--border);${imgUrl ? '' : 'display:none'}" />
                <input type="file" id="gcImgUp" accept="image/*" class="form-control" style="max-width:260px;padding:7px" />
                <input name="image_url" id="gcImgInput" class="form-control" style="flex:1" value="${ADM.esc(imgUrl)}" placeholder="Để trống nếu dùng khung màu mặc định" />
              </div>
            </div>
            <div class="form-group"><label class="form-label">Mô tả ngắn</label><input name="description" class="form-control" value="${ADM.esc(ex?.description || '')}" /></div>
            <div class="form-group"><label class="form-label">Lời chúc mẫu (tự điền khi khách chọn)</label><textarea name="sample_wish" class="form-control" style="min-height:70px">${ADM.esc(ex?.sample_wish || '')}</textarea></div>
            <div class="form-grid-3">
              <div class="form-group"><label class="form-label">Câu đối trái (Tết)</label><input name="couplet_left" class="form-control" value="${ADM.esc(ex?.couplet_left || '')}" placeholder="VD: Tân Niên Vạn Phúc" /></div>
              <div class="form-group"><label class="form-label">Câu đối phải (Tết)</label><input name="couplet_right" class="form-control" value="${ADM.esc(ex?.couplet_right || '')}" placeholder="VD: Xuân Đáo An Khang" /></div>
              <div class="form-group"><label class="form-label">Emoji trang trí kèm (dấu phẩy)</label><input name="decor_preset" class="form-control" value="${ADM.esc((ex?.decor_preset || []).join(','))}" placeholder="🧧,🌼,🌸" /></div>
            </div>
            <div class="form-grid-2">
              <div class="form-group"><label class="form-label">Thứ tự hiển thị</label><input name="sort_order" type="number" class="form-control" value="${ex?.sort_order ?? 0}" /></div>
              <div class="form-group" style="display:flex;align-items:flex-end;padding-bottom:10px"><label><input type="checkbox" name="is_active" ${!ex || ex.is_active ? 'checked' : ''} /> Hiển thị trên trang khách hàng</label></div>
            </div>
            <div style="display:flex;justify-content:flex-end;gap:10px">
              <button type="button" class="btn btn-outline" onclick="ADM.closeModal()">Hủy</button>
              <button type="submit" class="btn btn-primary">${ex ? 'Lưu cập nhật' : 'Thêm mẫu mới'}</button>
            </div>
          </form>
        `, true);

        document.getElementById('gcType').addEventListener('change', (e) => {
          const list = e.target.value === 'card' ? CARD_SHAPES : BOX_SHAPES;
          document.getElementById('gcShape').innerHTML = list.map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
        });
        document.getElementById('gcImgUp').addEventListener('change', async (e) => {
          try {
            const urls = await ADM.uploadFiles(e.target.files, 'gifts');
            if (urls[0]) {
              imgUrl = urls[0];
              document.getElementById('gcImgInput').value = imgUrl;
              const p = document.getElementById('gcImgPrev');
              p.src = imgUrl; p.style.display = 'block';
              ADM.toast('Đã tải ảnh mẫu!');
            }
          } catch (err) { ADM.toast(err.message, 'error'); }
        });
        document.getElementById('gcForm').addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const body = {
            item_type: fd.get('item_type'),
            name: fd.get('name'),
            shape: fd.get('shape'),
            occasion: fd.get('occasion'),
            tier: fd.get('tier'),
            price: Number(fd.get('price') || 0),
            default_color: fd.get('default_color'),
            ribbon_color: fd.get('ribbon_color'),
            image_url: fd.get('image_url'),
            description: fd.get('description'),
            sample_wish: fd.get('sample_wish'),
            couplet_left: fd.get('couplet_left'),
            couplet_right: fd.get('couplet_right'),
            decor_preset: String(fd.get('decor_preset') || '').split(',').map(s => s.trim()).filter(Boolean),
            sort_order: Number(fd.get('sort_order') || 0),
            is_active: Boolean(fd.get('is_active'))
          };
          try {
            const r = ex
              ? await ADM.api(`/api/admin/gift-catalog/${ex.id}`, { method: 'PUT', body: JSON.stringify(body) })
              : await ADM.api('/api/admin/gift-catalog', { method: 'POST', body: JSON.stringify(body) });
            ADM.toast(r.message); ADM.closeModal(); renderGifts('catalog');
          } catch (err) { ADM.toast(err.message, 'error'); }
        });
      };

      document.getElementById('addGiftCatBtn').addEventListener('click', () => openCatalogModal(null));
      viewRoot.querySelectorAll('[data-edit-gc]').forEach(b => b.addEventListener('click', () => openCatalogModal(items.find(x => x.id === Number(b.dataset.editGc)))));
      viewRoot.querySelectorAll('[data-del-gc]').forEach(b => b.addEventListener('click', async () => {
        if (!confirm('Xóa mẫu hộp quà / thiệp này?')) return;
        await ADM.api(`/api/admin/gift-catalog/${b.dataset.delGc}`, { method: 'DELETE' });
        ADM.toast('Đã xóa mẫu.'); renderGifts('catalog');
      }));
    } else if (subTab === 'sent') {
      const res = await ADM.api('/api/admin/gifts');
      const list = res.gifts || [];
      viewRoot.innerHTML = `
        <div class="panel">
          <div class="panel-head"><h3>Danh sách hộp quà &amp; thiệp mời khách đã tạo (${list.length})</h3></div>
          ${headTabs}
          <div class="table-wrap">
            <table>
              <thead><tr><th>Mã thiệp</th><th>Người nhận / Gửi</th><th>Dịp &amp; Mẫu</th><th>Hộp quà</th><th>Sản phẩm</th><th>Ngày tạo</th><th>Thao tác</th></tr></thead>
              <tbody>
                ${list.length ? list.map(g => `
                  <tr>
                    <td><strong style="color:var(--primary)">${ADM.esc(g.gift_code)}</strong></td>
                    <td><strong>${ADM.esc(g.recipient_name)}</strong><div style="font-size:11.5px;color:var(--muted)">Từ: ${ADM.esc(g.sender_name || '—')}</div></td>
                    <td>${ADM.esc(g.occasion)}<div style="font-size:11.5px;color:var(--muted)">${ADM.esc(g.card_title)}</div></td>
                    <td><span style="display:inline-block;width:14px;height:14px;border-radius:4px;background:${ADM.esc(g.box_color)};vertical-align:middle;margin-right:4px"></span>${ADM.esc(g.box_shape)}</td>
                    <td>${(g.items || []).length} sp · <strong>${ADM.vnd(g.total_value)}</strong></td>
                    <td style="font-size:12px;color:var(--muted)">${ADM.esc(g.created_at)}</td>
                    <td>
                      <a href="/gifts.html?view=${encodeURIComponent(g.gift_code)}" target="_blank" class="btn btn-soft btn-xs">Xem thiệp</a>
                      <button class="btn btn-danger btn-xs" data-del-gift="${g.id}">Xóa</button>
                    </td>
                  </tr>
                `).join('') : '<tr><td colspan="7" style="text-align:center;padding:28px;color:var(--muted)">Chưa có thiệp quà nào được tạo.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>`;
      viewRoot.querySelectorAll('[data-del-gift]').forEach(b => b.addEventListener('click', async () => {
        if (!confirm('Xóa thiệp quà này?')) return;
        await ADM.api(`/api/admin/gifts/${b.dataset.delGift}`, { method: 'DELETE' });
        ADM.toast('Đã xóa thiệp quà.'); renderGifts('sent');
      }));
    } else if (subTab === 'vip') {
      const res = await ADM.api('/api/admin/vip-birthdays');
      const customers = res.customers || [];
      const gifts = res.gifts || [];
      viewRoot.innerHTML = `
        <div class="panel">
          <div class="panel-head">
            <div>
              <h3>🎂 Quản lý khách hàng thân thiết VIP &amp; Ngày sinh nhật</h3>
              <span style="font-size:12.5px;color:var(--muted)">Nâng hạng VIP, cập nhật ngày sinh nhật và gửi thiệp quà + mã giảm giá VIP trực tiếp vào tài khoản khách hàng.</span>
            </div>
          </div>
          ${headTabs}
          <div class="table-wrap">
            <table>
              <thead><tr><th>Khách hàng</th><th>Hạng thành viên</th><th>Ngày sinh nhật</th><th>Đơn / Chi tiêu</th><th>Thao tác</th></tr></thead>
              <tbody>
                ${customers.map(c => `
                  <tr>
                    <td><strong>${ADM.esc(c.name)}</strong><div style="font-size:11.5px;color:var(--muted)">${ADM.esc(c.email)}</div></td>
                    <td>
                      <select class="form-control" style="height:32px;width:128px" data-vip-tier="${c.id}">
                        <option value="member" ${(!c.is_vip || c.vip_tier === 'member') ? 'selected' : ''}>Thường</option>
                        <option value="silver" ${c.vip_tier === 'silver' ? 'selected' : ''}>🥈 Silver</option>
                        <option value="gold" ${c.vip_tier === 'gold' ? 'selected' : ''}>🥇 Gold</option>
                        <option value="vip" ${c.vip_tier === 'vip' ? 'selected' : ''}>👑 VIP</option>
                      </select>
                    </td>
                    <td><input type="date" class="form-control" style="height:32px;width:148px" data-vip-bday="${c.id}" value="${ADM.esc(c.birthday || '')}" /></td>
                    <td>${c.order_count} đơn · <strong>${ADM.vnd(c.total_spent)}</strong></td>
                    <td>
                      <div style="display:flex;gap:6px;flex-wrap:wrap">
                        <button class="btn btn-outline btn-xs" data-save-vip="${c.id}">Lưu VIP</button>
                        <button class="btn btn-primary btn-xs" data-send-bday="${c.id}">🎂 Tặng quà SN</button>
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head"><h3>Quà sinh nhật VIP đã gửi (${gifts.length})</h3></div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Khách nhận</th><th>Tiêu đề &amp; Quà</th><th>Mã ưu đãi</th><th>Ngày gửi</th><th>Thao tác</th></tr></thead>
              <tbody>
                ${gifts.length ? gifts.map(g => `
                  <tr>
                    <td><strong>${ADM.esc(g.customer_name)}</strong><div style="font-size:11.5px;color:var(--muted)">${ADM.esc(g.customer_email)}</div></td>
                    <td><strong>${ADM.esc(g.title)}</strong><div style="font-size:11.5px;color:var(--muted)">${ADM.esc(g.gift_box_name)}</div></td>
                    <td><code>${ADM.esc(g.voucher_code || '—')}</code></td>
                    <td style="font-size:12px;color:var(--muted)">${ADM.esc(g.created_at)}</td>
                    <td>
                      <a href="/gifts.html?view=${encodeURIComponent(g.gift_code)}" target="_blank" class="btn btn-soft btn-xs">Xem thiệp</a>
                      <button class="btn btn-danger btn-xs" data-del-bday="${g.id}">Xóa</button>
                    </td>
                  </tr>
                `).join('') : '<tr><td colspan="5" style="text-align:center;padding:24px;color:var(--muted)">Chưa gửi quà sinh nhật VIP nào. Hãy nhấn “🎂 Tặng quà SN” ở bảng trên!</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>`;

      viewRoot.querySelectorAll('[data-save-vip]').forEach(btn => btn.addEventListener('click', async () => {
        const cid = btn.dataset.saveVip;
        const vip_tier = viewRoot.querySelector(`[data-vip-tier="${cid}"]`).value;
        const birthday = viewRoot.querySelector(`[data-vip-bday="${cid}"]`).value;
        try {
          const r = await ADM.api(`/api/admin/customers/${cid}/vip`, {
            method: 'PATCH',
            body: JSON.stringify({ vip_tier, is_vip: vip_tier !== 'member', birthday })
          });
          ADM.toast(r.message); renderGifts('vip');
        } catch (err) { ADM.toast(err.message, 'error'); }
      }));

      viewRoot.querySelectorAll('[data-send-bday]').forEach(btn => btn.addEventListener('click', () => {
        const c = customers.find(x => x.id === Number(btn.dataset.sendBday));
        if (!c) return;
        let giftImg = '';
        ADM.openModal(`🎂 Gửi quà sinh nhật VIP tới ${c.name}`, `
          <form id="bdayForm">
            <div class="form-group"><label class="form-label">Tiêu đề thiệp *</label><input name="title" class="form-control" required value="Chúc mừng sinh nhật VIP ${ADM.esc(c.name)}!" /></div>
            <div class="form-grid-2">
              <div class="form-group"><label class="form-label">Tên hộp quà tặng</label><input name="gift_box_name" class="form-control" value="Hộp Ngôi Sao Sinh Nhật VIP" /></div>
              <div class="form-group"><label class="form-label">Mã ưu đãi sinh nhật VIP</label><input name="voucher_code" class="form-control" style="text-transform:uppercase" value="SKIN20" /></div>
            </div>
            <div class="form-group"><label class="form-label">Lời chúc sinh nhật *</label><textarea name="message" class="form-control" style="min-height:90px" required>Cảm ơn ${ADM.esc(c.name)} đã luôn đồng hành cùng LÀNH SKIN! Chúc bạn tuổi mới thật nhiều sức khỏe, bình an và làn da luôn rạng rỡ tỏa sáng.</textarea></div>
            <div class="form-group">
              <label class="form-label">Ảnh đính kèm thiệp (tùy chọn)</label>
              <div style="display:flex;gap:10px;align-items:center">
                <img id="bdImgPrev" style="width:54px;height:54px;object-fit:cover;border-radius:8px;display:none;border:1px solid var(--border)" />
                <input type="file" id="bdImgUp" accept="image/*" class="form-control" style="padding:7px" />
              </div>
            </div>
            <div style="display:flex;justify-content:flex-end;gap:10px">
              <button type="button" class="btn btn-outline" onclick="ADM.closeModal()">Hủy</button>
              <button type="submit" class="btn btn-primary">🎁 Gửi quà vào tài khoản khách</button>
            </div>
          </form>
        `);
        document.getElementById('bdImgUp').addEventListener('change', async (e) => {
          try {
            const urls = await ADM.uploadFiles(e.target.files, 'gifts');
            if (urls[0]) { giftImg = urls[0]; const p = document.getElementById('bdImgPrev'); p.src = giftImg; p.style.display = 'block'; }
          } catch (err) { ADM.toast(err.message, 'error'); }
        });
        document.getElementById('bdayForm').addEventListener('submit', async (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          try {
            const r = await ADM.api('/api/admin/vip-birthdays/send', {
              method: 'POST',
              body: JSON.stringify({
                user_id: c.id,
                title: fd.get('title'),
                gift_box_name: fd.get('gift_box_name'),
                voucher_code: fd.get('voucher_code'),
                message: fd.get('message'),
                gift_image: giftImg
              })
            });
            ADM.toast(r.message); ADM.closeModal(); renderGifts('vip');
          } catch (err) { ADM.toast(err.message, 'error'); }
        });
      }));

      viewRoot.querySelectorAll('[data-del-bday]').forEach(b => b.addEventListener('click', async () => {
        if (!confirm('Xóa lịch sử quà sinh nhật này?')) return;
        await ADM.api(`/api/admin/vip-birthdays/${b.dataset.delBday}`, { method: 'DELETE' });
        ADM.toast('Đã xóa quà sinh nhật.'); renderGifts('vip');
      }));
    }

    viewRoot.querySelectorAll('[data-gsub]').forEach(b => b.addEventListener('click', () => renderGifts(b.dataset.gsub)));
  }

  // ==================== 7.45 INTERFACE EDITOR (Header, Banner, Ticker) ====================
  async function renderInterfaceEditor(activeTab = 'hero') {
    const res = await ADM.api('/api/admin/settings');
    const s = res.settings || {};
    const safeParse = (v, fb) => { try { const p = JSON.parse(v || ''); return p ?? fb; } catch { return fb; } };

    let logoUrl = s.logo_url || '';
    let bannerImg = s.banner_image || '/uploads/banners/hero-banner-1.jpg';
    let bannerImg2 = s.banner_image_secondary || '/uploads/banners/hero-banner-2.jpg';
    let promoImg = s.promo_banner_image || '/uploads/banners/hero-banner-2.jpg';
    let heroLayout = s.hero_layout || 'split_framed';
    let heroFrameMode = s.hero_frame_mode || 'framed';
    let heroFrameShape = s.hero_frame_shape || 'rounded';
    let heroFrameBorder = s.hero_frame_border || 'thin';
    let heroImgEffect = s.hero_img_effect || 'none';
    let heroFrameColor = s.hero_frame_color || '#385B40';
    let heroImgBlur = Number(s.hero_img_blur ?? 0);
    let hero3dEffect = s.hero_3d_effect || 'none';
    let heroRippleOn = s.hero_ripple_on === '1';
    let heroFontStyle = s.hero_font_style || 'editorial';
    let heroTextEffect = s.hero_text_effect || 'none';
    let heroTitleColor = s.hero_title_color || '#1E2920';
    let heroSlides = safeParse(s.hero_slides_json, []);
    if (!Array.isArray(heroSlides) || !heroSlides.length) {
      heroSlides = [{
        slogan: s.slogan || 'BEAUTY BEGINS WITH HEALTHY SKIN.',
        title: s.banner_title || 'Vẻ đẹp bắt đầu từ làn da khỏe lành',
        subtitle: s.banner_subtitle || 'Tuyển chọn mỹ phẩm thiên nhiên & dược mỹ phẩm dịu lành.',
        cta: s.banner_cta || 'Khám phá bộ sưu tập',
        link: s.banner_link || '/products.html',
        image: bannerImg,
        badge: s.hero_badge_text || '100% Chính hãng'
      }];
    }
    let customStories = safeParse(s.story_custom_items_json, []);
    if (!Array.isArray(customStories)) customStories = [];
    let homeSecs = {
      value_strip: true, story_strip: true, categories: true, skin_guide: true,
      featured: true, gift_banner: true, promo: true, bestseller: true,
      new_arrivals: true, brands: true, reviews: true, blog: true,
      ...safeParse(s.home_sections_json, {})
    };

    const HERO_LAYOUTS = [
      { id: 'split_framed', name: 'Ảnh tách khung hiện đại', brand: 'Glossier · Aesop', desc: 'Chữ bên trái, ảnh sản phẩm nằm riêng trong khung bo góc nổi bên phải.' },
      { id: 'slideshow', name: 'Slider đổi ảnh liên tục', brand: 'Sephora · Olive Young', desc: 'Nhiều banner lớn tự động chuyển đổi qua lại kèm mũi tên & chấm.' },
      { id: 'collage_editorial', name: 'Ghép 2 ảnh xếp lớp', brand: 'Rhode · Summer Fridays', desc: '2 khung ảnh lồng nhau độc đáo + nhãn kính mờ nổi bật.' },
      { id: 'arch_luxury', name: 'Khung vòm cổ điển viền vàng', brand: 'Kosas · Diptyque', desc: 'Ảnh chân dung khung vòm mềm sang trọng kèm viền vàng ánh kim.' },
      { id: 'dark_spotlight', name: 'Nền xanh đậm sang trọng', brand: 'La Mer · Sulwhasoo', desc: 'Tông xanh rừng sâu tương phản cao, chữ trắng & khung ánh vàng.' },
      { id: 'classic_overlay', name: 'Ảnh tràn màn hình truyền thống', brand: 'Chanel · Dior', desc: 'Ảnh nền phủ toàn chiều ngang với lớp mờ dịu mắt bên trái.' }
    ];

    const SEC_LABELS = {
      value_strip: 'Dải cam kết (Chính hãng / Freeship / Đổi trả)',
      story_strip: 'Dải bài viết & cẩm nang tự động lướt (dưới Hero)',
      categories: 'Danh mục skincare (trên trang chủ)',
      skin_guide: 'Các loại da & Tư vấn da',
      featured: 'Sản phẩm nổi bật',
      gift_banner: 'Banner Thiết kế hộp quà & thiệp',
      promo: 'Banner Khuyến mãi & Mã giảm giá',
      bestseller: 'Sản phẩm bán chạy',
      new_arrivals: 'Sản phẩm mới',
      brands: 'Thương hiệu nổi bật',
      reviews: 'Đánh giá khách hàng',
      blog: 'Lưới Blog chăm sóc da (cuối trang)'
    };

    viewRoot.innerHTML = `
      <form id="ifaceForm">
        <div class="panel" style="padding-bottom:14px">
          <div class="panel-head" style="margin-bottom:12px">
            <div>
              <h3>Trung tâm điều chỉnh Giao diện website</h3>
              <span style="font-size:12.5px;color:var(--muted)">Kiểm soát chi tiết Header, 6 kiểu Hero Banner thương hiệu quốc tế, Slider đổi ảnh, Dải bài viết lướt &amp; Bật/tắt mọi mục trang chủ.</span>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="btn btn-outline btn-sm" id="ifaceSaveDraftBtn">📝 Lưu nháp</button>
              <button type="button" class="btn btn-soft btn-sm" id="ifacePreviewBtn">👁 Xem trước</button>
              <button type="button" class="btn btn-outline btn-sm" id="ifacePreviewTabBtn">↗ Mở tab xem trước</button>
              <button type="submit" class="btn btn-primary btn-sm">✅ Kích hoạt &amp; Áp dụng lên web</button>
            </div>
          </div>
          <div class="filter-pills" id="ifaceTabs">
            <button type="button" class="pill-btn ${activeTab === 'hero' ? 'active' : ''}" data-itab="hero">🖼 Hero Banner (6 kiểu + Slider)</button>
            <button type="button" class="pill-btn ${activeTab === 'story' ? 'active' : ''}" data-itab="story">📰 Dải bài viết &amp; Cẩm nang lướt</button>
            <button type="button" class="pill-btn ${activeTab === 'header' ? 'active' : ''}" data-itab="header">🧭 Header &amp; Chữ chạy</button>
            <button type="button" class="pill-btn ${activeTab === 'sections' ? 'active' : ''}" data-itab="sections">🧩 Banner KM &amp; Bật/tắt mục</button>
          </div>
        </div>

        <!-- TAB 1: HERO BANNER -->
        <div class="panel" data-ipanel="hero" style="display:${activeTab === 'hero' ? 'block' : 'none'}">
          <div class="panel-head">
            <div>
              <h3>Chọn kiểu giao diện Hero Banner đề xuất (chuẩn thương hiệu quốc tế)</h3>
              <span style="font-size:12px;color:var(--muted)">Nhấn vào từng thẻ để chọn kiểu — có thể bấm “Xem trước bản nháp” ngay phía trên để thử trước khi lưu!</span>
            </div>
          </div>
          <div class="hero-layout-grid" id="heroLayoutPicker" style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:18px">
            ${HERO_LAYOUTS.map(l => {
              const isLive = (s.hero_layout || 'split_framed') === l.id;
              const isSel = heroLayout === l.id;
              return `
                <div class="hero-layout-card" data-hl-card="${l.id}" style="border:2px solid ${isSel ? 'var(--primary)' : 'var(--border)'};background:${isSel ? '#f2f7ef' : '#fff'};border-radius:14px;padding:13px;display:grid;gap:6px;transition:all .16s">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
                    <strong style="font-size:13.5px;color:var(--ink)">${ADM.esc(l.name)}</strong>
                    ${isLive ? '<span class="badge b-ok">✓ Đang áp dụng</span>' : (isSel ? '<span class="badge b-confirmed">Đang chọn</span>' : '')}
                  </div>
                  <span style="font-size:11px;color:var(--primary);font-weight:600">Phong cách: ${ADM.esc(l.brand)}</span>
                  <span style="font-size:11.5px;color:var(--muted);line-height:1.4">${ADM.esc(l.desc)}</span>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">
                    <button type="button" class="btn btn-outline btn-xs" data-hl-preview="${l.id}">👁 Xem trước</button>
                    <button type="button" class="btn btn-soft btn-xs" data-hl="${l.id}">${isSel ? 'Đã chọn' : 'Chọn chỉnh'}</button>
                    <button type="button" class="btn btn-primary btn-xs" data-hl-activate="${l.id}">${isLive ? 'Đang chạy' : 'Kích hoạt'}</button>
                  </div>
                </div>`;
            }).join('')}
          </div>

          <div class="form-grid-3">
            <div class="form-group">
              <label class="form-label">Nhãn nhỏ nổi trên ảnh (Badge)</label>
              <input name="hero_badge_text" class="form-control" value="${ADM.esc(s.hero_badge_text || 'Botanical Skincare')}" />
            </div>
            <div class="form-group">
              <label class="form-label">Nút phụ bên cạnh CTA</label>
              <input name="hero_secondary_cta" class="form-control" value="${ADM.esc(s.hero_secondary_cta ?? 'Xem danh mục')}" />
            </div>
            <div class="form-group">
              <label class="form-label">Link nút phụ</label>
              <input name="hero_secondary_link" class="form-control" value="${ADM.esc(s.hero_secondary_link || '/categories.html')}" />
            </div>
          </div>

          <div class="form-grid-3" style="background:var(--cream);padding:12px 14px;border-radius:12px;margin-bottom:16px">
            <div class="form-group" style="margin:0;display:flex;align-items:center">
              <label style="font-weight:600"><input type="checkbox" name="hero_autoplay" ${s.hero_autoplay !== '0' ? 'checked' : ''} /> Tự động đổi slide ảnh qua lại</label>
            </div>
            <div class="form-group" style="margin:0">
              <label class="form-label">Tốc độ đổi slide (ms)</label>
              <input name="hero_autoplay_ms" type="number" min="2000" max="15000" step="500" class="form-control" value="${ADM.esc(s.hero_autoplay_ms || '4500')}" />
            </div>
            <div class="form-group" style="margin:0">
              <label class="form-label">Độ mờ nền phủ (kiểu tràn màn hình / slider): <strong id="heroOvLbl">${Math.round(Number(s.hero_overlay_opacity ?? 0.72) * 100)}%</strong></label>
              <input name="hero_overlay_opacity" type="range" min="0.2" max="0.95" step="0.05" value="${ADM.esc(s.hero_overlay_opacity ?? '0.72')}" style="width:100%" />
            </div>
          </div>

          <div class="form-group" style="background:#f8faf6;border:1px solid var(--border);border-radius:12px;padding:12px 14px;margin-bottom:16px">
            <label class="form-label">Ảnh phụ (dùng riêng cho kiểu “Ghép 2 ảnh xếp lớp” — Rhode / Summer Fridays)</label>
            <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
              <img id="ifBanner2Prev" src="${ADM.esc(bannerImg2)}" class="thumb-sm" style="width:76px;height:52px" />
              <input type="file" id="ifBanner2Up" accept="image/*" class="form-control" style="max-width:280px;padding:7px" />
            </div>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px">
            <h4 style="margin:0">Danh sách Slide ảnh Hero (${heroSlides.length} slide — đổi qua đổi lại)</h4>
            <button type="button" class="btn btn-primary btn-xs" id="addHeroSlideBtn">+ Thêm Slide ảnh mới</button>
          </div>
          <div id="heroSlidesEditor" style="display:grid;gap:12px"></div>

          <!-- ARTISTIC IMAGE FRAME, SHAPE, BORDER & EFFECT STUDIO -->
          <div style="margin-top:20px;background:linear-gradient(155deg,#f6faf3,#eef4ea);border:1.5px solid var(--border);border-radius:16px;padding:18px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:14px">
              <div>
                <h4 style="margin:0;font-size:15.5px;color:var(--primary)">🎨 Tùy chỉnh Khung ảnh, Hình dáng &amp; Hiệu ứng Hero Banner</h4>
                <span style="font-size:12px;color:var(--muted)">Chọn bỏ khung / không khung, vuông, chữ nhật, giọt nước, loang mực, loang nước, nhỏ giọt, viền ren, dây leo &amp; ảnh mờ — xem trước trực tiếp ngay bên phải!</span>
              </div>
              <button type="button" class="btn btn-primary btn-xs" id="applyFrameNowBtn">✅ Lưu &amp; Áp dụng kiểu khung này</button>
            </div>

            <div style="display:grid;grid-template-columns:1.35fr 0.85fr;gap:18px;align-items:start">
              <div style="display:grid;gap:14px">
                <div>
                  <label class="form-label">1. Chế độ khung</label>
                  <div class="filter-pills" id="hfModeBtns">
                    <button type="button" class="pill-btn ${heroFrameMode !== 'frameless' ? 'active' : ''}" data-hfm="framed">🖼 Bỏ vô khung</button>
                    <button type="button" class="pill-btn ${heroFrameMode === 'frameless' ? 'active' : ''}" data-hfm="frameless">✨ Không có khung (tự do)</button>
                  </div>
                </div>

                <div>
                  <label class="form-label">2. Hình dáng ảnh / mặt nạ cắt</label>
                  <div class="filter-pills" id="hfShapeBtns" style="gap:6px">
                    ${[
                      ['square', '▢ Vuông'],
                      ['rect', '▭ Chữ nhật ngang'],
                      ['portrait', '▯ Chữ nhật đứng'],
                      ['rounded', '⬭ Bo góc mềm'],
                      ['arch', '⌒ Khung vòm'],
                      ['circle', '◯ Hình tròn'],
                      ['droplet', '💧 Giọt nước'],
                      ['ink', '🖋 Loang mực'],
                      ['watercolor', '🎨 Loang nước'],
                      ['drip', '💦 Nhỏ giọt']
                    ].map(([id, lbl]) => `<button type="button" class="pill-btn ${heroFrameShape === id ? 'active' : ''}" data-hfs="${id}">${lbl}</button>`).join('')}
                  </div>
                </div>

                <div>
                  <label class="form-label">3. Đường viền trang trí</label>
                  <div class="filter-pills" id="hfBorderBtns" style="gap:6px">
                    ${[
                      ['none', 'Không viền'],
                      ['thin', 'Viền mỏng'],
                      ['gold', '✨ Viền vàng'],
                      ['double', '═ Viền đôi'],
                      ['lace', '🎀 Viền ren'],
                      ['vine', '🌿 Dây leo hoa lá']
                    ].map(([id, lbl]) => `<button type="button" class="pill-btn ${heroFrameBorder === id ? 'active' : ''}" data-hfb="${id}">${lbl}</button>`).join('')}
                  </div>
                </div>

                <div>
                  <label class="form-label">4. Hiệu ứng ảnh (mờ / loang / kính)</label>
                  <div class="filter-pills" id="hfFxBtns" style="gap:6px">
                    ${[
                      ['none', 'Sắc nét'],
                      ['blur_soft', '🌫 Ảnh mờ dịu'],
                      ['blur_edge', '☁️ Mờ viền loang'],
                      ['bleed_ink', '🖋 Loang mực mờ'],
                      ['bleed_water', '💧 Loang nước mờ'],
                      ['glass', '🧊 Mờ kính sương']
                    ].map(([id, lbl]) => `<button type="button" class="pill-btn ${heroImgEffect === id ? 'active' : ''}" data-hfx="${id}">${lbl}</button>`).join('')}
                  </div>
                </div>

                <div class="form-grid-2">
                  <div class="form-group" style="margin:0">
                    <label class="form-label">Màu viền / ren / dây leo</label>
                    <input type="color" id="hfColorInput" class="form-control" style="padding:4px;height:38px" value="${ADM.esc(heroFrameColor)}" />
                  </div>
                  <div class="form-group" style="margin:0">
                    <label class="form-label">Độ mờ ảnh: <strong id="hfBlurVal">${heroImgBlur}px</strong></label>
                    <input type="range" id="hfBlurInput" min="0" max="10" step="1" value="${heroImgBlur}" style="width:100%;margin-top:8px" />
                  </div>
                </div>

                <div>
                  <label class="form-label">5. Hiệu ứng ảnh 3D động</label>
                  <div class="filter-pills" id="hf3dBtns" style="gap:6px">
                    ${[
                      ['none', 'Phẳng tĩnh'],
                      ['float3d', '🧊 Lơ lửng 3D'],
                      ['tilt_mouse', '🖱 Nghiêng theo chuột'],
                      ['flip_glow', '✨ Lắc 3D ánh lướt'],
                      ['parallax', '📚 Nổi khối sâu']
                    ].map(([id, lbl]) => `<button type="button" class="pill-btn ${hero3dEffect === id ? 'active' : ''}" data-h3d="${id}">${lbl}</button>`).join('')}
                  </div>
                </div>

                <label style="font-weight:600;font-size:13px;background:#fff;padding:10px 12px;border-radius:10px;border:1px solid var(--border);display:inline-flex;align-items:center;gap:8px;cursor:pointer">
                  <input type="checkbox" id="hfRippleCheck" ${heroRippleOn ? 'checked' : ''} /> 🌊 Bật hiệu ứng <strong>vòng nước loang ra</strong> đồng tâm quanh ảnh
                </label>

                <div>
                  <label class="form-label">6. Kiểu chữ tiêu đề Hero (đẹp &amp; lạ — hỗ trợ đầy đủ tiếng Việt)</label>
                  <div class="filter-pills" id="hfFontBtns" style="gap:6px">
                    ${[
                      ['editorial', 'Editorial Sang'],
                      ['display', 'Vogue Display'],
                      ['modern', 'Hiện đại Nét'],
                      ['script', 'Viết tay Mềm'],
                      ['art', 'Nghệ thuật Lạ'],
                      ['classic', 'Cổ điển Nghiêng']
                    ].map(([id, lbl]) => `<button type="button" class="pill-btn hero-font-${id} ${heroFontStyle === id ? 'active' : ''}" data-hfont="${id}" style="font-size:13px">${lbl}</button>`).join('')}
                  </div>
                </div>

                <div>
                  <label class="form-label">7. Hiệu ứng &amp; màu chữ tiêu đề Hero</label>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
                    <div class="filter-pills" id="hfTextFxBtns" style="gap:6px">
                      ${[
                        ['none', 'Sắc nét'],
                        ['shadow_soft', 'Bóng nổi 3D'],
                        ['gradient', 'Chuyển sắc'],
                        ['outline', 'Viền rỗng'],
                        ['glow', 'Phát sáng'],
                        ['ink_wash', 'Loang mực']
                      ].map(([id, lbl]) => `<button type="button" class="pill-btn ${heroTextEffect === id ? 'active' : ''}" data-htfx="${id}">${lbl}</button>`).join('')}
                    </div>
                    <input type="color" id="hfTitleColorInput" title="Màu chữ tiêu đề" style="width:40px;height:34px;border:1px solid var(--border);border-radius:8px;cursor:pointer" value="${ADM.esc(heroTitleColor || '#1E2920')}" />
                  </div>
                </div>
              </div>

              <div style="background:#fff;border:1px solid var(--border);border-radius:14px;padding:18px;text-align:center">
                <div style="font-size:11.5px;font-weight:700;color:var(--primary);text-transform:uppercase;letter-spacing:.08em;margin-bottom:8px">Xem trước trực tiếp khung ảnh &amp; chữ</div>
                <div id="hfTitleLivePreview" style="font-size:22px;line-height:1.25;margin-bottom:10px;min-height:36px"></div>
                <div id="hfLivePreviewBox" style="padding:26px 18px;display:flex;align-items:center;justify-content:center;min-height:250px;background:var(--cream);border-radius:12px;overflow:visible"></div>
                <div style="margin-top:12px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
                  <a href="/index.html" target="_blank" class="btn btn-outline btn-xs">↗ Mở xem trang chủ thật</a>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- TAB 2: STORY STRIP / FEATURED ARTICLES -->
        <div class="panel" data-ipanel="story" style="display:${activeTab === 'story' ? 'block' : 'none'}">
          <div class="panel-head">
            <div>
              <h3>Dải “Bài viết &amp; Cẩm nang nổi bật” (nằm dưới Hero Banner, trên Danh mục)</h3>
              <span style="font-size:12px;color:var(--muted)">Tự động lướt từng bài &amp; nâng ảnh nổi khi khách nhấp vào. Bạn có thể tự thêm/sửa/xóa các thẻ nổi bật tại đây!</span>
            </div>
            <button type="button" class="btn btn-soft btn-xs" id="jumpBlogMgrBtn">↗ Mở quản lý Blog đầy đủ</button>
          </div>

          <div class="form-grid-3" style="margin-bottom:14px">
            <div class="form-group" style="display:flex;align-items:center">
              <label style="font-weight:600"><input type="checkbox" name="story_strip_enabled" ${s.story_strip_enabled !== '0' ? 'checked' : ''} /> Hiện dải bài viết lướt trên trang chủ</label>
            </div>
            <div class="form-group">
              <label class="form-label">Tiêu đề dải bài viết</label>
              <input name="story_strip_title" class="form-control" value="${ADM.esc(s.story_strip_title || 'Bài viết & Cẩm nang nổi bật')}" />
            </div>
            <div class="form-group">
              <label class="form-label">Tốc độ tự lướt (ms)</label>
              <input name="story_strip_speed" type="number" min="1800" max="12000" step="200" class="form-control" value="${ADM.esc(s.story_strip_speed || '3500')}" />
            </div>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:18px;background:var(--cream);padding:12px 16px;border-radius:10px;margin-bottom:16px">
            <label><input type="checkbox" name="story_include_blog" ${s.story_include_blog !== '0' ? 'checked' : ''} /> Tự động đưa các bài trong <strong>Blog chăm sóc da</strong> vào</label>
            <label><input type="checkbox" name="story_include_promo" ${s.story_include_promo !== '0' ? 'checked' : ''} /> Tự động đưa thẻ <strong>Khuyến mãi</strong> vào</label>
            <label><input type="checkbox" name="story_include_gifts" ${s.story_include_gifts !== '0' ? 'checked' : ''} /> Tự động đưa thẻ <strong>Xưởng Quà &amp; Thiệp</strong> vào</label>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px">
            <h4 style="margin:0">Thẻ bài viết / Cẩm nang tự thêm riêng (${customStories.length} thẻ)</h4>
            <button type="button" class="btn btn-primary btn-xs" id="addCustomStoryBtn">+ Thêm thẻ bài viết nổi bật</button>
          </div>
          <div id="customStoryEditor" style="display:grid;gap:10px"></div>
        </div>

        <!-- TAB 3: HEADER -->
        <div class="panel" data-ipanel="header" style="display:${activeTab === 'header' ? 'block' : 'none'}">
          <div class="panel-head"><h3>Header, Logo &amp; Thanh thông báo đầu trang</h3></div>
          <div class="form-grid-3">
            <div class="form-group"><label class="form-label">Tên thương hiệu</label><input name="brand_name" class="form-control" value="${ADM.esc(s.brand_name || 'LÀNH SKIN')}" /></div>
            <div class="form-group"><label class="form-label">Phụ đề Header</label><input name="brand_subtitle" class="form-control" value="${ADM.esc(s.brand_subtitle || 'BEAUTY & SKINCARE')}" /></div>
            <div class="form-group"><label class="form-label">Slogan mặc định</label><input name="slogan" class="form-control" value="${ADM.esc(s.slogan || '')}" /></div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:18px;background:var(--cream);padding:12px 16px;border-radius:10px;margin-bottom:14px">
            <label><input type="checkbox" name="header_show_announcement" ${s.header_show_announcement !== '0' ? 'checked' : ''} /> Hiển thị thanh thông báo đầu trang</label>
            <label><input type="checkbox" name="header_show_search" ${s.header_show_search !== '0' ? 'checked' : ''} /> Hiển thị ô tìm kiếm trên Header</label>
          </div>
          <div class="form-grid-3">
            <div class="form-group"><label class="form-label">Nội dung thanh đầu trang</label><input name="announcement_text" class="form-control" value="${ADM.esc(s.announcement_text || '')}" /></div>
            <div class="form-group">
              <label class="form-label">Chế độ dòng đầu trang</label>
              <select name="header_ticker_mode" class="form-control">
                <option value="static" ${s.header_ticker_mode !== 'marquee' ? 'selected' : ''}>Đứng yên</option>
                <option value="marquee" ${s.header_ticker_mode === 'marquee' ? 'selected' : ''}>Chạy chữ lặp lại</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Tốc độ chạy chữ</label>
              <select name="header_ticker_speed" class="form-control">
                <option value="slow" ${s.header_ticker_speed === 'slow' ? 'selected' : ''}>Chậm dịu mắt</option>
                <option value="medium" ${(!s.header_ticker_speed || s.header_ticker_speed === 'medium') ? 'selected' : ''}>Vừa phải</option>
                <option value="fast" ${s.header_ticker_speed === 'fast' ? 'selected' : ''}>Nhanh</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label">Logo Header &amp; Footer</label>
            <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
              <img id="ifLogoPrev" src="${ADM.esc(logoUrl || '/uploads/brand/lanh-skin-logo.jpg')}" class="thumb-sm" style="width:62px;height:62px;border-radius:50%" />
              <input type="file" id="ifLogoUp" accept="image/*" class="form-control" style="max-width:300px;padding:7px" />
            </div>
          </div>
        </div>

        <!-- TAB 4: PROMO BANNER & SECTION VISIBILITY -->
        <div class="panel" data-ipanel="sections" style="display:${activeTab === 'sections' ? 'block' : 'none'}">
          <div class="panel-head"><h3>Banner Khuyến mãi &amp; Bật / Tắt từng mục trên trang chủ</h3></div>
          <div class="form-grid-2" style="margin-bottom:20px">
            <div>
              <div class="form-group"><label class="form-label">Tiêu đề Banner Khuyến mãi</label><input name="promo_banner_title" class="form-control" value="${ADM.esc(s.promo_banner_title || '')}" /></div>
              <div class="form-group"><label class="form-label">Mô tả khuyến mãi</label><textarea name="promo_banner_subtitle" class="form-control">${ADM.esc(s.promo_banner_subtitle || '')}</textarea></div>
              <div class="form-group"><label class="form-label">Nút CTA khuyến mãi</label><input name="promo_banner_cta" class="form-control" value="${ADM.esc(s.promo_banner_cta || '')}" /></div>
            </div>
            <div>
              <label class="form-label">Ảnh Banner Khuyến mãi</label>
              <img id="ifPromoPrev" src="${ADM.esc(promoImg)}" style="width:100%;height:175px;object-fit:cover;border-radius:10px;border:1px solid var(--border);margin-bottom:8px" />
              <input type="file" id="ifPromoUp" accept="image/*" class="form-control" style="padding:7px" />
            </div>
          </div>

          <h4 style="margin:0 0 10px">Kiểm soát ẩn / hiện các khu vực trên trang chủ</h4>
          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;background:var(--cream);padding:16px;border-radius:12px">
            ${Object.entries(SEC_LABELS).map(([k, lbl]) => `
              <label style="font-size:13px"><input type="checkbox" data-hsec="${k}" ${homeSecs[k] !== false ? 'checked' : ''} /> ${lbl}</label>
            `).join('')}
          </div>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:8px">
          <button type="button" class="btn btn-outline" id="ifaceSaveDraftBtn2">📝 Lưu nháp</button>
          <button type="button" class="btn btn-soft" id="ifacePreviewBtn2">👁 Xem trước bản nháp</button>
          <button type="submit" class="btn btn-primary">✅ Kích hoạt &amp; Áp dụng lên web</button>
        </div>
      </form>
    `;

    // Sub-tab switching
    viewRoot.querySelectorAll('#ifaceTabs [data-itab]').forEach(btn => btn.addEventListener('click', () => {
      viewRoot.querySelectorAll('#ifaceTabs [data-itab]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      viewRoot.querySelectorAll('[data-ipanel]').forEach(p => {
        p.style.display = p.dataset.ipanel === btn.dataset.itab ? 'block' : 'none';
      });
    }));

    // Hero layout picker: Select, Preview, or Activate directly
    const syncHeroCards = () => {
      viewRoot.querySelectorAll('#heroLayoutPicker [data-hl-card]').forEach(card => {
        const id = card.dataset.hlCard;
        const isSel = id === heroLayout;
        card.style.borderColor = isSel ? 'var(--primary)' : 'var(--border)';
        card.style.background = isSel ? '#f2f7ef' : '#fff';
        const selBtn = card.querySelector('[data-hl]');
        if (selBtn) selBtn.textContent = isSel ? 'Đã chọn' : 'Chọn chỉnh';
      });
    };
    viewRoot.querySelectorAll('#heroLayoutPicker [data-hl]').forEach(btn => btn.addEventListener('click', () => {
      heroLayout = btn.dataset.hl;
      syncHeroCards();
      ADM.toast(`Đã chọn kiểu "${HERO_LAYOUTS.find(x => x.id === heroLayout)?.name}"! Bấm Xem trước hoặc Kích hoạt để áp dụng.`);
    }));
    viewRoot.querySelectorAll('#heroLayoutPicker [data-hl-preview]').forEach(btn => btn.addEventListener('click', () => {
      const targetLayout = btn.dataset.hlPreview;
      const draft = { ...collectDraft(), hero_layout: targetLayout };
      localStorage.setItem('lanhskin_settings_preview', JSON.stringify(draft));
      openLivePreview('/index.html?settings_preview=1', `👁 Xem trước kiểu: ${HERO_LAYOUTS.find(x => x.id === targetLayout)?.name || targetLayout}`);
    }));
    viewRoot.querySelectorAll('#heroLayoutPicker [data-hl-activate]').forEach(btn => btn.addEventListener('click', async () => {
      heroLayout = btn.dataset.hlActivate;
      try {
        await ADM.api('/api/admin/settings', { method: 'PUT', body: JSON.stringify({ ...collectDraft(), hero_layout: heroLayout }) });
        ADM.toast(`✅ Đã kích hoạt & áp dụng kiểu "${HERO_LAYOUTS.find(x => x.id === heroLayout)?.name}" lên web khách hàng!`);
        renderInterfaceEditor('hero');
      } catch (err) { ADM.toast(err.message, 'error'); }
    }));

    // Hero slides editor
    const drawHeroSlides = () => {
      const box = document.getElementById('heroSlidesEditor');
      box.innerHTML = heroSlides.map((sl, i) => `
        <div style="background:#fff;border:1px solid var(--border);border-radius:12px;padding:12px;display:grid;grid-template-columns:120px 1fr auto;gap:12px;align-items:start">
          <div>
            <img src="${ADM.esc(sl.image || '/uploads/banners/hero-banner-1.jpg')}" style="width:120px;height:86px;object-fit:cover;border-radius:8px;border:1px solid var(--border);display:block;margin-bottom:6px" />
            <label class="btn btn-outline btn-xs" style="width:100%;cursor:pointer">Đổi ảnh<input type="file" accept="image/*" data-hs-up="${i}" style="display:none" /></label>
          </div>
          <div style="display:grid;gap:6px">
            <div class="form-grid-2">
              <input class="form-control" style="height:34px" placeholder="Slogan nhỏ" value="${ADM.esc(sl.slogan || '')}" data-hs="${i}:slogan" />
              <input class="form-control" style="height:34px" placeholder="Nhãn nổi (VD: 100% Chính hãng)" value="${ADM.esc(sl.badge || '')}" data-hs="${i}:badge" />
            </div>
            <input class="form-control" style="height:36px;font-weight:600" placeholder="Tiêu đề Slide *" value="${ADM.esc(sl.title || '')}" data-hs="${i}:title" />
            <input class="form-control" style="height:34px" placeholder="Mô tả ngắn" value="${ADM.esc(sl.subtitle || '')}" data-hs="${i}:subtitle" />
            <div class="form-grid-2">
              <input class="form-control" style="height:34px" placeholder="Chữ trên nút CTA" value="${ADM.esc(sl.cta || '')}" data-hs="${i}:cta" />
              <input class="form-control" style="height:34px" placeholder="Link nút (VD: /products.html)" value="${ADM.esc(sl.link || '/products.html')}" data-hs="${i}:link" />
            </div>
          </div>
          <div style="display:grid;gap:6px">
            <button type="button" class="btn btn-outline btn-xs" data-hs-mv="${i}:-1" ${i === 0 ? 'disabled' : ''}>↑</button>
            <button type="button" class="btn btn-outline btn-xs" data-hs-mv="${i}:1" ${i === heroSlides.length - 1 ? 'disabled' : ''}>↓</button>
            <button type="button" class="btn btn-danger btn-xs" data-hs-rm="${i}" ${heroSlides.length <= 1 ? 'disabled' : ''}>✕</button>
          </div>
        </div>
      `).join('');

      box.querySelectorAll('[data-hs]').forEach(inp => inp.addEventListener('input', () => {
        const [idx, k] = inp.dataset.hs.split(':');
        heroSlides[Number(idx)][k] = inp.value;
      }));
      box.querySelectorAll('[data-hs-up]').forEach(inp => inp.addEventListener('change', async (e) => {
        try {
          const u = await ADM.uploadFiles(e.target.files, 'banners');
          if (u[0]) { heroSlides[Number(inp.dataset.hsUp)].image = u[0]; drawHeroSlides(); renderAdminFramePreview(); ADM.toast('Đã tải ảnh Slide Hero!'); }
        } catch (err) { ADM.toast(err.message, 'error'); }
      }));
      box.querySelectorAll('[data-hs-mv]').forEach(btn => btn.addEventListener('click', () => {
        const [iStr, dStr] = btn.dataset.hsMv.split(':');
        const i = Number(iStr), j = i + Number(dStr);
        if (j < 0 || j >= heroSlides.length) return;
        [heroSlides[i], heroSlides[j]] = [heroSlides[j], heroSlides[i]];
        drawHeroSlides();
      }));
      box.querySelectorAll('[data-hs-rm]').forEach(btn => btn.addEventListener('click', () => {
        heroSlides.splice(Number(btn.dataset.hsRm), 1);
        drawHeroSlides();
      }));
    };
    drawHeroSlides();

    document.getElementById('addHeroSlideBtn').addEventListener('click', () => {
      heroSlides.push({
        slogan: 'LÀNH SKIN · NEW COLLECTION',
        title: 'Ưu đãi đặc biệt mùa lễ hội',
        subtitle: 'Chăm sóc da thiên nhiên dịu nhẹ cho từng khoảnh khắc tỏa sáng.',
        cta: 'Khám phá ngay',
        link: '/products.html',
        image: '/uploads/banners/hero-banner-2.jpg',
        badge: 'Mới nhất'
      });
      drawHeroSlides();
    });

    // Custom Story Strip Slides editor
    const drawCustomStories = () => {
      const box = document.getElementById('customStoryEditor');
      if (!customStories.length) {
        box.innerHTML = `<div style="font-size:12.5px;color:var(--muted);padding:12px;background:var(--cream);border-radius:10px">Chưa có thẻ tự thêm riêng. Hiện dải lướt đang tự lấy các bài từ <strong>Blog chăm sóc da</strong>, <strong>Khuyến mãi</strong> và <strong>Quà &amp; Thiệp</strong>. Bấm “+ Thêm thẻ bài viết nổi bật” để chèn thêm bất kỳ bài/ảnh/thông báo nào!</div>`;
        return;
      }
      box.innerHTML = customStories.map((it, i) => `
        <div style="background:#fff;border:1px solid var(--border);border-radius:12px;padding:12px;display:grid;grid-template-columns:100px 1fr auto;gap:12px;align-items:start">
          <div>
            <img src="${ADM.esc(it.cover_image || '/uploads/banners/hero-banner-1.jpg')}" style="width:100px;height:74px;object-fit:cover;border-radius:8px;border:1px solid var(--border);display:block;margin-bottom:6px" />
            <label class="btn btn-outline btn-xs" style="width:100%;cursor:pointer">Đổi ảnh<input type="file" accept="image/*" data-cs-up="${i}" style="display:none" /></label>
          </div>
          <div style="display:grid;gap:6px">
            <div class="form-grid-3">
              <input class="form-control" style="height:34px" placeholder="Danh mục / Nhãn" value="${ADM.esc(it.category || '')}" data-cs="${i}:category" />
              <input class="form-control" style="height:34px" placeholder="Tag phụ (VD: Mới / Hot)" value="${ADM.esc(it.read_time || '')}" data-cs="${i}:read_time" />
              <input class="form-control" style="height:34px" placeholder="Link đích (/blog.html)" value="${ADM.esc(it.url || '')}" data-cs="${i}:url" />
            </div>
            <input class="form-control" style="height:36px;font-weight:600" placeholder="Tiêu đề thẻ bài viết *" value="${ADM.esc(it.title || '')}" data-cs="${i}:title" />
            <input class="form-control" style="height:34px" placeholder="Nội dung ngắn khi nhấp nâng ảnh lên" value="${ADM.esc(it.excerpt || '')}" data-cs="${i}:excerpt" />
          </div>
          <button type="button" class="btn btn-danger btn-xs" data-cs-rm="${i}">✕</button>
        </div>
      `).join('');
      box.querySelectorAll('[data-cs]').forEach(inp => inp.addEventListener('input', () => {
        const [idx, k] = inp.dataset.cs.split(':');
        customStories[Number(idx)][k] = inp.value;
        if (k === 'excerpt') customStories[Number(idx)].content = inp.value;
      }));
      box.querySelectorAll('[data-cs-up]').forEach(inp => inp.addEventListener('change', async (e) => {
        try {
          const u = await ADM.uploadFiles(e.target.files, 'blog');
          if (u[0]) { customStories[Number(inp.dataset.csUp)].cover_image = u[0]; drawCustomStories(); ADM.toast('Đã tải ảnh thẻ bài viết!'); }
        } catch (err) { ADM.toast(err.message, 'error'); }
      }));
      box.querySelectorAll('[data-cs-rm]').forEach(btn => btn.addEventListener('click', () => {
        customStories.splice(Number(btn.dataset.csRm), 1);
        drawCustomStories();
      }));
    };
    drawCustomStories();

    document.getElementById('addCustomStoryBtn').addEventListener('click', () => {
      customStories.unshift({
        title: 'Bí quyết dưỡng da rạng rỡ đón lễ hội',
        category: 'Cẩm nang nổi bật',
        read_time: 'Mới',
        cover_image: '/uploads/banners/hero-banner-1.jpg',
        excerpt: 'Tổng hợp các bước chăm da dịu nhẹ giúp nền da căng bóng suốt ngày dài.',
        content: 'Tổng hợp các bước chăm da dịu nhẹ giúp nền da căng bóng suốt ngày dài.',
        url: '/blog.html'
      });
      drawCustomStories();
    });

    document.getElementById('jumpBlogMgrBtn').addEventListener('click', () => switchView('blog'));

    // Artistic Frame Studio live preview
    const renderAdminFramePreview = () => {
      const box = document.getElementById('hfLivePreviewBox');
      if (!box) return;
      const img = heroSlides[0]?.image || bannerImg || '/uploads/banners/hero-banner-1.jpg';
      const svgDefs = `
        <svg width="0" height="0" style="position:absolute;pointer-events:none">
          <defs>
            <clipPath id="hfClipInk" clipPathUnits="objectBoundingBox"><path d="M0.11,0.14 C0.22,0.02 0.48,0.07 0.65,0.03 C0.82,-0.01 0.96,0.16 0.94,0.34 C0.99,0.52 0.93,0.74 0.81,0.86 C0.72,0.96 0.56,0.92 0.43,0.97 C0.28,1.02 0.11,0.92 0.06,0.75 C-0.01,0.56 0.01,0.27 0.11,0.14 Z"/></clipPath>
            <clipPath id="hfClipWatercolor" clipPathUnits="objectBoundingBox"><path d="M0.08,0.22 C0.14,0.05 0.36,0.02 0.54,0.05 C0.74,0.01 0.92,0.12 0.95,0.30 C1.01,0.48 0.95,0.70 0.86,0.85 C0.76,0.98 0.54,0.94 0.38,0.97 C0.20,0.99 0.05,0.86 0.04,0.68 C0.01,0.52 0.02,0.36 0.08,0.22 Z"/></clipPath>
            <clipPath id="hfClipDrip" clipPathUnits="objectBoundingBox"><path d="M0.05,0.05 Q0.5,0 0.95,0.05 Q0.98,0.48 0.95,0.72 C0.92,0.76 0.88,0.72 0.86,0.82 C0.84,0.92 0.78,0.92 0.76,0.80 C0.74,0.70 0.68,0.72 0.66,0.88 C0.64,1.0 0.55,1.0 0.53,0.86 C0.51,0.74 0.44,0.72 0.41,0.82 C0.38,0.94 0.31,0.94 0.29,0.80 C0.27,0.70 0.20,0.72 0.18,0.84 C0.16,0.92 0.10,0.90 0.08,0.78 C0.04,0.64 0.02,0.34 0.05,0.05 Z"/></clipPath>
          </defs>
        </svg>`;
      const sc = (cx, cy, r = 13) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="rgba(255,253,249,0.96)" stroke="${ADM.esc(heroFrameColor)}" stroke-width="1.2"/><circle cx="${cx}" cy="${cy}" r="${Math.max(2.5, r * 0.34)}" fill="rgba(160,145,132,0.22)" stroke="${ADM.esc(heroFrameColor)}" stroke-width="0.9"/>`;
      const topBot = Array.from({ length: 14 }).map((_, i) => { const x = 32 + i * 26; return sc(x, 16, 12.5) + sc(x, 304, 12.5); }).join('');
      const leftRight = Array.from({ length: 10 }).map((_, i) => { const y = 40 + i * 26; return sc(16, y, 12.5) + sc(384, y, 12.5); }).join('');
      const lace = `<svg viewBox="0 0 400 320" class="hf-lace-garment" preserveAspectRatio="none"><rect x="18" y="18" width="364" height="284" rx="18" fill="none" stroke="rgba(255,253,249,0.96)" stroke-width="11"/><rect x="22" y="22" width="356" height="276" rx="14" fill="none" stroke="${ADM.esc(heroFrameColor)}" stroke-width="1.3" stroke-dasharray="3 4"/>${topBot}${leftRight}${sc(20, 20, 14)}${sc(380, 20, 14)}${sc(20, 300, 14)}${sc(380, 300, 14)}</svg>`;
      const vine = `<svg viewBox="0 0 400 340" class="hf-deco-overlay" preserveAspectRatio="none"><path d="M18,220 C8,120 18,45 92,22 C135,10 185,18 225,10" fill="none" stroke="${ADM.esc(heroFrameColor)}" stroke-width="4" stroke-linecap="round"/><path d="M382,120 C392,220 382,295 308,318 C265,330 215,322 175,330" fill="none" stroke="${ADM.esc(heroFrameColor)}" stroke-width="4" stroke-linecap="round"/><g fill="#6D9B6E"><ellipse cx="28" cy="148" rx="16" ry="8" transform="rotate(-35 28 148)"/><ellipse cx="22" cy="96" rx="17" ry="8" transform="rotate(28 22 96)"/><ellipse cx="64" cy="36" rx="16" ry="8" transform="rotate(-18 64 36)"/><ellipse cx="372" cy="192" rx="16" ry="8" transform="rotate(-35 372 192)"/><ellipse cx="378" cy="244" rx="17" ry="8" transform="rotate(28 378 244)"/><ellipse cx="336" cy="304" rx="16" ry="8" transform="rotate(-18 336 304)"/></g><circle cx="44" cy="60" r="7" fill="#F6C8D4"/><circle cx="356" cy="280" r="7" fill="#F6C8D4"/></svg>`;
      const deco = heroFrameBorder === 'lace' ? lace : (heroFrameBorder === 'vine' ? vine : '');
      const ripHtml = (heroRippleOn || heroImgEffect === 'bleed_water')
        ? `<div class="hf-ripple-layer"><span class="hf-ripple-ring r1"></span><span class="hf-ripple-ring r2"></span><span class="hf-ripple-ring r3"></span></div>` : '';
      const d3Cls = hero3dEffect && hero3dEffect !== 'none' ? `hf-3d-${hero3dEffect}` : '';

      const titlePrev = document.getElementById('hfTitleLivePreview');
      if (titlePrev) {
        titlePrev.className = `hero-font-${heroFontStyle} ${heroTextEffect !== 'none' ? `hero-tfx-${heroTextEffect}` : ''}`;
        titlePrev.style.color = heroTextEffect === 'gradient' || heroTextEffect === 'outline' ? '' : heroTitleColor;
        titlePrev.textContent = heroSlides[0]?.title || 'Vẻ đẹp bắt đầu từ làn da khỏe lành';
      }
      box.innerHTML = `${svgDefs}
        <div class="hf-stage ${heroFrameMode === 'frameless' ? 'hf-frameless' : 'hf-framed'} hf-wrap-${heroFrameShape} hf-fx-${heroImgEffect} ${d3Cls}" style="max-width:240px;--hf-color:${ADM.esc(heroFrameColor)};--hf-blur:${heroImgBlur}">
          ${ripHtml}
          <div class="hf-img-box hf-shape-${heroFrameShape} hf-border-${heroFrameBorder}">
            <img src="${ADM.esc(img)}" alt="Preview" />
          </div>
          ${deco}
        </div>`;
    };
    renderAdminFramePreview();

    viewRoot.querySelectorAll('#hfModeBtns [data-hfm]').forEach(btn => btn.addEventListener('click', () => {
      heroFrameMode = btn.dataset.hfm;
      viewRoot.querySelectorAll('#hfModeBtns [data-hfm]').forEach(b => b.classList.toggle('active', b.dataset.hfm === heroFrameMode));
      renderAdminFramePreview();
    }));
    viewRoot.querySelectorAll('#hfShapeBtns [data-hfs]').forEach(btn => btn.addEventListener('click', () => {
      heroFrameShape = btn.dataset.hfs;
      viewRoot.querySelectorAll('#hfShapeBtns [data-hfs]').forEach(b => b.classList.toggle('active', b.dataset.hfs === heroFrameShape));
      renderAdminFramePreview();
    }));
    viewRoot.querySelectorAll('#hfBorderBtns [data-hfb]').forEach(btn => btn.addEventListener('click', () => {
      heroFrameBorder = btn.dataset.hfb;
      viewRoot.querySelectorAll('#hfBorderBtns [data-hfb]').forEach(b => b.classList.toggle('active', b.dataset.hfb === heroFrameBorder));
      renderAdminFramePreview();
    }));
    viewRoot.querySelectorAll('#hfFxBtns [data-hfx]').forEach(btn => btn.addEventListener('click', () => {
      heroImgEffect = btn.dataset.hfx;
      viewRoot.querySelectorAll('#hfFxBtns [data-hfx]').forEach(b => b.classList.toggle('active', b.dataset.hfx === heroImgEffect));
      renderAdminFramePreview();
    }));
    document.getElementById('hfColorInput').addEventListener('input', (e) => {
      heroFrameColor = e.target.value;
      renderAdminFramePreview();
    });
    document.getElementById('hfBlurInput').addEventListener('input', (e) => {
      heroImgBlur = Number(e.target.value || 0);
      document.getElementById('hfBlurVal').textContent = `${heroImgBlur}px`;
      renderAdminFramePreview();
    });
    viewRoot.querySelectorAll('#hf3dBtns [data-h3d]').forEach(btn => btn.addEventListener('click', () => {
      hero3dEffect = btn.dataset.h3d;
      viewRoot.querySelectorAll('#hf3dBtns [data-h3d]').forEach(b => b.classList.toggle('active', b.dataset.h3d === hero3dEffect));
      renderAdminFramePreview();
    }));
    document.getElementById('hfRippleCheck').addEventListener('change', (e) => {
      heroRippleOn = e.target.checked;
      renderAdminFramePreview();
    });
    viewRoot.querySelectorAll('#hfFontBtns [data-hfont]').forEach(btn => btn.addEventListener('click', () => {
      heroFontStyle = btn.dataset.hfont;
      viewRoot.querySelectorAll('#hfFontBtns [data-hfont]').forEach(b => b.classList.toggle('active', b.dataset.hfont === heroFontStyle));
      renderAdminFramePreview();
    }));
    viewRoot.querySelectorAll('#hfTextFxBtns [data-htfx]').forEach(btn => btn.addEventListener('click', () => {
      heroTextEffect = btn.dataset.htfx;
      viewRoot.querySelectorAll('#hfTextFxBtns [data-htfx]').forEach(b => b.classList.toggle('active', b.dataset.htfx === heroTextEffect));
      renderAdminFramePreview();
    }));
    document.getElementById('hfTitleColorInput').addEventListener('input', (e) => {
      heroTitleColor = e.target.value;
      renderAdminFramePreview();
    });
    document.getElementById('applyFrameNowBtn').addEventListener('click', async () => {
      try {
        const r = await ADM.api('/api/admin/settings', { method: 'PUT', body: JSON.stringify(collectDraft()) });
        localStorage.removeItem('lanhskin_settings_preview');
        ADM.toast('✅ Đã lưu & áp dụng kiểu khung, ren, vòng nước, 3D & kiểu chữ lên website!');
        console.info('Saved hero settings:', r.settings.hero_layout, r.settings.hero_frame_shape, r.settings.hero_frame_border);
      } catch (err) { ADM.toast(err.message, 'error'); }
    });

    const form = document.getElementById('ifaceForm');
    form.querySelector('input[name="hero_overlay_opacity"]')?.addEventListener('input', (e) => {
      document.getElementById('heroOvLbl').textContent = `${Math.round(Number(e.target.value) * 100)}%`;
    });

    const collectDraft = () => {
      const fd = new FormData(form);
      const b = Object.fromEntries(fd.entries());
      b.logo_url = logoUrl;
      b.banner_image = heroSlides[0]?.image || bannerImg;
      b.banner_image_secondary = bannerImg2;
      b.banner_title = heroSlides[0]?.title || s.banner_title || '';
      b.banner_subtitle = heroSlides[0]?.subtitle || s.banner_subtitle || '';
      b.banner_cta = heroSlides[0]?.cta || s.banner_cta || '';
      b.banner_link = heroSlides[0]?.link || '/products.html';
      b.promo_banner_image = promoImg;
      b.hero_layout = heroLayout;
      b.hero_frame_mode = heroFrameMode;
      b.hero_frame_shape = heroFrameShape;
      b.hero_frame_border = heroFrameBorder;
      b.hero_img_effect = heroImgEffect;
      b.hero_frame_color = heroFrameColor;
      b.hero_img_blur = String(heroImgBlur);
      b.hero_3d_effect = hero3dEffect;
      b.hero_ripple_on = heroRippleOn ? '1' : '0';
      b.hero_font_style = heroFontStyle;
      b.hero_text_effect = heroTextEffect;
      b.hero_title_color = heroTitleColor;
      b.hero_autoplay = fd.get('hero_autoplay') ? '1' : '0';
      b.hero_slides_json = JSON.stringify(heroSlides);
      b.story_strip_enabled = fd.get('story_strip_enabled') ? '1' : '0';
      b.story_include_blog = fd.get('story_include_blog') ? '1' : '0';
      b.story_include_promo = fd.get('story_include_promo') ? '1' : '0';
      b.story_include_gifts = fd.get('story_include_gifts') ? '1' : '0';
      b.story_custom_items_json = JSON.stringify(customStories);
      b.header_show_announcement = fd.get('header_show_announcement') ? '1' : '0';
      b.header_show_search = fd.get('header_show_search') ? '1' : '0';
      const secObj = {};
      form.querySelectorAll('[data-hsec]').forEach(cb => { secObj[cb.dataset.hsec] = cb.checked; });
      b.home_sections_json = JSON.stringify(secObj);
      return b;
    };

    const triggerPreview = (newTab = false) => {
      localStorage.setItem('lanhskin_settings_preview', JSON.stringify(collectDraft()));
      if (newTab) window.open('/index.html?settings_preview=1', '_blank');
      else openLivePreview('/index.html?settings_preview=1', '👁 Xem trước Giao diện website (Bản nháp)');
    };
    const saveDraft = () => {
      localStorage.setItem('lanhskin_settings_preview', JSON.stringify(collectDraft()));
      ADM.toast('📝 Đã lưu nháp giao diện! Bấm "Xem trước" để kiểm tra hoặc "Kích hoạt & Áp dụng" để đưa lên web.');
    };
    document.getElementById('ifaceSaveDraftBtn').addEventListener('click', saveDraft);
    document.getElementById('ifaceSaveDraftBtn2').addEventListener('click', saveDraft);
    document.getElementById('ifacePreviewBtn').addEventListener('click', () => triggerPreview(false));
    document.getElementById('ifacePreviewBtn2').addEventListener('click', () => triggerPreview(false));
    document.getElementById('ifacePreviewTabBtn').addEventListener('click', () => triggerPreview(true));

    document.getElementById('ifLogoUp').addEventListener('change', async (e) => {
      const u = await ADM.uploadFiles(e.target.files, 'brand');
      if (u[0]) { logoUrl = u[0]; document.getElementById('ifLogoPrev').src = logoUrl; }
    });
    document.getElementById('ifBanner2Up').addEventListener('change', async (e) => {
      const u = await ADM.uploadFiles(e.target.files, 'banners');
      if (u[0]) { bannerImg2 = u[0]; document.getElementById('ifBanner2Prev').src = bannerImg2; }
    });
    document.getElementById('ifPromoUp').addEventListener('change', async (e) => {
      const u = await ADM.uploadFiles(e.target.files, 'banners');
      if (u[0]) { promoImg = u[0]; document.getElementById('ifPromoPrev').src = promoImg; }
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const r = await ADM.api('/api/admin/settings', { method: 'PUT', body: JSON.stringify(collectDraft()) });
        localStorage.removeItem('lanhskin_settings_preview');
        document.getElementById('sideBrand').textContent = r.settings.brand_name || 'LÀNH SKIN';
        if (r.settings.logo_url) document.getElementById('sideLogo').src = r.settings.logo_url;
        ADM.toast('✅ Đã kích hoạt & áp dụng toàn bộ Giao diện, Hero Banner & Bài viết lướt lên web khách hàng!');
        const curTab = viewRoot.querySelector('#ifaceTabs .pill-btn.active')?.dataset.itab || 'hero';
        renderInterfaceEditor(curTab);
      } catch (err) { ADM.toast(err.message, 'error'); }
    });
  }

  // ==================== 7.46 SOCIAL MEDIA LINKS ====================
  async function renderSocials() {
    const res = await ADM.api('/api/admin/settings');
    const s = res.settings || {};
    viewRoot.innerHTML = `
      <form id="socialForm" class="panel" style="max-width:760px">
        <div class="panel-head">
          <div>
            <h3>Kết nối Mạng xã hội (Instagram, TikTok, Facebook)</h3>
            <span style="font-size:12.5px;color:var(--muted)">Dán đường link thật vào từng ứng dụng — khách hàng bấm trực tiếp được ở trang Liên hệ và Footer.</span>
          </div>
          <button type="submit" class="btn btn-primary btn-sm">Lưu đường link</button>
        </div>
        ${[
          ['social_instagram', 'social_instagram_label', '📸 Instagram', 'https://instagram.com/lanhskin.vn', '@lanhskin.vn'],
          ['social_tiktok', 'social_tiktok_label', '🎵 TikTok', 'https://tiktok.com/@lanhskin.beauty', '@lanhskin.beauty'],
          ['social_facebook', 'social_facebook_label', '📘 Facebook', 'https://facebook.com/lanhskin.vn', 'LÀNH SKIN Official']
        ].map(([k, lk, title, ph, lph]) => `
          <div style="background:var(--cream);border:1px solid var(--border);border-radius:12px;padding:16px;margin-bottom:14px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
              <strong style="font-size:15px">${title}</strong>
              ${s[k] ? `<a href="${ADM.esc(s[k])}" target="_blank" rel="noopener" class="btn btn-soft btn-xs">↗ Mở thử</a>` : ''}
            </div>
            <div class="form-grid-2">
              <div class="form-group" style="margin:0"><label class="form-label">Đường link (URL)</label><input name="${k}" class="form-control" value="${ADM.esc(s[k] || '')}" placeholder="${ph}" /></div>
              <div class="form-group" style="margin:0"><label class="form-label">Tên hiển thị ngắn</label><input name="${lk}" class="form-control" value="${ADM.esc(s[lk] || '')}" placeholder="${lph}" /></div>
            </div>
          </div>
        `).join('')}
        <div style="display:flex;justify-content:flex-end;gap:10px">
          <a href="/contact.html" target="_blank" class="btn btn-outline btn-sm">Xem trên trang Liên hệ</a>
          <button type="submit" class="btn btn-primary btn-sm">Lưu thay đổi</button>
        </div>
      </form>
    `;
    document.getElementById('socialForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const body = Object.fromEntries(new FormData(e.target).entries());
      const r = await ADM.api('/api/admin/settings', { method: 'PUT', body: JSON.stringify(body) });
      ADM.toast('Đã lưu đường link Instagram, TikTok, Facebook!');
    });
  }

  // ==================== 7.47 ADMIN PERMISSIONS (GMAIL RBAC) ====================
  const PERM_LABELS = {
    dashboard: 'Dashboard thống kê',
    products: 'Quản lý sản phẩm',
    categories: 'Quản lý danh mục',
    orders: 'Quản lý đơn hàng',
    customers: 'Quản lý khách hàng',
    coupons: 'Khuyến mãi / Mã giảm giá',
    blog: 'Blog chăm sóc da',
    reviews: 'Đánh giá sản phẩm',
    contacts: 'Tin nhắn liên hệ & MXH',
    gifts: 'Quà & Thiệp mời',
    interface: 'Điều chỉnh Giao diện',
    themes: 'Nền động & Trang trí',
    permissions: 'Phân quyền Admin',
    settings: 'Cài đặt website'
  };

  async function renderPermissions() {
    let data;
    try {
      data = await ADM.api('/api/admin/users');
    } catch (e) {
      viewRoot.innerHTML = `<div class="panel"><h3>${ADM.esc(e.message)}</h3></div>`;
      return;
    }
    const admins = data.admins || [];
    viewRoot.innerHTML = `
      <div class="panel">
        <div class="panel-head">
          <div>
            <h3>Phân quyền truy cập Admin theo Gmail (${admins.length} tài khoản)</h3>
            <span style="font-size:12.5px;color:var(--muted)">Thêm Gmail nhân viên/cộng sự và chọn đúng những mục họ được phép quản lý.</span>
          </div>
          <button class="btn btn-primary btn-sm" id="addAdminUserBtn">+ Thêm Gmail phân quyền</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Tên</th><th>Email / Gmail</th><th>Quyền được cấp</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
            <tbody>
              ${admins.map(a => `
                <tr>
                  <td><strong>${ADM.esc(a.name)}</strong></td>
                  <td><code>${ADM.esc(a.email)}</code></td>
                  <td style="max-width:340px">
                    ${(a.permissions || []).includes('*')
                      ? '<span class="badge b-delivered">Toàn quyền (Super Admin)</span>'
                      : (a.permissions || []).map(p => `<span class="badge b-ok" style="margin:2px">${ADM.esc(PERM_LABELS[p] || p)}</span>`).join('')}
                  </td>
                  <td><span class="badge ${a.is_active ? 'b-ok' : 'b-hidden'}">${a.is_active ? 'Hoạt động' : 'Tạm khóa'}</span></td>
                  <td>
                    ${a.email === 'admin@lanhskin.vn' ? '<span style="font-size:12px;color:var(--muted)">Tài khoản gốc</span>' : `
                      <button class="btn btn-outline btn-xs" data-edit-adm="${a.id}">Sửa quyền</button>
                      <button class="btn btn-danger btn-xs" data-del-adm="${a.id}">Xóa</button>
                    `}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    function openAdminUserModal(existing = null) {
      const curPerms = new Set(existing?.permissions || ['orders', 'products']);
      ADM.openModal(existing ? `Chỉnh quyền: ${existing.email}` : 'Thêm Gmail phân quyền Admin', `
        <form id="admUserForm">
          <div class="form-grid-2">
            <div class="form-group"><label class="form-label">Tên hiển thị *</label><input name="name" class="form-control" required value="${ADM.esc(existing?.name || '')}" placeholder="VD: Nhân viên CSKH" /></div>
            <div class="form-group"><label class="form-label">Gmail / Email *</label><input name="email" type="email" class="form-control" required ${existing ? 'disabled' : ''} value="${ADM.esc(existing?.email || '')}" placeholder="nhanvien@gmail.com" /></div>
          </div>
          <div class="form-grid-2">
            <div class="form-group"><label class="form-label">${existing ? 'Mật khẩu mới (để trống nếu giữ nguyên)' : 'Mật khẩu đăng nhập *'}</label><input name="password" type="password" class="form-control" ${existing ? '' : 'required minlength="6"'} placeholder="Ít nhất 6 ký tự" /></div>
            <div class="form-group" style="display:flex;align-items:flex-end;padding-bottom:10px"><label><input type="checkbox" name="is_active" ${!existing || existing.is_active ? 'checked' : ''} /> Cho phép đăng nhập</label></div>
          </div>
          <div class="form-group">
            <label class="form-label">Chọn các mục được phép truy cập:</label>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:12px;background:var(--cream);border-radius:10px">
              ${Object.entries(PERM_LABELS).map(([k, lbl]) => `
                <label style="font-size:12.5px"><input type="checkbox" name="perm" value="${k}" ${curPerms.has(k) ? 'checked' : ''} /> ${lbl}</label>
              `).join('')}
            </div>
          </div>
          <div style="display:flex;justify-content:flex-end;gap:10px">
            <button type="button" class="btn btn-outline" onclick="ADM.closeModal()">Hủy</button>
            <button type="submit" class="btn btn-primary">${existing ? 'Lưu quyền' : 'Tạo & Cấp quyền'}</button>
          </div>
        </form>
      `, true);
      document.getElementById('admUserForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const permissions = fd.getAll('perm');
        const body = {
          name: fd.get('name'),
          email: existing ? existing.email : fd.get('email'),
          password: fd.get('password'),
          is_active: Boolean(fd.get('is_active')),
          permissions
        };
        try {
          const r = existing
            ? await ADM.api(`/api/admin/users/${existing.id}`, { method: 'PUT', body: JSON.stringify(body) })
            : await ADM.api('/api/admin/users', { method: 'POST', body: JSON.stringify(body) });
          ADM.toast(r.message); ADM.closeModal(); renderPermissions();
        } catch (err) { ADM.toast(err.message, 'error'); }
      });
    }

    document.getElementById('addAdminUserBtn').addEventListener('click', () => openAdminUserModal(null));
    viewRoot.querySelectorAll('[data-edit-adm]').forEach(b => b.addEventListener('click', () => openAdminUserModal(admins.find(x => x.id === Number(b.dataset.editAdm)))));
    viewRoot.querySelectorAll('[data-del-adm]').forEach(b => b.addEventListener('click', async () => {
      if (!confirm('Xóa tài khoản Admin này?')) return;
      const r = await ADM.api(`/api/admin/users/${b.dataset.delAdm}`, { method: 'DELETE' });
      ADM.toast(r.message); renderPermissions();
    }));
  }

  // ==================== 7.5 BACKGROUND THEMES & DECORATIONS ====================
  const EFFECT_LABELS = {
    mixed_tet: 'Tết: Pháo hoa vàng đỏ 2 bên rìa + hoa đào & sao kim tuyến',
    tet: 'Tết: Pháo hoa vàng đỏ 2 bên rìa + hoa đào & sao kim tuyến',
    spring: 'Xuân: Cánh hoa anh đào + bướm pastel vỗ cánh bay lượn',
    tet_blossoms: 'Xuân: Cánh hoa anh đào + bướm pastel vỗ cánh bay lượn',
    summer: 'Hạ: Chùm tia nắng vàng góc phải + bọt nắng mềm',
    summer_sun: 'Hạ: Chùm tia nắng vàng góc phải + bọt nắng mềm',
    autumn: 'Thu: Lá phong đỏ cam bay xiên theo đợt gió ngang',
    autumn_leaves: 'Thu: Lá phong đỏ cam bay xiên theo đợt gió ngang',
    winter: 'Đông: Bông tuyết tinh thể 6 cánh sắc nét xoay chậm',
    snow: 'Đông: Bông tuyết tinh thể 6 cánh sắc nét xoay chậm',
    christmas: 'Noel: Tuyết mềm + ngôi sao vàng ánh nến nhấp nháy',
    halloween: 'Halloween: Đàn dơi vỗ cánh + khói tím cam sát đáy + đom đóm',
    vulan: 'Vu Lan: Cánh sen hồng kèm quầng sáng vàng bay LÊN cao',
    thanksgiving: 'Lễ Tạ Ơn: Lá sồi vàng đồng ấm áp rơi nghiêng',
    women_2010: '20/10: Hoa hồng nhung + dải lụa ánh champagne uốn lượn',
    roses: '20/10: Hoa hồng nhung + dải lụa ánh champagne uốn lượn',
    teacher_2011: '20/11: Cánh hoa hướng dương vàng + tia sáng ngọc lam',
    women_0803: '08/03: Cụm nụ lavender tím + cánh mẫu đơn hồng tím',
    valentine: '14/02 Valentine: Cánh hồng đỏ rơi + tim ruby bay LÊN',
    love_520: '20/05 (520): Trái tim hồng đào + bọt ánh sáng trôi lên',
    qixi: 'Thất Tịch (7/7 ÂL): Đèn Khổng Minh bay LÊN + mưa sao băng',
    national_0209: '02/09 Quốc Khánh: Pháo hoa + sao vàng 5 cánh & lụa đỏ',
    midautumn: 'Trung Thu: Bánh trung thu + thỏ cầm đèn nhảy + trăng rằm',
    lanterns: 'Đèn lồng Khổng Minh & ánh vàng',
    sparkles: 'Lấp lánh ánh vàng',
    leaves: 'Lá xanh thiên nhiên',
    none: 'Không hiệu ứng động'
  };

  function themePreviewCss(t) {
    if (t.bg_type === 'image' && t.bg_image) {
      const ov = Number(t.bg_overlay_opacity ?? 0.25);
      return `linear-gradient(rgba(255,250,244,${ov}), rgba(255,250,244,${ov})), url('${t.bg_image}') center/cover no-repeat`;
    }
    if (t.bg_type === 'color') return t.bg_color_start || '#F5F7F1';
    return `linear-gradient(145deg, ${t.bg_color_start || '#FFF9F0'} 0%, ${t.bg_color_end || '#FBECE0'} 100%)`;
  }

  const THEME_CAT_LABELS = {
    festival: '🎉 Lễ hội',
    season: '🌤 4 Mùa',
    anime: '🌸 Anime',
    gothic: '🥀 Gothic',
    cotrang: '🪭 Cổ trang',
    cute: '🎀 Dễ thương',
    character: '🐱 Nhân vật',
    landscape: '🌲 Cảnh quan',
    custom: '✨ Tự tạo'
  };

  const COLOR_PALETTES = [
    { name: 'Xuân Tết Đỏ Vàng', s: '#FFF9F0', e: '#FBECE0', a: '#B8332A', g: '#D4A537', sh: '#FFF9F0,#FCEEE2,#FFF3DC,#FBE7E3' },
    { name: 'Xanh Lành Thiên Nhiên', s: '#F5F7F1', e: '#E8EFE3', a: '#385B40', g: '#A8B99A', sh: '#F5F7F1,#E8EFE3,#F0F4EB,#EDF3EA' },
    { name: 'Anime Sakura Pastel', s: '#FFEAF3', e: '#DDE9FF', a: '#D15B8C', g: '#F2C166', sh: '#FFEBF4,#E2ECFF,#FFF1E6,#F2E5FF' },
    { name: 'Gothic Hồng Đen', s: '#2A1D2D', e: '#4A2438', a: '#C84B78', g: '#D8B26B', sh: '#2D1E32,#4A2438,#231A2D,#3D1E33' },
    { name: 'Cổ Trang Thủy Mặc', s: '#F5F0E6', e: '#E5EADF', a: '#7D4F35', g: '#C9A24B', sh: '#F6F1E6,#E4EADF,#EFE6D8,#EAEFE9' },
    { name: 'Kawaii Kẹo Ngọt', s: '#FFF4F7', e: '#EEF8F2', a: '#E07A9B', g: '#F4C95D', sh: '#FFF3F7,#EEF8F2,#FFF9E6,#F3EEFF' },
    { name: 'Ngân Hà Thất Tịch', s: '#F2F0FA', e: '#FCEEF5', a: '#6C56A8', g: '#E2B864', sh: '#EFEBF8,#FCEEF5,#EBF2FC,#F8EEFA' },
    { name: 'Đồi Thông Đà Lạt', s: '#EDF4EF', e: '#DFEAE2', a: '#2F573B', g: '#B8C9A9', sh: '#EEF5F0,#DCE8DF,#EAF0EE,#F3F6EE' },
    { name: 'Hoàng Hôn Biển Hạ', s: '#FFFDF2', e: '#EAF6F6', a: '#2D7D8A', g: '#E5B24C', sh: '#FFFDF2,#E9F6F7,#FFF6E3,#EDF8F4' },
    { name: 'Noel Giáng Sinh', s: '#F4F8F6', e: '#FAECEE', a: '#B02A30', g: '#C9A243', sh: '#F3F8F5,#FAF0F0,#FBF6E9,#EEF6F2' }
  ];

  async function renderThemes(catFilter = '') {
    const res = await ADM.api(`/api/admin/themes${catFilter ? '?category=' + catFilter : ''}`);
    const list = res.themes || [];

    viewRoot.innerHTML = `
      <div class="panel">
        <div class="panel-head">
          <div>
            <h3>Kho nền động đa phong cách (${list.length} mẫu)</h3>
            <span style="font-size:12.5px;color:var(--muted)">Đủ phong cách 4 mùa, lễ hội, anime, gothic, cổ trang, dễ thương, nhân vật, cảnh quan. Hiển thị hiệu ứng trên TẤT CẢ các trang! Bảng màu nền loang &amp; dây đèn màu tách riêng hoàn toàn.</span>
          </div>
          <button class="btn btn-primary btn-sm" id="addThemeBtn">+ Thêm nền mới</button>
        </div>

        <div class="toolbar">
          <div class="filter-pills">
            ${[['', 'Tất cả'], ['festival', '🎉 Lễ hội'], ['season', '🌤 4 Mùa'], ['anime', '🌸 Anime'], ['gothic', '🥀 Gothic'], ['cotrang', '🪭 Cổ trang'], ['cute', '🎀 Dễ thương'], ['character', '🐱 Nhân vật'], ['landscape', '🌲 Cảnh quan'], ['custom', '✨ Tùy chỉnh']].map(([k, lbl]) =>
              `<button class="pill-btn ${catFilter === k ? 'active' : ''}" data-tcat="${k}">${lbl}</button>`
            ).join('')}
          </div>
        </div>

        <div class="theme-grid">
          ${list.map(t => `
            <div class="theme-card ${t.is_active ? 'active' : ''}">
              <div class="theme-preview" style="background:${ADM.esc(themePreviewCss(t))}">
                ${t.is_active ? '<span class="theme-preview-badge">✓ Đang áp dụng</span>' : ''}
                ${t.color_shift ? '<span style="position:absolute;top:10px;left:10px;background:rgba(255,255,255,0.88);color:#385B40;font-size:10.5px;font-weight:600;padding:2px 8px;border-radius:999px">🌈 Nền loang</span>' : ''}
                ${t.show_lights ? `<span style="position:absolute;top:10px;right:${t.is_active ? '110px' : '10px'};background:rgba(255,255,255,0.88);color:#8f6a29;font-size:10.5px;font-weight:600;padding:2px 8px;border-radius:999px">💡 Đèn màu</span>` : ''}
                ${t.show_lanterns ? `<span style="position:absolute;bottom:8px;left:12px;font-size:19px">🏮</span>` : ''}
                ${t.show_corners ? `<span style="position:absolute;bottom:8px;right:12px;font-size:17px">🌸🌼</span>` : ''}
                <div style="font-size:22px">${ADM.esc((t.custom_symbols || '✨').split(',').slice(0, 4).join(' '))}</div>
                ${t.show_greeting && t.greeting_text ? `<div style="font-size:10.5px;background:${ADM.esc(t.accent_color || '#B8332A')};color:#fff;padding:2px 8px;border-radius:999px;max-width:92%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${ADM.esc(t.greeting_text)}</div>` : ''}
              </div>
              <div class="theme-body">
                <div>
                  <strong style="font-size:15px">${ADM.esc(t.name)}</strong>
                  <div style="font-size:12px;color:var(--muted);margin-top:2px">${ADM.esc(EFFECT_LABELS[t.effect_type] || t.effect_type)}</div>
                </div>
                <div class="theme-chips">
                  <span class="theme-chip">${ADM.esc(THEME_CAT_LABELS[t.category] || '✨ Tự tạo')}</span>
                  <span class="theme-chip">Mật độ: ${t.particle_count}</span>
                  ${t.color_shift ? '<span class="theme-chip">🌈 Loang động</span>' : ''}
                  ${t.show_lights ? '<span class="theme-chip">💡 Đèn bật</span>' : '<span class="theme-chip">Đèn tắt</span>'}
                  ${t.show_lanterns ? '<span class="theme-chip">🏮 Đèn lồng</span>' : ''}
                </div>
                <div style="display:flex;gap:6px;margin-top:auto;flex-wrap:wrap">
                  ${t.is_active
                    ? `<a href="/index.html" target="_blank" class="btn btn-soft btn-xs" style="flex:1">↗ Xem trên web</a>`
                    : `<button class="btn btn-primary btn-xs" style="flex:1" data-act-theme="${t.id}">Kích hoạt</button>`}
                  <button class="btn btn-outline btn-xs" data-edit-theme="${t.id}">Tùy chỉnh</button>
                  ${!t.is_active ? `<button class="btn btn-danger btn-xs" data-del-theme="${t.id}">Xóa</button>` : ''}
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    viewRoot.querySelectorAll('[data-tcat]').forEach(b => b.addEventListener('click', () => renderThemes(b.dataset.tcat)));

    function openThemeModal(existing = null) {
      let bgImage = existing?.bg_image || '';
      let decorItems = existing ? JSON.parse(JSON.stringify(existing.decor_items || [])) : [];
      ADM.openModal(existing ? `Tùy chỉnh nền: ${existing.name}` : 'Thêm nền & trang trí mới', `
        <form id="themeForm">
          <div id="themeLivePreview" class="theme-modal-preview"></div>
          <div class="form-grid-3">
            <div class="form-group">
              <label class="form-label">Tên mẫu nền *</label>
              <input name="name" class="form-control" required value="${ADM.esc(existing?.name || '')}" placeholder="VD: Tết Bính Ngọ An Khang" />
            </div>
            <div class="form-group">
              <label class="form-label">Nhóm chủ đề</label>
              <select name="category" class="form-control">
                <option value="festival" ${(!existing || existing.category === 'festival') ? 'selected' : ''}>🎉 Lễ hội</option>
                <option value="season" ${existing?.category === 'season' ? 'selected' : ''}>🌤 4 Mùa</option>
                <option value="anime" ${existing?.category === 'anime' ? 'selected' : ''}>🌸 Anime</option>
                <option value="gothic" ${existing?.category === 'gothic' ? 'selected' : ''}>🥀 Gothic</option>
                <option value="cotrang" ${existing?.category === 'cotrang' ? 'selected' : ''}>🪭 Cổ trang</option>
                <option value="cute" ${existing?.category === 'cute' ? 'selected' : ''}>🎀 Dễ thương</option>
                <option value="character" ${existing?.category === 'character' ? 'selected' : ''}>🐱 Nhân vật</option>
                <option value="landscape" ${existing?.category === 'landscape' ? 'selected' : ''}>🌲 Cảnh quan</option>
                <option value="custom" ${existing?.category === 'custom' ? 'selected' : ''}>✨ Tự tùy chỉnh</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Loại nền</label>
              <select name="bg_type" id="tfBgType" class="form-control">
                <option value="gradient" ${(!existing || existing.bg_type === 'gradient') ? 'selected' : ''}>Màu chuyển sắc (Gradient)</option>
                <option value="color" ${existing?.bg_type === 'color' ? 'selected' : ''}>Màu đơn sắc</option>
                <option value="image" ${existing?.bg_type === 'image' ? 'selected' : ''}>Hình ảnh nền tải lên</option>
              </select>
            </div>
          </div>

          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label">Màu nền chính (bắt đầu)</label>
              <div class="color-picker-row">
                <input type="color" data-tsync="bg_color_start" value="${ADM.esc(existing?.bg_color_start || '#FFF9F0')}" />
                <input name="bg_color_start" class="form-control" value="${ADM.esc(existing?.bg_color_start || '#FFF9F0')}" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Màu nền phụ (kết thúc gradient)</label>
              <div class="color-picker-row">
                <input type="color" data-tsync="bg_color_end" value="${ADM.esc(existing?.bg_color_end || '#FBECE0')}" />
                <input name="bg_color_end" class="form-control" value="${ADM.esc(existing?.bg_color_end || '#FBECE0')}" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Màu nhấn trang trí (đỏ Tết / tím / hồng...)</label>
              <div class="color-picker-row">
                <input type="color" data-tsync="accent_color" value="${ADM.esc(existing?.accent_color || '#B8332A')}" />
                <input name="accent_color" class="form-control" value="${ADM.esc(existing?.accent_color || '#B8332A')}" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Màu ánh kim / viền đèn lồng</label>
              <div class="color-picker-row">
                <input type="color" data-tsync="gold_color" value="${ADM.esc(existing?.gold_color || '#D4A537')}" />
                <input name="gold_color" class="form-control" value="${ADM.esc(existing?.gold_color || '#D4A537')}" />
              </div>
            </div>
          </div>

          <div style="background:#f8faf6;border:1px solid var(--border);border-radius:12px;padding:14px 16px;margin-bottom:14px">
            <div style="font-weight:700;font-size:13px;margin-bottom:8px;color:var(--primary)">🎨 Set bảng màu loang gợi ý (bấm 1 chạm để áp dụng nhanh)</div>
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">
              ${COLOR_PALETTES.map((p, i) => `
                <button type="button" class="pill-btn" data-palette-idx="${i}" style="display:inline-flex;align-items:center;gap:6px;padding:4px 10px;font-size:11.5px">
                  <span style="display:inline-flex;border-radius:999px;overflow:hidden;border:1px solid rgba(0,0,0,0.12)">
                    <span style="width:10px;height:10px;background:${p.s}"></span>
                    <span style="width:10px;height:10px;background:${p.e}"></span>
                    <span style="width:10px;height:10px;background:${p.a}"></span>
                  </span>
                  ${ADM.esc(p.name)}
                </button>
              `).join('')}
            </div>

            <label style="font-weight:600;display:block;margin-bottom:10px">
              <input type="checkbox" name="color_shift" ${!existing || existing.color_shift ? 'checked' : ''} /> 🌈 Bật hiệu ứng <strong>dải màu nền loang &amp; chuyển động</strong> (tách riêng với dây đèn)
            </label>
            <div class="form-grid-2">
              <div class="form-group" style="margin:0">
                <label class="form-label">Bảng màu nền loang (cách nhau dấu phẩy)</label>
                <input name="shift_colors" class="form-control" value="${ADM.esc(existing?.shift_colors || '#FFF9F0,#FCEEE2,#FFF3DC,#FBE7E3')}" />
              </div>
              <div class="form-group" style="margin:0">
                <label class="form-label">Tốc độ loang màu nền</label>
                <select name="shift_speed" class="form-control">
                  <option value="slow" ${(!existing || existing.shift_speed === 'slow') ? 'selected' : ''}>Chậm dịu mắt</option>
                  <option value="medium" ${existing?.shift_speed === 'medium' ? 'selected' : ''}>Vừa phải</option>
                  <option value="fast" ${existing?.shift_speed === 'fast' ? 'selected' : ''}>Nhanh sôi động</option>
                </select>
              </div>
            </div>
          </div>

          <div style="background:#fffaf0;border:1px solid #eadbb6;border-radius:12px;padding:14px 16px;margin-bottom:14px">
            <label style="font-weight:600;display:block;margin-bottom:8px">
              <input type="checkbox" name="show_lights" ${!existing || existing.show_lights !== false ? 'checked' : ''} /> 💡 Bật <strong>dây đèn trang trí nhấp nháy</strong> (độc lập, bật/tắt riêng không ảnh hưởng nền loang)
            </label>
            <label style="font-size:13px;display:block;margin-bottom:10px">
              <input type="checkbox" name="lights_auto_match" ${!existing || existing.lights_auto_match !== false ? 'checked' : ''} /> Tự động phối màu bóng đèn theo bảng màu nền đang chọn
            </label>
            <div class="form-group" style="margin:0">
              <label class="form-label">Màu đèn tùy chỉnh riêng (khi bỏ tích “Tự động phối màu” — VD: #FF5555,#FFD700,#44CC88)</label>
              <input name="lights_colors" class="form-control" value="${ADM.esc(existing?.lights_colors || '')}" placeholder="Để trống nếu tự phối theo màu nền" />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Tải ảnh nền riêng (nếu chọn loại nền “Hình ảnh nền”)</label>
            <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">
              <input type="file" id="tfBgUpload" accept="image/*" class="form-control" style="max-width:300px;padding:7px" />
              <label style="font-size:12.5px;color:var(--muted)">Lớp phủ sáng: <span id="tfOvVal">${Math.round((existing?.bg_overlay_opacity ?? 0.25) * 100)}%</span>
                <input type="range" name="bg_overlay_opacity" min="0" max="0.9" step="0.05" value="${existing?.bg_overlay_opacity ?? 0.25}" />
              </label>
            </div>
          </div>

          <div class="form-grid-3">
            <div class="form-group">
              <label class="form-label">Kiểu hiệu ứng động</label>
              <select name="effect_type" class="form-control">
                ${Object.entries(EFFECT_LABELS).map(([k, lbl]) => `<option value="${k}" ${(existing?.effect_type || 'mixed_tet') === k ? 'selected' : ''}>${lbl}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Tốc độ rơi</label>
              <select name="particle_speed" class="form-control">
                <option value="slow" ${existing?.particle_speed === 'slow' ? 'selected' : ''}>Chậm dịu nhẹ</option>
                <option value="medium" ${(!existing || existing.particle_speed === 'medium') ? 'selected' : ''}>Vừa phải</option>
                <option value="fast" ${existing?.particle_speed === 'fast' ? 'selected' : ''}>Nhanh rộn ràng</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Biểu tượng rơi (dấu phẩy)</label>
              <input name="custom_symbols" class="form-control" value="${ADM.esc(existing?.custom_symbols ?? '🌸,🌼,✨')}" />
            </div>
          </div>

          <div class="form-grid-2">
            <div class="form-group">
              <label class="form-label">Mật độ hiệu ứng: <strong id="tfCountVal">${existing?.particle_count ?? 34}</strong> hạt</label>
              <input type="range" name="particle_count" min="0" max="100" step="2" value="${existing?.particle_count ?? 34}" style="width:100%" />
            </div>
            <div class="form-group">
              <label class="form-label">Độ đậm hiệu ứng: <strong id="tfOpVal">${Math.round((existing?.particle_opacity ?? 0.88) * 100)}%</strong></label>
              <input type="range" name="particle_opacity" min="0.1" max="1" step="0.05" value="${existing?.particle_opacity ?? 0.88}" style="width:100%" />
            </div>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:18px;padding:12px 16px;background:var(--cream);border-radius:10px;margin-bottom:14px">
            <label><input type="checkbox" name="show_lanterns" ${!existing || existing.show_lanterns ? 'checked' : ''} /> 🏮 Đèn lồng đung đưa 2 bên</label>
            <label><input type="checkbox" name="show_corners" ${!existing || existing.show_corners ? 'checked' : ''} /> 🌸 Cành hoa mai/đào góc trên</label>
            <label><input type="checkbox" name="show_greeting" ${!existing || existing.show_greeting ? 'checked' : ''} /> 🧧 Dải lời chúc trên đầu trang</label>
            ${!existing ? `<label><input type="checkbox" name="is_active" checked /> Kích hoạt ngay sau khi tạo</label>` : ''}
          </div>

          <div class="form-grid-3">
            <div class="form-group">
              <label class="form-label">Nội dung dải lời chúc / thông điệp lễ hội</label>
              <input name="greeting_text" class="form-control" value="${ADM.esc(existing?.greeting_text ?? 'Chúc Mừng Năm Mới · Xuân An Lành — Lì xì mã LANH10 giảm 10%')}" />
            </div>
            <div class="form-group">
              <label class="form-label">Chế độ dòng lời chúc đầu trang</label>
              <select name="greeting_ticker_mode" class="form-control">
                <option value="static" ${existing?.greeting_ticker_mode !== 'marquee' ? 'selected' : ''}>Đứng yên</option>
                <option value="marquee" ${existing?.greeting_ticker_mode === 'marquee' ? 'selected' : ''}>Chạy chữ lặp lại</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Tốc độ chạy chữ</label>
              <select name="greeting_ticker_speed" class="form-control">
                <option value="slow" ${existing?.greeting_ticker_speed === 'slow' ? 'selected' : ''}>Chậm</option>
                <option value="medium" ${(!existing || existing.greeting_ticker_speed === 'medium') ? 'selected' : ''}>Vừa</option>
                <option value="fast" ${existing?.greeting_ticker_speed === 'fast' ? 'selected' : ''}>Nhanh</option>
              </select>
            </div>
          </div>

          <div style="background:#f8faf6;border:1px solid var(--border);border-radius:12px;padding:14px 16px;margin-bottom:16px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
              <strong style="font-size:13.5px">✨ Họa tiết / Emoji / Hình động riêng lẻ (tự chọn từng cái Động hay Tĩnh &amp; Vị trí)</strong>
              <div style="display:flex;gap:6px">
                <button type="button" class="btn btn-soft btn-xs" id="addDecorEmojiBtn">+ Thêm Emoji</button>
                <label class="btn btn-outline btn-xs" style="cursor:pointer">+ Tải Ảnh / GIF động<input type="file" id="addDecorImgUp" accept="image/*" style="display:none" /></label>
              </div>
            </div>
            <div id="decorItemsEditor" style="display:grid;gap:8px"></div>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <button type="button" class="btn btn-soft" id="themePreviewBtn">👁 Xem trước trên website thật</button>
            <div style="display:flex;gap:10px">
              <button type="button" class="btn btn-outline" onclick="ADM.closeModal()">Hủy</button>
              <button type="submit" class="btn btn-primary">${existing ? 'Lưu & Cập nhật' : 'Tạo nền mới'}</button>
            </div>
          </div>
        </form>
      `, true);

      const form = document.getElementById('themeForm');
      const prev = document.getElementById('themeLivePreview');
      const decorBox = document.getElementById('decorItemsEditor');

      function renderDecorEditor() {
        if (!decorItems.length) {
          decorBox.innerHTML = `<div style="font-size:12px;color:var(--muted)">Chưa thêm chi tiết riêng nào. Nhấn “+ Thêm Emoji” hoặc “+ Tải Ảnh / GIF động” để đặt từng vật trang trí ở đúng vị trí và chọn Đứng yên / Rơi / Đung đưa / Xoay...</div>`;
          return;
        }
        decorBox.innerHTML = decorItems.map((it, idx) => `
          <div style="display:grid;grid-template-columns:72px 110px 108px 72px 72px 70px auto;gap:6px;align-items:center;background:#fff;padding:8px;border:1px solid var(--border);border-radius:8px;font-size:12px">
            ${it.kind === 'image'
              ? `<img src="${ADM.esc(it.content)}" style="width:40px;height:40px;object-fit:contain;border-radius:6px;border:1px solid var(--border)" />`
              : `<input class="form-control" style="height:32px;text-align:center;font-size:16px" value="${ADM.esc(it.content)}" data-di="${idx}:content" />`}
            <select class="form-control" style="height:32px" data-di="${idx}:motion">
              <option value="static" ${it.motion === 'static' ? 'selected' : ''}>Đứng yên</option>
              <option value="walk" ${it.motion === 'walk' ? 'selected' : ''}>Đi lại</option>
              <option value="bounce" ${it.motion === 'bounce' ? 'selected' : ''}>Nhảy nhót</option>
              <option value="lounge" ${it.motion === 'lounge' ? 'selected' : ''}>Nằm ườn</option>
              <option value="jiggle" ${it.motion === 'jiggle' ? 'selected' : ''}>Rung rinh</option>
              <option value="sway" ${it.motion === 'sway' ? 'selected' : ''}>Lắc lư / Đung đưa</option>
              <option value="float" ${it.motion === 'float' ? 'selected' : ''}>Lơ lửng</option>
              <option value="fall" ${it.motion === 'fall' ? 'selected' : ''}>Rơi xuống</option>
              <option value="spin" ${it.motion === 'spin' ? 'selected' : ''}>Xoay tròn</option>
              <option value="pulse" ${it.motion === 'pulse' ? 'selected' : ''}>Nhấp nháy</option>
              <option value="drift" ${it.motion === 'drift' ? 'selected' : ''}>Bay ngang</option>
            </select>
            <select class="form-control" style="height:32px" data-di="${idx}:position">
              <option value="top-left" ${it.position === 'top-left' ? 'selected' : ''}>Góc trên trái</option>
              <option value="top-center" ${it.position === 'top-center' ? 'selected' : ''}>Giữa trên</option>
              <option value="top-right" ${it.position === 'top-right' ? 'selected' : ''}>Góc trên phải</option>
              <option value="mid-left" ${it.position === 'mid-left' ? 'selected' : ''}>Giữa trái</option>
              <option value="mid-right" ${it.position === 'mid-right' ? 'selected' : ''}>Giữa phải</option>
              <option value="bottom-left" ${it.position === 'bottom-left' ? 'selected' : ''}>Dưới trái</option>
              <option value="bottom-right" ${it.position === 'bottom-right' ? 'selected' : ''}>Dưới phải</option>
              <option value="random" ${it.position === 'random' ? 'selected' : ''}>Ngẫu nhiên</option>
              <option value="custom" ${it.position === 'custom' ? 'selected' : ''}>Tọa độ X/Y</option>
            </select>
            <input type="number" class="form-control" style="height:32px" min="14" max="140" value="${it.size ?? 36}" title="Cỡ (px)" data-di="${idx}:size" />
            <input type="number" class="form-control" style="height:32px" min="1" max="16" value="${it.count ?? 1}" title="Số lượng" data-di="${idx}:count" />
            <select class="form-control" style="height:32px" data-di="${idx}:speed">
              <option value="slow" ${it.speed === 'slow' ? 'selected' : ''}>Chậm</option>
              <option value="medium" ${(!it.speed || it.speed === 'medium') ? 'selected' : ''}>Vừa</option>
              <option value="fast" ${it.speed === 'fast' ? 'selected' : ''}>Nhanh</option>
            </select>
            <button type="button" class="btn btn-danger btn-xs" data-di-rm="${idx}">✕</button>
          </div>
          ${it.position === 'custom' ? `
            <div style="display:flex;gap:14px;font-size:11.5px;padding:0 8px 4px">
              <label>X%: <input type="number" min="0" max="100" value="${it.x ?? 50}" style="width:54px" data-di="${idx}:x" /></label>
              <label>Y%: <input type="number" min="0" max="100" value="${it.y ?? 30}" style="width:54px" data-di="${idx}:y" /></label>
            </div>` : ''}
        `).join('');

        decorBox.querySelectorAll('[data-di]').forEach(el => {
          const [idxStr, field] = el.dataset.di.split(':');
          const idx = Number(idxStr);
          const evName = el.tagName === 'SELECT' ? 'change' : 'input';
          el.addEventListener(evName, () => {
            decorItems[idx][field] = ['size', 'count', 'x', 'y'].includes(field) ? Number(el.value) : el.value;
            if (field === 'position') renderDecorEditor();
          });
        });
        decorBox.querySelectorAll('[data-di-rm]').forEach(b => b.addEventListener('click', () => {
          decorItems.splice(Number(b.dataset.diRm), 1);
          renderDecorEditor();
        }));
      }
      renderDecorEditor();

      document.getElementById('addDecorEmojiBtn').addEventListener('click', () => {
        decorItems.push({ kind: 'emoji', content: '🌸', motion: 'float', position: 'top-left', x: 10, y: 20, size: 38, count: 1, opacity: 0.92, speed: 'medium' });
        renderDecorEditor();
      });
      document.getElementById('addDecorImgUp').addEventListener('change', async (e) => {
        try {
          const urls = await ADM.uploadFiles(e.target.files, 'themes');
          if (urls[0]) {
            decorItems.push({ kind: 'image', content: urls[0], motion: 'static', position: 'bottom-right', x: 88, y: 80, size: 78, count: 1, opacity: 0.95, speed: 'medium' });
            renderDecorEditor();
            ADM.toast('Đã thêm hình ảnh/GIF động vào danh sách!');
          }
        } catch (err) { ADM.toast(err.message, 'error'); }
      });

      function buildThemePayload() {
        const fd = new FormData(form);
        return {
          name: fd.get('name'),
          category: fd.get('category'),
          bg_type: fd.get('bg_type'),
          bg_color_start: fd.get('bg_color_start'),
          bg_color_end: fd.get('bg_color_end'),
          bg_image: bgImage,
          bg_overlay_opacity: Number(fd.get('bg_overlay_opacity')),
          accent_color: fd.get('accent_color'),
          gold_color: fd.get('gold_color'),
          color_shift: Boolean(fd.get('color_shift')),
          shift_colors: fd.get('shift_colors'),
          shift_speed: fd.get('shift_speed'),
          show_lights: Boolean(fd.get('show_lights')),
          lights_auto_match: Boolean(fd.get('lights_auto_match')),
          lights_colors: fd.get('lights_colors') || '',
          effect_type: fd.get('effect_type'),
          particle_speed: fd.get('particle_speed'),
          particle_count: Number(fd.get('particle_count')),
          particle_opacity: Number(fd.get('particle_opacity')),
          custom_symbols: fd.get('custom_symbols'),
          show_lanterns: Boolean(fd.get('show_lanterns')),
          show_corners: Boolean(fd.get('show_corners')),
          show_greeting: Boolean(fd.get('show_greeting')),
          greeting_text: fd.get('greeting_text'),
          greeting_ticker_mode: fd.get('greeting_ticker_mode'),
          greeting_ticker_speed: fd.get('greeting_ticker_speed'),
          decor_items: decorItems,
          is_active: Boolean(fd.get('is_active'))
        };
      }

      document.getElementById('themePreviewBtn').addEventListener('click', () => {
        localStorage.setItem('lanhskin_theme_preview', JSON.stringify(buildThemePayload()));
        window.open('/index.html?theme_preview=1', '_blank');
        ADM.toast('Đã mở tab xem trước trực tiếp bản nháp!');
      });
      function syncPreview() {
        const fd = new FormData(form);
        const mock = {
          bg_type: fd.get('bg_type'),
          bg_color_start: fd.get('bg_color_start'),
          bg_color_end: fd.get('bg_color_end'),
          bg_image: bgImage,
          bg_overlay_opacity: Number(fd.get('bg_overlay_opacity')),
          accent_color: fd.get('accent_color'),
          gold_color: fd.get('gold_color')
        };
        prev.style.background = themePreviewCss(mock);
        const showL = Boolean(fd.get('show_lanterns'));
        const showC = Boolean(fd.get('show_corners'));
        const showG = Boolean(fd.get('show_greeting'));
        const syms = String(fd.get('custom_symbols') || '✨').split(',').slice(0, 5).join(' ');
        prev.innerHTML = `
          ${showL ? '<span style="position:absolute;left:14px;top:8px;font-size:24px">🏮</span><span style="position:absolute;right:14px;top:8px;font-size:24px">🏮</span>' : ''}
          ${showC ? '<span style="position:absolute;left:12px;bottom:8px;font-size:18px">🌸</span><span style="position:absolute;right:12px;bottom:8px;font-size:18px">🌼</span>' : ''}
          ${showG ? `<div style="background:${ADM.esc(mock.accent_color)};color:#fff;font-size:11.5px;padding:3px 12px;border-radius:999px;margin-bottom:6px">${ADM.esc(fd.get('greeting_text') || 'Lời chúc')}</div>` : ''}
          <div style="font-size:20px">${ADM.esc(syms)}</div>
          <div style="font-size:11px;color:#555;margin-top:4px">${fd.get('color_shift') ? '🌈 Loang nền BẬT · ' : ''}${fd.get('show_lights') ? '💡 Đèn BẬT · ' : '💡 Đèn TẮT · '}Mật độ ${fd.get('particle_count')} hạt</div>
        `;
        document.getElementById('tfCountVal').textContent = fd.get('particle_count');
        document.getElementById('tfOpVal').textContent = `${Math.round(Number(fd.get('particle_opacity')) * 100)}%`;
        document.getElementById('tfOvVal').textContent = `${Math.round(Number(fd.get('bg_overlay_opacity')) * 100)}%`;
      }

      form.querySelectorAll('[data-palette-idx]').forEach(btn => btn.addEventListener('click', () => {
        const p = COLOR_PALETTES[Number(btn.dataset.paletteIdx)];
        if (!p) return;
        const setPair = (key, val) => {
          const txt = form.querySelector(`input[name="${key}"]`);
          const pk = form.querySelector(`input[data-tsync="${key}"]`);
          if (txt) txt.value = val;
          if (pk && /^#[0-9a-fA-F]{6}$/.test(val)) pk.value = val;
        };
        setPair('bg_color_start', p.s);
        setPair('bg_color_end', p.e);
        setPair('accent_color', p.a);
        setPair('gold_color', p.g);
        const sc = form.querySelector('input[name="shift_colors"]');
        if (sc) sc.value = p.sh;
        const cs = form.querySelector('input[name="color_shift"]');
        if (cs) cs.checked = true;
        syncPreview();
        ADM.toast(`Đã áp bảng màu "${p.name}"!`);
      }));

      form.querySelectorAll('[data-tsync]').forEach(picker => {
        const k = picker.dataset.tsync;
        const txt = form.querySelector(`input[name="${k}"]`);
        picker.addEventListener('input', () => { txt.value = picker.value; syncPreview(); });
        txt.addEventListener('input', () => { if (/^#[0-9a-fA-F]{6}$/.test(txt.value)) picker.value = txt.value; syncPreview(); });
      });
      form.addEventListener('input', syncPreview);
      form.addEventListener('change', syncPreview);
      syncPreview();

      document.getElementById('tfBgUpload').addEventListener('change', async (e) => {
        try {
          const urls = await ADM.uploadFiles(e.target.files, 'themes');
          if (urls[0]) { bgImage = urls[0]; document.getElementById('tfBgType').value = 'image'; syncPreview(); ADM.toast('Đã tải lên ảnh nền!'); }
        } catch (err) { ADM.toast(err.message, 'error'); }
      });

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const body = buildThemePayload();
        try {
          const r = existing
            ? await ADM.api(`/api/admin/themes/${existing.id}`, { method: 'PUT', body: JSON.stringify(body) })
            : await ADM.api('/api/admin/themes', { method: 'POST', body: JSON.stringify(body) });
          ADM.toast(r.message); ADM.closeModal(); renderThemes(catFilter);
        } catch (err) { ADM.toast(err.message, 'error'); }
      });
    }

    document.getElementById('addThemeBtn').addEventListener('click', () => openThemeModal(null));
    viewRoot.querySelectorAll('[data-act-theme]').forEach(b => b.addEventListener('click', async () => {
      try {
        const r = await ADM.api(`/api/admin/themes/${b.dataset.actTheme}/activate`, { method: 'PATCH' });
        ADM.toast(r.message); renderThemes(catFilter);
      } catch (err) { ADM.toast(err.message, 'error'); }
    }));
    viewRoot.querySelectorAll('[data-edit-theme]').forEach(b => b.addEventListener('click', () => {
      openThemeModal(list.find(x => x.id === Number(b.dataset.editTheme)));
    }));
    viewRoot.querySelectorAll('[data-del-theme]').forEach(b => b.addEventListener('click', async () => {
      if (!confirm('Xóa mẫu nền này?')) return;
      try {
        const r = await ADM.api(`/api/admin/themes/${b.dataset.delTheme}`, { method: 'DELETE' });
        ADM.toast(r.message); renderThemes(catFilter);
      } catch (err) { ADM.toast(err.message, 'error'); }
    }));
  }

  // ==================== 8. WEBSITE SETTINGS ====================
  async function renderSettings() {
    const res = await ADM.api('/api/admin/settings');
    const s = res.settings || {};

    let logoUrl = s.logo_url || '';
    let bannerImg = s.banner_image || '/uploads/banners/hero-banner-1.jpg';
    let promoImg = s.promo_banner_image || '/uploads/banners/hero-banner-2.jpg';

    viewRoot.innerHTML = `
      <form id="settingsForm">
        <div class="panel">
          <div class="panel-head">
            <h3>Nhận diện thương hiệu</h3>
            <button type="submit" class="btn btn-primary btn-sm">Lưu &amp; Đồng bộ ra website</button>
          </div>
          <div class="form-grid-3">
            <div class="form-group"><label class="form-label">Tên thương hiệu</label><input name="brand_name" class="form-control" value="${ADM.esc(s.brand_name || 'LÀNH SKIN')}" /></div>
            <div class="form-group"><label class="form-label">Phụ đề logo</label><input name="brand_subtitle" class="form-control" value="${ADM.esc(s.brand_subtitle || 'BEAUTY & SKINCARE')}" /></div>
            <div class="form-group"><label class="form-label">Slogan</label><input name="slogan" class="form-control" value="${ADM.esc(s.slogan || '')}" /></div>
          </div>
          <div class="form-group"><label class="form-label">Thanh thông báo đầu trang</label><input name="announcement_text" class="form-control" value="${ADM.esc(s.announcement_text || '')}" /></div>
          <div class="form-group">
            <label class="form-label">Logo thương hiệu (ảnh PNG/SVG/JPG)</label>
            <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
              <div style="width:76px;height:76px;border-radius:12px;border:1px solid var(--border);display:grid;place-items:center;background:var(--cream);overflow:hidden">
                <img id="setLogoPrev" src="${ADM.esc(logoUrl)}" style="max-width:100%;max-height:100%;${logoUrl ? '' : 'display:none'}" />
                <span id="setLogoEmpty" style="font-size:11px;color:var(--muted);${logoUrl ? 'display:none' : ''}">Mặc định</span>
              </div>
              <input type="file" id="setLogoUpload" accept="image/*" class="form-control" style="max-width:300px;padding:7px" />
              <button type="button" id="clearLogoBtn" class="btn btn-outline btn-sm">Dùng logo biểu tượng mặc định</button>
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head"><h3>Màu sắc website (tự động cập nhật toàn bộ trang khách hàng)</h3></div>
          <div class="form-grid-3">
            ${[
              ['primary_color', 'Xanh đậm (Primary)', '#385B40'],
              ['sage_color', 'Xanh sage', '#A8B99A'],
              ['light_green_color', 'Xanh nhạt (Accent)', '#E8EFE3'],
              ['cream_color', 'Màu kem nền', '#F5F7F1'],
              ['white_color', 'Trắng bề mặt', '#FFFFFF']
            ].map(([k, lbl, def]) => `
              <div class="form-group">
                <label class="form-label">${lbl}</label>
                <div class="color-picker-row">
                  <input type="color" data-color-sync="${k}" value="${ADM.esc(s[k] || def)}" />
                  <input name="${k}" class="form-control" value="${ADM.esc(s[k] || def)}" />
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="panel">
          <div class="panel-head"><h3>Banner trang chủ &amp; Khuyến mãi</h3></div>
          <div class="form-grid-2">
            <div>
              <div class="form-group"><label class="form-label">Tiêu đề Hero Banner</label><input name="banner_title" class="form-control" value="${ADM.esc(s.banner_title || '')}" /></div>
              <div class="form-group"><label class="form-label">Mô tả Hero Banner</label><textarea name="banner_subtitle" class="form-control">${ADM.esc(s.banner_subtitle || '')}</textarea></div>
              <div class="form-grid-2">
                <div class="form-group"><label class="form-label">Nút CTA</label><input name="banner_cta" class="form-control" value="${ADM.esc(s.banner_cta || '')}" /></div>
                <div class="form-group"><label class="form-label">Liên kết</label><input name="banner_link" class="form-control" value="${ADM.esc(s.banner_link || '/products.html')}" /></div>
              </div>
              <div class="form-group">
                <label class="form-label">Ảnh Hero Banner</label>
                <img id="setBannerPrev" src="${ADM.esc(bannerImg)}" style="width:100%;height:140px;object-fit:cover;border-radius:10px;border:1px solid var(--border);margin-bottom:8px" />
                <input type="file" id="setBannerUpload" accept="image/*" class="form-control" style="padding:7px" />
              </div>
            </div>
            <div>
              <div class="form-group"><label class="form-label">Tiêu đề Banner Khuyến mãi</label><input name="promo_banner_title" class="form-control" value="${ADM.esc(s.promo_banner_title || '')}" /></div>
              <div class="form-group"><label class="form-label">Mô tả Banner Khuyến mãi</label><textarea name="promo_banner_subtitle" class="form-control">${ADM.esc(s.promo_banner_subtitle || '')}</textarea></div>
              <div class="form-group"><label class="form-label">Nút CTA Khuyến mãi</label><input name="promo_banner_cta" class="form-control" value="${ADM.esc(s.promo_banner_cta || '')}" /></div>
              <div class="form-group">
                <label class="form-label">Ảnh Banner Khuyến mãi</label>
                <img id="setPromoPrev" src="${ADM.esc(promoImg)}" style="width:100%;height:140px;object-fit:cover;border-radius:10px;border:1px solid var(--border);margin-bottom:8px" />
                <input type="file" id="setPromoUpload" accept="image/*" class="form-control" style="padding:7px" />
              </div>
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head"><h3>Thông tin liên hệ &amp; Vận chuyển</h3></div>
          <div class="form-grid-2">
            <div class="form-group"><label class="form-label">Hotline</label><input name="contact_phone" class="form-control" value="${ADM.esc(s.contact_phone || '')}" /></div>
            <div class="form-group"><label class="form-label">Email liên hệ</label><input name="contact_email" class="form-control" value="${ADM.esc(s.contact_email || '')}" /></div>
            <div class="form-group"><label class="form-label">Địa chỉ showroom (liên thông Google Maps)</label><input name="contact_address" class="form-control" value="${ADM.esc(s.contact_address || '')}" /></div>
            <div class="form-group"><label class="form-label">Link Google Maps (tùy chọn)</label><input name="contact_map_url" class="form-control" value="${ADM.esc(s.contact_map_url || '')}" placeholder="Để trống = tự tìm theo địa chỉ" /></div>
            <div class="form-group"><label class="form-label">Link nhúng iframe Google Maps (tùy chọn)</label><input name="contact_map_embed" class="form-control" value="${ADM.esc(s.contact_map_embed || '')}" placeholder="Để trống = tự tạo bản đồ" /></div>
            <div class="form-group"><label class="form-label">Giờ hoạt động</label><input name="contact_hours" class="form-control" value="${ADM.esc(s.contact_hours || '')}" /></div>
            <div class="form-group"><label class="form-label">Phí giao hàng mặc định (VNĐ)</label><input name="shipping_fee" type="number" class="form-control" value="${ADM.esc(s.shipping_fee || '30000')}" /></div>
            <div class="form-group"><label class="form-label">Miễn phí ship từ (VNĐ)</label><input name="free_shipping_min" type="number" class="form-control" value="${ADM.esc(s.free_shipping_min || '499000')}" /></div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-head"><h3>Nội dung trang Giới thiệu</h3></div>
          <div class="form-group"><label class="form-label">Tiêu đề trang giới thiệu</label><input name="about_title" class="form-control" value="${ADM.esc(s.about_title || '')}" /></div>
          <div class="form-group"><label class="form-label">Đoạn mở đầu</label><textarea name="about_lead" class="form-control">${ADM.esc(s.about_lead || '')}</textarea></div>
          <div class="form-group"><label class="form-label">Câu chuyện thương hiệu</label><textarea name="about_story" class="form-control">${ADM.esc(s.about_story || '')}</textarea></div>
          <div class="form-group"><label class="form-label">Sứ mệnh</label><textarea name="about_mission" class="form-control">${ADM.esc(s.about_mission || '')}</textarea></div>
          <div class="form-group"><label class="form-label">Giá trị cốt lõi (ngăn cách bởi dấu | )</label><input name="about_values" class="form-control" value="${ADM.esc(s.about_values || '')}" /></div>
          <div style="display:flex;justify-content:flex-end">
            <button type="submit" class="btn btn-primary">Lưu toàn bộ cài đặt website</button>
          </div>
        </div>
      </form>
    `;

    // Sync color pickers <-> text inputs
    viewRoot.querySelectorAll('[data-color-sync]').forEach(picker => {
      const k = picker.dataset.colorSync;
      const txt = viewRoot.querySelector(`input[name="${k}"]`);
      picker.addEventListener('input', () => { txt.value = picker.value; });
      txt.addEventListener('input', () => { if (/^#[0-9a-fA-F]{6}$/.test(txt.value)) picker.value = txt.value; });
    });

    document.getElementById('setLogoUpload').addEventListener('change', async (e) => {
      const urls = await ADM.uploadFiles(e.target.files, 'brand');
      if (urls[0]) {
        logoUrl = urls[0];
        document.getElementById('setLogoPrev').src = logoUrl;
        document.getElementById('setLogoPrev').style.display = 'block';
        document.getElementById('setLogoEmpty').style.display = 'none';
      }
    });
    document.getElementById('clearLogoBtn').addEventListener('click', () => {
      logoUrl = '';
      document.getElementById('setLogoPrev').style.display = 'none';
      document.getElementById('setLogoEmpty').style.display = 'inline';
    });
    document.getElementById('setBannerUpload').addEventListener('change', async (e) => {
      const urls = await ADM.uploadFiles(e.target.files, 'banners');
      if (urls[0]) { bannerImg = urls[0]; document.getElementById('setBannerPrev').src = bannerImg; }
    });
    document.getElementById('setPromoUpload').addEventListener('change', async (e) => {
      const urls = await ADM.uploadFiles(e.target.files, 'banners');
      if (urls[0]) { promoImg = urls[0]; document.getElementById('setPromoPrev').src = promoImg; }
    });

    document.getElementById('settingsForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const body = Object.fromEntries(fd.entries());
      body.logo_url = logoUrl;
      body.banner_image = bannerImg;
      body.promo_banner_image = promoImg;
      try {
        const r = await ADM.api('/api/admin/settings', { method: 'PUT', body: JSON.stringify(body) });
        document.getElementById('sideBrand').textContent = r.settings.brand_name || 'LÀNH SKIN';
        const sl = document.getElementById('sideLogo');
        if (sl && r.settings.logo_url) { sl.src = r.settings.logo_url; sl.style.display = 'block'; }
        ADM.toast(r.message);
      } catch (err) { ADM.toast(err.message, 'error'); }
    });
  }

  bootstrapAdmin();
})();
