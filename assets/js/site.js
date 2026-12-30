/* ============================================================
   ABO EL ANIN — experience layer
   One rAF loop, transform/opacity only, no libraries.
   ============================================================ */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var noAnim = /(?:^|[?&])noanim/.test(location.search);
  var fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var phoneMQ = window.matchMedia('(max-width: 820px)');
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var setVar = function (el, k, v) { el.style.setProperty(k, v.toFixed(3)); };
  var raf = window.requestAnimationFrame.bind(window);

  /* ---------------- INTRO ---------------- */
  var intro = document.getElementById('intro');
  var heroVideo = $('.hero__video');
  var introDone = false;

  function playHero() {
    if (!heroVideo) return;
    heroVideo.muted = true;
    var p = heroVideo.play();
    if (p && p.catch) p.catch(function () {});
  }

  function endIntro() {
    if (introDone) return;
    introDone = true;
    if (intro) {
      intro.classList.add('is-done');
      window.setTimeout(function () { if (intro && intro.parentNode) intro.parentNode.removeChild(intro); }, 800);
    }
    document.body.classList.remove('is-locked');
    document.body.classList.add('is-ready');
    try { sessionStorage.setItem('ae-intro', '1'); } catch (e) {}
    playHero();
    needsFrame = true;
  }

  var seenIntro = false;
  try { seenIntro = sessionStorage.getItem('ae-intro') === '1'; } catch (e) {}

  if (!intro || reduce || noAnim || seenIntro) {
    if (intro && intro.parentNode) intro.parentNode.removeChild(intro);
    intro = null;
    introDone = true;
    document.body.classList.add('is-ready');
    playHero();
  } else {
    document.body.classList.add('is-locked');
    window.scrollTo(0, 0);
    var skip = document.getElementById('introSkip');
    if (skip) skip.addEventListener('click', endIntro);
    ['wheel', 'touchstart', 'keydown'].forEach(function (ev) {
      window.addEventListener(ev, endIntro, { passive: true, once: true });
    });
    window.setTimeout(endIntro, 2150);
  }

  /* ---------------- SMOOTH SCROLL (desktop, wheel) ---------------- */
  var smoothOn = !reduce && !phoneMQ.matches && fine;
  var target = window.scrollY || 0;
  var current = target;
  var gliding = false;

  function maxScroll() {
    return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  }
  function glide() {
    current = lerp(current, target, 0.115);
    if (Math.abs(target - current) < 0.7) { current = target; gliding = false; }
    window.scrollTo(0, current);
    if (gliding) raf(glide);
  }
  if (smoothOn) {
    window.addEventListener('wheel', function (e) {
      if (e.ctrlKey || e.metaKey) return;
      if (e.target.closest && e.target.closest('[data-nosmooth],input,textarea,select')) return;
      e.preventDefault();
      target = clamp(target + e.deltaY * (e.deltaMode === 1 ? 18 : 1), 0, maxScroll());
      current = window.scrollY;
      if (!gliding) { gliding = true; raf(glide); }
    }, { passive: false });
    window.addEventListener('scroll', function () {
      if (!gliding) { target = window.scrollY; current = target; }
    }, { passive: true });
  }

  /* anchors go through the same glide */
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (!id || id === '#') return;
      var el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      var y = el.getBoundingClientRect().top + window.scrollY - 8;
      if (smoothOn) { target = clamp(y, 0, maxScroll()); current = window.scrollY; if (!gliding) { gliding = true; raf(glide); } }
      else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  /* ---------------- HEADLINE SPLIT ---------------- */
  function splitLines(el) {
    if (!el || el.dataset.split === '1') return;
    el.dataset.split = '1';
    el.classList.add('split');
    var lines = $$(':scope > span', el);
    lines.forEach(function (line, li) {
      var words = (line.textContent || '').trim().split(/\s+/);
      line.textContent = '';
      words.forEach(function (w, wi) {
        var wrap = document.createElement('span');
        var inner = document.createElement('i');
        inner.textContent = w;
        inner.style.setProperty('--d', String(li * 150 + wi * 85));
        wrap.appendChild(inner);
        line.appendChild(wrap);
        if (wi < words.length - 1) line.appendChild(document.createTextNode(' '));
      });
    });
  }
  splitLines($('.hero__title'));

  /* ---------------- REVEALS + COUNTERS ---------------- */
  var revealIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.add('is-in');
      revealIO.unobserve(en.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

  $$('.reveal').forEach(function (el, i) {
    var sibs = el.parentNode ? $$('.reveal', el.parentNode) : [];
    var idx = sibs.indexOf(el);
    if (idx > 0) el.style.setProperty('--d', String(idx * 90));
    revealIO.observe(el);
  });

  function runCounter(el) {
    var to = parseFloat(el.dataset.count || '0');
    var dur = 1200;
    var t0 = 0;
    function step(t) {
      if (!t0) t0 = t;
      var k = clamp((t - t0) / dur, 0, 1);
      var eased = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(to * eased).toLocaleString('en-US');
      if (k < 1) raf(step);
    }
    raf(step);
  }
  var countIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      countIO.unobserve(en.target);
      if (!reduce) runCounter(en.target);
      else en.target.textContent = parseFloat(en.target.dataset.count || '0').toLocaleString('en-US');
    });
  }, { threshold: 0.4 });
  $$('[data-count]').forEach(function (el) { countIO.observe(el); });

  /* ---------------- NAV THEME + HIDE ---------------- */
  var nav = document.getElementById('nav');
  var navDark = false;
  var toneIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      navDark = en.target.dataset.tone === 'dark';
      applyNav();
    });
  }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
  $$('[data-tone]').forEach(function (el) { toneIO.observe(el); });

  function applyNav() {
    if (!nav) return;
    var y = window.scrollY || 0;
    nav.classList.toggle('is-dark', navDark);
    nav.classList.toggle('is-solid', !navDark && y > 40);
    nav.classList.toggle('is-hidden', y > 260 && window.__scrollDir === 1);
  }

  /* ---------------- DOCK ---------------- */
  var dock = document.getElementById('dock');
  var contact = document.getElementById('contact');
  function applyDock() {
    if (!dock) return;
    var y = window.scrollY || 0;
    var inContact = false;
    if (contact) {
      var r = contact.getBoundingClientRect();
      inContact = r.top < window.innerHeight * 0.9 && r.bottom > 0;
    }
    dock.classList.toggle('is-in', y > window.innerHeight * 0.7 && !inContact);
  }

  /* ---------------- LAZY VIDEO ---------------- */
  var lazyIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      var v = en.target;
      if (en.isIntersecting) {
        if (!v.src && v.dataset.src) { v.src = v.dataset.src; v.load(); }
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
        v.classList.add('is-playing');
      } else if (!v.paused) {
        v.pause();
        v.classList.remove('is-playing');
      }
    });
  }, { rootMargin: '300px 0px', threshold: 0.15 });
  $$('video[data-src]').forEach(function (v) { lazyIO.observe(v); });

  /* ---------------- WORK: horizontal scroll-driven gallery ---------------- */
  var work = document.getElementById('work');
  var track = document.getElementById('grid');
  var workMax = 0;

  function measureWork() {
    if (!track) return;
    if (phoneMQ.matches) { workMax = 0; track.style.transform = ''; return; }
    workMax = Math.max(0, track.scrollWidth - track.clientWidth);
  }
  measureWork();
  window.addEventListener('load', function () {
    $$('.work__track,.steps__deck').forEach(function (el) { if (el.scrollLeft !== 0) el.scrollLeft = 0; });
  });
  window.addEventListener('load', measureWork);
  window.addEventListener('resize', function () { measureWork(); needsFrame = true; }, { passive: true });

  /* ---------------- FILTERS ---------------- */
  $$('.chip[data-filter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var f = btn.dataset.filter;
      $$('.chip[data-filter]').forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      $$('#grid .card').forEach(function (card) {
        var show = f === 'all' || card.dataset.cat === f;
        card.classList.toggle('is-out', !show);
        card.setAttribute('aria-hidden', show ? 'false' : 'true');
      });
      window.setTimeout(function () { measureWork(); needsFrame = true; }, 460);
    });
  });

  /* ---------------- TILT ---------------- */
  if (fine && !reduce) {
    $$('[data-tilt]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var nx = (e.clientX - r.left) / r.width - 0.5;
        var ny = (e.clientY - r.top) / r.height - 0.5;
        el.classList.add('is-tilting');
        el.style.setProperty('--tx', (-nx * 8).toFixed(2) + 'deg');
        el.style.setProperty('--ty', (-ny * 8).toFixed(2) + 'deg');
      });
      el.addEventListener('pointerleave', function () {
        el.classList.remove('is-tilting');
        el.style.setProperty('--tx', '0deg');
        el.style.setProperty('--ty', '0deg');
      });
    });
  }

  /* ---------------- MAGNETIC BUTTONS ---------------- */
  if (fine && !reduce) {
    $$('[data-magnet]').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) * 0.22;
        var dy = (e.clientY - (r.top + r.height / 2)) * 0.28;
        el.classList.add('is-pulling');
        el.style.transform = 'translate3d(' + clamp(dx, -12, 12).toFixed(1) + 'px,' + clamp(dy, -10, 10).toFixed(1) + 'px,0)';
      });
      el.addEventListener('pointerleave', function () {
        el.classList.remove('is-pulling');
        el.style.transform = '';
      });
    });
  }

  /* ---------------- CURSOR + POINTER LIGHT ---------------- */
  var cursor = document.getElementById('cursor');
  var spot = document.getElementById('spot');
  var px = window.innerWidth / 2, py = window.innerHeight / 2, cx = px, cy = py;
  if (fine && !reduce) {
    document.body.classList.add('has-pointer');
    window.addEventListener('pointermove', function (e) {
      px = e.clientX; py = e.clientY;
      if (spot) spot.style.transform = 'translate3d(' + (px - spot.offsetWidth / 2) + 'px,' + (py - spot.offsetHeight / 2) + 'px,0)';
    }, { passive: true });
    document.addEventListener('pointerover', function (e) {
      if (!cursor) return;
      var hot = e.target.closest && e.target.closest('a,button,input,[data-tilt],[data-scrub],[data-magnet]');
      cursor.classList.toggle('is-hot', !!hot);
    }, { passive: true });
  } else if (cursor) {
    cursor.style.display = 'none';
    if (spot) spot.style.display = 'none';
  }

  /* ---------------- BEFORE / AFTER SCRUB ---------------- */
  var ba = document.querySelector('[data-scrub]');
  if (ba) {
    var touched = false;
    var setBA = function (p) {
      p = clamp(p, 0.02, 0.98);
      ba.style.setProperty('--p', p.toFixed(3));
      ba.setAttribute('aria-valuenow', String(Math.round(p * 100)));
    };
    var pFromX = function (x) {
      var r = ba.getBoundingClientRect();
      return (r.right - x) / r.width;
    };
    var dragging = false;
    ba.addEventListener('pointerdown', function (e) {
      dragging = true; touched = true;
      ba.setPointerCapture && ba.setPointerCapture(e.pointerId);
      setBA(pFromX(e.clientX));
      e.preventDefault();
    });
    ba.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      setBA(pFromX(e.clientX));
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
      ba.addEventListener(ev, function () { dragging = false; });
    });
    ba.addEventListener('keydown', function (e) {
      var cur = parseFloat(ba.style.getPropertyValue('--p')) || 0.5;
      if (e.key === 'ArrowRight') { setBA(cur - 0.06); touched = true; e.preventDefault(); }
      if (e.key === 'ArrowLeft') { setBA(cur + 0.06); touched = true; e.preventDefault(); }
    });
    new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (en) {
        if (!en.isIntersecting || touched || reduce) return;
        obs.disconnect();
        var t0 = 0;
        var run = function (t) {
          if (!t0) t0 = t;
          var k = clamp((t - t0) / 1700, 0, 1);
          var eased = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
          setBA(0.5 + Math.sin(eased * Math.PI) * 0.34);
          if (k < 1) raf(run);
        };
        raf(run);
      });
    }, { threshold: 0.55 }).observe(ba);
  }

  /* ---------------- INSTALMENT CALCULATOR ---------------- */
  var TERMS = [
    { id: 'aman', name: 'أمان', logo: 'partner-aman.png' },
    { id: 'halan', name: 'هَلان', logo: 'partner-halan.png' },
    { id: 'forsa', name: 'فرصة', logo: 'partner-forsa.png' },
    { id: 'valu', name: 'فاليو', logo: 'partner-valu.png' },
    { id: 'tru', name: 'TRU', logo: 'partner-tru.png' },
    { id: 'khazna', name: 'خزنة', logo: 'partner-khazna.png' }
  ];
  /* Real per-company terms go here when Kareem sends them:
     months: how many months that company offers, rate: annual interest %.
     With months:null every company shows the same flat estimate. */
  var COMPANY_TERMS = {};

  var priceEl = document.getElementById('price');
  var priceOut = document.getElementById('priceOut');
  var figEl = document.getElementById('monthly');
  var partnerBox = document.getElementById('calcPartners');
  var state = { price: 250000, months: 36, down: 0 };

  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }

  function monthlyFor(months) {
    var principal = state.price * (1 - state.down / 100);
    return principal / months;
  }

  function renderCalc() {
    if (!priceEl) return;
    state.price = parseInt(priceEl.value, 10);
    if (priceOut) priceOut.textContent = fmt(state.price) + ' ج.م';
    var m = monthlyFor(state.months);
    if (figEl) {
      figEl.textContent = fmt(m);
      figEl.classList.remove('is-bump');
      void figEl.offsetWidth;
      figEl.classList.add('is-bump');
    }
    if (partnerBox) {
      partnerBox.innerHTML = TERMS.map(function (p) {
        var t = COMPANY_TERMS[p.id] || {};
        var months = t.months || state.months;
        var rate = t.rate || 0;
        var principal = state.price * (1 - state.down / 100);
        var withRate = principal * (1 + (rate / 100) * (months / 12));
        return '<div class="calc__p">' +
          '<img src="assets/img/' + p.logo + '" alt="' + p.name + '" loading="lazy">' +
          '<b>' + fmt(withRate / months) + '</b>' +
          '<span>' + months + ' شهر · تقديري</span>' +
          '</div>';
      }).join('');
    }
  }

  if (priceEl) {
    priceEl.addEventListener('input', renderCalc);
    $$('[data-term]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.months = parseInt(b.dataset.term, 10);
        $$('[data-term]').forEach(function (x) { x.classList.toggle('is-on', x === b); });
        renderCalc();
      });
    });
    $$('[data-down]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.down = parseInt(b.dataset.down, 10);
        $$('[data-down]').forEach(function (x) { x.classList.toggle('is-on', x === b); });
        renderCalc();
      });
    });
    renderCalc();
  }

  /* ---------------- LIGHTBOX ---------------- */
  var lb = document.getElementById('lightbox');
  var lbStage = document.getElementById('lbStage');
  var lbClose = document.getElementById('lbClose');
  function closeLB() {
    if (!lb) return;
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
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
        lb.setAttribute('aria-hidden', 'false');
        document.body.classList.add('is-locked');
      });
    });
    lbClose && lbClose.addEventListener('click', closeLB);
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLB(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeLB(); });
  }

  /* ---------------- THE LOOP ---------------- */
  var heroEl = document.getElementById('hero');
  var parallax = $$('.feature, .mark, [data-parallax]');
  var lastY = -1;
  var needsFrame = true;
  var dir = 0;

  function tick() {
    if (!document.hidden) {
      var y = window.scrollY || 0;
      var vh = window.innerHeight;

      if (cursor) {
        cx = lerp(cx, px, 0.2); cy = lerp(cy, py, 0.2);
        cursor.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
      }

      if (y !== lastY || needsFrame) {
        dir = y > lastY ? 1 : (y < lastY ? -1 : dir);
        window.__scrollDir = dir;

        if (heroEl) {
          var hr = heroEl.getBoundingClientRect();
          setVar(heroEl, '--p', clamp(-hr.top / Math.max(1, hr.height - vh), 0, 1));
        }
        if (work) {
          var wr = work.getBoundingClientRect();
          var wp = clamp(-wr.top / Math.max(1, wr.height - vh), 0, 1);
          setVar(work, '--p', wp);
          if (track && workMax > 0 && !phoneMQ.matches) {
            track.style.transform = 'translate3d(' + (wp * workMax).toFixed(1) + 'px,0,0)';
          }
        }
        for (var i = 0; i < parallax.length; i++) {
          var el = parallax[i];
          var r = el.getBoundingClientRect();
          if (r.bottom < -200 || r.top > vh + 200) continue;
          setVar(el, '--p', clamp((vh - r.top) / (vh + r.height), 0, 1));
        }
        applyNav();
        applyDock();
        lastY = y;
        needsFrame = false;
      }
    }
    raf(tick);
  }
  raf(tick);

  window.addEventListener('resize', function () { needsFrame = true; }, { passive: true });
  window.addEventListener('orientationchange', function () { needsFrame = true; });

  /* year */
  var yr = document.getElementById('year');
  if (yr) yr.textContent = String(new Date().getFullYear());

  /* burger menu */
  var burger = document.getElementById('burger');
  if (burger) {
    burger.addEventListener('click', function () {
      var open = document.body.classList.toggle('nav-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    $$('.nav__links a').forEach(function (a) {
      a.addEventListener('click', function () {
        document.body.classList.remove('nav-open');
        burger.setAttribute('aria-expanded', 'false');
      });
    });
  }
})();
