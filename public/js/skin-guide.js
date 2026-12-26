(async function () {
  const { user } = await LS.init();

  const SKIN_TYPES = [
    {
      key: 'dau',
      name: 'Da dầu & mụn',
      icon: '💧',
      short: 'Tiết dầu nhiều ở vùng chữ T & má, dễ bí tắc lỗ chân lông và xuất hiện mụn ẩn/mụn sưng.',
      signs: 'Bề mặt da bóng dầu sau 2–3 giờ rửa mặt, lỗ chân lông vùng mũi rõ, dễ bám bụi và lên mụn.',
      love: ['Rau má (Centella)', 'Niacinamide', 'Trà xanh', 'PHA 2%', 'Zinc PCA'],
      avoid: 'Dầu khoáng đặc, cồn khô, sản phẩm chứa silicone nặng gây bí da.',
      tags: ['Kiềm dầu', 'Làm dịu mụn', 'Lỗ chân lông'],
      routine: [
        { step: 'Bước 1 · Làm sạch', title: 'Tẩy trang & Gel pH 5.5', desc: 'Làm sạch bã nhờn nhẹ nhàng, không rửa mặt quá 2 lần/ngày.' },
        { step: 'Bước 2 · Cân bằng', title: 'Toner Trà xanh / PHA', desc: 'Cấp nước tức thì và làm thông thoáng lỗ chân lông.' },
        { step: 'Bước 3 · Tinh chất', title: 'Serum Rau má / Niacinamide', desc: 'Giảm đỏ mụn, kiểm soát dầu thừa và mờ thâm sau mụn.' },
        { step: 'Bước 4 · Bảo vệ', title: 'Kem Gel & Chống nắng ráo mịn', desc: 'Khóa ẩm mỏng nhẹ và chống nắng SPF50+ không vệt trắng.' }
      ]
    },
    {
      key: 'kho',
      name: 'Da khô & thiếu ẩm',
      icon: '🌾',
      short: 'Làn da dễ căng rít sau khi rửa mặt, bong tróc nhẹ vùng cánh mũi hoặc khóe miệng.',
      signs: 'Bề mặt kém mịn màng, dễ xuất hiện rãnh khô nhỏ và xỉn màu khi ngồi máy lạnh lâu.',
      love: ['Ceramide 5 tầng', 'Hyaluronic Acid', 'Panthenol B5', 'Squalane', 'Bơ hạt mỡ'],
      avoid: 'Sữa rửa mặt tạo bọt sulfate mạnh, tẩy tế bào chết vật lý hạt to.',
      tags: ['Cấp ẩm sâu', 'Khóa ẩm 72H', 'Phục hồi màng da'],
      routine: [
        { step: 'Bước 1 · Làm sạch', title: 'Dầu tẩy trang & Gel dịu nhẹ', desc: 'Giữ nguyên lớp lipid tự nhiên bảo vệ da.' },
        { step: 'Bước 2 · Cân bằng', title: 'Toner cấp ẩm đa tầng', desc: 'Vỗ trực tiếp 2 lớp khi da còn ẩm để ngậm nước.' },
        { step: 'Bước 3 · Tinh chất', title: 'Serum B5 & Peptide', desc: 'Làm căng mọng và phục hồi hàng rào độ ẩm.' },
        { step: 'Bước 4 · Khóa ẩm', title: 'Kem Ceramide đậm đặc', desc: 'Khóa ẩm suốt 72 giờ và thoa chống nắng dưỡng ẩm.' }
      ]
    },
    {
      key: 'nhay-cam',
      name: 'Da nhạy cảm & ửng đỏ',
      icon: '🌿',
      short: 'Dễ châm chích, đỏ rát khi đổi thời tiết, dùng mỹ phẩm mới hoặc sau liệu trình treatment.',
      signs: 'Da mỏng, dễ kích ứng với hương liệu/cồn khô, thường xuyên nóng rát hai bên gò má.',
      love: ['Centella Asiatica', 'Madecassoside', 'Panthenol B5', 'Allantoin', 'Beta-Glucan'],
      avoid: 'Hương liệu nhân tạo, tinh dầu nồng, AHA/BHA nồng độ cao chưa quen da.',
      tags: ['0% Cồn khô', 'Giảm ửng đỏ', 'Lành tính'],
      routine: [
        { step: 'Bước 1 · Làm sạch', title: 'Sữa rửa mặt Amino Acid', desc: 'Rửa bằng nước mát, thấm khô bằng khăn mềm.' },
        { step: 'Bước 2 · Làm dịu', title: 'Toner không cồn', desc: 'Giảm nhiệt bề mặt da và cấp ẩm êm ái.' },
        { step: 'Bước 3 · Phục hồi', title: 'Serum Rau má B5', desc: 'Làm dịu mẩn đỏ và tái tạo nền da khỏe dần.' },
        { step: 'Bước 4 · Bảo vệ', title: 'Kem Cica & Chống nắng dịu nhẹ', desc: 'Màng lọc an toàn cho cả vùng da mắt nhạy cảm.' }
      ]
    },
    {
      key: 'hon-hop',
      name: 'Da hỗn hợp',
      icon: '⚖️',
      short: 'Vùng chữ T (trán, mũi, cằm) tiết dầu nhẹ nhưng hai bên má lại bình thường hoặc hơi khô.',
      signs: 'Mụn đầu đen tập trung ở mũi trong khi vùng má đôi khi thiếu ẩm, khó chọn kem dưỡng.',
      love: ['Trà xanh hữu cơ', 'Hyaluronic Acid', 'Niacinamide', 'Rau má', 'PHA dịu nhẹ'],
      avoid: 'Sản phẩm quá đặc cho toàn mặt hoặc sản phẩm kiềm dầu quá mạnh làm khô vùng má.',
      tags: ['Cân bằng ẩm', 'Dịu nhẹ', 'Đa vùng da'],
      routine: [
        { step: 'Bước 1 · Làm sạch', title: 'Gel thảo mộc cân bằng pH', desc: 'Tập trung massage kỹ vùng chữ T hơn vùng má.' },
        { step: 'Bước 2 · Cân bằng', title: 'Toner Trà xanh / PHA', desc: 'Điều tiết dầu vùng mũi mà không làm khô hai má.' },
        { step: 'Bước 3 · Tinh chất', title: 'Serum cấp nước Rau má', desc: 'Phục hồi đều màu và giữ độ mướt tự nhiên.' },
        { step: 'Bước 4 · Khóa ẩm', title: 'Kem Gel mỏng nhẹ', desc: 'Thoa mỏng vùng T, dặm thêm một lớp ở vùng má.' }
      ]
    },
    {
      key: 'xin-mau',
      name: 'Da xỉn màu & thâm mụn',
      icon: '✨',
      short: 'Sắc da không đều, còn vết thâm nâu/đỏ sau mụn và thiếu độ rạng rỡ khi thức dậy.',
      signs: 'Bề mặt da kém tươi sáng, dễ sạm dưới nắng và vết thâm mụn mờ rất chậm.',
      love: ['Niacinamide 10%', 'Vitamin C ổn định', 'Tranexamic Acid', 'PHA', 'Chống nắng SPF50+'],
      avoid: 'Bỏ quên kem chống nắng ban ngày — khiến mọi hoạt chất dưỡng sáng giảm tác dụng.',
      tags: ['Dưỡng sáng', 'Mờ thâm', 'Đều màu da'],
      routine: [
        { step: 'Bước 1 · Làm sạch', title: 'Tẩy trang sạch lớp kem CN', desc: 'Đảm bảo lỗ chân lông sạch thoáng mỗi tối.' },
        { step: 'Bước 2 · Làm mịn', title: 'Toner PHA 2%', desc: 'Loại bỏ nhẹ tế bào sừng xỉn màu 3–4 tối/tuần.' },
        { step: 'Bước 3 · Dưỡng sáng', title: 'Serum Niacinamide & Vit C', desc: 'Mờ thâm và tăng cường chống oxy hóa buổi sáng.' },
        { step: 'Bước 4 · Chống nắng', title: 'SPF50+ PA++++ phổ rộng', desc: 'Ngăn tia UV tái hình thành sắc tố tối màu.' }
      ]
    },
    {
      key: 'lao-hoa',
      name: 'Da lão hóa sớm / mệt mỏi',
      icon: '🌸',
      short: 'Da giảm độ đàn hồi, xuất hiện nếp nhăn li ti vùng mắt/khóe miệng và phục hồi chậm.',
      signs: 'Khuôn mặt dễ trông mệt mỏi, thiếu độ căng bóng tự nhiên sau tuổi 25.',
      love: ['Bakuchiol 1%', 'Peptide', 'Ceramide', 'Squalane', 'Vitamin C'],
      avoid: 'Lạm dụng Retinol nồng độ cao không có bước phục hồi dẫn đến bong tróc.',
      tags: ['Đàn hồi', 'Tái tạo đêm', 'Căng bóng'],
      routine: [
        { step: 'Bước 1 · Làm sạch', title: 'Dầu tẩy trang & Gel êm dịu', desc: 'Tránh chà xát mạnh làm chảy xệ da.' },
        { step: 'Bước 2 · Cấp ẩm', title: 'Toner dưỡng ẩm mềm mịn', desc: 'Tạo nền ẩm lý tưởng cho hoạt chất trẻ hóa.' },
        { step: 'Bước 3 · Tái tạo', title: 'Tinh chất Bakuchiol & Peptide', desc: 'Nuôi dưỡng đàn hồi ban đêm không bong tróc.' },
        { step: 'Bước 4 · Khóa ẩm', title: 'Kem Ceramide & Chống nắng', desc: 'Chống nắng đều đặn là bí quyết trẻ lâu nhất.' }
      ]
    }
  ];

  // Prefill consultation form if logged in
  if (user) {
    document.getElementById('scName').value = user.name || '';
    document.getElementById('scEmail').value = user.email || '';
    document.getElementById('scPhone').value = user.phone || '';
  }

  // ==================== 1. SKIN TYPES CARDS & DETAIL ====================
  let selectedKey = new URLSearchParams(location.search).get('type') || 'dau';
  if (!SKIN_TYPES.some(s => s.key === selectedKey)) selectedKey = 'dau';

  const gridEl = document.getElementById('skinTypesGrid');
  const detailEl = document.getElementById('skinDetailPanel');

  function renderSkinCards() {
    gridEl.innerHTML = SKIN_TYPES.map(s => `
      <button type="button" class="skin-card ${s.key === selectedKey ? 'active' : ''}" data-skin-key="${s.key}">
        <div class="skin-card-top">
          <div class="skin-icon">${s.icon}</div>
          <span style="font-size:12px;color:var(--color-primary);font-weight:600">${s.key === selectedKey ? 'Đang xem ✓' : 'Xem đề xuất →'}</span>
        </div>
        <h3>${LS.escapeHtml(s.name)}</h3>
        <p>${LS.escapeHtml(s.short)}</p>
        <div class="skin-tags">
          ${s.tags.map(t => `<span class="skin-tag">${LS.escapeHtml(t)}</span>`).join('')}
        </div>
      </button>
    `).join('');

    gridEl.querySelectorAll('[data-skin-key]').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedKey = btn.dataset.skinKey;
        renderSkinCards();
        renderSkinDetail(selectedKey);
        detailEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    });
  }

  async function renderSkinDetail(key) {
    const info = SKIN_TYPES.find(s => s.key === key) || SKIN_TYPES[0];
    detailEl.innerHTML = `<div style="padding:24px;text-align:center;color:var(--color-muted)">Đang tải sản phẩm phù hợp cho ${LS.escapeHtml(info.name)}...</div>`;
    const res = await LS.api(`/api/products?skin_type=${encodeURIComponent(key)}&limit=8&sort=bestseller`);
    const prods = res.products || [];

    detailEl.innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:16px;padding-bottom:18px;border-bottom:1px solid var(--color-light-green)">
        <div style="max-width:680px">
          <span class="eyebrow">Hồ sơ &amp; Đề xuất sản phẩm</span>
          <h3 style="font-family:var(--font-serif);font-size:32px;margin:0 0 6px">${info.icon} ${LS.escapeHtml(info.name)}</h3>
          <p style="margin:0;color:var(--color-muted);font-size:14.5px"><strong>Dấu hiệu nhận biết:</strong> ${LS.escapeHtml(info.signs)}</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <a href="/products.html?skin_type=${encodeURIComponent(key)}" class="btn btn-outline btn-sm">Lọc trong cửa hàng →</a>
          <button type="button" class="btn btn-primary btn-sm" id="btnAskExpert">Nhờ chuyên viên tư vấn</button>
        </div>
      </div>

      <div class="form-row" style="margin:20px 0">
        <div style="background:var(--color-light-green);padding:16px 18px;border-radius:12px">
          <strong style="color:var(--color-primary);display:block;margin-bottom:6px">✓ Thành phần nên ưu tiên</strong>
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            ${info.love.map(x => `<span style="background:#fff;color:var(--color-primary);padding:4px 10px;border-radius:999px;font-size:12.5px;font-weight:500">${LS.escapeHtml(x)}</span>`).join('')}
          </div>
        </div>
        <div style="background:#fdf3f2;padding:16px 18px;border-radius:12px">
          <strong style="color:var(--color-danger);display:block;margin-bottom:6px">! Nên hạn chế / tránh</strong>
          <div style="font-size:13.5px;color:#5a3230">${LS.escapeHtml(info.avoid)}</div>
        </div>
      </div>

      <h4 style="margin:22px 0 8px;font-size:15px">Chu trình chăm sóc gợi ý cho ${LS.escapeHtml(info.name)}</h4>
      <div class="routine-grid">
        ${info.routine.map(r => `
          <div class="routine-step">
            <span class="step-num">${LS.escapeHtml(r.step)}</span>
            <h4>${LS.escapeHtml(r.title)}</h4>
            <p>${LS.escapeHtml(r.desc)}</p>
          </div>
        `).join('')}
      </div>

      <h4 style="margin:26px 0 14px;font-size:16px">Sản phẩm LÀNH SKIN đề xuất hợp với ${LS.escapeHtml(info.name)} (${prods.length} sản phẩm)</h4>
      ${prods.length
        ? `<div class="product-grid" id="skinRecGrid">${prods.map(LS.productCardHtml).join('')}</div>`
        : `<p style="color:var(--color-muted)">Hiện đang cập nhật thêm sản phẩm cho nhóm da này.</p>`}
    `;

    const recGrid = document.getElementById('skinRecGrid');
    if (recGrid) LS.bindProductGridEvents(recGrid);
    document.getElementById('btnAskExpert')?.addEventListener('click', () => {
      document.getElementById('scSkinType').value = info.name;
      document.getElementById('scMessage').value = `Mình có làn da thuộc nhóm "${info.name}", nhờ chuyên viên tư vấn thêm routine và combo sản phẩm phù hợp nhất nhé.`;
      document.getElementById('consultFormSection').scrollIntoView({ behavior: 'smooth' });
    });
  }

  renderSkinCards();
  renderSkinDetail(selectedKey);

  // ==================== 2. INTERACTIVE 4-STEP QUIZ ====================
  const QUESTIONS = [
    {
      title: '1. Sau khi rửa mặt 30 phút (không thoa gì), làn da bạn cảm thấy thế nào?',
      options: [
        { label: 'Bóng dầu toàn mặt', desc: 'Đặc biệt rõ ở trán, mũi và hai bên má', scores: { dau: 3 } },
        { label: 'Căng rít, hơi khô mốc', desc: 'Có thể bong tróc nhẹ vùng cánh mũi', scores: { kho: 3 } },
        { label: 'Đổ dầu vùng chữ T, má bình thường', desc: 'Trán & mũi nhờn nhẹ, hai má mềm hoặc hơi khô', scores: { 'hon-hop': 3 } },
        { label: 'Dễ ửng đỏ, nóng rát hoặc châm chích', desc: 'Nhạy cảm ngay cả khi rửa bằng nước thường', scores: { 'nhay-cam': 3 } }
      ]
    },
    {
      title: '2. Lỗ chân lông và bề mặt da của bạn hiện ra sao?',
      options: [
        { label: 'Lỗ chân lông to, dễ có mụn ẩn/đầu đen', desc: 'Tập trung vùng mũi, cằm và hai bên má trong', scores: { dau: 2, 'hon-hop': 1 } },
        { label: 'Lỗ chân lông nhỏ nhưng da thiếu ẩm', desc: 'Xuất hiện rãnh khô li ti quanh mắt hoặc miệng', scores: { kho: 2, 'lao-hoa': 1 } },
        { label: 'Không đều màu, còn thâm sau mụn', desc: 'Da kém tươi sáng, dễ sạm dưới ánh nắng', scores: { 'xin-mau': 3 } },
        { label: 'Kém săn chắc, có dấu hiệu lão hóa sớm', desc: 'Da phục hồi chậm, dễ trông mệt mỏi', scores: { 'lao-hoa': 3 } }
      ]
    },
    {
      title: '3. Mức độ nhạy cảm của da bạn khi thử sản phẩm mới?',
      options: [
        { label: 'Rất dễ kích ứng, mẩn đỏ', desc: 'Cần công thức tối giản 0% cồn khô & hương liệu', scores: { 'nhay-cam': 3 } },
        { label: 'Thỉnh thoảng hơi châm chích', desc: 'Nhất là khi da đang yếu hoặc sau nặn mụn', scores: { 'nhay-cam': 2, kho: 1 } },
        { label: 'Dễ lên mụn khi dùng kem dày', desc: 'Cần kết cấu gel/fluid thấm nhanh không bí', scores: { dau: 2, 'hon-hop': 1 } },
        { label: 'Khá khỏe, ít khi kích ứng', desc: 'Có thể dùng hoạt chất sáng da/trẻ hóa dịu nhẹ', scores: { 'xin-mau': 1, 'lao-hoa': 1 } }
      ]
    },
    {
      title: '4. Mục tiêu chăm sóc da ưu tiên nhất của bạn lúc này là gì?',
      options: [
        { label: 'Kiềm dầu & giảm mụn, dịu nốt đỏ', desc: 'Ưu tiên nền da sạch thoáng và ổn định', scores: { dau: 2 } },
        { label: 'Cấp ẩm sâu & phục hồi màng da', desc: 'Dưỡng da căng mọng, hết khô ráp', scores: { kho: 2, 'nhay-cam': 1 } },
        { label: 'Dưỡng sáng, mờ thâm đều màu', desc: 'Tăng độ rạng rỡ tự nhiên cho làn da', scores: { 'xin-mau': 3 } },
        { label: 'Chống lão hóa & tăng đàn hồi', desc: 'Giữ làn da mịn màng, tươi trẻ dài lâu', scores: { 'lao-hoa': 3 } }
      ]
    }
  ];

  let step = 0;
  const answers = [null, null, null, null];
  const quizBox = document.getElementById('quizBox');

  function renderQuiz() {
    if (step >= QUESTIONS.length) {
      // Calculate winner
      const totals = { dau: 0, kho: 0, 'nhay-cam': 0, 'hon-hop': 0, 'xin-mau': 0, 'lao-hoa': 0 };
      answers.forEach((optIdx, qIdx) => {
        if (optIdx === null) return;
        const sc = QUESTIONS[qIdx].options[optIdx].scores;
        Object.entries(sc).forEach(([k, v]) => { totals[k] = (totals[k] || 0) + v; });
      });
      const winnerKey = Object.entries(totals).sort((a, b) => b[1] - a[1])[0][0];
      const winner = SKIN_TYPES.find(s => s.key === winnerKey) || SKIN_TYPES[0];
      selectedKey = winner.key;
      renderSkinCards();
      renderSkinDetail(winner.key);

      quizBox.innerHTML = `<div style="text-align:center;padding:24px;color:var(--color-muted)">Đang phân tích làn da &amp; chọn sản phẩm phù hợp nhất...</div>`;
      LS.api(`/api/products?skin_type=${encodeURIComponent(winner.key)}&limit=4&sort=bestseller`).then(res => {
        const prods = res.products || [];
        quizBox.innerHTML = `
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:14px;margin-bottom:20px">
            <div>
              <span class="eyebrow">Kết quả phân tích của bạn</span>
              <h3 style="font-family:var(--font-serif);font-size:34px;margin:4px 0;color:var(--color-primary)">${winner.icon} Nhóm da phù hợp nhất: ${LS.escapeHtml(winner.name)}</h3>
              <p style="margin:0;color:var(--color-muted);max-width:650px">${LS.escapeHtml(winner.short)} Thành phần nên ưu tiên: <strong>${winner.love.slice(0, 4).join(', ')}</strong>.</p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              <button type="button" class="btn btn-outline btn-sm" id="quizRestartBtn">Làm lại trắc nghiệm</button>
              <button type="button" class="btn btn-primary btn-sm" id="quizConsultBtn">Gửi kết quả cho chuyên viên</button>
            </div>
          </div>
          <div class="product-grid" id="quizRecGrid">${prods.map(LS.productCardHtml).join('')}</div>
        `;
        const qg = document.getElementById('quizRecGrid');
        if (qg) LS.bindProductGridEvents(qg);
        document.getElementById('quizRestartBtn').addEventListener('click', () => {
          step = 0; answers.fill(null); renderQuiz();
        });
        document.getElementById('quizConsultBtn').addEventListener('click', () => {
          document.getElementById('scSkinType').value = winner.name;
          document.getElementById('scMessage').value = `Mình vừa làm trắc nghiệm tư vấn trên website LÀNH SKIN, kết quả thuộc nhóm "${winner.name}". Nhờ chuyên viên tư vấn thêm sản phẩm và cách dùng nhé!`;
          document.getElementById('consultFormSection').scrollIntoView({ behavior: 'smooth' });
        });
      });
      return;
    }

    const q = QUESTIONS[step];
    quizBox.innerHTML = `
      <div class="quiz-step-bar">
        ${QUESTIONS.map((_, i) => `<div class="quiz-step-dot ${i <= step ? 'active' : ''}"></div>`).join('')}
      </div>
      <div style="font-size:12.5px;color:var(--color-primary);font-weight:600;margin-bottom:4px">Câu hỏi ${step + 1} / ${QUESTIONS.length}</div>
      <h3 style="font-family:var(--font-serif);font-size:28px;margin:0">${LS.escapeHtml(q.title)}</h3>
      <div class="quiz-options">
        ${q.options.map((opt, idx) => `
          <button type="button" class="quiz-option ${answers[step] === idx ? 'selected' : ''}" data-opt-idx="${idx}">
            <strong>${LS.escapeHtml(opt.label)}</strong>
            <span>${LS.escapeHtml(opt.desc)}</span>
          </button>
        `).join('')}
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px">
        <button type="button" class="btn btn-outline btn-sm" id="quizPrev" ${step === 0 ? 'disabled style="opacity:.45"' : ''}>← Câu trước</button>
        <button type="button" class="btn btn-primary btn-sm" id="quizNext" ${answers[step] === null ? 'disabled style="opacity:.5"' : ''}>
          ${step === QUESTIONS.length - 1 ? 'Xem kết quả & Sản phẩm đề xuất →' : 'Câu tiếp theo →'}
        </button>
      </div>
    `;

    quizBox.querySelectorAll('[data-opt-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        answers[step] = Number(btn.dataset.optIdx);
        renderQuiz();
      });
    });
    document.getElementById('quizPrev')?.addEventListener('click', () => {
      if (step > 0) { step--; renderQuiz(); }
    });
    document.getElementById('quizNext')?.addEventListener('click', () => {
      if (answers[step] === null) return;
      step++;
      renderQuiz();
    });
  }
  renderQuiz();

  // ==================== 3. SUBMIT 1:1 CONSULTATION FORM ====================
  document.getElementById('skinConsultForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const skinLabel = document.getElementById('scSkinType').value;
    try {
      const res = await LS.api('/api/contact', {
        method: 'POST',
        body: JSON.stringify({
          name: document.getElementById('scName').value.trim(),
          phone: document.getElementById('scPhone').value.trim(),
          email: document.getElementById('scEmail').value.trim(),
          subject: `Tư vấn da: ${skinLabel}`,
          message: document.getElementById('scMessage').value.trim()
        })
      });
      LS.toast('Đã gửi yêu cầu tư vấn da! Chuyên viên LÀNH SKIN sẽ liên hệ sớm nhất.');
      e.target.reset();
    } catch (err) {
      LS.toast(err.message, 'error');
    }
  });
})();
