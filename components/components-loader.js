/**
 * FC Sunday V2 — Components Loader
 * Loads HTML fragment components into [data-component] placeholders.
 * Must be included with defer at end of <body>.
 */

(function () {
  'use strict';

  // ── PWA detection ──────────────────────────────────────────
  const isPWA = () =>
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;

  // ── Component map ─────────────────────────────────────────
  const COMPONENTS_PATH = 'components/';

  // ── Inject HTML into placeholder ──────────────────────────
  // Mỗi lần chuyển trang trước đây phải fetch lại 4 mảnh HTML (header, sidebar,
  // bottom-nav, login-modal) rồi mới hiện khung. Giờ giữ bản đã tải trong
  // localStorage để chèn ngay, đồng thời tải lại ngầm cho lần sau.
  // Sửa nội dung thư mục components/ thì tăng FRAG_VERSION để bỏ bản cũ.
  const FRAG_VERSION = '8';
  const fragKey = name => `fc-frag-${FRAG_VERSION}-${name}`;

  function fetchFragment(name) {
    return fetch(`${COMPONENTS_PATH}${name}.html`).then(res => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.text();
    }).then(html => {
      try { localStorage.setItem(fragKey(name), html); } catch (e) {}
      return html;
    });
  }

  async function loadComponent(el) {
    const name = el.getAttribute('data-component');
    if (!name) return;
    let html = null;
    try { html = localStorage.getItem(fragKey(name)); } catch (e) {}
    try {
      if (html) {
        // làm mới ngầm, mỗi phiên một lần là đủ (đổi nội dung thì đã có FRAG_VERSION)
        let fresh = false; try { fresh = sessionStorage.getItem(fragKey(name)) === '1'; } catch (e) {}
        if (!fresh) fetchFragment(name).then(() => { try { sessionStorage.setItem(fragKey(name), '1'); } catch (e) {} }).catch(() => {});
      }
      else html = await fetchFragment(name);
      el.insertAdjacentHTML('afterend', html);
      el.remove();
    } catch (e) {
      console.warn(`[FC Sunday] Component "${name}" failed to load:`, e.message);
    }
  }

  // Dọn bản cache của phiên bản cũ
  try {
    Object.keys(localStorage).forEach(k => { if (k.startsWith('fc-frag-') && !k.startsWith(`fc-frag-${FRAG_VERSION}-`)) localStorage.removeItem(k); });
  } catch (e) {}

  // ── Update active nav item ─────────────────────────────────
  function updateActiveNav(activeKey) {
    if (!activeKey) return;
    // Sidebar nav
    // data-nav có thể chứa nhiều trang, cách nhau dấu cách (vd. "thu-thang thu-phat")
    const isActive = item => item.dataset.nav.split(/\s+/).includes(activeKey);
    document.querySelectorAll('.sidebar-nav-item[data-nav]').forEach(item => {
      item.classList.toggle('active', isActive(item));
    });
    // Bottom nav
    document.querySelectorAll('.bottom-nav-item[data-nav]').forEach(item => {
      item.classList.toggle('active', isActive(item));
    });
  }

  // ── Update topbar title ────────────────────────────────────
  function updateTopbarTitle(title) {
    const el = document.getElementById('topbar-title');
    if (el && title) el.textContent = title;
  }

  // ── Sync badge ─────────────────────────────────────────────
  window.updateSyncBadge = function (status) {
    const badge = document.getElementById('sync-badge');
    const text  = document.getElementById('sync-text');
    if (!badge) return;
    const map = {
      firebase: { cls: 'firebase', icon: 'solar:cloud-check-linear', label: 'Đã đồng bộ' },
      local:    { cls: 'local',    icon: 'solar:cloud-upload-linear', label: 'Cache' },
      offline:  { cls: 'offline',  icon: 'solar:cloud-cross-linear',  label: 'Offline' },
      default:  { cls: '',         icon: 'solar:cloud-linear',         label: 'Mặc định' },
    };
    const s = map[status] || map['default'];
    badge.className = `sync-badge ${s.cls}`;
    badge.querySelector('iconify-icon')?.setAttribute('icon', s.icon);
    if (text) text.textContent = s.label;
  };

  // ── Update nav badges ──────────────────────────────────────
  window.updateNavBadges = function ({ thuThang, thuPhat, chiTieu, thanhVien }) {
    // Sidebar
    setSidebarBadge('badge-thu-thang', thuThang);
    setSidebarBadge('badge-thu-phat',  thuPhat);
    setSidebarBadge('badge-chi-tieu',  chiTieu);
    setSidebarBadge('badge-thanh-vien', thanhVien);
    // Bottom nav
    setBottomBadge('bnav-badge-thu-thang', thuThang);
    setBottomBadge('bnav-badge-thu-phat',  thuPhat);
    setBottomBadge('bnav-badge-chi-tieu',  chiTieu);
    setBottomBadge('bnav-badge-thanh-vien', thanhVien);
  };

  function setSidebarBadge(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val !== undefined ? val : '—';
  }
  function setBottomBadge(id, val) {
    const el = document.getElementById(id);
    if (!el) return;
    if (val && val > 0) { el.textContent = val; el.style.display = 'flex'; }
    else { el.style.display = 'none'; }
  }

  // ── Update auth UI ─────────────────────────────────────────
  const AUTH_CACHE_KEY = 'fc_auth_state';

  window.updateAuthUI = function (isLoggedIn) {
    // Lưu trạng thái vào localStorage để dùng lần sau
    try { localStorage.setItem(AUTH_CACHE_KEY, isLoggedIn ? '1' : '0'); } catch(e) {}

    const btnLogin   = document.getElementById('btn-login');
    const btnSetting = document.getElementById('btn-setting');
    const btnAvatar  = document.getElementById('btn-avatar');
    const authEls    = document.querySelectorAll('.auth-only');

    if (btnLogin)   btnLogin.style.display   = isLoggedIn ? 'none' : 'flex';
    if (btnSetting) btnSetting.style.display = 'inline-flex'; // luôn hiện
    if (btnAvatar)  btnAvatar.style.display  = isLoggedIn ? 'inline-flex' : 'none';
    authEls.forEach(el => {
      if (el.id !== 'btn-setting' && el.id !== 'btn-avatar') {
        el.style.display = isLoggedIn ? '' : 'none';
      }
    });
  };

  // Áp dụng trạng thái cached ngay khi components load xong (trước Firebase confirm)
  function applyAuthCache() {
    try {
      const cached = localStorage.getItem(AUTH_CACHE_KEY);
      if (cached !== null) window.updateAuthUI(cached === '1');
    } catch(e) {}
  }

  // ── Install prompt (Android) ───────────────────────────────
  let _deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    _deferredPrompt = e;
    if (!isPWA()) {
      const btn = document.getElementById('btn-install-android');
      const sec = document.getElementById('sidebar-install');
      const headerBtn = document.getElementById('btn-pwa-install');
      if (btn) { btn.style.display = 'flex'; }
      if (sec) { sec.style.display = 'block'; }
      if (headerBtn) { headerBtn.style.display = 'inline-flex'; }
    }
  });
  window.addEventListener('appinstalled', () => {
    const headerBtn = document.getElementById('btn-pwa-install');
    if (headerBtn) headerBtn.style.display = 'none';
    _deferredPrompt = null;
  });

  // ── Header PWA button click ────────────────────────────────
  function initPWAHeaderBtn() {
    const btn = document.getElementById('btn-pwa-install');
    if (!btn) return;
    btn.addEventListener('click', async () => {
      if (_deferredPrompt) {
        _deferredPrompt.prompt();
        const { outcome } = await _deferredPrompt.userChoice;
        if (outcome === 'accepted') btn.style.display = 'none';
        _deferredPrompt = null;
      } else {
        // iOS: show tooltip guide
        _showIOSInstallGuide(btn);
      }
    });
  }
  function _showIOSInstallGuide(anchorBtn) {
    const existing = document.getElementById('_pwa_ios_guide');
    if (existing) { existing.remove(); return; }
    const el = document.createElement('div');
    el.id = '_pwa_ios_guide';
    el.style.cssText = 'position:fixed;top:60px;right:12px;width:min(280px,calc(100vw - 24px));background:var(--bg-elevated);border:1px solid var(--bg-stroke);border-radius:var(--radius-lg);padding:14px 16px;z-index:9999;box-shadow:0 8px 32px rgba(0,0,0,.5);font-family:var(--font-sans)';
    el.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px"><div style="font-size:13px;font-weight:700;color:var(--text-primary)">Cài ứng dụng</div><button id="_pwa_ios_close" style="background:none;border:none;cursor:pointer;color:var(--text-muted);font-size:18px;line-height:1;padding:0">&times;</button></div><div style="font-size:12px;color:var(--text-secondary);line-height:1.7">Bấm <span style="background:var(--bg-stroke);border-radius:4px;padding:1px 5px">&#9650; Chia s&#7867;</span> r&#7891;i ch&#7885;n <strong style="color:var(--text-primary)">Th&#234;m v&#224;o m&#224;n h&#236;nh ch&#237;nh</strong></div><div style="position:absolute;top:-7px;right:18px;width:12px;height:12px;background:var(--bg-elevated);border-left:1px solid var(--bg-stroke);border-top:1px solid var(--bg-stroke);transform:rotate(45deg)"></div>';
    document.body.appendChild(el);
    document.getElementById('_pwa_ios_close').addEventListener('click', () => el.remove());
    setTimeout(() => el?.remove(), 8000);
  }

  // ── iOS install hint ───────────────────────────────────────
  function showIOSHint() {
    const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) && !window.MSStream;
    const isMobile = window.innerWidth < 768;
    if (isIOS && isMobile && !isPWA()) {
      const hint = document.getElementById('ios-install-hint');
      const sec  = document.getElementById('sidebar-install');
      const headerBtn = document.getElementById('btn-pwa-install');
      if (hint) { hint.style.display = 'block'; }
      if (sec)  { sec.style.display = 'block'; }
      if (headerBtn) { headerBtn.style.display = 'inline-flex'; }
    }
  }

  // ── Theme toggle button ──────────────────────────────────────
  function initThemeBtn() {
    const btn = document.getElementById('btn-theme-toggle');
    const icon = document.getElementById('theme-toggle-icon');
    if (!btn) return;

    // Sync icon với theme hiện tại
    function syncIcon() {
      const isDark = !document.documentElement.hasAttribute('data-theme');
      if (icon) icon.setAttribute('icon', isDark ? 'solar:sun-linear' : 'solar:moon-linear');
      btn.title = isDark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối';
    }
    syncIcon();

    btn.addEventListener('click', () => {
      window._toggleTheme?.();
      syncIcon();
    });
  }

  // ── Login modal logic ──────────────────────────────────────
  function initLoginModal() {
    const modal     = document.getElementById('login-modal');
    const btnLogin  = document.getElementById('btn-login');
    const btnAvatar = document.getElementById('btn-avatar');
    const btnCancel = document.getElementById('btn-login-cancel');
    const btnSubmit = document.getElementById('btn-login-submit');
    const errBox    = document.getElementById('login-error');
    const errMsg    = document.getElementById('login-error-msg');

    if (!modal) return;

    function openModal() {
      modal.style.display = 'flex';
      document.getElementById('login-email')?.focus();
      if (errBox) errBox.style.display = 'none';
    }
    function closeModal() { modal.style.display = 'none'; }

    btnLogin?.addEventListener('click', openModal);
    btnCancel?.addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

    // Avatar → logout
    btnAvatar?.addEventListener('click', async () => {
      const orig = btnAvatar.textContent;
      btnAvatar.textContent = '…';
      btnAvatar.disabled = true;
      try {
        await window._logout?.();
      } finally {
        btnAvatar.textContent = orig;
        btnAvatar.disabled = false;
      }
    });

    // Đổi mã lỗi Firebase thành câu tiếng Việt dễ hiểu
    function loginErrorText(err) {
      switch (err?.code) {
        case 'auth/invalid-credential':
        case 'auth/invalid-login-credentials':
        case 'auth/wrong-password':
        case 'auth/user-not-found':
        case 'auth/invalid-email':
          return 'Tên đăng nhập hoặc mật khẩu không đúng.';
        case 'auth/too-many-requests':
          return 'Đăng nhập sai quá nhiều lần. Vui lòng thử lại sau ít phút.';
        case 'auth/user-disabled':
          return 'Tài khoản này đã bị khoá.';
        case 'auth/network-request-failed':
          return 'Không kết nối được máy chủ. Vui lòng kiểm tra mạng.';
        default:
          return err?.code ? 'Không đăng nhập được. Vui lòng thử lại.' : (err?.message || 'Không đăng nhập được. Vui lòng thử lại.');
      }
    }

    btnSubmit?.addEventListener('click', async () => {
      const email = document.getElementById('login-email')?.value?.trim();
      const pass  = document.getElementById('login-password')?.value;
      if (!email || !pass) {
        if (errBox) { errBox.style.display = 'block'; errMsg.textContent = 'Vui lòng nhập đủ thông tin.'; }
        return;
      }
      btnSubmit.disabled = true;
      btnSubmit.innerHTML = '<iconify-icon icon="solar:spinner-linear" style="font-size:18px"></iconify-icon>Đang xử lý…';
      try {
        await window._login?.(email, pass);
        closeModal();
      } catch (err) {
        if (errBox) { errBox.style.display = 'block'; errMsg.textContent = loginErrorText(err); }
      } finally {
        btnSubmit.disabled = false;
        btnSubmit.innerHTML = '<iconify-icon icon="solar:lock-unlocked-linear" style="font-size:18px"></iconify-icon>Đăng nhập';
      }
    });

    document.getElementById('login-password')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') btnSubmit?.click();
    });
  }

  // ── Refresh button ─────────────────────────────────────────
  function initRefreshBtn() {
    const btn = document.getElementById('btn-refresh');
    if (!btn) return;
    btn.addEventListener('click', () => {
      btn.querySelector('iconify-icon')?.classList.add('spin');
      window._refreshData?.().finally(() => {
        btn.querySelector('iconify-icon')?.classList.remove('spin');
      });
    });
  }

  // ── Install button ─────────────────────────────────────────
  function initInstallBtn() {
    const btn = document.getElementById('btn-install-android');
    if (!btn) return;
    btn.addEventListener('click', async () => {
      if (!_deferredPrompt) return;
      _deferredPrompt.prompt();
      const { outcome } = await _deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        btn.style.display = 'none';
      }
      _deferredPrompt = null;
    });
  }

  // ── Sidebar year ────────────────────────────────────────────
  function updateSidebarYear() {
    const el = document.getElementById('sidebar-year');
    if (el) el.textContent = window._currentYear || new Date().getFullYear();
  }

  // ── Vuốt ngang để đổi tab (Thu quỹ: Quỹ tháng ⇄ Quỹ bia) ─────
  // Vuốt sang trái → tab sau, sang phải → tab trước. Bỏ qua khi:
  //  - vuốt bắt đầu trong vùng cuộn ngang còn cuộn được theo hướng đó (bảng Quỹ tháng)
  //  - đang mở popup/bảng trượt, hoặc vuốt trong ô nhập
  function initTabSwipe() {
    // Có 2 bộ tab (thanh dưới header cho điện thoại, bộ trong tiêu đề cho desktop) → lấy bộ đang hiện
    // Vuốt ngang đổi Quỹ tháng ⇄ Quỹ bia (2 mục riêng trên thanh dưới); chỉ có tác dụng ở 2 trang này
    const tabs = ['thu-thang', 'thu-phat'].map(k => document.querySelector(`.bottom-nav-item[data-nav="${k}"]`)).filter(Boolean);
    if (tabs.length < 2) return;
    const onFundPage = () => ['thu-thang', 'thu-phat'].includes(document.body.dataset.active);
    let cur = -1, drag = 0, target = null;
    let x0 = 0, y0 = 0, t0 = 0, on = false, sx = null, sxLeft = 0;

    // vùng cuộn ngang gần nhất chứa điểm chạm (vd. bảng Quỹ tháng)
    function scrollerX(el) {
      for (; el && el !== document.body; el = el.parentElement) {
        // phần tử chuyển thao tác kéo sang vùng cuộn khác (dòng tiêu đề Quỹ tháng → bảng)
        if (el.dataset?.scrollProxy) return document.querySelector(el.dataset.scrollProxy);
        if (el.scrollWidth <= el.clientWidth + 1) continue;
        const ox = getComputedStyle(el).overflowX;
        if (ox === 'auto' || ox === 'scroll') return el;
      }
      return null;
    }

    const blocked = dx => {
      if (!sx) return false;
      const max = sx.scrollWidth - sx.clientWidth;
      return dx < 0 ? sxLeft < max - 1 : sxLeft > 1;
    };

    document.addEventListener('touchstart', e => {
      on = false; drag = 0; target = null;
      if (e.touches.length !== 1 || !onFundPage()) return;
      cur = tabs.findIndex(tab => tab.classList.contains('active'));
      const t = e.target;
      if (t.closest('input, textarea, select, .sheet-backdrop, .modal, .sheet, [role="dialog"]')) return;
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); on = true;
      sx = scrollerX(t); sxLeft = sx ? sx.scrollLeft : 0;   // ghi vị trí lúc bắt đầu vuốt
    }, { passive: true });

    document.addEventListener('touchmove', e => {
      if (!on || drag === -1) return;
      const p = e.touches[0], dx = p.clientX - x0, dy = p.clientY - y0;
      if (!drag) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        target = tabs[cur + (dx < 0 ? 1 : -1)] || null;
        drag = (Math.abs(dx) > Math.abs(dy) * 1.5 && target && !blocked(dx)) ? 1 : -1;
        if (drag === -1) return;
      }
    }, { passive: true });

    document.addEventListener('touchend', e => {
      if (!on) return;
      on = false;
      const dx = e.changedTouches[0].clientX - x0;
      const elapsed = Date.now() - t0;
      const next = tabs[cur + (dx < 0 ? 1 : -1)];
      if (drag === 1 && next === target &&
          (Math.abs(dx) >= 80 || (Math.abs(dx) >= 40 && elapsed < 300))) {
        if (window._switchFundTab) window._switchFundTab(next.href);
        else location.assign(next.href);
      }
    }, { passive: true });

    document.addEventListener('touchcancel', () => { on = false; }, { passive: true });
  }

  // ── Vị trí các khối dính theo chiều cao thật ─────────────────
  // topbar (dính top 0) → thanh tab Thu quỹ → khung tìm kiếm Quỹ tháng. Đo bằng
  // getBoundingClientRect (cả phần lẻ pixel, cả tai thỏ) để các khối nối khít nhau.
  function initStickOffsets() {
    const topbar = document.querySelector('.topbar'), tabs = document.querySelector('.fund-tabs-bar');
    if (!topbar) return;
    const root = document.documentElement.style;
    const set = () => {
      const a = topbar.getBoundingClientRect().height, b = tabs ? tabs.getBoundingClientRect().height : 0;
      root.setProperty('--stick-tabs', a + 'px');
      root.setProperty('--stick-tt', (a + b) + 'px');
    };
    set();
    window.addEventListener('resize', set);
    if ('ResizeObserver' in window) { const ro = new ResizeObserver(set); ro.observe(topbar); if (tabs) ro.observe(tabs); }
  }

  // ── Bottom nav (mobile): viên nang co giãn ──────────────────
  // Mục active nở rộng (CSS flex-grow), viên chỉ báo .bnav-pill bám theo mục đó
  // trong suốt lúc chuyển. Tải trang mới: dựng lại trạng thái của trang trước rồi
  // chuyển sang mục hiện tại → đổi mục kiểu nào (tải trang hay chuyển trong trang
  // giữa 2 quỹ) cũng cùng một chuyển động.
  function initBottomNavPill() {
    const inner = document.querySelector('.bottom-nav-inner');
    if (!inner || inner.querySelector('.bnav-pill')) return;
    const items = [...inner.querySelectorAll('.bottom-nav-item')];
    // bọc icon + badge để badge bám góc icon
    items.forEach(it => {
      const ic = it.querySelector('.icon'), bd = it.querySelector('.bottom-nav-badge');
      if (!ic || ic.parentElement.classList.contains('bnav-ic')) return;
      const w = document.createElement('span'); w.className = 'bnav-ic';
      ic.replaceWith(w); w.append(ic); if (bd) w.append(bd);
    });
    const pill = document.createElement('span');
    pill.className = 'bnav-pill'; pill.setAttribute('aria-hidden', 'true');
    inner.prepend(pill);

    const mobile = () => getComputedStyle(pill).display !== 'none';
    const activeEl = () => inner.querySelector('.bottom-nav-item.active');
    let px = 0, pw = 0;   // vị trí đang vẽ của viên chỉ báo
    const setPill = (x, w) => { px = x; pw = w; pill.style.width = w + 'px'; pill.style.transform = `translateX(${x}px)`; };
    const place = () => {
      const a = activeEl();
      pill.style.opacity = a ? '1' : '0';
      if (a) setPill(a.offsetLeft, a.offsetWidth);
    };
    let raf = 0, moving = false;
    // Trượt từ vị trí cũ tới ô của mục mới; ô đó cũng đang nở ra (flex-grow) nên
    // mỗi khung hình đo lại đích rồi nội suy theo đường cong giống CSS.
    const ease = t => 1 - Math.pow(1 - t, 4);
    const follow = () => {
      cancelAnimationFrame(raf);
      const a = activeEl();
      if (!a) return place();
      pill.style.opacity = '1';
      const x0 = px, w0 = pw, t0 = performance.now(), dur = 420;
      moving = true;
      const step = now => {
        const k = Math.min(1, (now - t0) / dur), e = ease(k);
        setPill(x0 + (a.offsetLeft - x0) * e, w0 + (a.offsetWidth - w0) * e);
        if (k < 1) raf = requestAnimationFrame(step); else { moving = false; place(); }
      };
      raf = requestAnimationFrame(step);
    };
    const keyOf = el => el?.dataset.nav || '';
    let last = activeEl();
    const remember = () => { try { sessionStorage.setItem('fc-bnav-prev', keyOf(activeEl())); } catch {} };

    // Trạng thái ban đầu: hiện mục của trang trước, rồi chuyển sang mục hiện tại
    let prev = null;
    try { prev = sessionStorage.getItem('fc-bnav-prev'); } catch {}
    const prevEl = prev && items.find(it => it.dataset.nav === prev);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    inner.classList.add('bnav-instant');
    if (last && prevEl && prevEl !== last && mobile() && !reduce) {
      last.classList.remove('active'); prevEl.classList.add('active');
      const target = last; last = prevEl;
      place(); void inner.offsetWidth;
      inner.classList.remove('bnav-instant');
      requestAnimationFrame(() => { prevEl.classList.remove('active'); target.classList.add('active'); });
    } else {
      place(); void inner.offsetWidth;
      inner.classList.remove('bnav-instant');
    }
    remember();

    new MutationObserver(() => {
      const a = activeEl();
      if (a === last) return;
      last = a; remember(); follow();
    }).observe(inner, { subtree: true, attributes: true, attributeFilter: ['class'] });
    // Bấm mục sang trang khác: chuyển mục ngay trên trang hiện tại (viên nang trượt +
    // nở ra), gần xong mới chuyển trang → trang mới hiện thẳng trạng thái cuối, không
    // chạy lại hiệu ứng, không có lúc thanh đứng im rồi nháy.
    const FUND = ['thu-thang', 'thu-phat'];
    let leaving = false;
    inner.addEventListener('click', e => {
      const a = e.target.closest('a.bottom-nav-item');
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (!mobile() || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const key = a.dataset.nav, here = document.body.dataset.active;
      if (FUND.includes(key) && FUND.includes(here) && window._switchFundTab) return; // fund-tabs.js chuyển trong trang
      e.preventDefault();
      if (leaving || a.classList.contains('active')) return;
      leaving = true;
      items.forEach(it => {
        const on = it === a;
        it.classList.toggle('active', on);
        if (on) it.setAttribute('aria-current', 'page'); else it.removeAttribute('aria-current');
      });
      setTimeout(() => location.assign(a.href), 300);
    });
    // Quay lại bằng nút Back (trang lấy từ bfcache): trả thanh về đúng mục của trang
    window.addEventListener('pageshow', ev => {
      if (!ev.persisted) return;
      leaving = false;
      const here = document.body.dataset.active;
      inner.classList.add('bnav-instant');
      items.forEach(it => it.classList.toggle('active', it.dataset.nav.split(/\s+/).includes(here)));
      last = activeEl(); cancelAnimationFrame(raf); moving = false; place(); remember();
      void inner.offsetWidth; inner.classList.remove('bnav-instant');
    });

    const onResize = () => { if (!moving) place(); };
    if ('ResizeObserver' in window) new ResizeObserver(onResize).observe(inner);
    else window.addEventListener('resize', onResize);
  }

  // ── Main init ──────────────────────────────────────────────
  async function init() {
    // Find all component placeholders
    const placeholders = document.querySelectorAll('[data-component]');
    const activeKey  = placeholders[0]?.closest('[data-active]')?.dataset.active
                    || document.querySelector('[data-active]')?.dataset.active
                    || null;

    // Get active nav key from body data attr
    const bodyActive = document.body.dataset.active || activeKey;

    // Load all components in parallel
    await Promise.all(Array.from(placeholders).map(loadComponent));

    // Hiện app ngay sau khi HTML components đã inject vào DOM
    document.body.classList.add('components-ready');

    // After injection — initialize behaviors
    // Không đổi title header — luôn hiện "FC Sunday"

    updateActiveNav(bodyActive);
    updateSidebarYear();
    applyAuthCache(); // Áp dụng cached auth state ngay — không chờ Firebase
    showIOSHint();
    initPWAHeaderBtn();
    initThemeBtn();
    initLoginModal();
    initInstallBtn();
    initTabSwipe();
    initStickOffsets();
    initBottomNavPill();

    // Hide install section in PWA mode
    if (isPWA()) {
      document.querySelectorAll('.install-section').forEach(el => el.style.display = 'none');
    }

    // Notify page that components are ready
    window.onComponentsReady?.();
  }

  // Run on DOMContentLoaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
