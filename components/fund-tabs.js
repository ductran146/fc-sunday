// Hai quỹ dùng chung một tài liệu khi đổi tab. Chỉ thay nội dung và controller.
(() => {
  // Quỹ tháng và Quỹ bia (2 mục riêng trên thanh dưới; không còn thanh tab trong trang)
  const links = [...document.querySelectorAll('.fund-tab')];
  const routes = new Map(['thu-thang', 'thu-phat'].map(k => [new URL(`${k}.html`, location.href).pathname, k]));
  let active = document.body.dataset.active;
  let controller;
  let navigation = 0;
  const templates = new Map();

  function mountPanel(key) {
    controller = new AbortController();
    window._fundPanels[key](controller.signal);
  }

  function loadPanel(url) {
    const key = url.pathname;
    if (!templates.has(key)) {
      const request = fetch(url).then(async response => {
        if (!response.ok) throw new Error('Không tải được tab thu quỹ');
        const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
        const page = doc.getElementById('page-content');
        const style = doc.querySelector('[data-fund-style]');
        if (!page || !style || doc.body.dataset.active !== routes.get(key)) {
          throw new Error('Nội dung tab thu quỹ không hợp lệ');
        }
        return { page, style, modal: doc.getElementById('match-modal'), title: doc.title };
      }).catch(error => {
        templates.delete(key);
        throw error;
      });
      templates.set(key, request);
    }
    return templates.get(key);
  }

  const initialPage = document.getElementById('page-content');
  const initialStyle = document.querySelector('[data-fund-style]');
  templates.set(location.pathname, Promise.resolve({
    page: initialPage.cloneNode(true),
    style: initialStyle.cloneNode(true),
    modal: document.getElementById('match-modal')?.cloneNode(true),
    title: document.title,
  }));
  mountPanel(active);

  async function switchTab(url, push) {
    const key = routes.get(url.pathname);
    const request = ++navigation;
    if (!key || key === active) return;
    const template = await loadPanel(url).catch(() => null);
    if (request !== navigation) return;
    if (!template) {
      if (push) location.assign(url);
      else location.reload();
      return;
    }

    if (push) history.pushState(null, '', url);
    controller.abort();
    window.DatePicker?.close();
    const deleteModal = document.getElementById('delete-confirm-modal');
    if (deleteModal) {
      deleteModal.remove();
      window._unlockScroll?.();
    }
    document.getElementById('match-modal')?.remove();
    document.querySelector('.thu-thang-toast')?.remove();
    document.querySelector('[data-fund-style]').replaceWith(template.style.cloneNode(true));

    const page = template.page.cloneNode(true);
    document.getElementById('page-content').replaceWith(page);
    if (template.modal) document.body.append(template.modal.cloneNode(true));
    active = key;
    document.body.dataset.active = key;
    document.title = template.title;
    links.forEach(link => {
      const selected = routes.get(link.pathname) === key;
      link.classList.toggle('active', selected);
      if (selected) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    // Thanh dưới / menu bên: Quỹ tháng và Quỹ bia là 2 mục riêng → đổi mục sáng theo trang
    document.querySelectorAll('.bottom-nav-item[data-nav], .sidebar-nav-item[data-nav]').forEach(item => {
      item.classList.toggle('active', item.dataset.nav.split(/\s+/).includes(key));
    });

    mountPanel(key);
    if (document.body.classList.contains('components-ready')) window.onComponentsReady?.();
    const data = window._getS?.();
    if (data) window._onDataReady?.(data);

    // Đổi nội dung tức thì như khi chuyển các trang khác (không trượt ngang)
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  links.forEach(link => {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      switchTab(new URL(link.href), true);
    });
  });
  window._switchFundTab = href => switchTab(new URL(href), true);
  // Bấm mục Quỹ tháng / Quỹ bia trên thanh dưới hoặc menu bên: chuyển trong trang như bấm tab
  document.addEventListener('click', event => {
    const a = event.target.closest?.('a.bottom-nav-item, a.sidebar-nav-item');
    if (!a || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const url = new URL(a.href);
    if (!routes.has(url.pathname)) return;
    event.preventDefault();
    if (routes.get(url.pathname) !== active) switchTab(url, true);
  });
  window.addEventListener('popstate', () => switchTab(new URL(location.href), false));

  const adjacentPath = [...routes.keys()].find(p => routes.get(p) !== active);
  if (adjacentPath) loadPanel(new URL(adjacentPath, location.href)).catch(() => {});
})();
