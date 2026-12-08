

let currentCurrency = localStorage.getItem('bp_currency') || 'BDT';
let currentTheme = localStorage.getItem('bp_theme') || 'light';
let bdtRate = 130.0;
let servicesCache = [];
let categoriesCache = [];


document.documentElement.setAttribute('data-theme', currentTheme);

document.addEventListener('DOMContentLoaded', async () => {
  initThemeToggle();
  initCurrencyToggle();
  initSidebarCollapse();
  await loadPublicSettings();
  await loadPublicStats();
  await loadServicesForCalculator();
  initFaqAccordion();
});

function initSidebarCollapse() {
  const apply = (collapsed) => {
    document.body.classList.toggle('bp-rail-collapsed', collapsed);
    document.querySelectorAll('.js-rail-toggle').forEach(btn => {
      btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      btn.setAttribute('title', collapsed ? 'Expand side menu' : 'Collapse side menu');
    });
  };
  let collapsed = false;
  try { collapsed = localStorage.getItem('bp_sidebar_collapsed') === '1'; } catch (e) {}
  apply(collapsed);
  // Mobile drawer backdrop (live: rgba(8,8,10,0.5) + blur 4px). Created once here
  // so every shelled page gets it without extra markup.
  let backdrop = document.getElementById('appSbBackdrop');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.id = 'appSbBackdrop';
    document.body.appendChild(backdrop);
  }
  const syncMenu = (open) => {
    document.querySelectorAll('.js-menu-toggle').forEach(b => b.setAttribute('aria-expanded', open ? 'true' : 'false'));
  };
  const closeDrawer = () => { document.body.classList.remove('bp-sb-open'); syncMenu(false); };
  backdrop.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });
  document.querySelectorAll('.public-layout .sidebar-link').forEach((a) => {
    a.addEventListener('click', () => { if (window.innerWidth <= 1023) closeDrawer(); });
  });
  // Mobile hamburger (Round 7): the only visible drawer trigger on mobile.
  // The desktop rail-toggle is hidden there (Round 5), so this button owns
  // the drawer on <=1023px; on desktop it is display:none and inert.
  document.querySelectorAll('.js-menu-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      if (window.innerWidth > 1023) return;
      const open = document.body.classList.toggle('bp-sb-open');
      syncMenu(open);
    });
  });
  document.querySelectorAll('.js-rail-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      // Mobile (<=1023px): the same button opens the drawer instead of collapsing.
      if (window.innerWidth <= 1023 && document.querySelector('.public-layout .sidebar')) {
        const open = document.body.classList.toggle('bp-sb-open');
        syncMenu(open);
        return;
      }
      collapsed = !document.body.classList.contains('bp-rail-collapsed');
      try { localStorage.setItem('bp_sidebar_collapsed', collapsed ? '1' : '0'); } catch (e) {}
      apply(collapsed);
    });
  });
}


async function loadPublicSettings() {
  try {
    const res = await fetch('/public-api/settings');
    const data = await res.json();
    if (data.bdt_rate) {
      bdtRate = parseFloat(data.bdt_rate);
    }
    if (data.announcement) {
      const banner = document.getElementById('announcementText');
      if (banner) banner.textContent = data.announcement;
    }
    if (data.whatsapp_number) {
      const digits = data.whatsapp_number.replace(/[^0-9]/g, '');
      const waLink = document.getElementById('whatsappFloatLink');
      if (waLink) waLink.href = `https://wa.me/${digits}`;
      const waFooter = document.getElementById('waFooterLink');
      if (waFooter) waFooter.href = `https://wa.me/${digits}`;
      document.querySelectorAll('a[data-channel="whatsapp"]').forEach((a) => { a.href = `https://wa.me/${digits}`; });
    }
    if (data.telegram_channel) {
      const tgLink = document.getElementById('telegramFloatLink');
      if (tgLink) tgLink.href = data.telegram_channel;
      const tgFooter = document.getElementById('tgFooterLink');
      if (tgFooter) tgFooter.href = data.telegram_channel;
      document.querySelectorAll('a[data-channel="telegram"]').forEach((a) => { a.href = data.telegram_channel; });
    }
  } catch (err) {
    console.error('Settings load error:', err);
  }
}

