// Dynamic Animated Background, Color-Shifting Lights & Festival Decorations for LÀNH SKIN
window.LSThemeFX = (function () {
  const PREF_KEY = 'lanhskin_fx_enabled';
  let rafId = null;
  let canvas = null;
  let shiftTimer = null;

  function isEnabled() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return false;
    }
    const stored = localStorage.getItem(PREF_KEY);
    return stored === null ? true : stored === '1';
  }

  function applyBackground(theme) {
    if (shiftTimer) { clearInterval(shiftTimer); shiftTimer = null; }
    document.getElementById('ls-bg-layer')?.remove();

    const bgLayer = document.createElement('div');
    bgLayer.id = 'ls-bg-layer';
    bgLayer.className = 'ls-bg-layer';

    if (theme.bg_type === 'image' && theme.bg_image) {
      const ov = Math.min(Math.max(Number(theme.bg_overlay_opacity ?? 0.25), 0), 0.9);
      bgLayer.style.background = `linear-gradient(rgba(255,250,244,${ov}), rgba(255,250,244,${ov})), url("${theme.bg_image}") center/cover no-repeat fixed`;
    } else if (theme.bg_type === 'color') {
      bgLayer.style.background = theme.bg_color_start || '#F5F7F1';
    } else {
      const c1 = theme.bg_color_start || '#FFF9F0';
      const c2 = theme.bg_color_end || '#FBECE0';
      bgLayer.style.background = `linear-gradient(155deg, ${c1} 0%, ${c2} 52%, ${c1} 100%)`;
    }

    document.body.style.background = 'transparent';
    document.body.prepend(bgLayer);

    // Smooth color-shifting ambient light mode (like festive decorative lights!)
    if (theme.color_shift && isEnabled() && theme.bg_type !== 'image') {
      const palette = String(theme.shift_colors || '')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
      if (palette.length >= 2) {
        const ms = theme.shift_speed === 'fast' ? 2200 : theme.shift_speed === 'medium' ? 4200 : 6500;
        bgLayer.style.transition = `background ${Math.round(ms * 0.9)}ms ease-in-out`;
        let idx = 0;
        const stepShift = () => {
          const a = palette[idx % palette.length];
          const b = palette[(idx + 1) % palette.length];
          const c = palette[(idx + 2) % palette.length];
          bgLayer.style.background = `radial-gradient(circle at 20% 18%, ${a} 0%, transparent 55%), radial-gradient(circle at 82% 76%, ${b} 0%, transparent 55%), linear-gradient(145deg, ${a} 0%, ${b} 50%, ${c} 100%)`;
          idx++;
        };
        stepShift();
        shiftTimer = setInterval(stepShift, ms);
      }
    }

    document.documentElement.style.setProperty('--fx-accent', theme.accent_color || '#B8332A');
    document.documentElement.style.setProperty('--fx-gold', theme.gold_color || '#D4A537');
  }

  function renderGreetingRibbon(theme) {
    document.getElementById('ls-greeting-ribbon')?.remove();
    if (!theme.show_greeting || !theme.greeting_text) return;
    const headerRoot = document.getElementById('site-header-root');
    if (!headerRoot) return;
    const bar = document.createElement('div');
    bar.id = 'ls-greeting-ribbon';
    bar.className = 'ls-greeting-ribbon';
    const isMarquee = theme.greeting_ticker_mode === 'marquee';
    const dur = theme.greeting_ticker_speed === 'fast' ? '14s' : theme.greeting_ticker_speed === 'slow' ? '34s' : '22s';
    bar.style.background = theme.color_shift
      ? `linear-gradient(110deg, ${theme.accent_color || '#B8332A'}, ${theme.gold_color || '#D4A537'}, ${theme.accent_color || '#B8332A'})`
      : (theme.accent_color || '#B8332A');
    bar.style.backgroundSize = '220% 220%';
    if (theme.color_shift) bar.classList.add('ls-ribbon-glow');
    if (isMarquee) {
      bar.classList.add('ls-ticker-marquee');
      const txt = escapeHtml(theme.greeting_text);
      bar.innerHTML = `<div class="ls-ticker-track" style="animation-duration:${dur}"><span>✦ ${txt} ✦</span><span>${txt}</span><span>✦ ${txt} ✦</span></div>`;
    } else {
      bar.innerHTML = `<span class="ls-ribbon-sparkle">✦</span> <span>${escapeHtml(theme.greeting_text)}</span> <span class="ls-ribbon-sparkle">✦</span>`;
    }
    headerRoot.prepend(bar);

    // Also override announcement ticker mode if theme specifies one
    const annBar = document.querySelector('.announcement-bar');
    if (annBar && theme.header_ticker_mode) {
      const rawTxt = annBar.textContent.replace(/✦/g, '').trim();
      const hDur = theme.header_ticker_speed === 'fast' ? '14s' : theme.header_ticker_speed === 'slow' ? '34s' : '22s';
      if (theme.header_ticker_mode === 'marquee' && !annBar.classList.contains('ls-ticker-marquee')) {
        annBar.classList.add('ls-ticker-marquee');
        annBar.innerHTML = `<div class="ls-ticker-track" style="animation-duration:${hDur}"><span>${escapeHtml(rawTxt)}</span><span>✦</span><span>${escapeHtml(rawTxt)}</span><span>✦</span></div>`;
      }
    }
  }

  function escapeHtml(str = '') {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function lanternSvg(accent = '#B8332A', gold = '#D4A537') {
    return `
      <svg viewBox="0 0 80 140" class="ls-lantern-svg" aria-hidden="true">
        <line x1="40" y1="0" x2="40" y2="24" stroke="${gold}" stroke-width="2.2"/>
        <rect x="27" y="22" width="26" height="8" rx="3" fill="${gold}"/>
        <ellipse cx="40" cy="60" rx="28" ry="31" fill="${accent}" opacity="0.95"/>
        <ellipse cx="40" cy="60" rx="20" ry="30" fill="none" stroke="${gold}" stroke-width="1.2" opacity="0.72"/>
        <ellipse cx="40" cy="60" rx="10" ry="30" fill="none" stroke="${gold}" stroke-width="1" opacity="0.58"/>
        <circle cx="40" cy="60" r="10" fill="${gold}" opacity="0.25"/>
        <rect x="27" y="88" width="26" height="7" rx="3" fill="${gold}"/>
        <line x1="40" y1="95" x2="40" y2="112" stroke="${gold}" stroke-width="2"/>
        <circle cx="40" cy="112" r="3.5" fill="${gold}"/>
        <line x1="36" y1="114" x2="33" y2="136" stroke="${accent}" stroke-width="1.8"/>
        <line x1="40" y1="114" x2="40" y2="138" stroke="${gold}" stroke-width="1.8"/>
        <line x1="44" y1="114" x2="47" y2="136" stroke="${accent}" stroke-width="1.8"/>
      </svg>`;
  }

  function blossomBranchSvg(gold = '#D4A537', petalColor = '#F4A6B8', flowerColor = '#F6C84C') {
    return `
      <svg viewBox="0 0 260 170" class="ls-branch-svg" aria-hidden="true">
        <path d="M-10,12 Q65,24 128,72 T245,98" fill="none" stroke="#6E4736" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M72,34 Q95,12 132,14" fill="none" stroke="#6E4736" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M138,76 Q170,112 204,132" fill="none" stroke="#6E4736" stroke-width="2.4" stroke-linecap="round"/>
        <g transform="translate(56,28)"><circle r="6" fill="${petalColor}" cx="-7" cy="0"/><circle r="6" fill="${petalColor}" cx="7" cy="0"/><circle r="6" fill="${petalColor}" cx="0" cy="-7"/><circle r="6" fill="${petalColor}" cx="0" cy="7"/><circle r="3.2" fill="${gold}"/></g>
        <g transform="translate(122,18)"><circle r="5.5" fill="${petalColor}" cx="-6" cy="0"/><circle r="5.5" fill="${petalColor}" cx="6" cy="0"/><circle r="5.5" fill="${petalColor}" cx="0" cy="-6"/><circle r="5.5" fill="${petalColor}" cx="0" cy="6"/><circle r="3" fill="${gold}"/></g>
        <g transform="translate(158,86)"><circle r="6.5" fill="${flowerColor}" cx="-7" cy="0"/><circle r="6.5" fill="${flowerColor}" cx="7" cy="0"/><circle r="6.5" fill="${flowerColor}" cx="0" cy="-7"/><circle r="6.5" fill="${flowerColor}" cx="0" cy="7"/><circle r="3.5" fill="#B8532A"/></g>
        <g transform="translate(198,128)"><circle r="5" fill="${flowerColor}" cx="-5.5" cy="0"/><circle r="5" fill="${flowerColor}" cx="5.5" cy="0"/><circle r="5" fill="${flowerColor}" cx="0" cy="-5.5"/><circle r="5" fill="${flowerColor}" cx="0" cy="5.5"/><circle r="2.6" fill="#B8532A"/></g>
        <g transform="translate(232,96)"><circle r="5.5" fill="${petalColor}" cx="-6" cy="0"/><circle r="5.5" fill="${petalColor}" cx="6" cy="0"/><circle r="5.5" fill="${petalColor}" cx="0" cy="-6"/><circle r="5.5" fill="${petalColor}" cx="0" cy="6"/><circle r="2.8" fill="${gold}"/></g>
      </svg>`;
  }

  function renderDecorations(theme) {
    document.getElementById('ls-decor-layer')?.remove();
    const showLights = theme.show_lights !== undefined ? Boolean(theme.show_lights) : Boolean(theme.color_shift);
    const customItems = Array.isArray(theme.decor_items) ? theme.decor_items : [];
    if (!theme.show_lanterns && !theme.show_corners && !showLights && !customItems.length) return;

    const layer = document.createElement('div');
    layer.id = 'ls-decor-layer';
    layer.className = 'ls-decor-layer';
    layer.setAttribute('aria-hidden', 'true');

    const parts = [];
    // Independent decorative lights strip (decoupled from background color_shift!)
    if (showLights) {
      let lightPalette = [];
      if (theme.lights_auto_match !== false && theme.lights_auto_match !== 0) {
        const bgCols = String(theme.shift_colors || '').split(',').map(s => s.trim()).filter(Boolean);
        lightPalette = [theme.accent_color || '#D4A537', theme.gold_color || '#FFD67A', ...bgCols.slice(0, 2)].filter(Boolean);
      } else {
        lightPalette = String(theme.lights_colors || '').split(',').map(s => s.trim()).filter(Boolean);
      }
      if (!lightPalette.length) lightPalette = [theme.gold_color || '#FFD67A', theme.accent_color || '#FF8C94', '#B8F2C6'];
      const bulbs = Array.from({ length: 16 }).map((_, i) => {
        const col = lightPalette[i % lightPalette.length];
        const delay = (i * 0.22).toFixed(2);
        return `<span class="ls-bulb-custom" style="--bcol:${escapeHtml(col)};animation-delay:${delay}s"></span>`;
      }).join('');
      parts.push(`<div class="ls-string-lights">${bulbs}</div>`);
    }
    if (theme.show_corners) {
      parts.push(`<div class="ls-corner ls-corner-left">${blossomBranchSvg(theme.gold_color, '#F4A6B8', '#F6C84C')}</div>`);
      parts.push(`<div class="ls-corner ls-corner-right">${blossomBranchSvg(theme.gold_color, '#F4A6B8', '#F6C84C')}</div>`);
    }
    if (theme.show_lanterns) {
      parts.push(`<div class="ls-lantern ls-lantern-l1">${lanternSvg(theme.accent_color, theme.gold_color)}</div>`);
      parts.push(`<div class="ls-lantern ls-lantern-l2">${lanternSvg(theme.accent_color, theme.gold_color)}</div>`);
      parts.push(`<div class="ls-lantern ls-lantern-r1">${lanternSvg(theme.accent_color, theme.gold_color)}</div>`);
      parts.push(`<div class="ls-lantern ls-lantern-r2">${lanternSvg(theme.accent_color, theme.gold_color)}</div>`);
    }
    // Custom per-item decorations (static or animated emoji / character / uploaded GIF / image!)
    const posCoords = {
      'top-left': [4, 15], 'top-center': [50, 13], 'top-right': [94, 15],
      'mid-left': [3, 48], 'mid-right': [95, 48],
      'bottom-left': [5, 82], 'bottom-right': [93, 82]
    };
    for (const item of customItems) {
      if (!item || !item.content) continue;
      const cnt = Math.min(Math.max(parseInt(item.count, 10) || 1, 1), 16);
      const spd = item.speed === 'fast' ? 4.5 : item.speed === 'slow' ? 12 : 7.5;
      const sz = Math.min(Math.max(parseInt(item.size, 10) || 38, 14), 180);
      const op = Math.min(Math.max(Number(item.opacity ?? 0.92), 0.15), 1);
      const isImg = item.kind === 'image' || String(item.content).startsWith('/') || String(item.content).startsWith('http');
      const inner = isImg
        ? `<img src="${escapeHtml(item.content)}" style="width:${sz}px;height:auto;display:block;pointer-events:none;border-radius:8px" alt="" />`
        : escapeHtml(item.content);

      for (let i = 0; i < cnt; i++) {
        let leftPct = 50, topPct = 50;
        if (item.position === 'custom') {
          leftPct = Number(item.x ?? 50);
          topPct = Number(item.y ?? 30);
        } else if (posCoords[item.position]) {
          [leftPct, topPct] = posCoords[item.position];
          if (cnt > 1 && i > 0) {
            leftPct = Math.min(96, Math.max(4, leftPct + (i % 4) * 6 - 3));
            topPct = Math.min(92, Math.max(8, topPct + Math.floor(i / 4) * 7));
          }
        } else {
          leftPct = Math.round(5 + Math.random() * 88);
          topPct = item.motion === 'fall' ? -8 : Math.round(12 + Math.random() * 76);
        }
        const delay = (i * (spd / Math.max(cnt, 1))).toFixed(2);
        const motionClass = item.motion && item.motion !== 'static' ? `ls-motion-${item.motion}` : '';
        parts.push(`<div class="ls-custom-decor ${motionClass}" style="left:${leftPct}%;top:${topPct}%;font-size:${sz}px;opacity:${op};animation-duration:${spd}s;animation-delay:-${delay}s">${inner}</div>`);
      }
    }
    layer.innerHTML = parts.join('');
    document.body.appendChild(layer);
  }

  function startParticles(theme) {
    stopParticles();
    if (!isEnabled() || theme.effect_type === 'none' || Number(theme.particle_count || 0) <= 0) {
      return;
    }

    canvas = document.createElement('canvas');
    canvas.id = 'ls-fx-canvas';
    canvas.className = 'ls-fx-canvas';
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');

    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);
    const onResize = () => {
      if (!canvas) return;
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);
    canvas._cleanup = () => window.removeEventListener('resize', onResize);

    const speedMul = theme.particle_speed === 'fast' ? 1.55 : theme.particle_speed === 'slow' ? 0.65 : 1.0;
    const baseOpacity = Math.min(Math.max(Number(theme.particle_opacity ?? 0.85), 0.15), 1);
    const count = Math.min(Math.max(parseInt(theme.particle_count, 10) || 30, 5), 100);
    const customSymbols = String(theme.custom_symbols || '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);

    function getKindPool(type, syms) {
      switch (type) {
        case 'mixed_tet': return syms.length ? ['mai', 'dao', 'mai', 'dao', 'sparkle', 'symbol'] : ['mai', 'dao', 'sparkle'];
        case 'tet_blossoms': return ['mai', 'dao'];
        case 'christmas': return ['snow', 'snow', 'sparkle', 'symbol'];
        case 'halloween': return ['ember', 'sparkle', 'symbol'];
        case 'roses': return ['rose', 'dao', 'sparkle', 'symbol'];
        case 'qixi': return ['star', 'sparkle', 'dao', 'symbol'];
        case 'summer_sun': return ['bubble', 'sparkle', 'symbol'];
        case 'autumn_leaves': return ['autumn', 'leaf', 'symbol'];
        case 'sparkles': return ['sparkle'];
        case 'leaves': return ['leaf'];
        case 'snow': return ['snow'];
        case 'lanterns': return ['sparkle', 'symbol'];
        default: return ['mai', 'dao', 'sparkle'];
      }
    }

    const COLOR_BY_KIND = {
      mai: '#F4C542',
      dao: '#F4A3B5',
      rose: '#D95D78',
      autumn: '#D97B3A',
      leaf: '#6D9368',
      snow: '#FFFFFF',
      ember: '#F28A2E',
      bubble: '#9AD4DF',
      star: theme.gold_color || '#E5C062',
      sparkle: theme.gold_color || '#D4A537'
    };

    function makeParticle(width, height, scatterY) {
      const pool = getKindPool(theme.effect_type, customSymbols);
      const kind = pool[Math.floor(Math.random() * pool.length)];
      return {
        x: Math.random() * width,
        y: scatterY ? Math.random() * height : -20 - Math.random() * 40,
        size: kind === 'sparkle' || kind === 'star' ? 3.5 + Math.random() * 5
          : kind === 'symbol' ? 14 + Math.random() * 10
          : kind === 'bubble' ? 6 + Math.random() * 11
          : 6 + Math.random() * 7.5,
        vx: (Math.random() - 0.38) * 0.75 * speedMul,
        vy: (kind === 'sparkle' || kind === 'star' ? 0.25 + Math.random() * 0.45
          : kind === 'bubble' ? 0.45 + Math.random() * 0.7
          : 0.72 + Math.random() * 1.15) * speedMul,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.035,
        sway: Math.random() * Math.PI * 2,
        swaySpeed: 0.012 + Math.random() * 0.018,
        alpha: (0.45 + Math.random() * 0.55) * baseOpacity,
        kind,
        sym: customSymbols.length ? customSymbols[Math.floor(Math.random() * customSymbols.length)] : '✨',
        color: COLOR_BY_KIND[kind] || (theme.gold_color || '#D4A537')
      };
    }

    const items = Array.from({ length: count }, () => makeParticle(w, h, true));

    function drawParticle(p) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;

      if (p.kind === 'mai' || p.kind === 'dao' || p.kind === 'rose') {
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 0.95, p.size * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(p.size * 0.26, -p.size * 0.16, p.size * 0.62, p.size * 0.34, 0.5, 0, Math.PI * 2);
        ctx.fillStyle = p.kind === 'mai' ? '#FFE27A' : p.kind === 'rose' ? '#F5A0B3' : '#FBC8D4';
        ctx.fill();
      } else if (p.kind === 'leaf' || p.kind === 'autumn') {
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.quadraticCurveTo(p.size * 0.9, 0, 0, p.size);
        ctx.quadraticCurveTo(-p.size * 0.9, 0, 0, -p.size);
        ctx.fill();
      } else if (p.kind === 'snow' || p.kind === 'ember') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
        if (p.kind === 'ember') {
          ctx.shadowBlur = 10;
          ctx.shadowColor = '#E8832A';
        }
        ctx.fill();
      } else if (p.kind === 'bubble') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.4;
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === 'sparkle' || p.kind === 'star') {
        const s = p.size * (0.65 + 0.4 * Math.sin(p.sway * 2.6));
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const ang = (k * Math.PI) / 2;
          ctx.lineTo(Math.cos(ang) * s * 1.45, Math.sin(ang) * s * 1.45);
          ctx.lineTo(Math.cos(ang + Math.PI / 4) * s * 0.35, Math.sin(ang + Math.PI / 4) * s * 0.35);
        }
        ctx.closePath();
        ctx.fill();
      } else if (p.kind === 'symbol') {
        ctx.font = `${p.size}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.sym, 0, 0);
      }
      ctx.restore();
    }

    function frame() {
      ctx.clearRect(0, 0, w, h);
      for (const p of items) {
        p.sway += p.swaySpeed;
        p.x += p.vx + Math.sin(p.sway) * 0.55;
        p.y += p.vy;
        p.rot += p.vrot;
        if (p.y > h + 28 || p.x < -30 || p.x > w + 30) {
          Object.assign(p, makeParticle(w, h, false));
        }
        drawParticle(p);
      }
      rafId = requestAnimationFrame(frame);
    }
    frame();
  }

  function stopParticles() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    if (canvas) {
      canvas._cleanup?.();
      canvas.remove();
      canvas = null;
    }
  }

  function renderToggleButton(theme) {
    document.getElementById('ls-fx-toggle')?.remove();
    const showLights = theme.show_lights !== undefined ? Boolean(theme.show_lights) : Boolean(theme.color_shift);
    const hasDecor = Array.isArray(theme.decor_items) && theme.decor_items.length > 0;
    if (theme.effect_type === 'none' && !theme.show_lanterns && !theme.color_shift && !showLights && !hasDecor) return;
    const btn = document.createElement('button');
    btn.id = 'ls-fx-toggle';
    btn.type = 'button';
    btn.className = 'ls-fx-toggle';
    const syncLabel = () => {
      const on = isEnabled();
      btn.innerHTML = on ? '<span>✨</span> Hiệu ứng: Bật' : '<span>○</span> Hiệu ứng: Tắt';
      const decor = document.getElementById('ls-decor-layer');
      if (decor) decor.style.display = on ? '' : 'none';
    };
    btn.addEventListener('click', () => {
      const next = !isEnabled();
      localStorage.setItem(PREF_KEY, next ? '1' : '0');
      applyBackground(theme);
      if (next) startParticles(theme);
      else stopParticles();
      syncLabel();
    });
    syncLabel();
    document.body.appendChild(btn);
  }

  async function init() {
    if (location.protocol === 'file:') return;
    try {
      let theme = null;
      const qs = new URLSearchParams(location.search);
      if (qs.get('theme_preview') === '1') {
        try { theme = JSON.parse(localStorage.getItem('lanhskin_theme_preview') || 'null'); } catch { theme = null; }
      }
      if (!theme) {
        const res = await fetch('/api/theme/active', { credentials: 'same-origin' });
        const data = await res.json();
        theme = data.theme;
      }
      if (!theme) return;
      applyBackground(theme);
      renderGreetingRibbon(theme);
      renderDecorations(theme);
      if (isEnabled() || qs.get('theme_preview') === '1') startParticles(theme);
      renderToggleButton(theme);
      if (qs.get('theme_preview') === '1') {
        const badge = document.createElement('div');
        badge.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:999;background:#B8332A;color:#fff;padding:8px 16px;border-radius:999px;font-size:12.5px;font-weight:600;box-shadow:0 8px 24px rgba(0,0,0,0.22)';
        badge.textContent = '👁 Đang xem trước bản nháp (chưa lưu)';
        document.body.appendChild(badge);
      }
    } catch {
      // fail silently
    }
  }

  return { init, applyBackground, stopParticles };
})();
