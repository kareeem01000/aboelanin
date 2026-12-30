/* ============================================================
   ABO ELANIN — shared behaviour for all pages
   ============================================================ */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- mobile menu ---------- */
  var burger = $('#burger'), menu = $('#menu');
  function closeMenu() {
    if (!menu) return;
    menu.classList.remove('is-open'); menu.hidden = true;
    document.body.classList.remove('is-locked');
    if (burger) burger.setAttribute('aria-expanded', 'false');
  }
  if (burger && menu) {
    burger.addEventListener('click', function () {
      var open = menu.classList.toggle('is-open');
      menu.hidden = !open;
      document.body.classList.toggle('is-locked', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', closeMenu); });
    window.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
  }

  /* ---------- header state ---------- */
  var bar = $('#bar'), lastY = 0;
  if (bar) {
    window.addEventListener('scroll', function () {
      var y = window.scrollY || window.pageYOffset;
      bar.classList.toggle('is-solid', y > 24);
      bar.classList.toggle('is-hidden', y > lastY && y > 260 && !(menu && menu.classList.contains('is-open')));
      lastY = y;
    }, { passive: true });
  }

  /* ---------- reveal on scroll ---------- */
  var targets = $$('.spec, .gal figure, .steps__i, .tl__row, .svc__card, .pcard, .sw figure, .tbl');
  if ('IntersectionObserver' in window) {
    targets.forEach(function (el) { el.classList.add('rv'); });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    targets.forEach(function (el) { io.observe(el); });
  }

  /* ---------- quote tool ---------- */
  var P = window.AE_PRICING;
  var card = $('#qcard');
  if (P && card) {
    var st = { area: 120, scopes: { kitchen: true }, tier: 'mid', months: 24, down: 10 };
    var fmt = function (n) { return (Math.round(n / 1000) * 1000).toLocaleString('en-US'); };
    var fmtM = function (n) { return (Math.round(n / 50) * 50).toLocaleString('en-US'); };
    var fmtExact = function (n) { return Math.round(n).toLocaleString('en-US'); };
    var areaIn = $('#qArea'), areaR = $('#qAreaR');

    function units(k) {
      var s = P.scopes[k];
      var u = (s.unit === 'm2_flat') ? st.area : st.area * s.perFlat;
      return Math.max(0.5, Math.round(u * 2) / 2);
    }
    function scopeList() {
      return Object.keys(st.scopes).filter(function (k) { return st.scopes[k]; });
    }
    function render() {
      var keys = scopeList(), lo = 0, hi = 0, lines = [];
      keys.forEach(function (k) {
        var s = P.scopes[k], t = s.tiers[st.tier], u = units(k);
        var a = u * t[0], b = u * t[1];
        lo += a; hi += b;
        lines.push('<div class="qout__line"><span>' + s.label + ' · ' + u + ' ' + s.unitLabel +
          '</span><b>' + fmt(a) + ' – ' + fmt(b) + '</b></div>');
      });
      if (!keys.length) {
        $('#qRange').textContent = '—';
        $('#qBreak').innerHTML = '';
        $('#qMonthly').textContent = '—';
        $('#qDown').textContent = '—';
        return;
      }
      $('#qRange').innerHTML = fmt(lo) + ' – ' + fmt(hi) +
        '<small>ج.م · تقديري لـ ' + keys.map(function (k) { return P.scopes[k].label; }).join(' + ') + '</small>';
      $('#qBreak').innerHTML = lines.join('');
      var payLo = lo * (1 - st.down / 100), payHi = hi * (1 - st.down / 100);
      $('#qMonthly').textContent = fmtM(payLo / st.months) + ' – ' + fmtM(payHi / st.months) + ' ج.م';
      $('#qDown').textContent = st.down ? fmt(lo * st.down / 100) + ' – ' + fmt(hi * st.down / 100) + ' ج.م' : 'بدون مقدم';

      var msg = 'أهلًا أبو العنين، عايز أعرف تكلفة:\n' +
        '• المساحة: ' + st.area + ' م²\n' +
        '• النطاق: ' + keys.map(function (k) { return P.scopes[k].label; }).join(' + ') + '\n' +
        '• الخامات: ' + P.tiers[st.tier].label + '\n' +
        '• التقدير: ' + fmt(lo) + ' – ' + fmt(hi) + ' ج.م (تقديري)\n' +
        '• القسط: حوالي ' + fmtM(payLo / st.months) + ' – ' + fmtM(payHi / st.months) + ' ج.م × ' +
        st.months + ' شهر، مقدم ' + st.down + '%\n' +
        'عايز معاينة.';
      $('#qWa').href = 'https://wa.me/201270080590?text=' + encodeURIComponent(msg);
    }

    function setArea(v) {
      v = Math.min(400, Math.max(40, Math.round(Number(v) || 120)));
      st.area = v;
      if (areaIn) areaIn.value = v;
      if (areaR) areaR.value = v;
      render();
    }
    if (areaIn) areaIn.addEventListener('input', function () { setArea(this.value); });
    if (areaR) areaR.addEventListener('input', function () { setArea(this.value); });

    $$('[data-scope]', card).forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-scope');
        if (st.scopes[k] && scopeList().length === 1) return; // keep at least one
        st.scopes[k] = !st.scopes[k];
        b.classList.toggle('is-on', st.scopes[k]);
        render();
      });
    });
    $$('[data-tier]', card).forEach(function (b) {
      b.addEventListener('click', function () {
        st.tier = b.getAttribute('data-tier');
        $$('[data-tier]', card).forEach(function (x) { x.classList.toggle('is-on', x === b); });
        render();
      });
    });
    $$('[data-months]', card).forEach(function (b) {
      b.addEventListener('click', function () {
        st.months = Number(b.getAttribute('data-months'));
        $$('[data-months]', card).forEach(function (x) { x.classList.toggle('is-on', x === b); });
        render();
      });
    });
    $$('[data-down]', card).forEach(function (b) {
      b.addEventListener('click', function () {
        st.down = Number(b.getAttribute('data-down'));
        $$('[data-down]', card).forEach(function (x) { x.classList.toggle('is-on', x === b); });
        render();
      });
    });
    render();
  }

  /* ---------- year ---------- */
  var y = $('#year');
  if (y) y.textContent = new Date().getFullYear();
})();
