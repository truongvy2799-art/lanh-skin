// Dynamic Animated Background, 17 Bespoke Seasonal/Festival Canvas Effects & Decorations for LÀNH SKIN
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

  function escapeHtml(str = '') {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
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

  function fullMoonSvg() {
    return `
      <svg viewBox="0 0 140 140" class="ls-moon-svg" aria-hidden="true">
        <defs>
          <radialGradient id="lsMoonGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#FFFBE0" stop-opacity="1"/>
            <stop offset="52%" stop-color="#FFE184" stop-opacity="0.96"/>
            <stop offset="76%" stop-color="#F7C252" stop-opacity="0.38"/>
            <stop offset="100%" stop-color="#F7C252" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <circle cx="70" cy="70" r="68" fill="url(#lsMoonGlow)"/>
        <circle cx="70" cy="70" r="38" fill="#FFF2B8" stroke="#F4C553" stroke-width="1.5"/>
        <circle cx="58" cy="60" r="6" fill="#F2CF78" opacity="0.45"/>
        <circle cx="80" cy="78" r="8" fill="#F2CF78" opacity="0.35"/>
        <circle cx="78" cy="54" r="4" fill="#F2CF78" opacity="0.38"/>
        <path d="M22,42 l3,0 l1,-3 l1,3 l3,0 l-2,2 l1,3 l-3,-2 l-3,2 l1,-3z" fill="#FFF6C4" class="ls-twinkle"/>
        <path d="M112,34 l2.5,0 l1,-2.5 l1,2.5 l2.5,0 l-2,1.6 l0.8,2.6 l-2.3,-1.6 l-2.3,1.6 l0.8,-2.6z" fill="#FFF6C4" class="ls-twinkle-2"/>
        <path d="M108,104 l2,0 l1,-2 l1,2 l2,0 l-1.5,1.5 l0.5,2 l-2,-1.3 l-2,1.3 l0.5,-2z" fill="#FFEAA0" class="ls-twinkle"/>
      </svg>`;
  }

  function bunnyLanternSvg() {
    return `
      <svg viewBox="0 0 110 110" class="ls-bunny-svg" aria-hidden="true">
        <!-- Hanging lantern on bamboo stick -->
        <path d="M68,54 Q84,36 94,30" fill="none" stroke="#8C5B33" stroke-width="3" stroke-linecap="round"/>
        <line x1="92" y1="31" x2="92" y2="44" stroke="#E0A938" stroke-width="1.8"/>
        <ellipse cx="92" cy="57" rx="12" ry="13" fill="#D93829" stroke="#F4C542" stroke-width="1.5"/>
        <ellipse cx="92" cy="57" rx="6" ry="12" fill="none" stroke="#F4C542" stroke-width="1" opacity="0.7"/>
        <circle cx="92" cy="57" r="4" fill="#FFE88A" opacity="0.65"/>
        <line x1="92" y1="70" x2="92" y2="80" stroke="#F4C542" stroke-width="2"/>
        <!-- Ears -->
        <ellipse cx="42" cy="24" rx="7" ry="18" transform="rotate(-12 42 24)" fill="#FFFDF9" stroke="#D9CFC3" stroke-width="1.5"/>
        <ellipse cx="42" cy="25" rx="3.4" ry="11" transform="rotate(-12 42 25)" fill="#F9C6D0"/>
        <ellipse cx="58" cy="23" rx="7" ry="18" transform="rotate(10 58 23)" fill="#FFFDF9" stroke="#D9CFC3" stroke-width="1.5"/>
        <ellipse cx="58" cy="24" rx="3.4" ry="11" transform="rotate(10 58 24)" fill="#F9C6D0"/>
        <!-- Body -->
        <ellipse cx="48" cy="76" rx="20" ry="18" fill="#FFFDF9" stroke="#D9CFC3" stroke-width="1.5"/>
        <!-- Tail -->
        <circle cx="28" cy="80" r="6" fill="#FFFFFF" stroke="#D9CFC3" stroke-width="1.2"/>
        <!-- Feet -->
        <ellipse cx="40" cy="93" rx="9" ry="5" fill="#FFFDF9" stroke="#D9CFC3" stroke-width="1.4"/>
        <ellipse cx="57" cy="93" rx="9" ry="5" fill="#FFFDF9" stroke="#D9CFC3" stroke-width="1.4"/>
        <!-- Head -->
        <circle cx="50" cy="49" r="18" fill="#FFFDF9" stroke="#D9CFC3" stroke-width="1.5"/>
        <circle cx="44" cy="47" r="2.3" fill="#3D2B24"/>
        <circle cx="57" cy="47" r="2.3" fill="#3D2B24"/>
        <ellipse cx="40" cy="53" rx="3.2" ry="2" fill="#F9BAC7" opacity="0.75"/>
        <ellipse cx="61" cy="53" rx="3.2" ry="2" fill="#F9BAC7" opacity="0.75"/>
        <path d="M48,52 q2.5,2.5 5,0" fill="none" stroke="#3D2B24" stroke-width="1.4" stroke-linecap="round"/>
        <!-- Arm holding stick -->
        <ellipse cx="65" cy="64" rx="8" ry="5" transform="rotate(-24 65 64)" fill="#FFFDF9" stroke="#D9CFC3" stroke-width="1.4"/>
      </svg>`;
  }

  function renderDecorations(theme) {
    document.getElementById('ls-decor-layer')?.remove();
    const showLights = theme.show_lights !== undefined ? Boolean(theme.show_lights) : Boolean(theme.color_shift);
    const customItems = Array.isArray(theme.decor_items) ? theme.decor_items : [];
    const fx = theme.effect_type || 'none';
    const hasSpecialDom = fx === 'summer_sun' || fx === 'summer' || fx === 'halloween' || fx === 'midautumn';
    if (!theme.show_lanterns && !theme.show_corners && !showLights && !customItems.length && !hasSpecialDom) return;

    const layer = document.createElement('div');
    layer.id = 'ls-decor-layer';
    layer.className = 'ls-decor-layer';
    layer.setAttribute('aria-hidden', 'true');

    const parts = [];
    // Independent decorative lights strip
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

    // Special ambient DOM layers for Summer, Halloween & Mid-Autumn
    if (fx === 'summer_sun' || fx === 'summer') {
      parts.push(`<div class="ls-sunbeams-right"></div>`);
    }
    if (fx === 'halloween') {
      parts.push(`<div class="ls-halloween-mist"></div>`);
    }
    if (fx === 'midautumn') {
      parts.push(`<div class="ls-full-moon">${fullMoonSvg()}</div>`);
      parts.push(`<div class="ls-hopping-bunny">${bunnyLanternSvg()}</div>`);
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

    // Custom per-item decorations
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

  // ==================== 17 BESPOKE CANVAS PARTICLE & FX ENGINE ====================
  function startParticles(theme) {
    stopParticles();
    const fx = theme.effect_type || 'none';
    if (!isEnabled() || fx === 'none') return;
    const count = Math.min(Math.max(parseInt(theme.particle_count, 10) || 34, 8), 100);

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

    const speedMul = theme.particle_speed === 'fast' ? 1.5 : theme.particle_speed === 'slow' ? 0.68 : 1.0;
    const baseOpacity = Math.min(Math.max(Number(theme.particle_opacity ?? 0.88), 0.15), 1);
    const customSymbols = String(theme.custom_symbols || '').split(',').map(s => s.trim()).filter(Boolean);

    // Extra dynamic systems: Fireworks, Shooting Stars, Flowing Ribbons
    const fireworks = [];
    const meteors = [];
    let fwTick = 0;
    let meteorTick = 0;
    let timeTick = 0;

    const hasFireworks = fx === 'mixed_tet' || fx === 'tet' || fx === 'national_0209';
    const hasMeteors = fx === 'qixi';
    const hasChampagneRibbon = fx === 'roses' || fx === 'women_2010';
    const hasRedRibbon = fx === 'national_0209';
    const hasTurquoiseRays = fx === 'teacher_2011';

    function spawnFirework(edgeMode = 'edges') {
      const side = Math.random() < 0.5 ? 'left' : 'right';
      const x = edgeMode === 'edges'
        ? (side === 'left' ? w * (0.04 + Math.random() * 0.18) : w * (0.78 + Math.random() * 0.18))
        : w * (0.12 + Math.random() * 0.76);
      const y = h * (0.12 + Math.random() * 0.42);
      const colors = fx === 'national_0209'
        ? ['#DA251D', '#FFDE2E', '#FF5533', '#FFF099']
        : ['#E63946', '#FFD166', '#FF9F1C', '#FFE699', '#D92626'];
      const mainCol = colors[Math.floor(Math.random() * colors.length)];
      const sparks = [];
      const n = 22 + Math.floor(Math.random() * 14);
      for (let i = 0; i < n; i++) {
        const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.18;
        const spd = 1.4 + Math.random() * 2.6;
        sparks.push({
          x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
          life: 1, decay: 0.012 + Math.random() * 0.01,
          size: 1.8 + Math.random() * 2.2,
          color: i % 3 === 0 ? '#FFE88A' : mainCol
        });
      }
      fireworks.push({ sparks });
    }

    function spawnMeteor() {
      meteors.push({
        x: w * (0.35 + Math.random() * 0.8),
        y: -30 - Math.random() * 80,
        vx: -8 - Math.random() * 5,
        vy: 5 + Math.random() * 3.5,
        len: 75 + Math.random() * 65,
        life: 1
      });
    }

    function getKindPool() {
      switch (fx) {
        case 'mixed_tet':
        case 'tet': return ['dao', 'dao', 'mai', 'glitter_star'];
        case 'tet_blossoms':
        case 'spring': return ['sakura', 'sakura', 'sakura', 'butterfly'];
        case 'summer_sun':
        case 'summer': return ['sun_bubble', 'sun_bubble', 'sparkle'];
        case 'autumn_leaves':
        case 'autumn': return ['maple'];
        case 'snow':
        case 'winter': return ['crystal_snow'];
        case 'christmas': return ['soft_snow', 'soft_snow', 'candle_star'];
        case 'halloween': return ['bat', 'firefly_orange', 'firefly_orange'];
        case 'vulan': return ['lotus_up'];
        case 'thanksgiving': return ['oak_leaf'];
        case 'roses':
        case 'women_2010': return ['velvet_rose'];
        case 'teacher_2011': return ['sunflower_petal', 'turquoise_spark'];
        case 'women_0803': return ['lavender_bud', 'peony_petal'];
        case 'valentine': return ['red_rose_down', 'ruby_heart_up'];
        case 'love_520': return ['peach_heart_up', 'glow_bubble_up'];
        case 'qixi': return ['sky_lantern_up', 'sky_lantern_up', 'star'];
        case 'national_0209': return ['gold_star5', 'gold_star5', 'sparkle'];
        case 'midautumn': return ['mooncake', 'sparkle', 'gold_star5'];
        case 'sparkles': return ['sparkle'];
        case 'leaves': return ['leaf'];
        case 'lanterns': return ['sky_lantern_up', 'sparkle'];
        default: return ['dao', 'mai', 'sparkle'];
      }
    }

    const pool = getKindPool();
    function makeParticle(scatterY) {
      const kind = pool[Math.floor(Math.random() * pool.length)];
      const isUp = kind.endsWith('_up');
      const isHoriz = kind === 'bat';

      let x = Math.random() * w;
      let y = scatterY ? Math.random() * h : (isUp ? h + 30 + Math.random() * 60 : -26 - Math.random() * 50);
      let vx = (Math.random() - 0.4) * 0.8 * speedMul;
      let vy = (0.7 + Math.random() * 1.1) * speedMul;
      let size = 7 + Math.random() * 7;

      if (isUp) {
        vy = -(0.55 + Math.random() * 0.95) * speedMul;
        vx = (Math.random() - 0.5) * 0.4 * speedMul;
      }
      if (isHoriz) {
        x = scatterY ? Math.random() * w : -40 - Math.random() * 80;
        y = h * (0.1 + Math.random() * 0.58);
        vx = (1.6 + Math.random() * 1.8) * speedMul;
        vy = (Math.random() - 0.5) * 0.35;
        size = 11 + Math.random() * 8;
      } else if (kind === 'maple') {
        size = 10 + Math.random() * 9;
        vx = (0.9 + Math.random() * 1.3) * speedMul;
        vy = (0.6 + Math.random() * 0.8) * speedMul;
      } else if (kind === 'oak_leaf') {
        size = 10 + Math.random() * 8;
        vx = (0.5 + Math.random() * 0.7) * speedMul;
        vy = (0.65 + Math.random() * 0.95) * speedMul;
      } else if (kind === 'crystal_snow') {
        size = 6 + Math.random() * 8.5;
        vy = (0.45 + Math.random() * 0.75) * speedMul;
        vx = (Math.random() - 0.5) * 0.35;
      } else if (kind === 'butterfly') {
        size = 9 + Math.random() * 6;
        vx = (Math.random() < 0.5 ? -1 : 1) * (0.7 + Math.random() * 0.8) * speedMul;
        vy = (Math.random() - 0.5) * 0.55;
        y = h * (0.14 + Math.random() * 0.72);
      } else if (kind === 'sky_lantern_up') {
        size = 12 + Math.random() * 10;
        vy = -(0.45 + Math.random() * 0.55) * speedMul;
      } else if (kind === 'lotus_up') {
        size = 10 + Math.random() * 8;
        vy = -(0.4 + Math.random() * 0.55) * speedMul;
      } else if (kind === 'mooncake') {
        size = 13 + Math.random() * 8;
        vy = (0.45 + Math.random() * 0.65) * speedMul;
      } else if (kind === 'sun_bubble' || kind === 'glow_bubble_up') {
        size = 8 + Math.random() * 16;
      } else if (kind === 'glitter_star' || kind === 'candle_star' || kind === 'turquoise_spark') {
        size = 3.5 + Math.random() * 5.5;
      }

      const bCols = ['#F9B8CE', '#CBE8FA', '#FDE2A7', '#DFC9FA'];
      return {
        x, y, vx, vy, size, kind, isUp, isHoriz,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * (kind === 'crystal_snow' ? 0.015 : 0.032),
        sway: Math.random() * Math.PI * 2,
        swaySpeed: 0.016 + Math.random() * 0.025,
        wingPhase: Math.random() * Math.PI * 2,
        alpha: (0.48 + Math.random() * 0.52) * baseOpacity,
        color: bCols[Math.floor(Math.random() * bCols.length)],
        sym: customSymbols.length ? customSymbols[Math.floor(Math.random() * customSymbols.length)] : '✨'
      };
    }

    const items = Array.from({ length: count }, () => makeParticle(true));

    function drawFivePointStar(r, fill) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        const rad = i % 2 === 0 ? r : r * 0.42;
        if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      ctx.closePath();
      ctx.fill();
    }

    function drawHeart(r, fill) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.35);
      ctx.bezierCurveTo(-r, -r * 0.45, -r * 0.95, -r * 1.15, 0, -r * 0.42);
      ctx.bezierCurveTo(r * 0.95, -r * 1.15, r, -r * 0.45, 0, r * 0.35);
      ctx.fill();
    }

    function drawSnowflake6(r) {
      ctx.strokeStyle = 'rgba(255,255,255,0.94)';
      ctx.lineWidth = Math.max(1.2, r * 0.14);
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -r);
        // Branches
        ctx.moveTo(0, -r * 0.52);
        ctx.lineTo(-r * 0.28, -r * 0.72);
        ctx.moveTo(0, -r * 0.52);
        ctx.lineTo(r * 0.28, -r * 0.72);
        ctx.moveTo(0, -r * 0.78);
        ctx.lineTo(-r * 0.18, -r * 0.92);
        ctx.moveTo(0, -r * 0.78);
        ctx.lineTo(r * 0.18, -r * 0.92);
        ctx.stroke();
        ctx.restore();
      }
    }

    function drawRibbon(phase, colorA, colorB, yPct, amp) {
      ctx.save();
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.25, colorA);
      grad.addColorStop(0.55, colorB);
      grad.addColorStop(0.85, colorA);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let x = 0; x <= w; x += 24) {
        const y = h * yPct + Math.sin(x * 0.0045 + phase) * amp + Math.cos(x * 0.002 + phase * 0.6) * (amp * 0.45);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }

    function drawParticle(p) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.globalAlpha = p.alpha;

      const k = p.kind;
      if (k === 'dao' || k === 'sakura' || k === 'mai' || k === 'peony_petal') {
        ctx.rotate(p.rot);
        ctx.fillStyle = k === 'mai' ? '#F6C84C' : k === 'peony_petal' ? '#D689B6' : k === 'sakura' ? '#FFC4D6' : '#F49CB2';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 0.95, p.size * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = k === 'mai' ? '#FFE88A' : k === 'peony_petal' ? '#F2C1DE' : '#FFE3EC';
        ctx.beginPath();
        ctx.ellipse(p.size * 0.2, -p.size * 0.14, p.size * 0.55, p.size * 0.3, 0.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (k === 'velvet_rose' || k === 'red_rose_down') {
        ctx.rotate(p.rot);
        ctx.fillStyle = k === 'velvet_rose' ? '#9B1B3E' : '#C9202B';
        ctx.beginPath();
        ctx.moveTo(0, -p.size * 0.9);
        ctx.bezierCurveTo(p.size * 0.9, -p.size * 0.4, p.size * 0.85, p.size * 0.75, 0, p.size * 0.9);
        ctx.bezierCurveTo(-p.size * 0.85, p.size * 0.75, -p.size * 0.9, -p.size * 0.4, 0, -p.size * 0.9);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,190,205,0.22)';
        ctx.beginPath();
        ctx.ellipse(-p.size * 0.2, -p.size * 0.2, p.size * 0.3, p.size * 0.5, 0.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (k === 'butterfly') {
        const flap = Math.abs(Math.sin(p.wingPhase));
        ctx.scale(p.vx < 0 ? -1 : 1, 1);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(-p.size * 0.35 * (0.35 + flap * 0.65), -p.size * 0.18, p.size * 0.65 * (0.35 + flap * 0.65), p.size * 0.42, -0.45, 0, Math.PI * 2);
        ctx.ellipse(-p.size * 0.28 * (0.35 + flap * 0.65), p.size * 0.25, p.size * 0.46 * (0.35 + flap * 0.65), p.size * 0.3, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(110,85,95,0.65)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(0, -p.size * 0.4);
        ctx.lineTo(0, p.size * 0.45);
        ctx.stroke();
      } else if (k === 'sun_bubble' || k === 'glow_bubble_up') {
        const grd = ctx.createRadialGradient(-p.size * 0.2, -p.size * 0.2, 1, 0, 0, p.size);
        if (k === 'sun_bubble') {
          grd.addColorStop(0, 'rgba(255,250,210,0.62)');
          grd.addColorStop(0.7, 'rgba(255,212,115,0.18)');
          grd.addColorStop(1, 'rgba(255,212,115,0)');
        } else {
          grd.addColorStop(0, 'rgba(255,235,240,0.68)');
          grd.addColorStop(0.7, 'rgba(255,180,198,0.22)');
          grd.addColorStop(1, 'rgba(255,180,198,0)');
        }
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (k === 'maple') {
        ctx.rotate(p.rot);
        ctx.fillStyle = p.x % 2 > 1 ? '#D64527' : '#E8702A';
        ctx.beginPath();
        const r = p.size;
        ctx.moveTo(0, r * 0.7);
        ctx.lineTo(r * 0.14, r * 0.25);
        ctx.lineTo(r * 0.75, r * 0.18);
        ctx.lineTo(r * 0.42, -r * 0.12);
        ctx.lineTo(r * 0.65, -r * 0.55);
        ctx.lineTo(r * 0.2, -r * 0.35);
        ctx.lineTo(0, -r * 0.95);
        ctx.lineTo(-r * 0.2, -r * 0.35);
        ctx.lineTo(-r * 0.65, -r * 0.55);
        ctx.lineTo(-r * 0.42, -r * 0.12);
        ctx.lineTo(-r * 0.75, r * 0.18);
        ctx.lineTo(-r * 0.14, r * 0.25);
        ctx.closePath();
        ctx.fill();
      } else if (k === 'oak_leaf') {
        ctx.rotate(p.rot);
        ctx.fillStyle = '#C68B3A';
        const r = p.size;
        ctx.beginPath();
        ctx.moveTo(0, r * 0.9);
        ctx.bezierCurveTo(r * 0.55, r * 0.55, r * 0.65, r * 0.15, r * 0.35, 0);
        ctx.bezierCurveTo(r * 0.65, -r * 0.2, r * 0.55, -r * 0.6, r * 0.2, -r * 0.55);
        ctx.bezierCurveTo(r * 0.2, -r * 0.95, -r * 0.2, -r * 0.95, -r * 0.2, -r * 0.55);
        ctx.bezierCurveTo(-r * 0.55, -r * 0.6, -r * 0.65, -r * 0.2, -r * 0.35, 0);
        ctx.bezierCurveTo(-r * 0.65, r * 0.15, -r * 0.55, r * 0.55, 0, r * 0.9);
        ctx.fill();
        ctx.strokeStyle = '#8C5B1F';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, r * 0.95);
        ctx.lineTo(0, -r * 0.75);
        ctx.stroke();
      } else if (k === 'crystal_snow') {
        ctx.rotate(p.rot);
        drawSnowflake6(p.size);
      } else if (k === 'soft_snow') {
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
        ctx.fill();
      } else if (k === 'candle_star' || k === 'glitter_star' || k === 'sparkle' || k === 'star' || k === 'turquoise_spark') {
        const tw = 0.55 + 0.45 * Math.sin(p.sway * 3.1);
        const s = p.size * tw;
        const col = k === 'turquoise_spark' ? '#2DBFB5' : k === 'candle_star' ? '#FFD466' : (theme.gold_color || '#E5C062');
        ctx.fillStyle = col;
        ctx.shadowBlur = k === 'candle_star' || k === 'turquoise_spark' ? 12 : 6;
        ctx.shadowColor = col;
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const ang = (i * Math.PI) / 2;
          ctx.lineTo(Math.cos(ang) * s * 1.45, Math.sin(ang) * s * 1.45);
          ctx.lineTo(Math.cos(ang + Math.PI / 4) * s * 0.34, Math.sin(ang + Math.PI / 4) * s * 0.34);
        }
        ctx.closePath();
        ctx.fill();
      } else if (k === 'gold_star5') {
        ctx.rotate(p.rot * 0.5);
        ctx.shadowBlur = 8;
        ctx.shadowColor = '#FFE055';
        drawFivePointStar(p.size * 0.85, '#FFDA2E');
      } else if (k === 'bat') {
        const flap = Math.sin(p.wingPhase) * 0.45;
        ctx.fillStyle = '#2A1B33';
        const r = p.size;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-r * 0.6, -r * (0.9 + flap), -r * 1.45, -r * (0.1 - flap));
        ctx.quadraticCurveTo(-r * 0.8, r * 0.15, -r * 0.45, r * 0.4);
        ctx.lineTo(0, r * 0.15);
        ctx.lineTo(r * 0.45, r * 0.4);
        ctx.quadraticCurveTo(r * 0.8, r * 0.15, r * 1.45, -r * (0.1 - flap));
        ctx.quadraticCurveTo(r * 0.6, -r * (0.9 + flap), 0, 0);
        ctx.fill();
      } else if (k === 'firefly_orange') {
        const glow = 0.55 + 0.45 * Math.sin(p.sway * 2.5);
        ctx.globalAlpha = p.alpha * glow;
        ctx.fillStyle = '#FF9129';
        ctx.shadowBlur = 14;
        ctx.shadowColor = '#FF7B00';
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.38, 0, Math.PI * 2);
        ctx.fill();
      } else if (k === 'lotus_up') {
        ctx.rotate(Math.sin(p.sway) * 0.2);
        // Golden aura halo
        const grd = ctx.createRadialGradient(0, 0, 1, 0, 0, p.size * 1.55);
        grd.addColorStop(0, 'rgba(255,226,138,0.62)');
        grd.addColorStop(1, 'rgba(255,226,138,0)');
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 1.55, 0, Math.PI * 2);
        ctx.fill();
        // Pink lotus petal
        ctx.fillStyle = '#F7A8C4';
        ctx.beginPath();
        ctx.moveTo(0, -p.size * 0.95);
        ctx.bezierCurveTo(p.size * 0.65, -p.size * 0.3, p.size * 0.55, p.size * 0.6, 0, p.size * 0.85);
        ctx.bezierCurveTo(-p.size * 0.55, p.size * 0.6, -p.size * 0.65, -p.size * 0.3, 0, -p.size * 0.95);
        ctx.fill();
      } else if (k === 'sunflower_petal') {
        ctx.rotate(p.rot);
        ctx.fillStyle = '#F4BE2A';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 1.35, p.size * 0.36, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#E09A1B';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 0.8, p.size * 0.14, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (k === 'lavender_bud') {
        ctx.rotate(p.rot * 0.5);
        ctx.strokeStyle = '#6A8563';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, p.size * 1.1);
        ctx.lineTo(0, -p.size * 0.9);
        ctx.stroke();
        ctx.fillStyle = '#8F6BC8';
        for (let b = -3; b <= 1; b++) {
          ctx.beginPath();
          ctx.ellipse(-2.5, b * p.size * 0.24, p.size * 0.24, p.size * 0.16, -0.5, 0, Math.PI * 2);
          ctx.ellipse(2.5, b * p.size * 0.24, p.size * 0.24, p.size * 0.16, 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (k === 'ruby_heart_up') {
        drawHeart(p.size * 0.95, '#C81D4E');
      } else if (k === 'peach_heart_up') {
        drawHeart(p.size * 0.72, '#FF9BAA');
      } else if (k === 'sky_lantern_up') {
        const r = p.size;
        const glow = ctx.createRadialGradient(0, r * 0.15, 2, 0, 0, r * 1.4);
        glow.addColorStop(0, 'rgba(255,214,112,0.58)');
        glow.addColorStop(1, 'rgba(255,140,40,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F28A30';
        ctx.beginPath();
        ctx.roundRect(-r * 0.46, -r * 0.58, r * 0.92, r * 1.05, r * 0.28);
        ctx.fill();
        ctx.fillStyle = '#FFE89E';
        ctx.beginPath();
        ctx.arc(0, r * 0.25, r * 0.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (k === 'mooncake') {
        ctx.rotate(p.rot * 0.35);
        const r = p.size * 0.78;
        ctx.fillStyle = '#C98338';
        ctx.beginPath();
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI * 2) / 12;
          ctx.arc(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72, r * 0.28, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.fillStyle = '#E09F4F';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.75, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#8F5019';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#8F5019';
        ctx.beginPath();
        ctx.rect(-r * 0.24, -r * 0.24, r * 0.48, r * 0.48);
        ctx.stroke();
      } else if (k === 'leaf') {
        ctx.rotate(p.rot);
        ctx.fillStyle = '#6D9368';
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.quadraticCurveTo(p.size * 0.85, 0, 0, p.size);
        ctx.quadraticCurveTo(-p.size * 0.85, 0, 0, -p.size);
        ctx.fill();
      }
      ctx.restore();
    }

    function frame() {
      timeTick += 0.016;
      ctx.clearRect(0, 0, w, h);

      // Ambient flowing silk ribbons (20/10 champagne, 02/09 red silk)
      if (hasChampagneRibbon) {
        drawRibbon(timeTick * 1.1, 'rgba(229,199,142,0.38)', 'rgba(246,227,188,0.52)', 0.24, 24);
        drawRibbon(-timeTick * 0.85 + 2, 'rgba(229,199,142,0.28)', 'rgba(255,212,226,0.38)', 0.76, 18);
      }
      if (hasRedRibbon) {
        drawRibbon(timeTick * 1.2, 'rgba(218,37,29,0.28)', 'rgba(255,218,46,0.34)', 0.22, 22);
        drawRibbon(-timeTick * 0.9 + 1.5, 'rgba(218,37,29,0.25)', 'rgba(255,100,80,0.28)', 0.82, 18);
      }
      // Turquoise diagonal glow rays for 20/11
      if (hasTurquoiseRays) {
        ctx.save();
        for (let i = 0; i < 3; i++) {
          const rx = w * (0.18 + i * 0.34) + Math.sin(timeTick + i) * 35;
          const rg = ctx.createLinearGradient(rx, 0, rx - 140, h * 0.65);
          rg.addColorStop(0, 'rgba(64,209,196,0.16)');
          rg.addColorStop(1, 'rgba(64,209,196,0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.moveTo(rx, 0);
          ctx.lineTo(rx + 60, 0);
          ctx.lineTo(rx - 140, h * 0.7);
          ctx.lineTo(rx - 220, h * 0.7);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Periodic wind gust for Autumn maple leaves
      const autumnGust = fx === 'autumn_leaves' || fx === 'autumn' ? Math.max(0, Math.sin(timeTick * 0.85)) * 1.8 : 0;

      // Update & draw particles
      for (const p of items) {
        p.sway += p.swaySpeed;
        p.wingPhase += p.kind === 'bat' ? 0.28 : 0.2;
        if (p.isHoriz) {
          p.x += p.vx;
          p.y += p.vy + Math.sin(p.sway * 1.8) * 0.8;
          if (p.x > w + 60) Object.assign(p, makeParticle(false));
        } else if (p.kind === 'butterfly') {
          p.x += p.vx;
          p.y += p.vy + Math.sin(p.sway * 2.2) * 1.1;
          if (p.x < -50 || p.x > w + 50 || p.y < -40 || p.y > h + 40) Object.assign(p, makeParticle(true));
        } else {
          p.x += p.vx + autumnGust + Math.sin(p.sway) * 0.55;
          p.y += p.vy;
          p.rot += p.vrot;
          if ((p.isUp && p.y < -50) || (!p.isUp && p.y > h + 40) || p.x < -60 || p.x > w + 60) {
            Object.assign(p, makeParticle(false));
          }
        }
        drawParticle(p);
      }

      // Fireworks bursts (Tết edges / 02-09)
      if (hasFireworks) {
        fwTick++;
        if (fwTick % (fx === 'national_0209' ? 75 : 88) === 0) {
          spawnFirework(fx === 'national_0209' ? 'wide' : 'edges');
        }
        for (let i = fireworks.length - 1; i >= 0; i--) {
          const fw = fireworks[i];
          let alive = 0;
          for (const s of fw.sparks) {
            s.x += s.vx;
            s.y += s.vy;
            s.vy += 0.032;
            s.life -= s.decay;
            if (s.life > 0) {
              alive++;
              ctx.save();
              ctx.globalAlpha = s.life * baseOpacity;
              ctx.fillStyle = s.color;
              ctx.shadowBlur = 8;
              ctx.shadowColor = s.color;
              ctx.beginPath();
              ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
          }
          if (!alive) fireworks.splice(i, 1);
        }
      }

      // Diagonal shooting stars (Thất Tịch)
      if (hasMeteors) {
        meteorTick++;
        if (meteorTick % 65 === 0) spawnMeteor();
        for (let i = meteors.length - 1; i >= 0; i--) {
          const m = meteors[i];
          m.x += m.vx;
          m.y += m.vy;
          m.life -= 0.014;
          if (m.life <= 0 || m.x < -160 || m.y > h + 160) {
            meteors.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.globalAlpha = m.life * baseOpacity;
          const tailX = m.x - (m.vx / 10) * m.len;
          const tailY = m.y - (m.vy / 10) * m.len;
          const grad = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
          grad.addColorStop(0, '#FFFFFF');
          grad.addColorStop(0.4, '#FFE9A6');
          grad.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(tailX, tailY);
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(m.x, m.y, 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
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
