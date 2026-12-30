/* ============================================================
   ABO EL ANIN — Arabic-first build
   One rAF loop. Transform/opacity only. No libraries.
   ============================================================ */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var phoneMQ = window.matchMedia('(max-width: 900px)');
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var setVar = function (el, k, v) { el.style.setProperty(k, v.toFixed(3)); };
  var raf = window.requestAnimationFrame.bind(window);
  var needsFrame = true;

  document.body.classList.add('is-ready');

  /* ---------------- headline split ---------------- */
  (function () {
    var el = $('.hero__title');
    if (!el) return;
    $$(':scope > span', el).forEach(function (line, li) {
      var words = (line.textContent || '').trim().split(/\s+/);
      line.textContent = '';
      words.forEach(function (w, wi) {
        var wrap = document.createElement('span');
        var inner = document.createElement('i');
        inner.textContent = w;
        inner.style.setProperty('--d', String(li * 120 + wi * 70));
        wrap.appendChild(inner);
        line.appendChild(wrap);
        if (wi < words.length - 1) line.appendChild(document.createTextNode(' '));
      });
    });
  })();

  /* ---------------- smooth scroll (desktop wheel) ---------------- */
  var smoothOn = !reduce && !phoneMQ.matches && fine;
  var target = window.scrollY || 0, current = target, gliding = false;
  function maxScroll() { return Math.max(0, document.documentElement.scrollHeight - window.innerHeight); }
  function glide() {
    current = lerp(current, target, 0.12);
    if (Math.abs(target - current) < 0.7) { current = target; gliding = false; }
    window.scrollTo(0, current);
    if (gliding) raf(glide);
  }
  if (smoothOn) {
    window.addEventListener('wheel', function (e) {
      if (e.ctrlKey || e.metaKey) return;
      if (e.target.closest && e.target.closest('input,textarea,select,[data-nosmooth]')) return;
      e.preventDefault();
      target = clamp(target + e.deltaY * (e.deltaMode === 1 ? 18 : 1), 0, maxScroll());
      current = window.scrollY;
      if (!gliding) { gliding = true; raf(glide); }
    }, { passive: false });
    window.addEventListener('scroll', function () {
      if (!gliding) { target = window.scrollY; current = target; }
    }, { passive: true });
  }
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (!id || id === '#') return;
      var el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      var y = el.getBoundingClientRect().top + window.scrollY - 6;
      if (smoothOn) { target = clamp(y, 0, maxScroll()); current = window.scrollY; if (!gliding) { gliding = true; raf(glide); } }
      else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  /* ---------------- reveals ---------------- */
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.add('is-in');
      io.unobserve(en.target);
    });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.1 });
  $$('.reveal').forEach(function (el) {
    var sibs = el.parentNode ? $$('.reveal', el.parentNode) : [];
    var i = sibs.indexOf(el);
    if (i > 0) el.style.setProperty('--d', String(i * 80));
    io.observe(el);
  });

  /* ---------------- lazy video ---------------- */
  var vio = new IntersectionObserver(function (es) {
    es.forEach(function (en) {
      var v = en.target;
      if (en.isIntersecting) {
        if (!v.src && v.dataset.src) { v.src = v.dataset.src; v.load(); }
        var p = v.play(); if (p && p.catch) p.catch(function () {});
        v.classList.add('is-playing');
      } else if (!v.paused) { v.pause(); v.classList.remove('is-playing'); }
    });
  }, { rootMargin: '320px 0px', threshold: 0.12 });
  $$('video[data-src]').forEach(function (v) { vio.observe(v); });

  /* ---------------- nav + dock ---------------- */
  var bar = document.getElementById('bar');
  var dock = document.getElementById('dock');
  var contact = document.getElementById('contact');
  var lastY = -1, dir = 1;

  function chrome() {
    var y = window.scrollY || 0;
    if (bar) {
      bar.classList.toggle('is-solid', y > 24);
      bar.classList.toggle('is-hidden', y > 320 && dir === 1);
    }
    if (dock && contact) {
      var r = contact.getBoundingClientRect();
      var inContact = r.top < window.innerHeight * 0.92 && r.bottom > 0;
      dock.classList.toggle('is-in', y > window.innerHeight * 0.75 && !inContact);
    }
  }

  /* ---------------- engine ---------------- */
  var hero = $('.hero');
  var heroMedia = $('.hero__media');
  var work = document.getElementById('work');
  var track = document.getElementById('grid');
  var workMax = 0;

  function measure() {
    if (!track) return;
    if (phoneMQ.matches) { workMax = 0; track.style.transform = ''; return; }
    workMax = Math.max(0, track.scrollWidth - track.clientWidth);
  }
  measure();
  window.addEventListener('load', measure);
  window.addEventListener('resize', function () { measure(); needsFrame = true; }, { passive: true });

  function tick() {
    if (!document.hidden) {
      var y = window.scrollY || 0, vh = window.innerHeight;
      if (y !== lastY || needsFrame) {
        dir = y > lastY ? 1 : (y < lastY ? -1 : dir);
        if (hero && heroMedia) {
          var hr = hero.getBoundingClientRect();
          setVar(heroMedia, '--p', clamp((vh - hr.top) / (vh + hr.height), 0, 1));
        }
        if (work && track) {
          var wr = work.getBoundingClientRect();
          var wp = clamp(-wr.top / Math.max(1, wr.height - vh), 0, 1);
          setVar(work, '--p', wp);
          if (workMax > 0 && !phoneMQ.matches) track.style.transform = 'translate3d(' + (wp * workMax).toFixed(1) + 'px,0,0)';
        }
        chrome();
        lastY = y; needsFrame = false;
      }
    }
    raf(tick);
  }
  raf(tick);
  window.addEventListener('resize', function () { needsFrame = true; }, { passive: true });

  /* ---------------- the instalment band ---------------- */
  var PARTNERS = [
    { id: 'aman', name: 'أمان', logo: 'partner-aman.png' },
    { id: 'halan', name: 'هَلان', logo: 'partner-halan.png' },
    { id: 'forsa', name: 'فرصة', logo: 'partner-forsa.png' },
    { id: 'valu', name: 'فاليو', logo: 'partner-valu.png' },
    { id: 'tru', name: 'TRU', logo: 'partner-tru.png' },
    { id: 'khazna', name: 'خزنة', logo: 'partner-khazna.png' }
  ];
  /* Real terms per company go here when Kareem sends them: { months: 36, rate: 12 }.
     Until then every company shows the same flat estimate and the page says تقديري. */
  var COMPANY_TERMS = {};
  var WA = 'https://wa.me/201270080590';

  var state = { price: 250000, months: 36, down: 0, partner: null };
  var priceEl = document.getElementById('price');
  var priceOut = document.getElementById('priceOut');
  var figDown = document.getElementById('figDown');
  var figMonths = document.getElementById('figMonths');
  var figMonthly = document.getElementById('figMonthly');
  var stripDown = document.getElementById('stripDown');
  var stripMonths = document.getElementById('stripMonths');
  var stripMonthly = document.getElementById('stripMonthly');
  var partnerBox = document.getElementById('planPartners');
  var planWa = document.getElementById('planWa');

  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }

  function renderPlan() {
    if (!priceEl) return;
    state.price = parseInt(priceEl.value, 10);
    var principal = state.price * (1 - state.down / 100);
    var months = state.months;
    var rate = 0;
    if (state.partner && COMPANY_TERMS[state.partner]) {
      var t = COMPANY_TERMS[state.partner];
      if (t.months) months = t.months;
      if (t.rate) rate = t.rate;
    }
    var total = principal * (1 + (rate / 100) * (months / 12));
    var monthly = total / months;

    if (priceOut) priceOut.textContent = fmt(state.price) + ' ج.م';
    if (figDown) figDown.textContent = state.down + '%';
    if (figMonths) figMonths.textContent = String(months);
    if (figMonthly) figMonthly.textContent = fmt(monthly);
    if (stripDown) stripDown.textContent = state.down + '%';
    if (stripMonths) stripMonths.textContent = String(months);
    if (stripMonthly) stripMonthly.textContent = fmt(monthly);

    var chosen = state.partner ? PARTNERS.filter(function (p) { return p.id === state.partner; })[0] : null;
    if (planWa) {
      var label = chosen ? ('اسأل ' + chosen.name + ' عن التقسيط') : 'اسأل عن التقسيط';
      planWa.textContent = label;
      planWa.href = WA + '?text=' + encodeURIComponent(
        (chosen ? 'عايز أعرف تفاصيل التقسيط مع ' + chosen.name : 'عايز أعرف تفاصيل التقسيط') +
        ' — سعر تقديري ' + fmt(state.price) + ' ج.م، مقدم ' + state.down + '%، ' + months + ' شهر'
      );
    }
    if (partnerBox) {
      $$('.plan__p', partnerBox).forEach(function (b) {
        b.classList.toggle('is-on', b.dataset.id === state.partner);
        b.setAttribute('aria-checked', b.dataset.id === state.partner ? 'true' : 'false');
      });
    }
  }

  if (partnerBox) {
    partnerBox.innerHTML = PARTNERS.map(function (p) {
      return '<button class="plan__p" type="button" role="radio" aria-checked="false" data-id="' + p.id + '">' +
        '<img src="assets/img/' + p.logo + '" alt="' + p.name + '" loading="lazy">' +
        '<span>' + p.name + '</span></button>';
    }).join('');
    partnerBox.addEventListener('click', function (e) {
      var b = e.target.closest('.plan__p');
      if (!b) return;
      state.partner = (state.partner === b.dataset.id) ? null : b.dataset.id;
      renderPlan();
    });
  }
  if (priceEl) {
    priceEl.addEventListener('input', renderPlan);
    $$('[data-term]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.months = parseInt(b.dataset.term, 10);
        $$('[data-term]').forEach(function (x) { x.classList.toggle('is-on', x === b); });
        renderPlan();
      });
    });
    $$('[data-down]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.down = parseInt(b.dataset.down, 10);
        $$('[data-down]').forEach(function (x) { x.classList.toggle('is-on', x === b); });
        renderPlan();
      });
    });
    renderPlan();
  }

  /* ---------------- before / after ---------------- */
  var ba = document.querySelector('[data-scrub]');
  if (ba) {
    var touched = false, dragging = false;
    var setBA = function (p) {
      p = clamp(p, 0.02, 0.98);
      ba.style.setProperty('--p', p.toFixed(3));
      ba.setAttribute('aria-valuenow', String(Math.round(p * 100)));
    };
    var pFromX = function (x) {
      var r = ba.getBoundingClientRect();
      return (r.right - x) / r.width;
    };
    ba.addEventListener('pointerdown', function (e) {
      dragging = true; touched = true;
      if (ba.setPointerCapture) ba.setPointerCapture(e.pointerId);
      setBA(pFromX(e.clientX)); e.preventDefault();
    });
    ba.addEventListener('pointermove', function (e) { if (dragging) setBA(pFromX(e.clientX)); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
      ba.addEventListener(ev, function () { dragging = false; });
    });
    ba.addEventListener('keydown', function (e) {
      var cur = parseFloat(ba.style.getPropertyValue('--p')) || 0.5;
      if (e.key === 'ArrowRight') { setBA(cur + 0.06); touched = true; e.preventDefault(); }
      if (e.key === 'ArrowLeft') { setBA(cur - 0.06); touched = true; e.preventDefault(); }
    });
    new IntersectionObserver(function (es, obs) {
      es.forEach(function (en) {
        if (!en.isIntersecting || touched || reduce) return;
        obs.disconnect();
        var t0 = 0;
        var run = function (t) {
          if (!t0) t0 = t;
          var k = clamp((t - t0) / 1600, 0, 1);
          var e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
          setBA(0.5 + Math.sin(e * Math.PI) * 0.32);
          if (k < 1) raf(run);
        };
        raf(run);
      });
    }, { threshold: 0.5 }).observe(ba);
  }

  /* ---------------- filters ---------------- */
  $$('.chip[data-filter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var f = btn.dataset.filter;
      $$('.chip[data-filter]').forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      $$('#grid .card').forEach(function (c) {
        var show = f === 'all' || c.dataset.cat === f;
        c.classList.toggle('is-out', !show);
      });
      window.setTimeout(function () { measure(); needsFrame = true; }, 480);
    });
  });

  /* ---------------- service peek ---------------- */
  var peek = null;
  if (fine && !reduce) {
    peek = document.createElement('div');
    peek.className = 'svc__peek';
    peek.innerHTML = '<img alt="">';
    document.body.appendChild(peek);
    var pimg = peek.querySelector('img');
    $$('.svc__row').forEach(function (row) {
      row.addEventListener('mouseenter', function () {
        pimg.src = row.dataset.img || '';
        peek.classList.add('is-on');
      });
      row.addEventListener('mousemove', function (e) {
        peek.style.left = (e.clientX + 26) + 'px';
        peek.style.top = (e.clientY - 150) + 'px';
      });
      row.addEventListener('mouseleave', function () { peek.classList.remove('is-on'); });
    });
  }

  /* ---------------- magnetic ---------------- */
  if (fine && !reduce) {
    $$('[data-magnet]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) * 0.18;
        var dy = (e.clientY - (r.top + r.height / 2)) * 0.24;
        el.style.transform = 'translate3d(' + clamp(dx, -10, 10).toFixed(1) + 'px,' + clamp(dy, -8, 8).toFixed(1) + 'px,0)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  /* ---------------- lightbox ---------------- */
  var lb = document.getElementById('lb');
  var lbStage = document.getElementById('lbStage');
  function closeLB() {
    if (!lb) return;
    lb.classList.remove('is-open');
    document.body.classList.remove('is-locked');
    if (lbStage) lbStage.innerHTML = '';
  }
  if (lb) {
    $$('#grid .card').forEach(function (card) {
      card.addEventListener('click', function () {
        var type = card.dataset.type, src = card.dataset.src;
        if (!src || !lbStage) return;
        lbStage.innerHTML = type === 'video'
          ? '<video src="' + src + '" controls autoplay playsinline></video>'
          : '<img src="' + src + '" alt="">';
        lb.classList.add('is-open');
        document.body.classList.add('is-locked');
      });
    });
    document.getElementById('lbX').addEventListener('click', closeLB);
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLB(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLB(); });
  }

  var yr = document.getElementById('year');
  if (yr) yr.textContent = String(new Date().getFullYear());
})();