// Real home-page stats from GET /public-api/stats (DB counts, never invented).
// Elements keep their "—" placeholder until this resolves.
async function loadPublicStats() {
  const usersEl = document.getElementById('statUsers');
  const ordersEl = document.getElementById('statOrders');
  const servicesEl = document.getElementById('statServices');
  const platformEls = document.querySelectorAll('[data-platform-count]');
  if (!usersEl && !ordersEl && !servicesEl && !platformEls.length) return;
  try {
    const res = await fetch('/public-api/stats');
    const data = await res.json();
    if (usersEl) usersEl.textContent = Number(data.users).toLocaleString();
    if (ordersEl) ordersEl.textContent = Number(data.orders).toLocaleString();
    if (servicesEl) servicesEl.textContent = Number(data.services).toLocaleString();
  } catch (err) {
    console.error('Stats load error:', err);
  }
  if (!platformEls.length) return;
  try {
    const res = await fetch('/public-api/categories');
    const cats = await res.json();
    const platformOf = (name) => {
      const clean = (name || '').replace(/^[^A-Za-z0-9]+/, '').toLowerCase();
      for (const slug of ['facebook', 'instagram', 'youtube', 'tiktok', 'telegram', 'twitter', 'whatsapp', 'linkedin', 'spotify', 'snapchat', 'discord', 'pinterest', 'reddit', 'soundcloud', 'threads', 'twitch', 'website']) {
        if (clean.startsWith(slug)) return slug;
      }
      return 'other';
    };
    const counts = {};
    for (const c of cats) {
      const p = platformOf(c.name);
      counts[p] = (counts[p] || 0) + (c.count || 0);
    }
    platformEls.forEach((el) => {
      const n = counts[el.dataset.platformCount];
      if (n != null) el.textContent = `${Number(n).toLocaleString()} services`;
    });
  } catch (err) {
    console.error('Platform counts load error:', err);
  }
}


function initThemeToggle() {
  const btn = document.getElementById('themeToggleBtn');
  if (!btn) return;
  updateThemeIcon(btn);

  btn.addEventListener('click', () => {
    currentTheme = currentTheme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', currentTheme);
    localStorage.setItem('bp_theme', currentTheme);
    updateThemeIcon(btn);
  });
}

function updateThemeIcon(btn) {
  btn.innerHTML = currentTheme === 'light' ? '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>' : '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';
}


function initCurrencyToggle() {
  const btn = document.getElementById('currencyToggleBtn');
  if (!btn) return;
  btn.textContent = currentCurrency === 'USD' ? '$ USD' : '৳ BDT';

  btn.addEventListener('click', () => {
    currentCurrency = currentCurrency === 'USD' ? 'BDT' : 'USD';
    localStorage.setItem('bp_currency', currentCurrency);
    btn.textContent = currentCurrency === 'USD' ? '$ USD' : '৳ BDT';
    updateAllPrices();
  });
}


function formatPrice(usdPrice) {
  const p = parseFloat(usdPrice);
  if (currentCurrency === 'BDT') {
    return `৳ ${(p * bdtRate).toFixed(2)}`;
  }
  return `$ ${p.toFixed(4)}`;
}


function updateAllPrices() {
  document.querySelectorAll('[data-usd-rate]').forEach(el => {
    const rate = parseFloat(el.getAttribute('data-usd-rate'));
    el.textContent = formatPrice(rate);
  });

  
  calculateHeroCost();
}


async function loadServicesForCalculator() {
  const catSelect = document.getElementById('calcCategorySelect');
  const svcSelect = document.getElementById('calcServiceSelect');
  if (!catSelect || !svcSelect) return;

  try {
    const res = await fetch('/public-api/services');
    servicesCache = await res.json();

    
    const cats = [...new Set(servicesCache.map(s => s.category_name))];
    catSelect.innerHTML = '<option value="">-- Choose Social Platform / Category --</option>';
    cats.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c;
      opt.textContent = c;
      catSelect.appendChild(opt);
    });

    catSelect.addEventListener('change', () => {
      const selectedCat = catSelect.value;
      svcSelect.innerHTML = '<option value="">-- Select Specific Service --</option>';
      if (!selectedCat) {
        svcSelect.disabled = true;
        return;
      }

      const filtered = servicesCache.filter(s => s.category_name === selectedCat);
      filtered.forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.id;
        opt.textContent = `ID ${s.id}: ${s.name} (${formatPrice(s.rate)} / 1K)`;
        opt.dataset.rate = s.rate;
        opt.dataset.min = s.min;
        opt.dataset.max = s.max;
        svcSelect.appendChild(opt);
      });
      svcSelect.disabled = false;
      calculateHeroCost();
    });

    svcSelect.addEventListener('change', calculateHeroCost);

    const qtyInput = document.getElementById('calcQuantityInput');
    if (qtyInput) {
      qtyInput.addEventListener('input', calculateHeroCost);
    }
  } catch (err) {
    console.error('Failed to load services for calculator:', err);
  }
}

