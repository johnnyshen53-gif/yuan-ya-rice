/* 原鴨米 — 互動翻頁手冊（《原鴨有機米・產地與體驗手冊》）
   支援 3D 翻頁動畫、左右鍵、觸控滑動與直接跳轉預約／訂購。 */
(function () {
  const PAGES = [
    `<div class="bk-cover">
      <img class="bk-logo" src="../assets/logos/logo-yuanya-full.png" alt="原鴨米商標">
      <div class="bk-tag">宜蘭三星 · 行健有機村</div>
      <h2>原鴨有機米<br>產地與體驗手冊</h2>
      <p class="bk-sub">找回老祖宗的智慧，應節而耕，稻鴨合作。</p>
      <div class="bk-meta">三星鄉有機米產銷班第五班 · 18 公頃全數有機驗證</div>
    </div>`,

    `<div class="bk-page-inner">
      <h3><b>01</b>行健有機村與原鴨米</h3>
      <p>原鴨有機米來自宜蘭縣三星鄉「行健有機村」，是宜蘭第一個全村推動有機農法的聚落。由三星鄉有機米產銷班第五班的十餘位班員共同耕作。</p>
      <div class="bk-grid3">
        <div><strong>18 公頃</strong><span>全數通過有機驗證</span></div>
        <div><strong>一年一作</strong><span>休耕養地・順應節氣</span></div>
        <div><strong>雪山山脈</strong><span>純淨水源頭灌溉</span></div>
      </div>
      <p>不施農藥、不施化肥，每一次選擇原鴨米，都是用日常三餐一起守護這片土地的生態平衡。</p>
    </div>`,

    `<div class="bk-page-inner">
      <h3><b>02</b>稻鴨共生 × 全年農事曆</h3>
      <p>禾鴨好動又雜食，在水田裡啄食害蟲與雜草，腳蹼不斷攪動泥土、促進水稻根系呼吸，讓稻子健康茁壯。</p>
      <ul class="bk-list">
        <li><b>春季・插秧</b>：引雪山山脈純淨溪水入田，順應節氣種下秧苗。</li>
        <li><b>初夏・稻鴨共生</b>：小鴨入田執勤除草除蟲，田間生機盎然。</li>
        <li><b>夏季・慢熟收割</b>：三星日夜溫差大、吹西風，稻穗飽滿香甜。</li>
        <li><b>秋冬・休耕養地</b>：一年只種一期，讓大地好好休息恢復地力。</li>
      </ul>
    </div>`,

    `<div class="bk-page-inner">
      <h3><b>03</b>米種選擇與煮飯指南</h3>
      <ul class="bk-list">
        <li><b>原鴨有機長秈白米（1kg $150 / 2kg $300）</b><br>粒粒分明、低澱粉清爽不黏，水米比約 1 : 1.1。</li>
        <li><b>原鴨有機長秈糙米（1kg $150 / 2kg $300）</b><br>免浸泡直接煮！軟 Q 不硬，水米比約 1 : 1.3。</li>
        <li><b>原鴨有機黑糙米（1kg $180）</b><br>明星新品，建議與白米 1 : 3 混煮，香氣層次豐富。</li>
        <li><b>一粒生態 3kg 家庭號（蓬萊白米 / 胚芽米 / 糙米，均 $300）</b><br>香甜 Q 軟、耐儲藏，日常餐桌最划算。</li>
      </ul>
    </div>`,

    `<div class="bk-page-inner">
      <h3><b>04</b>觀光工廠導覽與 DIY 體驗</h3>
      <p class="bk-note">※ 以下 DIY 課程目前為示範內容，實際開課項目與費用請以現場預約確認為準。</p>
      <ul class="bk-list">
        <li><b>無塵碾米館導覽（免費預約）</b>：近距離認識稻穀從篩選、碾製到真空包裝的完整流程。</li>
        <li><b>手作古早味麻糬（約 60 分／$300）</b>：蒸糯米、搗米到包餡，親子最受歡迎。</li>
        <li><b>田間爆米香（約 45 分／$250）</b>：現爆有機米香，切塊帶回家。</li>
        <li><b>親子飯糰便當 & 米穀粉烘焙（$280～$380）</b>：用自家有機米做健康點心。</li>
      </ul>
    </div>`,

    `<div class="bk-page-inner">
      <h3><b>05</b>原鴨生態菜園認養</h3>
      <p>想親手體驗從播種到採收的樂趣？農場規劃專屬有機認養區，歡迎家庭與團體一起當假日農夫。</p>
      <div class="bk-grid2">
        <div><strong>約 12 坪畦面</strong><span>獨立專屬耕作空間</span></div>
        <div><strong>約 150 棵玉米</strong><span>附有機玉米種子</span></div>
        <div><strong>租期 120 天</strong><span>完整體驗播種至豐收</span></div>
        <div><strong>NT$1,500–2,000</strong><span>依方案與管理方式計價</span></div>
      </div>
      <p>認養詳情與目前空畦狀況，歡迎直接來電 <b>03-989-1319</b> 洽詢。</p>
    </div>`,

    `<div class="bk-page-inner">
      <h3><b>06</b>整箱免運與聯絡方式</h3>
      <ul class="bk-list">
        <li><b>整箱免運規格</b>：1kg 滿 24 包、2kg 滿 10 包、3kg 滿 8 包即享免運。</li>
        <li><b>一般宅配運費</b>：每件 NT$150；貨到付款另加 NT$30（亦可到農場自取）。</li>
        <li><b>農場地址</b>：宜蘭縣三星鄉行健村行健二路二段 189 號</li>
        <li><b>專線／傳真</b>：03-989-1319 ／ 03-989-1526</li>
        <li><b>Email</b>：yuan-ya-rice@hotmail.com</li>
      </ul>
      <div class="bk-actions">
        <button type="button" class="bk-cta" data-open-modal="order">立即訂購有機米</button>
        <button type="button" class="bk-cta ghost" data-open-modal="diy">預約參訪／DIY</button>
      </div>
    </div>`,
  ];

  let cur = 0;
  let root, sheetsEl, numEl, prevBtn, nextBtn;
  let touchStartX = null;

  function renderSheets() {
    sheetsEl.innerHTML = '';
    PAGES.forEach((html, i) => {
      const sheet = document.createElement('div');
      sheet.className = 'bk-sheet';
      sheet.style.zIndex = String(PAGES.length - i);
      sheet.innerHTML = `<div class="bk-face">${html}<div class="bk-folio">${String(i + 1).padStart(2, '0')} / ${String(PAGES.length).padStart(2, '0')}</div></div>`;
      sheetsEl.appendChild(sheet);
    });
    update();
  }

  function update() {
    const sheets = sheetsEl.querySelectorAll('.bk-sheet');
    sheets.forEach((s, i) => {
      const flipped = i < cur;
      s.classList.toggle('flipped', flipped);
      s.classList.toggle('current', i === cur);
      s.style.zIndex = flipped ? String(i + 1) : String(PAGES.length - i + 10);
    });
    numEl.textContent = `${cur + 1} / ${PAGES.length}`;
    prevBtn.disabled = cur === 0;
    nextBtn.disabled = cur === PAGES.length - 1;
  }

  function go(idx) {
    cur = Math.max(0, Math.min(PAGES.length - 1, idx));
    update();
  }

  function open(startPage) {
    if (typeof startPage === 'number') cur = Math.max(0, Math.min(PAGES.length - 1, startPage));
    root.hidden = false;
    requestAnimationFrame(() => root.classList.add('open'));
    update();
  }

  function close() {
    root.classList.remove('open');
    setTimeout(() => { root.hidden = true; }, 260);
  }

  window.YuanyaBook = { open, close, go };

  document.addEventListener('DOMContentLoaded', () => {
    root = document.getElementById('bookModal');
    if (!root) return;
    sheetsEl = root.querySelector('.bk-pages');
    numEl = root.querySelector('.bk-num');
    prevBtn = root.querySelector('.bk-prev');
    nextBtn = root.querySelector('.bk-next');

    renderSheets();

    root.querySelector('.bk-close').addEventListener('click', close);
    root.addEventListener('click', (e) => {
      if (e.target === root) close();
      const modalBtn = e.target.closest('[data-open-modal]');
      if (modalBtn) {
        close();
        if (window.YuanyaUI) window.YuanyaUI.openOrder(modalBtn.dataset.openModal);
      }
    });
    prevBtn.addEventListener('click', () => go(cur - 1));
    nextBtn.addEventListener('click', () => go(cur + 1));

    // 手指左右滑動翻頁
    sheetsEl.addEventListener('pointerdown', (e) => { touchStartX = e.clientX; });
    sheetsEl.addEventListener('pointerup', (e) => {
      if (touchStartX === null) return;
      const dx = e.clientX - touchStartX;
      touchStartX = null;
      if (dx < -45) go(cur + 1);
      else if (dx > 45) go(cur - 1);
    });

    window.addEventListener('keydown', (e) => {
      if (root.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') go(cur + 1);
      else if (e.key === 'ArrowLeft') go(cur - 1);
    });

    document.querySelectorAll('[data-open-book]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = parseInt(btn.dataset.openBook || '0', 10);
        open(isNaN(p) ? 0 : p);
      });
    });
  });
})();
