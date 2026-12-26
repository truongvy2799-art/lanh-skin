(async function () {
  await LS.init();

  const params = new URLSearchParams(location.search);
  const state = {
    q: params.get('q') || '',
    category: params.get('category') || '',
    brand: params.get('brand') || '',
    skin_type: params.get('skin_type') || '',
    min_price: params.get('min_price') || '',
    max_price: params.get('max_price') || '',
    featured: params.get('featured') || '',
    bestseller: params.get('bestseller') || '',
    is_new: params.get('is_new') || '',
    tab: params.get('tab') || (params.get('bestseller') ? 'hot' : params.get('is_new') ? 'new' : 'all'),
    sort: params.get('sort') || 'newest'
  };

  const SKIN_LABELS = [
    ['', 'Tất cả loại da'],
    ['dau', 'Da dầu & mụn'],
    ['kho', 'Da khô & thiếu ẩm'],
    ['nhay-cam', 'Da nhạy cảm'],
    ['hon-hop', 'Da hỗn hợp'],
    ['xin-mau', 'Da xỉn màu & thâm'],
    ['lao-hoa', 'Da lão hóa sớm']
  ];

  document.getElementById('filterSearch').value = state.q;
  document.getElementById('minPrice').value = state.min_price;
  document.getElementById('maxPrice').value = state.max_price;
  document.getElementById('sortSelect').value = state.sort;

  const [catsRes, brandsRes] = await Promise.all([
    LS.api('/api/categories'),
    LS.api('/api/brands')
  ]);

  function renderFilterLists() {
    const skinBox = document.getElementById('filterSkinTypes');
    if (skinBox) {
      skinBox.innerHTML = SKIN_LABELS.map(([k, lbl]) => `
        <button type="button" class="filter-link ${state.skin_type === k ? 'active' : ''}" data-skin="${k}">
          <span>${lbl}</span>
        </button>
      `).join('');
      skinBox.querySelectorAll('[data-skin]').forEach(btn => {
        btn.addEventListener('click', () => {
          state.skin_type = btn.dataset.skin;
          renderFilterLists();
          loadProducts();
        });
      });
    }

    const catBox = document.getElementById('filterCategories');
    catBox.innerHTML = `<button type="button" class="filter-link ${!state.category ? 'active' : ''}" data-cat=""><span>Tất cả danh mục</span></button>` +
      (catsRes.categories || []).map(c => `
        <button type="button" class="filter-link ${state.category === c.slug ? 'active' : ''}" data-cat="${LS.escapeHtml(c.slug)}">
          <span>${LS.escapeHtml(c.name)}</span>
          <span style="opacity:.65">${c.product_count || 0}</span>
        </button>
      `).join('');
    catBox.querySelectorAll('[data-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.category = btn.dataset.cat;
        state.tab = 'all';
        state.featured = ''; state.bestseller = ''; state.is_new = '';
        renderFilterLists();
        loadProducts();
      });
    });

    // Top quick category pills (Serum, Tẩy trang, Toner, Kem dưỡng, Chống nắng...)
    const topPills = document.getElementById('topCatPills');
    if (topPills) {
      topPills.innerHTML = `<button type="button" class="cpill-btn ${!state.category && state.tab === 'all' ? 'active' : ''}" data-topcat="">Tất cả danh mục</button>` +
        (catsRes.categories || []).map(c => `
          <button type="button" class="cpill-btn ${state.category === c.slug ? 'active' : ''}" data-topcat="${LS.escapeHtml(c.slug)}">${LS.escapeHtml(c.name)} (${c.product_count || 0})</button>
        `).join('');
      topPills.querySelectorAll('[data-topcat]').forEach(b => b.addEventListener('click', () => {
        state.category = b.dataset.topcat;
        state.tab = 'all';
        state.featured = ''; state.bestseller = ''; state.is_new = '';
        renderFilterLists();
        loadProducts();
      }));
    }

    document.querySelectorAll('#quickTabBar [data-qtab]').forEach(btn => {
      btn.classList.toggle('active', state.tab === btn.dataset.qtab);
      if (!btn.dataset.bound) {
        btn.dataset.bound = '1';
        btn.addEventListener('click', () => {
          state.tab = btn.dataset.qtab;
          state.featured = '';
          state.bestseller = state.tab === 'hot' ? '1' : '';
          state.is_new = state.tab === 'new' ? '1' : '';
          if (state.tab === 'hot') state.sort = 'bestseller';
          if (state.tab === 'wishlist') state.category = '';
          renderFilterLists();
          loadProducts();
        });
      }
    });

    const brandBox = document.getElementById('filterBrands');
    brandBox.innerHTML = `<button type="button" class="filter-link ${!state.brand ? 'active' : ''}" data-brand=""><span>Tất cả thương hiệu</span></button>` +
      (brandsRes.brands || []).map(b => `
        <button type="button" class="filter-link ${state.brand === b.slug ? 'active' : ''}" data-brand="${LS.escapeHtml(b.slug)}">
          <span>${LS.escapeHtml(b.name)}</span>
          <span style="opacity:.65">${b.product_count || 0}</span>
        </button>
      `).join('');
    brandBox.querySelectorAll('[data-brand]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.brand = btn.dataset.brand;
        renderFilterLists();
        loadProducts();
      });
    });
  }

  async function loadProducts() {
    const qs = new URLSearchParams();
    Object.entries(state).forEach(([k, v]) => { if (v) qs.set(k, v); });
    qs.set('limit', '60');
    const url = new URL(location.href);
    url.search = qs.toString();
    history.replaceState(null, '', url.pathname + '?' + qs.toString().replace(/&?limit=60/, ''));

    // Update heading
    const titleEl = document.getElementById('pageTitle');
    if (state.category) {
      const cat = (catsRes.categories || []).find(c => c.slug === state.category);
      titleEl.textContent = cat ? cat.name : 'Danh mục sản phẩm';
    } else if (state.featured) {
      titleEl.textContent = 'Sản phẩm nổi bật';
    } else if (state.bestseller) {
      titleEl.textContent = 'Sản phẩm bán chạy';
    } else if (state.is_new) {
      titleEl.textContent = 'Sản phẩm mới về';
    } else if (state.q) {
      titleEl.textContent = `Kết quả tìm kiếm: "${state.q}"`;
    } else {
      titleEl.textContent = 'Tất cả sản phẩm chăm sóc da';
    }

    const grid = document.getElementById('catalogGrid');
    const empty = document.getElementById('catalogEmpty');

    // Special tab: Favorites / Wishlist
    if (state.tab === 'wishlist') {
      titleEl.textContent = '❤️ Sản phẩm yêu thích của bạn';
      const ids = [...LS.getWishlistIds()];
      let list = [];
      if (ids.length) {
        const res = await LS.api('/api/products?limit=100');
        list = (res.products || []).filter(p => ids.includes(Number(p.id)));
      }
      document.getElementById('resultCount').textContent = `Hiển thị ${list.length} sản phẩm yêu thích`;
      if (!list.length) {
        grid.innerHTML = '';
        empty.style.display = 'block';
        empty.querySelector('h3').textContent = 'Chưa có sản phẩm yêu thích';
        empty.querySelector('p').textContent = 'Hãy nhấn biểu tượng trái tim ♥ trên sản phẩm bạn thích để lưu lại xem nhanh tại đây.';
      } else {
        empty.style.display = 'none';
        grid.innerHTML = list.map(LS.productCardHtml).join('');
        LS.bindProductGridEvents(grid);
      }
      return;
    }

    const res = await LS.api(`/api/products?${qs.toString()}`);
    const list = res.products || [];
    document.getElementById('resultCount').textContent = `Hiển thị ${list.length} sản phẩm`;

    if (!list.length) {
      grid.innerHTML = '';
      empty.style.display = 'block';
    } else {
      empty.style.display = 'none';
      grid.innerHTML = list.map(LS.productCardHtml).join('');
      LS.bindProductGridEvents(grid);
    }
  }

  function clearAll() {
    Object.assign(state, { q: '', category: '', brand: '', skin_type: '', min_price: '', max_price: '', featured: '', bestseller: '', is_new: '', tab: 'all', sort: 'newest' });
    document.getElementById('filterSearch').value = '';
    document.getElementById('minPrice').value = '';
    document.getElementById('maxPrice').value = '';
    document.getElementById('sortSelect').value = 'newest';
    renderFilterLists();
    loadProducts();
  }

  document.getElementById('applyFilters').addEventListener('click', () => {
    state.q = document.getElementById('filterSearch').value.trim();
    state.min_price = document.getElementById('minPrice').value.trim();
    state.max_price = document.getElementById('maxPrice').value.trim();
    loadProducts();
  });
  document.getElementById('filterSearch').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      state.q = e.target.value.trim();
      loadProducts();
    }
  });
  document.getElementById('sortSelect').addEventListener('change', (e) => {
    state.sort = e.target.value;
    loadProducts();
  });
  document.querySelectorAll('[data-price]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [lo, hi] = btn.dataset.price.split('-');
      document.getElementById('minPrice').value = lo;
      document.getElementById('maxPrice').value = hi;
      state.min_price = lo;
      state.max_price = hi;
      loadProducts();
    });
  });
  document.getElementById('resetFilters').addEventListener('click', clearAll);
  document.getElementById('clearEmptyBtn').addEventListener('click', clearAll);

  // Responsive grid columns fix
  function adjustGrid() {
    const grid = document.getElementById('catalogGrid');
    if (window.innerWidth < 560) grid.style.gridTemplateColumns = 'repeat(2, 1fr)';
    else if (window.innerWidth < 900) grid.style.gridTemplateColumns = 'repeat(2, 1fr)';
    else grid.style.gridTemplateColumns = 'repeat(3, 1fr)';
  }
  adjustGrid();
  window.addEventListener('resize', adjustGrid);

  renderFilterLists();
  loadProducts();
})();
