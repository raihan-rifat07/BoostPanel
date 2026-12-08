/* BoostPanel custom dropdown (.bp-dropdown)
 * Replaces every native <select> with an accessible button + popover list.
 * The native <select> stays in the DOM (visually hidden) as the source of
 * truth: same id, same options, same value. Selecting an option sets the
 * native value and dispatches a native 'change' event, so all existing
 * handlers (category -> service loading, filters, deposit instructions,
 * admin status update) keep working unchanged. Options added later
 * (innerHTML / createElement) are picked up by MutationObserver.
 */
(function () {
  'use strict';

  var CHEVRON = '<svg class="ic bp-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

  /* Payment logos, keyed by deposit method value. Local files only. */
  var PAYMENT_LOGOS = {
    bKash: '/img/payments/bkash.svg',
    Nagad: '/img/payments/nagad.svg',
    Rocket: '/img/payments/rocket.svg',
    Binance: '/img/payments/binance.svg'
  };

  var openDD = null;
  var openedAt = 0;

  function logoFor(select, value, opt) {
    if (opt && opt.dataset && opt.dataset.logo) return opt.dataset.logo;
    if (select.id === 'depositMethodSelect') return PAYMENT_LOGOS[value] || '';
    return '';
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function labelHtml(select, opt) {
    var logo = opt ? logoFor(select, opt.value, opt) : '';
    var text = opt ? (opt.textContent || '').trim() : '';
    var img = logo ? '<img class="bp-opt-logo" src="' + esc(logo) + '" alt="" onerror="this.style.display=\'none\'">' : '';
    return img + '<span class="bp-value-text">' + esc(text || 'Select…') + '</span>' + CHEVRON;
  }

  function currentOption(select) {
    if (select.selectedIndex < 0) return select.options[0] || null;
    return select.options[select.selectedIndex];
  }

  function syncLabel(dd) {
    dd.btn.innerHTML = labelHtml(dd.select, currentOption(dd.select));
    dd.btn.disabled = dd.select.disabled;
    dd.btn.classList.toggle('bp-disabled', !!dd.select.disabled);
    dd.btn.setAttribute('aria-disabled', dd.select.disabled ? 'true' : 'false');
    if (openDD === dd) buildOptions(dd);
  }

  function buildOptions(dd) {
    var sel = dd.select;
    var html = '';
    for (var i = 0; i < sel.options.length; i++) {
      var opt = sel.options[i];
      var logo = logoFor(sel, opt.value, opt);
      html += '<button type="button" class="bp-opt' + (opt.disabled ? ' bp-opt-disabled' : '') +
        (i === sel.selectedIndex ? ' bp-opt-selected' : '') +
        '" role="option" aria-selected="' + (i === sel.selectedIndex ? 'true' : 'false') +
        '" data-value="' + esc(opt.value) + '" data-index="' + i + '"' +
        (opt.disabled ? ' disabled' : '') + '>' +
        (logo ? '<img class="bp-opt-logo" src="' + esc(logo) + '" alt="" onerror="this.style.display=\'none\'">' : '') +
        '<span class="bp-opt-text">' + esc((opt.textContent || '').trim()) + '</span>' +
        (i === sel.selectedIndex ? '<svg class="ic bp-opt-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>' : '') +
        '</button>';
    }
    dd.pop.innerHTML = html || '<div class="bp-opt-empty">No options</div>';
  }

  function positionPop(dd) {
    var r = dd.btn.getBoundingClientRect();
    var vw = window.innerWidth, vh = window.innerHeight;
    var width = Math.min(Math.max(r.width, 220), vw - 16);
    var left = Math.min(Math.max(8, r.left), vw - width - 8);
    var popH = Math.min(dd.pop.scrollHeight || 240, 300);
    var spaceBelow = vh - r.bottom - 12;
    var openUp = spaceBelow < 180 && r.top > spaceBelow;
    dd.pop.style.width = width + 'px';
    dd.pop.style.left = left + 'px';
    dd.pop.style.maxHeight = '300px';
    if (openUp) {
      dd.pop.style.top = Math.max(8, r.top - popH - 8) + 'px';
      dd.pop.classList.add('bp-up');
    } else {
      dd.pop.style.top = (r.bottom + 6) + 'px';
      dd.pop.classList.remove('bp-up');
    }
  }

  function open(dd) {
    close();
    buildOptions(dd);
    document.body.appendChild(dd.pop);
    positionPop(dd);
    dd.btn.setAttribute('aria-expanded', 'true');
    dd.wrap.classList.add('bp-open');
    openDD = dd;
    openedAt = Date.now();
    var sel = dd.pop.querySelector('.bp-opt-selected') || dd.pop.querySelector('.bp-opt');
    if (sel) sel.focus({ preventScroll: true });
  }

  function close(focusBtn) {
    if (!openDD) return;
    var dd = openDD;
    openDD = null;
    if (dd.pop.parentNode) dd.pop.parentNode.removeChild(dd.pop);
    dd.btn.setAttribute('aria-expanded', 'false');
    dd.wrap.classList.remove('bp-open');
    if (focusBtn) dd.btn.focus();
  }

  function selectOption(dd, value) {
    var sel = dd.select;
    if (sel.disabled) return;
    sel.value = value;
    syncLabel(dd);
    close();
    sel.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function enhance(select) {
    if (!select || select.dataset.bpEnhanced) return;
    if (select.closest('.bp-dropdown')) return;
    select.dataset.bpEnhanced = '1';

    var wrap = document.createElement('div');
    wrap.className = 'bp-dropdown';
    wrap.setAttribute('data-for', select.id || '');

    /* Carry flex/width layout from the native select onto the wrapper so
       filter rows keep their sizing (e.g. flex:1; min-width:240px). */
    var cs = select.style;
    if (cs.flex || cs.width || cs.minWidth || cs.maxWidth) {
      wrap.style.flex = cs.flex || '';
      wrap.style.width = cs.width || '';
      wrap.style.minWidth = cs.minWidth || '';
      wrap.style.maxWidth = cs.maxWidth || '';
      select.style.flex = '';
      select.style.width = '';
      select.style.minWidth = '';
      select.style.maxWidth = '';
    }

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bp-dropdown-btn form-control';
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', (select.getAttribute('aria-label') || select.id || 'Select an option'));

    var pop = document.createElement('div');
    pop.className = 'bp-dropdown-pop';
    pop.setAttribute('role', 'listbox');
    pop.setAttribute('aria-label', btn.getAttribute('aria-label'));

    select.classList.add('bp-native-select');
    select.parentNode.insertBefore(wrap, select);
    wrap.appendChild(select);
    wrap.appendChild(btn);

    var dd = { select: select, wrap: wrap, btn: btn, pop: pop };

    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (select.disabled) return;
      if (openDD === dd) close(); else open(dd);
    });

    btn.addEventListener('keydown', function (e) {
      if (select.disabled) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open(dd);
      }
    });

    pop.addEventListener('click', function (e) {
      var opt = e.target.closest('.bp-opt');
      if (!opt || opt.disabled) return;
      selectOption(dd, opt.getAttribute('data-value'));
    });

    pop.addEventListener('keydown', function (e) {
      var opts = Array.prototype.slice.call(pop.querySelectorAll('.bp-opt:not([disabled])'));
      var idx = opts.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        (opts[Math.min(idx + 1, opts.length - 1)] || opts[0]).focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        (opts[Math.max(idx - 1, 0)] || opts[0]).focus();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        var cur = document.activeElement;
        if (cur && cur.classList.contains('bp-opt')) selectOption(dd, cur.getAttribute('data-value'));
      } else if (e.key === 'Escape') {
        e.preventDefault();
        close(true);
      } else if (e.key === 'Tab') {
        close();
      }
    });

    select.addEventListener('change', function () { syncLabel(dd); });

    /* Rebuild when options / disabled state change (innerHTML, appendChild). */
    var mo = new MutationObserver(function () { syncLabel(dd); });
    mo.observe(select, { childList: true, attributes: true, attributeFilter: ['disabled'], subtree: true });

    syncLabel(dd);
  }

  function enhanceAll(root) {
    (root || document).querySelectorAll('select').forEach(enhance);
  }

  document.addEventListener('click', function (e) {
    if (openDD && !openDD.pop.contains(e.target) && e.target !== openDD.btn && !openDD.btn.contains(e.target)) close();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && openDD) { e.stopPropagation(); close(true); }
  });
  window.addEventListener('resize', function () { if (openDD) positionPop(openDD); });
  window.addEventListener('scroll', function (e) {
    /* Ignore scrolls already in flight when the popover opened (e.g. a
       scroll-into-view finishing right after the click), else the popover
       closes the instant it opens. */
    if (openDD && Date.now() - openedAt > 250 && e.target !== openDD.pop && !openDD.pop.contains(e.target)) close();
  }, true);

  function init() {
    enhanceAll(document);
    /* Catch selects rendered later (admin order-status rows, modals). */
    var bodyMo = new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        m.addedNodes.forEach(function (n) {
          if (n.nodeType !== 1) return;
          if (n.tagName === 'SELECT') enhance(n);
          else if (n.querySelectorAll) n.querySelectorAll('select').forEach(enhance);
        });
      });
    });
    bodyMo.observe(document.body, { childList: true, subtree: true });
  }

  window.bpEnhanceSelects = enhanceAll;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
