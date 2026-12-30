(async function () {
  await LS.init();

  const BOX_SWATCHES = ['#385B40', '#B8332A', '#E8B7C2', '#2E5A88', '#8F6A29', '#5E4B8B', '#F2E7D8', '#222E24'];
  const RIBBON_SWATCHES = ['#D4A537', '#FFFFFF', '#B8332A', '#385B40', '#F4A6B8', '#8C6239', '#E6E6FA', '#1E2920'];
  const STICKERS = ['🌸', '🌼', '🌹', '🎀', '✨', '⭐', '🧧', '🏮', '🎄', '❄️', '🎃', '🌙', '🦋', '🍀', '💎', '💌', '🌿', '🕊️', '🎂', '💖'];

  const CARD_STYLES = {
    tet: { bg: 'linear-gradient(155deg, #FFF7EC 0%, #FCE7D8 100%)', border: '#B8332A', accent: '#B8332A', badge: '🧧 Xuân An Lành' },
    botanical: { bg: 'linear-gradient(155deg, #F6F9F3 0%, #E6EFE1 100%)', border: '#385B40', accent: '#385B40', badge: '🌿 LÀNH SKIN' },
    pink: { bg: 'linear-gradient(155deg, #FFF5F7 0%, #FBE4EB 100%)', border: '#C25B75', accent: '#C25B75', badge: '🌹 Gửi Phái Đẹp' },
    xmas: { bg: 'linear-gradient(155deg, #F4F9F5 0%, #FCEAEA 100%)', border: '#A8241C', accent: '#235A39', badge: '🎄 Merry Christmas' },
    cream: { bg: 'linear-gradient(155deg, #FFFCF7 0%, #F3EBDC 100%)', border: '#B8975A', accent: '#7A5E2E', badge: '✨ Minimalist' },
    qixi: { bg: 'linear-gradient(155deg, #F3F0FA 0%, #FCEBF4 100%)', border: '#6C56A8', accent: '#6C56A8', badge: '🌙 Đêm Thất Tịch' }
  };

  const OCCASION_STYLE_MAP = {
    'Tết': 'tet',
    'Mùa Xuân': 'botanical',
    'Mùa Hạ': 'cream',
    'Mùa Thu': 'cream',
    'Mùa Đông': 'xmas',
    '20/10': 'pink',
    '20/11': 'cream',
    'Giáng sinh': 'xmas',
    'Halloween': 'qixi',
    'Thất tịch': 'qixi',
    'Sinh nhật': 'cream',
    'Kỷ niệm': 'pink'
  };

  const SAMPLE_MESSAGES = {
    'Tết': [
      { label: 'An Khang', title: 'Chúc Mừng Năm Mới An Lành', msg: 'Chúc bạn năm mới vạn sự an khang, luôn rạng rỡ và tràn đầy sức sống. Mong món quà thảo mộc dịu lành này đồng hành cùng làn da khỏe đẹp của bạn suốt bốn mùa!' },
      { label: 'Phát Tài', title: 'Tân Niên Phú Quý · Vạn Sự Như Ý', msg: 'Kính chúc gia đình bạn một năm mới Phát Tài Phát Lộc, sức khỏe dồi dào, niềm vui ngập tràn mỗi ngày!' },
      { label: 'Dành cho bạn', title: 'Xuân Sang Rạng Rỡ Cùng LÀNH SKIN', msg: 'Gửi bạn chút sắc xuân bình yên kèm bao lì xì may mắn. Mong năm mới mang đến thật nhiều dịu êm cho bạn!' }
    ],
    'Mùa Xuân': [
      { label: 'Khởi đầu mới', title: 'Chào Xuân Tươi Mới', msg: 'Như lộc biếc đâm chồi, chúc bạn một mùa xuân tràn đầy năng lượng và làn da mịn mướt như sương sớm!' }
    ],
    'Mùa Hạ': [
      { label: 'Tươi mát', title: 'Mùa Hạ Rạng Rỡ & Dịu Mát', msg: 'Giữa nắng vàng rực rỡ mùa hạ, gửi bạn món quà dịu mát để làn da luôn căng bóng, tự tin tỏa sáng!' }
    ],
    'Mùa Thu': [
      { label: 'Dịu dàng', title: 'Thu Dịu Êm & Bình An', msg: 'Tiết trời thu se lạnh, nhớ yêu chiều làn da và giữ ấm trái tim nhé! Chúc bạn luôn an yên.' }
    ],
    'Mùa Đông': [
      { label: 'Ấm áp', title: 'Mùa Đông Ấm Áp Yêu Thương', msg: 'Gửi chút hơi ấm thảo mộc thiên nhiên cho mùa đông thêm dịu dàng bên cạnh người thương.' }
    ],
    'Sinh nhật': [
      { label: 'Rực rỡ', title: 'Chúc Mừng Sinh Nhật Rực Rỡ', msg: 'Tuổi mới thật nhiều niềm vui, bình an và luôn tự tin tỏa sáng theo cách riêng của bạn!' },
      { label: 'VIP', title: 'Happy Birthday VIP!', msg: 'Cảm ơn bạn đã luôn đồng hành cùng LÀNH SKIN! Chúc tuổi mới thật hạnh phúc và làn da ngày càng khỏe đẹp.' }
    ],
    '20/10': [
      { label: 'Ngọt ngào', title: 'Chúc Mừng 20/10 Ngọt Ngào', msg: 'Chúc bạn một ngày 20/10 tràn ngập hoa tươi, tiếng cười và làn da căng mướt rạng ngời!' }
    ],
    '20/11': [
      { label: 'Tri ân', title: 'Tri Ân Ngày Nhà Giáo 20/11', msg: 'Kính chúc Thầy/Cô thật nhiều sức khỏe, hạnh phúc và mãi giữ ngọn lửa nhiệt huyết!' }
    ],
    'Giáng sinh': [
      { label: 'Noel', title: 'Giáng Sinh An Lành & Ấm Áp', msg: 'Giữa tiết trời se lạnh mùa Noel, mong món quà dưỡng ẩm ấm áp này mang đến một mùa lễ hội ngập tràn phép màu!' }
    ],
    'Halloween': [
      { label: 'Lễ hội', title: 'Trick or Glow · Happy Halloween!', msg: 'Đêm hội hóa trang thật vui và rạng rỡ nhé! Chúc làn da bạn luôn sáng mịn!' }
    ],
    'Thất tịch': [
      { label: 'Ngân hà', title: 'Gửi Nhau Dưới Dải Ngân Hà', msg: 'Dù khoảng cách bao xa, mong ánh sao đêm Thất Tịch luôn dẫn lối yêu thương!' }
    ],
    'Kỷ niệm': [
      { label: 'Cảm ơn', title: 'Cảm Ơn Vì Đã Luôn Ở Bên', msg: 'Mỗi ngày bên bạn đều là một kỷ niệm dịu lành đáng nhớ. Cảm ơn bạn thật nhiều!' }
    ]
  };

  const TIER_LABELS = {
    free: { label: 'Miễn phí', cls: 'gt-free' },
    standard: { label: 'Tiêu chuẩn', cls: 'gt-standard' },
    premium: { label: 'Cao cấp', cls: 'gt-premium' },
    luxury: { label: 'Luxury', cls: 'gt-luxury' }
  };

  function giftBoxSvg(shape, boxColor, ribbonColor, isOpen = false, boxImage = '') {
    const lidTransform = isOpen ? 'transform="translate(-14,-34) rotate(-18 110 80)"' : '';
    const imgPattern = boxImage
      ? `<defs><pattern id="boxImgPat" patternUnits="userSpaceOnUse" width="220" height="200"><image href="${LS.escapeHtml(boxImage)}" x="0" y="0" width="220" height="200" preserveAspectRatio="xMidYMid slice" opacity="0.58"/></pattern></defs>`
      : '';
    const imgOverlay = (d) => boxImage ? `<path d="${d}" fill="url(#boxImgPat)"/>` : '';

    if (shape === 'heart') {
      const hp = 'M110 165 C55 128 32 96 32 66 C32 42 52 28 74 28 C91 28 103 39 110 52 C117 39 129 28 146 28 C168 28 188 42 188 66 C188 96 165 128 110 165 Z';
      return `<svg viewBox="0 0 220 200" class="gift-svg">${imgPattern}<ellipse cx="110" cy="176" rx="70" ry="12" fill="rgba(0,0,0,0.08)"/><path d="${hp}" fill="${boxColor}"/>${imgOverlay(hp)}<g ${lidTransform} style="transition:transform .45s ease"><rect x="102" y="45" width="16" height="114" rx="4" fill="${ribbonColor}"/><path d="M35 80 H185" stroke="${ribbonColor}" stroke-width="14"/><path d="M110 62 C88 38 66 44 76 62 C82 72 98 70 110 62 Z" fill="${ribbonColor}"/><path d="M110 62 C132 38 154 44 144 62 C138 72 122 70 110 62 Z" fill="${ribbonColor}"/><circle cx="110" cy="62" r="7" fill="${ribbonColor}"/></g></svg>`;
    }
    if (shape === 'hexagon') {
      const hex = 'M110 38 L172 72 V140 L110 174 L48 140 V72 Z';
      return `<svg viewBox="0 0 220 200" class="gift-svg">${imgPattern}<ellipse cx="110" cy="180" rx="68" ry="10" fill="rgba(0,0,0,0.09)"/><path d="${hex}" fill="${boxColor}"/>${imgOverlay(hex)}<path d="M110 38 L110 174" stroke="${ribbonColor}" stroke-width="16"/><g ${lidTransform} style="transition:transform .45s ease"><path d="M48 72 L110 38 L172 72 L110 106 Z" fill="${boxColor}" stroke="rgba(255,255,255,0.28)" stroke-width="2"/><path d="M110 72 C84 42 56 50 70 72 C80 82 98 79 110 72 Z" fill="${ribbonColor}"/><path d="M110 72 C136 42 164 50 150 72 C140 82 122 79 110 72 Z" fill="${ribbonColor}"/><circle cx="110" cy="72" r="7" fill="${ribbonColor}"/></g></svg>`;
    }
    if (shape === 'bag') {
      return `<svg viewBox="0 0 220 200" class="gift-svg">${imgPattern}<ellipse cx="110" cy="180" rx="66" ry="10" fill="rgba(0,0,0,0.09)"/><path d="M78 72 C78 34 142 34 142 72" fill="none" stroke="${ribbonColor}" stroke-width="7" stroke-linecap="round"/><rect x="48" y="68" width="124" height="110" rx="10" fill="${boxColor}"/>${boxImage ? `<rect x="48" y="68" width="124" height="110" rx="10" fill="url(#boxImgPat)"/>` : ''}<path d="M48 88 H172" stroke="${ribbonColor}" stroke-width="10" opacity="0.85"/><path d="M110 92 C88 68 68 78 78 96 C85 104 100 100 110 92 Z" fill="${ribbonColor}"/><path d="M110 92 C132 68 152 78 142 96 C135 104 120 100 110 92 Z" fill="${ribbonColor}"/><circle cx="110" cy="92" r="7" fill="${ribbonColor}"/></svg>`;
    }
    if (shape === 'basket') {
      return `<svg viewBox="0 0 220 200" class="gift-svg">${imgPattern}<ellipse cx="110" cy="180" rx="78" ry="10" fill="rgba(0,0,0,0.09)"/><path d="M52 108 C52 28 168 28 168 108" fill="none" stroke="${ribbonColor}" stroke-width="9" stroke-linecap="round"/><path d="M32 104 H188 L168 176 H52 Z" fill="${boxColor}"/>${boxImage ? `<path d="M32 104 H188 L168 176 H52 Z" fill="url(#boxImgPat)"/>` : ''}<path d="M32 104 H188" stroke="${ribbonColor}" stroke-width="12"/><path d="M110 46 C86 24 66 36 78 52 C86 60 100 56 110 46 Z" fill="${ribbonColor}"/><path d="M110 46 C134 24 154 36 142 52 C134 60 120 56 110 46 Z" fill="${ribbonColor}"/><circle cx="110" cy="46" r="7" fill="${ribbonColor}"/></svg>`;
    }
    if (shape === 'star') {
      const sp = 'M110 22 L134 74 L190 80 L148 118 L160 174 L110 144 L60 174 L72 118 L30 80 L86 74 Z';
      return `<svg viewBox="0 0 220 200" class="gift-svg">${imgPattern}<ellipse cx="110" cy="180" rx="64" ry="10" fill="rgba(0,0,0,0.08)"/><path d="${sp}" fill="${boxColor}" stroke="${ribbonColor}" stroke-width="5" stroke-linejoin="round"/>${imgOverlay(sp)}<circle cx="110" cy="108" r="14" fill="${ribbonColor}"/></svg>`;
    }
    if (shape === 'round') {
      return `<svg viewBox="0 0 220 200" class="gift-svg">${imgPattern}<ellipse cx="110" cy="176" rx="72" ry="12" fill="rgba(0,0,0,0.09)"/><path d="M46 92 H174 V160 C174 172 146 180 110 180 C74 180 46 172 46 160 Z" fill="${boxColor}"/><rect x="101" y="92" width="18" height="88" fill="${ribbonColor}"/><g ${lidTransform} style="transition:transform .45s ease"><ellipse cx="110" cy="86" rx="70" ry="20" fill="${boxColor}" stroke="rgba(255,255,255,0.22)" stroke-width="2"/><path d="M40 86 V100 C40 112 72 120 110 120 C148 120 180 112 180 100 V86 Z" fill="${boxColor}" opacity="0.94"/>${boxImage ? `<ellipse cx="110" cy="86" rx="70" ry="20" fill="url(#boxImgPat)"/>` : ''}<rect x="101" y="66" width="18" height="54" rx="3" fill="${ribbonColor}"/><path d="M110 68 C82 34 52 46 68 68 C78 80 98 76 110 68 Z" fill="${ribbonColor}"/><path d="M110 68 C138 34 168 46 152 68 C142 80 122 76 110 68 Z" fill="${ribbonColor}"/><circle cx="110" cy="68" r="8" fill="${ribbonColor}"/></g></svg>`;
    }
    const isRect = shape === 'rect';
    const x = isRect ? 24 : 44, w = isRect ? 172 : 132;
    return `<svg viewBox="0 0 220 200" class="gift-svg">${imgPattern}<ellipse cx="110" cy="178" rx="${isRect ? 86 : 70}" ry="11" fill="rgba(0,0,0,0.09)"/><rect x="${x}" y="86" width="${w}" height="88" rx="8" fill="${boxColor}"/>${boxImage ? `<rect x="${x}" y="86" width="${w}" height="88" rx="8" fill="url(#boxImgPat)"/>` : ''}<rect x="${110 - 11}" y="86" width="22" height="88" fill="${ribbonColor}"/><rect x="${x}" y="122" width="${w}" height="14" fill="${ribbonColor}" opacity="0.85"/><g ${lidTransform} style="transition:transform .45s ease"><rect x="${x - 8}" y="62" width="${w + 16}" height="32" rx="7" fill="${boxColor}" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/><rect x="${110 - 11}" y="62" width="22" height="32" fill="${ribbonColor}"/><path d="M110 62 C82 28 50 38 66 60 C74 71 96 68 110 62 Z" fill="${ribbonColor}"/><path d="M110 62 C138 28 170 38 154 60 C146 71 124 68 110 62 Z" fill="${ribbonColor}"/><circle cx="110" cy="62" r="8" fill="${ribbonColor}"/></g></svg>`;
  }

  function stickerHtml(s, idx, target) {
    const inner = s.kind === 'image'
      ? `<img src="${LS.escapeHtml(s.content)}" style="width:${s.size}px;height:${s.size}px;object-fit:cover" alt="" />`
      : LS.escapeHtml(s.content);
    return `<div class="placed-sticker" data-target="${target}" data-idx="${idx}" style="left:${s.x}%;top:${s.y}%;font-size:${s.size}px">${inner}</div>`;
  }

  function coupletLinesHtml(text = '') {
    return String(text).trim().split(/\s+/).filter(Boolean).map(w => `<span>${LS.escapeHtml(w)}</span>`).join('');
  }

  function renderCardHtml(data, editable = false) {
    const st = CARD_STYLES[data.card_style] || CARD_STYLES.tet;
    const fontFamily = data.font_style === 'sans' ? 'var(--font-sans)' : 'var(--font-serif)';
    const shapeClass = data.card_shape && data.card_shape !== 'classic' ? `inv-shape-${data.card_shape}` : '';
    const bgStyle = data.card_image
      ? `linear-gradient(rgba(255,252,248,0.68), rgba(255,252,248,0.74)), url('${LS.escapeHtml(data.card_image)}') center/cover no-repeat`
      : st.bg;

    const rawDecor = Array.isArray(data.card_decor) ? data.card_decor : [];
    const decor = rawDecor.filter(s => s && s.kind !== 'couplet');
    const cLeft = data.show_couplets
      ? (data.couplet_left || '')
      : (rawDecor.find(s => s && s.kind === 'couplet' && s.side === 'left')?.content || '');
    const cRight = data.show_couplets
      ? (data.couplet_right || '')
      : (rawDecor.find(s => s && s.kind === 'couplet' && s.side === 'right')?.content || '');
    const hasCouplets = Boolean(cLeft || cRight);

    return `
      <div class="invitation-card ${shapeClass} ${hasCouplets ? 'has-couplets' : ''}" style="position:relative;overflow:hidden;background:${bgStyle};border:2px solid ${st.border};color:#1E2920">
        ${cLeft ? `<div class="tet-couplet tet-couplet-left">${coupletLinesHtml(cLeft)}</div>` : ''}
        ${cRight ? `<div class="tet-couplet tet-couplet-right">${coupletLinesHtml(cRight)}</div>` : ''}
        ${decor.map((s, i) => stickerHtml(s, i, editable ? 'card' : 'readonly')).join('')}
        <div class="inv-badge" style="color:${st.accent};position:relative;z-index:2">${st.badge} · ${LS.escapeHtml(data.occasion || 'Quà tặng')}</div>
        <div class="inv-to" style="position:relative;z-index:2">Thân gửi: <strong>${LS.escapeHtml(data.recipient_name || 'Người thương')}</strong></div>
        <h3 class="inv-title" style="font-family:${fontFamily};color:${st.accent};position:relative;z-index:2">${LS.escapeHtml(data.card_title || 'Chúc mừng bạn')}</h3>
        <p class="inv-msg" style="font-family:${fontFamily};font-size:${data.font_style === 'sans' ? '14.5px' : '18px'};white-space:pre-line;position:relative;z-index:2">${LS.escapeHtml(data.message || '')}</p>
        <div class="inv-from" style="position:relative;z-index:2">— Với yêu thương từ <strong>${LS.escapeHtml(data.sender_name || 'Bạn')}</strong></div>
      </div>`;
  }

  async function uploadGiftImage(file) {
    const fd = new FormData();
    fd.append('file', file);
    const res = await LS.api('/api/gifts/upload', { method: 'POST', body: fd });
    return res.url;
  }

  // ==================== RECIPIENT OPENING MODE (?view=LSG-XXXXXX) ====================
  const viewCode = new URLSearchParams(location.search).get('view');
  if (viewCode) {
    document.getElementById('giftStudioRoot').style.display = 'none';
    document.getElementById('giftHero').style.display = 'none';
    const root = document.getElementById('giftViewRoot');
    root.style.display = 'block';
    try {
      const res = await LS.api(`/api/gifts/${encodeURIComponent(viewCode)}`);
      const g = res.gift;
      let opened = false;
      const drawRecipient = () => {
        root.innerHTML = `
          <div style="max-width:680px;margin:0 auto;text-align:center">
            <span class="eyebrow">Bạn nhận được một món quà đặc biệt</span>
            <h1 style="font-family:var(--font-serif);font-size:clamp(32px,4vw,46px);margin:6px 0 10px">Gửi riêng tới ${LS.escapeHtml(g.recipient_name)}</h1>
            <p style="color:var(--color-muted);margin:0 0 22px">${opened ? 'Chúc bạn một ngày thật dịu êm và rạng rỡ!' : 'Chạm vào hộp quà bên dưới để mở nắp và đọc thiệp chúc nhé ✨'}</p>
            <div class="gift-stage decor-layer-box" style="cursor:pointer;display:inline-grid;min-width:260px;padding:18px" id="openGiftTrigger">
              ${(g.box_decor || []).map((s, i) => stickerHtml(s, i, 'readonly')).join('')}
              ${giftBoxSvg(g.box_shape, g.box_color, g.ribbon_color, opened, g.box_image)}
            </div>
            ${opened ? `
              <div style="margin-top:20px;animation:slideUp .45s ease">${renderCardHtml(g, false)}</div>
              ${(g.items || []).length ? `
                <div class="card" style="margin-top:22px;text-align:left">
                  <h4 style="margin:0 0 12px">Món quà mỹ phẩm bên trong hộp</h4>
                  <div style="display:grid;gap:10px">
                    ${g.items.map(it => `
                      <a href="/product.html?slug=${encodeURIComponent(it.slug || '')}" style="display:flex;gap:12px;align-items:center;padding:8px;border:1px solid var(--color-light-green);border-radius:10px">
                        <img src="${LS.escapeHtml(it.cover_image)}" style="width:52px;height:52px;object-fit:cover;border-radius:8px" />
                        <div style="flex:1"><strong>${LS.escapeHtml(it.name)}</strong><div style="font-size:12px;color:var(--color-muted)">SL: ${it.quantity}</div></div>
                        <strong style="color:var(--color-primary)">${LS.formatVND(it.sale_price)}</strong>
                      </a>`).join('')}
                  </div>
                </div>` : ''}
            ` : `<div style="margin-top:14px"><button type="button" class="btn btn-primary" id="openGiftBtn">🎁 Mở hộp quà ngay</button></div>`}
            <div style="margin-top:28px"><a href="/gifts.html" class="link-arrow">Tự thiết kế hộp quà &amp; thiệp gửi tặng lại →</a></div>
          </div>`;
        const openIt = () => { if (!opened) { opened = true; drawRecipient(); } };
        document.getElementById('openGiftTrigger')?.addEventListener('click', openIt);
        document.getElementById('openGiftBtn')?.addEventListener('click', openIt);
      };
      drawRecipient();
    } catch (e) {
      root.innerHTML = `<div class="empty-state"><h3>${LS.escapeHtml(e.message)}</h3><a href="/gifts.html" class="btn btn-primary btn-sm">Tạo hộp quà mới</a></div>`;
    }
    return;
  }

  // ==================== DESIGNER STUDIO MODE ====================
  const state = {
    occasionFilter: 'all',
    selectedBoxId: null,
    selectedCardId: null,
    box_price: 0,
    box_name: 'Hộp tự thiết kế',
    card_price: 0,
    card_name: 'Thiệp tự thiết kế',
    box_shape: 'square',
    box_color: '#385B40',
    ribbon_color: '#D4A537',
    box_image: '',
    box_decor: [],
    card_style: 'tet',
    card_shape: 'classic',
    card_image: '',
    card_decor: [{ kind: 'emoji', content: '🌸', x: 18, y: 18, size: 24 }, { kind: 'emoji', content: '✨', x: 82, y: 20, size: 22 }],
    show_couplets: false,
    couplet_left: 'Tân Niên Vạn Phúc',
    couplet_right: 'Xuân Đáo An Khang',
    occasion: 'Tết',
    font_style: 'serif',
    recipient_name: 'Người thương',
    sender_name: 'LÀNH SKIN Friend',
    card_title: 'Chúc Mừng Năm Mới An Lành',
    message: document.getElementById('cardMessage').value,
    is_open: false,
    selectedItems: new Map()
  };

  let allCatalog = [];
  try {
    const catRes = await LS.api('/api/gift-catalog');
    allCatalog = catRes.items || [];
  } catch {
    allCatalog = [];
  }

  function matchOcc(item) {
    if (state.occasionFilter === 'all') return true;
    return item.occasion === 'all' || item.occasion === state.occasionFilter;
  }

  function renderCatalogGrids() {
    const boxes = allCatalog.filter(x => x.item_type === 'box' && matchOcc(x));
    const cards = allCatalog.filter(x => x.item_type === 'card' && matchOcc(x));

    document.getElementById('boxCatalogCount').textContent = `${boxes.length} mẫu`;
    document.getElementById('cardCatalogCount').textContent = `${cards.length} mẫu`;

    const drawTile = (it, activeId, type) => {
      const t = TIER_LABELS[it.tier] || TIER_LABELS.standard;
      const priceText = it.price > 0 ? LS.formatVND(it.price) : 'Miễn phí';
      const thumbInner = it.image_url
        ? `<img src="${LS.escapeHtml(it.image_url)}" alt="" />`
        : `<span style="font-size:20px">${type === 'box' ? '🎁' : '💌'}</span>`;
      const occTag = it.occasion && it.occasion !== 'all' ? ` · ${it.occasion}` : '';
      return `
        <button type="button" class="catalog-pick-card ${activeId === it.id ? 'active' : ''}" data-pick-${type}="${it.id}">
          <div class="catalog-pick-thumb" style="background:${LS.escapeHtml(it.default_color || '#E8EFE3')}">${thumbInner}</div>
          <div style="flex:1;min-width:0">
            <div style="font-size:13px;font-weight:600;color:var(--color-ink);line-height:1.25">${LS.escapeHtml(it.name)}</div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:4px">
              <span class="gift-tier-badge ${t.cls}">${it.price > 0 ? priceText : 'Miễn phí'}</span>
              <span style="font-size:11px;color:var(--color-muted)">${LS.escapeHtml(t.label + occTag)}</span>
            </div>
          </div>
        </button>`;
    };

    const boxEl = document.getElementById('boxCatalogGrid');
    boxEl.innerHTML = boxes.length
      ? boxes.map(b => drawTile(b, state.selectedBoxId, 'box')).join('')
      : `<div style="grid-column:1/-1;font-size:13px;color:var(--color-muted)">Chưa có mẫu hộp cho dịp này — hãy chọn "Tất cả mẫu" hoặc tự thiết kế bên dưới.</div>`;
    boxEl.querySelectorAll('[data-pick-box]').forEach(btn => btn.addEventListener('click', () => {
      const it = allCatalog.find(x => x.id === Number(btn.dataset.pickBox));
      if (it) applyCatalogBox(it);
    }));

    const cardEl = document.getElementById('cardCatalogGrid');
    cardEl.innerHTML = cards.length
      ? cards.map(c => drawTile(c, state.selectedCardId, 'card')).join('')
      : `<div style="grid-column:1/-1;font-size:13px;color:var(--color-muted)">Chưa có mẫu thiệp cho dịp này — hãy chọn "Tất cả mẫu" hoặc tự tùy chỉnh bên dưới.</div>`;
    cardEl.querySelectorAll('[data-pick-card]').forEach(btn => btn.addEventListener('click', () => {
      const it = allCatalog.find(x => x.id === Number(btn.dataset.pickCard));
      if (it) applyCatalogCard(it);
    }));
  }

  function applyCatalogBox(it, silent = false) {
    state.selectedBoxId = it.id;
    state.box_name = it.name;
    state.box_price = Number(it.price || 0);
    state.box_shape = it.shape || 'square';
    state.box_color = it.default_color || '#385B40';
    state.ribbon_color = it.ribbon_color || '#D4A537';
    state.box_image = it.image_url || '';
    document.getElementById('boxColorInput').value = state.box_color;
    document.getElementById('ribbonColorInput').value = state.ribbon_color;
    document.querySelectorAll('#shapePicker .shape-btn').forEach(b => b.classList.toggle('active', b.dataset.shape === state.box_shape));

    if (Array.isArray(it.decor_preset) && it.decor_preset.length) {
      state.box_decor = it.decor_preset.slice(0, 4).map((em, i) => ({
        kind: 'emoji', content: em,
        x: [18, 82, 22, 78][i % 4],
        y: [22, 24, 76, 74][i % 4],
        size: 28
      }));
      renderPlacedList('box');
    }
    if (it.couplet_left || it.couplet_right) {
      state.show_couplets = true;
      state.couplet_left = it.couplet_left || state.couplet_left;
      state.couplet_right = it.couplet_right || state.couplet_right;
      syncCoupletUI();
    }
    if (it.sample_wish && !silent) {
      state.message = it.sample_wish;
      document.getElementById('cardMessage').value = it.sample_wish;
    }
    if (it.occasion && it.occasion !== 'all') {
      state.occasion = it.occasion;
      document.getElementById('giftOccasion').value = it.occasion;
      state.card_style = OCCASION_STYLE_MAP[it.occasion] || state.card_style;
      document.querySelectorAll('#cardStylePicker .cstyle-btn').forEach(b => b.classList.toggle('active', b.dataset.style === state.card_style));
      renderWishPresets();
    }
    renderCatalogGrids();
    updatePreview();
    updateTotals();
    if (!silent) LS.toast(`Đã chọn hộp: ${it.name}`);
  }

  function applyCatalogCard(it, silent = false) {
    state.selectedCardId = it.id;
    state.card_name = it.name;
    state.card_price = Number(it.price || 0);
    state.card_shape = it.shape || 'classic';
    state.card_image = it.image_url || '';
    document.querySelectorAll('#cardShapePicker .cstyle-btn').forEach(b => b.classList.toggle('active', b.dataset.cshape === state.card_shape));
    if (it.occasion && it.occasion !== 'all') {
      state.occasion = it.occasion;
      document.getElementById('giftOccasion').value = it.occasion;
      state.card_style = OCCASION_STYLE_MAP[it.occasion] || 'cream';
      document.querySelectorAll('#cardStylePicker .cstyle-btn').forEach(b => b.classList.toggle('active', b.dataset.style === state.card_style));
    }
    if (it.couplet_left || it.couplet_right) {
      state.show_couplets = true;
      state.couplet_left = it.couplet_left || state.couplet_left;
      state.couplet_right = it.couplet_right || state.couplet_right;
      syncCoupletUI();
    } else if (it.occasion !== 'Tết') {
      state.show_couplets = false;
      syncCoupletUI();
    }
    if (it.sample_wish) {
      state.message = it.sample_wish;
      document.getElementById('cardMessage').value = it.sample_wish;
    }
    if (Array.isArray(it.decor_preset) && it.decor_preset.length) {
      state.card_decor = it.decor_preset.slice(0, 4).map((em, i) => ({
        kind: 'emoji', content: em,
        x: [18, 82, 20, 80][i % 4],
        y: [18, 18, 82, 82][i % 4],
        size: 24
      }));
      renderPlacedList('card');
    }
    renderWishPresets();
    renderCatalogGrids();
    updatePreview();
    updateTotals();
    if (!silent) LS.toast(`Đã chọn thiệp: ${it.name}`);
  }

  function syncCoupletUI() {
    document.getElementById('enableCouplets').checked = state.show_couplets;
    document.getElementById('coupletInputs').style.display = state.show_couplets ? 'grid' : 'none';
    document.getElementById('coupletLeft').value = state.couplet_left;
    document.getElementById('coupletRight').value = state.couplet_right;
  }

  function renderWishPresets() {
    const presets = SAMPLE_MESSAGES[state.occasion] || SAMPLE_MESSAGES['Tết'];
    const row = document.getElementById('wishPresetRow');
    row.innerHTML = presets.map((p, i) => `<button type="button" class="wish-pill" data-wp="${i}">✨ ${LS.escapeHtml(p.label)}</button>`).join('');
    row.querySelectorAll('[data-wp]').forEach(btn => btn.addEventListener('click', () => {
      const p = presets[Number(btn.dataset.wp)];
      state.card_title = p.title;
      state.message = p.msg;
      document.getElementById('cardTitle').value = p.title;
      document.getElementById('cardMessage').value = p.msg;
      updatePreview();
    }));
  }

  // Occasion Filter Bar
  document.querySelectorAll('#occasionFilterBar [data-occ]').forEach(btn => btn.addEventListener('click', () => {
    document.querySelectorAll('#occasionFilterBar .occ-chip').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.occasionFilter = btn.dataset.occ;
    if (state.occasionFilter !== 'all') {
      state.occasion = state.occasionFilter;
      document.getElementById('giftOccasion').value = state.occasionFilter;
      state.card_style = OCCASION_STYLE_MAP[state.occasionFilter] || state.card_style;
      document.querySelectorAll('#cardStylePicker .cstyle-btn').forEach(b => b.classList.toggle('active', b.dataset.style === state.card_style));
      if (state.occasionFilter === 'Tết') {
        state.show_couplets = true;
        syncCoupletUI();
      }
      renderWishPresets();
    }
    renderCatalogGrids();
    updatePreview();
  }));

  document.getElementById('autoComboBtn').addEventListener('click', () => {
    const targetOcc = state.occasionFilter !== 'all' ? state.occasionFilter : (state.occasion || 'Tết');
    const bestBox = allCatalog.find(x => x.item_type === 'box' && x.occasion === targetOcc)
      || allCatalog.find(x => x.item_type === 'box');
    const bestCard = allCatalog.find(x => x.item_type === 'card' && x.occasion === targetOcc)
      || allCatalog.find(x => x.item_type === 'card');
    if (bestBox) applyCatalogBox(bestBox, true);
    if (bestCard) applyCatalogCard(bestCard, true);
    LS.toast(`Đã phối combo Hộp & Thiệp gợi ý cho dịp ${targetOcc}!`);
  });

  // Tabs switching
  document.querySelectorAll('.studio-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.studio-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      ['box', 'card', 'send'].forEach(k => {
        const el = document.getElementById(`stab-${k}`);
        if (el) el.style.display = k === btn.dataset.stab ? 'grid' : 'none';
      });
    });
  });

  function renderSwatches(id, list, active, onPick) {
    const el = document.getElementById(id);
    el.innerHTML = list.map(hex => `<button type="button" class="swatch-dot ${hex.toLowerCase() === active.toLowerCase() ? 'active' : ''}" style="background:${hex}" data-hex="${hex}"></button>`).join('');
    el.querySelectorAll('[data-hex]').forEach(b => b.addEventListener('click', () => onPick(b.dataset.hex)));
  }

  function renderPlacedList(target) {
    const arr = target === 'box' ? state.box_decor : state.card_decor;
    const el = document.getElementById(target === 'box' ? 'boxPlacedList' : 'cardPlacedList');
    if (!arr.length) {
      el.innerHTML = `<div style="font-size:12px;color:var(--color-muted)">Chưa có họa tiết. Nhấn emoji ở trên hoặc tải ảnh sticker để thêm!</div>`;
      return;
    }
    el.innerHTML = arr.map((it, i) => `
      <div class="placed-row">
        <span style="font-size:18px;width:26px;text-align:center">${it.kind === 'image' ? '🖼' : LS.escapeHtml(it.content)}</span>
        <span style="flex:1">Cỡ <input type="range" min="16" max="80" value="${it.size}" data-sz="${target}:${i}" style="width:90px;vertical-align:middle" /></span>
        <button type="button" class="btn btn-danger btn-xs" data-rm="${target}:${i}">Xóa</button>
      </div>
    `).join('');
    el.querySelectorAll('[data-sz]').forEach(inp => inp.addEventListener('input', () => {
      const [t, idx] = inp.dataset.sz.split(':');
      (t === 'box' ? state.box_decor : state.card_decor)[Number(idx)].size = Number(inp.value);
      updatePreview();
    }));
    el.querySelectorAll('[data-rm]').forEach(btn => btn.addEventListener('click', () => {
      const [t, idx] = btn.dataset.rm.split(':');
      (t === 'box' ? state.box_decor : state.card_decor).splice(Number(idx), 1);
      renderPlacedList(t);
      updatePreview();
    }));
  }

  function bindStickerDrag(container, target) {
    container.querySelectorAll('.placed-sticker').forEach(el => {
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        const idx = Number(el.dataset.idx);
        const arr = target === 'box' ? state.box_decor : state.card_decor;
        const rect = container.getBoundingClientRect();
        const move = (ev) => {
          const x = Math.min(96, Math.max(4, ((ev.clientX - rect.left) / rect.width) * 100));
          const y = Math.min(94, Math.max(6, ((ev.clientY - rect.top) / rect.height) * 100));
          arr[idx].x = Math.round(x);
          arr[idx].y = Math.round(y);
          el.style.left = `${arr[idx].x}%`;
          el.style.top = `${arr[idx].y}%`;
        };
        const up = () => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
      });
    });
  }

  function addSticker(target, content, kind = 'emoji') {
    const arr = target === 'box' ? state.box_decor : state.card_decor;
    arr.push({ kind, content, x: Math.round(20 + Math.random() * 60), y: Math.round(20 + Math.random() * 60), size: kind === 'image' ? 48 : 28 });
    renderPlacedList(target);
    updatePreview();
  }

  function renderPalettes() {
    ['box', 'card'].forEach(t => {
      const p = document.getElementById(`${t}StickerPalette`);
      p.innerHTML = STICKERS.map(em => `<button type="button" class="sticker-btn" data-em="${em}">${em}</button>`).join('');
      p.querySelectorAll('[data-em]').forEach(b => b.addEventListener('click', () => addSticker(t, b.dataset.em, 'emoji')));
    });
  }

  function updatePreview() {
    const stage = document.getElementById('giftStage');
    stage.innerHTML = state.box_decor.map((s, i) => stickerHtml(s, i, 'box')).join('') +
      giftBoxSvg(state.box_shape, state.box_color, state.ribbon_color, state.is_open, state.box_image);
    bindStickerDrag(stage, 'box');

    const cardBox = document.getElementById('cardLivePreview');
    cardBox.innerHTML = renderCardHtml(state, true);
    bindStickerDrag(cardBox.firstElementChild, 'card');

    renderSwatches('boxSwatches', BOX_SWATCHES, state.box_color, (hex) => {
      state.box_color = hex; document.getElementById('boxColorInput').value = hex; updatePreview();
    });
    renderSwatches('ribbonSwatches', RIBBON_SWATCHES, state.ribbon_color, (hex) => {
      state.ribbon_color = hex; document.getElementById('ribbonColorInput').value = hex; updatePreview();
    });
  }

  // Products loader
  const prodRes = await LS.api('/api/products?limit=12&sort=bestseller');
  const allProducts = prodRes.products || [];
  function renderProdPicker() {
    const el = document.getElementById('giftProdPicker');
    el.innerHTML = allProducts.map(p => {
      const picked = state.selectedItems.has(p.id);
      return `<button type="button" class="gift-prod-tile ${picked ? 'selected' : ''}" data-pid="${p.id}">
        <img src="${LS.escapeHtml(p.cover_image)}" alt="" />
        <div style="text-align:left;min-width:0;flex:1"><div style="font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${LS.escapeHtml(p.name)}</div><div style="font-size:12px;color:var(--color-primary)">${LS.formatVND(p.sale_price)}</div></div>
        <span style="font-weight:700;color:var(--color-primary)">${picked ? '✓' : '+'}</span>
      </button>`;
    }).join('');
    el.querySelectorAll('[data-pid]').forEach(btn => btn.addEventListener('click', () => {
      const pid = Number(btn.dataset.pid);
      if (state.selectedItems.has(pid)) state.selectedItems.delete(pid);
      else state.selectedItems.set(pid, allProducts.find(x => x.id === pid));
      renderProdPicker(); updateTotals();
    }));
  }

  function updateTotals() {
    let prodSum = 0;
    state.selectedItems.forEach(p => { prodSum += Number(p.sale_price || 0); });
    const wrapTotal = state.box_price + state.card_price;
    document.getElementById('giftBoxLabel').textContent = state.box_price > 0 ? LS.formatVND(state.box_price) : 'Miễn phí';
    document.getElementById('giftCardLabel').textContent = state.card_price > 0 ? LS.formatVND(state.card_price) : 'Miễn phí';
    document.getElementById('giftProdCount').textContent = `${state.selectedItems.size} sp (${LS.formatVND(prodSum)})`;
    document.getElementById('giftWrapFee').textContent = wrapTotal > 0 ? LS.formatVND(wrapTotal) : 'Miễn phí';
    document.getElementById('giftTotalPrice').textContent = LS.formatVND(prodSum + wrapTotal);
  }

  // Bindings
  document.querySelectorAll('#shapePicker [data-shape]').forEach(btn => btn.addEventListener('click', () => {
    document.querySelectorAll('#shapePicker .shape-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active'); state.box_shape = btn.dataset.shape; updatePreview();
  }));
  document.querySelectorAll('#cardShapePicker [data-cshape]').forEach(btn => btn.addEventListener('click', () => {
    document.querySelectorAll('#cardShapePicker .cstyle-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active'); state.card_shape = btn.dataset.cshape; updatePreview();
  }));
  document.querySelectorAll('#cardStylePicker [data-style]').forEach(btn => btn.addEventListener('click', () => {
    document.querySelectorAll('#cardStylePicker .cstyle-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active'); state.card_style = btn.dataset.style; updatePreview();
  }));
  document.getElementById('boxColorInput').addEventListener('input', e => { state.box_color = e.target.value; updatePreview(); });
  document.getElementById('ribbonColorInput').addEventListener('input', e => { state.ribbon_color = e.target.value; updatePreview(); });
  document.getElementById('giftOccasion').addEventListener('change', e => {
    state.occasion = e.target.value;
    state.card_style = OCCASION_STYLE_MAP[state.occasion] || state.card_style;
    document.querySelectorAll('#cardStylePicker .cstyle-btn').forEach(b => b.classList.toggle('active', b.dataset.style === state.card_style));
    renderWishPresets();
    updatePreview();
  });
  document.getElementById('giftFont').addEventListener('change', e => { state.font_style = e.target.value; updatePreview(); });
  document.getElementById('recipientName').addEventListener('input', e => { state.recipient_name = e.target.value; updatePreview(); });
  document.getElementById('senderName').addEventListener('input', e => { state.sender_name = e.target.value; updatePreview(); });
  document.getElementById('cardTitle').addEventListener('input', e => { state.card_title = e.target.value; updatePreview(); });
  document.getElementById('cardMessage').addEventListener('input', e => { state.message = e.target.value; updatePreview(); });
  document.getElementById('toggleOpenPreviewBtn').addEventListener('click', () => { state.is_open = !state.is_open; updatePreview(); });

  // Couplets & Lì xì controls
  document.getElementById('enableCouplets').addEventListener('change', e => {
    state.show_couplets = e.target.checked;
    syncCoupletUI();
    updatePreview();
  });
  document.getElementById('coupletLeft').addEventListener('input', e => { state.couplet_left = e.target.value; updatePreview(); });
  document.getElementById('coupletRight').addEventListener('input', e => { state.couplet_right = e.target.value; updatePreview(); });
  document.getElementById('addLixiBtn').addEventListener('click', () => {
    addSticker('card', '🧧', 'emoji');
    addSticker('box', '🧧', 'emoji');
    LS.toast('Đã thêm Bao lì xì 🧧 lên cả hộp quà & thiệp!');
  });

  document.getElementById('addBoxCustomEmoji').addEventListener('click', () => {
    const v = document.getElementById('boxCustomEmoji').value.trim();
    if (v) { addSticker('box', v, 'emoji'); document.getElementById('boxCustomEmoji').value = ''; }
  });
  document.getElementById('addCardCustomEmoji').addEventListener('click', () => {
    const v = document.getElementById('cardCustomEmoji').value.trim();
    if (v) { addSticker('card', v, 'emoji'); document.getElementById('cardCustomEmoji').value = ''; }
  });

  // Upload handlers for box & card backgrounds and image stickers
  document.getElementById('boxImgUpload').addEventListener('change', async (e) => {
    if (!e.target.files[0]) return;
    try { state.box_image = await uploadGiftImage(e.target.files[0]); updatePreview(); LS.toast('Đã tải ảnh lên hộp quà!'); }
    catch (err) { LS.toast(err.message, 'error'); }
  });
  document.getElementById('clearBoxImgBtn').addEventListener('click', () => { state.box_image = ''; updatePreview(); });
  document.getElementById('cardImgUpload').addEventListener('change', async (e) => {
    if (!e.target.files[0]) return;
    try { state.card_image = await uploadGiftImage(e.target.files[0]); updatePreview(); LS.toast('Đã tải ảnh lên thiệp!'); }
    catch (err) { LS.toast(err.message, 'error'); }
  });
  document.getElementById('clearCardImgBtn').addEventListener('click', () => { state.card_image = ''; updatePreview(); });
  document.getElementById('boxStickerImgUp').addEventListener('change', async (e) => {
    if (!e.target.files[0]) return;
    try { addSticker('box', await uploadGiftImage(e.target.files[0]), 'image'); LS.toast('Đã thêm ảnh sticker lên hộp!'); }
    catch (err) { LS.toast(err.message, 'error'); }
  });
  document.getElementById('cardStickerImgUp').addEventListener('change', async (e) => {
    if (!e.target.files[0]) return;
    try { addSticker('card', await uploadGiftImage(e.target.files[0]), 'image'); LS.toast('Đã thêm ảnh sticker lên thiệp!'); }
    catch (err) { LS.toast(err.message, 'error'); }
  });

  let wishCycle = 0;
  document.getElementById('suggestMsgBtn').addEventListener('click', () => {
    const list = SAMPLE_MESSAGES[state.occasion] || SAMPLE_MESSAGES['Tết'];
    const pick = list[wishCycle % list.length];
    wishCycle++;
    state.card_title = pick.title; state.message = pick.msg;
    document.getElementById('cardTitle').value = pick.title;
    document.getElementById('cardMessage').value = pick.msg;
    updatePreview(); LS.toast(`Đã điền lời chúc gợi ý dịp ${state.occasion}!`);
  });

  document.getElementById('createShareLinkBtn').addEventListener('click', async () => {
    try {
      const packedCardDecor = [...state.card_decor];
      if (state.show_couplets) {
        if (state.couplet_left.trim()) packedCardDecor.push({ kind: 'couplet', side: 'left', content: state.couplet_left.trim(), x: 0, y: 0, size: 12 });
        if (state.couplet_right.trim()) packedCardDecor.push({ kind: 'couplet', side: 'right', content: state.couplet_right.trim(), x: 0, y: 0, size: 12 });
      }
      const res = await LS.api('/api/gifts', {
        method: 'POST',
        body: JSON.stringify({
          recipient_name: state.recipient_name.trim(),
          sender_name: state.sender_name.trim(),
          occasion: state.occasion,
          card_title: state.card_title.trim(),
          message: state.message.trim(),
          box_shape: state.box_shape,
          box_color: state.box_color,
          ribbon_color: state.ribbon_color,
          box_image: state.box_image,
          box_decor: state.box_decor,
          card_style: state.card_style,
          card_shape: state.card_shape,
          card_image: state.card_image,
          card_decor: packedCardDecor,
          font_style: state.font_style,
          wrap_fee: state.box_price + state.card_price,
          items: [...state.selectedItems.values()].map(p => ({ id: p.id, quantity: 1 }))
        })
      });
      const fullUrl = `${location.origin}${res.share_url}`;
      const box = document.getElementById('shareResultBox');
      box.style.display = 'block';
      box.innerHTML = `<strong>🎉 ${LS.escapeHtml(res.message)}</strong><br/>Mã: <code>${LS.escapeHtml(res.gift_code)}</code>
        <div style="display:flex;gap:8px;margin-top:8px"><input class="form-control" style="height:36px;font-size:12.5px" value="${LS.escapeHtml(fullUrl)}" readonly /><button type="button" class="btn btn-primary btn-sm" id="copyGiftBtn">Sao chép</button></div>
        <a href="${LS.escapeHtml(res.share_url)}" target="_blank" class="link-arrow" style="margin-top:8px;display:inline-flex">Mở xem thử như người nhận →</a>`;
      document.getElementById('copyGiftBtn').addEventListener('click', () => {
        navigator.clipboard?.writeText(fullUrl).catch(() => {}); LS.toast('Đã sao chép đường link thiệp!');
      });
    } catch (err) { LS.toast(err.message, 'error'); }
  });

  document.getElementById('addGiftToCartBtn').addEventListener('click', () => {
    const items = [...state.selectedItems.values()];
    if (!items.length) return LS.toast('Hãy chọn sản phẩm bỏ vào hộp ở tab 3 trước nhé!', 'error');
    items.forEach(p => LS.addToCart(p, 1));
    setTimeout(() => location.href = '/cart.html', 400);
  });

  // Initialize default free box/card softly if catalog loaded
  const defaultFreeBox = allCatalog.find(x => x.item_type === 'box' && x.price === 0);
  const defaultFreeCard = allCatalog.find(x => x.item_type === 'card' && x.price === 0);
  if (defaultFreeBox) { state.selectedBoxId = defaultFreeBox.id; state.box_name = defaultFreeBox.name; }
  if (defaultFreeCard) { state.selectedCardId = defaultFreeCard.id; state.card_name = defaultFreeCard.name; }

  renderCatalogGrids();
  renderWishPresets();
  renderPalettes();
  renderPlacedList('box');
  renderPlacedList('card');
  renderProdPicker();
  syncCoupletUI();
  updatePreview();
  updateTotals();
})();
