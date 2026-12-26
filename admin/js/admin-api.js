window.ADM = (function () {
  const TOKEN_KEY = 'lanhskin_admin_token';
  // Keep admin token in memory/session only so reopening admin.html always requires password
  let memToken = null;

  function esc(str = '') {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function vnd(n) {
    return `${Math.round(Number(n || 0)).toLocaleString('vi-VN')}đ`;
  }

  const STATUS_MAP = {
    pending: 'Chờ xác nhận',
    confirmed: 'Đã xác nhận',
    shipping: 'Đang giao',
    delivered: 'Đã giao',
    cancelled: 'Đã hủy'
  };
  const PAY_MAP = {
    cod: 'COD',
    bank_transfer: 'Chuyển khoản',
    momo: 'MoMo',
    vnpay: 'VNPAY'
  };

  function statusLabel(s) { return STATUS_MAP[s] || s; }
  function payLabel(p) { return PAY_MAP[p] || p; }

  function toast(msg, type = 'success') {
    let wrap = document.querySelector('.toast-container');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'toast-container';
      document.body.appendChild(wrap);
    }
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  async function api(path, options = {}) {
    if (location.protocol === 'file:') {
      location.replace('http://localhost:3000/admin/admin.html');
      throw new Error('Redirecting to localhost...');
    }
    const headers = { ...(options.headers || {}) };
    if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    const token = memToken;
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(path, { ...options, headers, credentials: 'same-origin' });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      memToken = null;
      localStorage.removeItem(TOKEN_KEY);
      if (typeof window.showAdminLogin === 'function') {
        window.showAdminLogin();
      }
      throw new Error('Phiên đăng nhập hết hạn.');
    }
    if (!res.ok) throw new Error(data.error || `Lỗi API (${res.status})`);
    return data;
  }

  async function uploadFiles(fileList, folder = 'products') {
    if (!fileList || !fileList.length) return [];
    const fd = new FormData();
    for (const f of fileList) fd.append('files', f);
    const res = await api(`/api/admin/upload?folder=${encodeURIComponent(folder)}`, {
      method: 'POST',
      body: fd
    });
    return res.urls || [];
  }

  function openModal(title, html, wide = false) {
    const modal = document.getElementById('adminModal');
    const box = document.getElementById('adminModalBox');
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalBody').innerHTML = html;
    box.classList.toggle('wide', wide);
    modal.classList.add('open');
  }
  function closeModal() {
    document.getElementById('adminModal').classList.remove('open');
  }

  return {
    esc, vnd, statusLabel, payLabel, toast, api, uploadFiles, openModal, closeModal,
    setToken: (t) => { memToken = t || null; localStorage.removeItem(TOKEN_KEY); },
    getToken: () => memToken,
    clearToken: () => { memToken = null; localStorage.removeItem(TOKEN_KEY); }
  };
})();
