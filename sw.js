// FC Sunday V2 — Service Worker
// Đủ điều kiện PWA install, cache shell assets để load nhanh

const CACHE_NAME = 'fc-sunday-v2-v107';
const SHELL_ASSETS = [
  './',
  './index.html',
  './chi-tieu.html',
  './thu-thang.html',
  './thu-phat.html',
  './thanh-vien.html',
  './settings.html',
  './share.html',
  './thong-ke.html',
  './style.css',
  './app.js',
  './data.json',
  './date-picker.js',
  './manifest.json',
  './icon-192.png',
  './icon-256.png',
  './icon-512.png',
  './TossFace-313caf2b.woff2',
  './DINOT-Bold-so-134116cb.woff2',
  './DINOT-Black-so-a7ccefc6.woff2',
  './components/header.html',
  './components/bottom-nav.html',
  './components/sidebar.html',
  './components/login-modal.html',
  './components/components-loader.js',
  './components/fund-tabs.js',
  './components/thu-thang.js',
  './components/thu-phat.js',
];

const EXPENSES_URL = new URL('./chi-tieu.html', self.registration.scope);
const EXPENSES_SHELL = new Set([
  './style.css',
  './app.js',
  './components/header.html',
  './components/bottom-nav.html',
  './components/sidebar.html',
  './components/login-modal.html',
  './components/components-loader.js',
].map(path => new URL(path, self.registration.scope).pathname));

// Install: cache shell
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL_ASSETS))
  );
  self.skipWaiting(); // kích hoạt SW mới ngay, không chờ tab đóng
});

// Activate: xoá cache cũ
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
  // Thông báo tất cả tab đang mở để reload
  self.clients.matchAll({ type: 'window' }).then(clients => {
    clients.forEach(client => client.postMessage({ type: 'SW_UPDATED' }));
  });
});

// Fetch: Network first → fallback cache
// Firebase & CDN luôn lấy từ network
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);

  // Bỏ qua Firebase, CDN, API calls
  if (
    url.hostname.includes('firebase') ||
    url.hostname.includes('googleapis') ||
    url.hostname.includes('gstatic') ||
    url.hostname.includes('iconify') ||
    url.hostname.includes('jsdelivr') ||
    url.hostname.includes('chart.js') ||
    e.request.method !== 'GET'
  ) {
    return; // browser xử lý bình thường
  }

  // Bản giao diện Chi tiêu đã được cài cùng service worker. Mở ngay từ cache
  // thay vì đợi máy chủ trả HTML và các tài nguyên cần cho lần vẽ đầu.
  const fromExpenses = e.request.referrer && new URL(e.request.referrer).pathname === EXPENSES_URL.pathname;
  if (url.origin === EXPENSES_URL.origin &&
      (url.pathname === EXPENSES_URL.pathname || (fromExpenses && EXPENSES_SHELL.has(url.pathname)))) {
    const cacheKey = url.pathname === EXPENSES_URL.pathname ? EXPENSES_URL.href : e.request;
    e.respondWith(caches.open(CACHE_NAME).then(async cache => {
      const cached = await cache.match(cacheKey);
      if (cached) return cached;
      const response = await fetch(e.request);
      if (response.ok) await cache.put(cacheKey, response.clone());
      return response;
    }));
    return;
  }

  // Font emoji: lấy từ cache trước, khỏi hỏi mạng mỗi lần. Tên file mang mã
  // băm nội dung (TossFace-<hash>.woff2): cắt lại font thì tên đổi theo, trình
  // duyệt tải bản mới. Nhớ cập nhật tên trong style.css và SHELL_ASSETS.
  if (url.pathname.endsWith('.woff2')) {
    e.respondWith(
      caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
        }
        return res;
      }))
    );
    return;
  }

  // Shell assets: network first (luôn lấy bản mới nhất khi online),
  // chỉ dùng cache khi mất mạng — tránh HTML mới bị ghép với CSS/JS cache cũ.
  e.respondWith(
    fetch(e.request)
      .then(res => {
        if (res && res.status === 200 && res.type !== 'opaque') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
        }
        return res;
      })
      .catch(() => caches.match(e.request)) // offline fallback
  );
});