function calculateHeroCost() {
  const svcSelect = document.getElementById('calcServiceSelect');
  const qtyInput = document.getElementById('calcQuantityInput');
  const costDisplay = document.getElementById('calcCostDisplay');
  const minMaxDisplay = document.getElementById('calcMinMaxDisplay');

  if (!svcSelect || !qtyInput || !costDisplay) return;

  const opt = svcSelect.selectedOptions[0];
  if (!opt || !opt.dataset.rate) {
    costDisplay.textContent = formatPrice(0);
    if (minMaxDisplay) minMaxDisplay.textContent = 'Min: 0 | Max: 0';
    return;
  }

  const rate = parseFloat(opt.dataset.rate);
  const min = parseInt(opt.dataset.min, 10);
  const max = parseInt(opt.dataset.max, 10);
  const qty = parseInt(qtyInput.value, 10) || 0;

  if (minMaxDisplay) {
    minMaxDisplay.textContent = `Min: ${min.toLocaleString()} | Max: ${max.toLocaleString()}`;
  }

  const total = (rate / 1000) * qty;
  costDisplay.textContent = formatPrice(total);
}


function initFaqAccordion() {
  document.querySelectorAll('.faq-question').forEach(q => {
    q.addEventListener('click', () => {
      const parent = q.parentElement;
      const isOpen = parent.classList.contains('active');
      document.querySelectorAll('.faq-item').forEach(item => item.classList.remove('active'));
      if (!isOpen) {
        parent.classList.add('active');
      }
    });
  });
}


function openAuthModal(mode = 'login') {
  const modal = document.getElementById('authModal');
  const title = document.getElementById('authModalTitle');
  const submitBtn = document.getElementById('authSubmitBtn');
  const emailGroup = document.getElementById('authEmailGroup');
  const switchText = document.getElementById('authSwitchText');

  if (!modal) return;
  modal.classList.add('active');

  if (mode === 'signup') {
    title.textContent = 'Create Free Account';
    submitBtn.textContent = 'Register Now';
    emailGroup.style.display = 'block';
    switchText.innerHTML = 'Already have an account? <a href="javascript:void(0)" onclick="openAuthModal(\'login\')">Sign In</a>';
    modal.dataset.mode = 'signup';
  } else {
    title.textContent = 'Welcome Back';
    submitBtn.textContent = 'Sign In to Dashboard';
    emailGroup.style.display = 'none';
    switchText.innerHTML = 'Don\'t have an account? <a href="javascript:void(0)" onclick="openAuthModal(\'signup\')">Register Free</a>';
    modal.dataset.mode = 'login';
  }
}

function closeAuthModal() {
  const modal = document.getElementById('authModal');
  if (modal) modal.classList.remove('active');
}

async function handleAuthSubmit(e) {
  e.preventDefault();
  const modal = document.getElementById('authModal');
  const mode = modal.dataset.mode || 'login';
  const username = document.getElementById('authUsername').value.trim();
  const password = document.getElementById('authPassword').value;
  const email = document.getElementById('authEmail') ? document.getElementById('authEmail').value.trim() : '';
  const errorEl = document.getElementById('authErrorMsg');

  errorEl.style.display = 'none';

  const endpoint = mode === 'signup' ? '/auth/register' : '/auth/login';
  const body = mode === 'signup' ? { username, email, password } : { username, password };

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await res.json();

    if (!res.ok) {
      errorEl.textContent = data.error || 'Authentication failed';
      errorEl.style.display = 'block';
      return;
    }

    
    window.location.href = '/dashboard';
  } catch (err) {
    console.error('Login error:', err);
    errorEl.textContent = 'Connection error. Please ensure the server is running on port 3001.';
    errorEl.style.display = 'block';
  }
}
