/* ABO EL ANIN — interactions */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- intro ---------- */
  window.addEventListener('load', function () {
    setTimeout(function () { document.body.classList.add('is-ready'); }, reduce ? 0 : 900);
  });
  setTimeout(function () { document.body.classList.add('is-ready'); }, 2600); // safety

  /* ---------- nav ---------- */
  var nav = document.getElementById('nav');
  var hero = document.getElementById('hero');
  var darkEls = Array.prototype.slice.call(document.querySelectorAll('.hero,.steps,.ba,.projects,.contact'));
  function onScroll() {
    if (window.scrollY < 40) { nav.classList.remove('is-solid', 'is-dark'); return; }
    var y = nav.offsetHeight * 0.55;
    var dark = darkEls.some(function (el) {
      var r = el.getBoundingClientRect();
      return r.top <= y && r.bottom >= y;
    });
    nav.classList.toggle('is-dark', dark);
    nav.classList.toggle('is-solid', !dark);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  var burger = document.getElementById('burger');
  burger.addEventListener('click', function () {
    var open = document.body.classList.toggle('menu-open');
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  document.querySelectorAll('.nav__links a').forEach(function (a) {
    a.addEventListener('click', function () {
      document.body.classList.remove('menu-open');
      burger.setAttribute('aria-expanded', 'false');
    });
  });

  /* ---------- reveal on scroll ---------- */
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          var el = e.target;
          var sibs = Array.prototype.slice.call(el.parentNode.children).filter(function (n) {
            return n.classList && n.classList.contains('reveal');
          });
          var i = Math.max(0, sibs.indexOf(el));
          el.style.transitionDelay = Math.min(i * 90, 360) + 'ms';
          el.classList.add('is-in');
          ro.unobserve(el);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    revealEls.forEach(function (el) { ro.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- swipe rows (partners, steps) ---------- */
  document.querySelectorAll('[data-swipe]').forEach(function (row) {
    var scroller = row.querySelector('.partners__row, .steps__deck') || row;
    var down = false, startX = 0, startScroll = 0, moved = false;
    scroller.addEventListener('pointerdown', function (e) {
      down = true; moved = false; startX = e.clientX; startScroll = scroller.scrollLeft;
      scroller.style.cursor = 'grabbing';
    });
    scroller.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.clientX - startX;
      if (Math.abs(dx) > 4) moved = true;
      // RTL: scrollLeft is negative in most engines; use scrollBy semantics
      scroller.scrollLeft = startScroll - dx * (scroller.scrollLeft <= 0 && scroller.scrollWidth > scroller.clientWidth ? 1 : 1);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
      scroller.addEventListener(ev, function () { down = false; scroller.style.cursor = ''; });
    });
    scroller.addEventListener('click', function (e) {
      if (moved) { e.preventDefault(); e.stopPropagation(); }
    }, true);
  });

  /* ---------- before / after scrub ---------- */
  var stage = document.querySelector('[data-scrub]');
  if (stage) {
    var p = 0.5, dragging = false, touched = false, demoDone = false;

    function setP(v) {
      p = Math.min(1, Math.max(0, v));
      stage.style.setProperty('--p', p);
      stage.setAttribute('aria-valuenow', Math.round(p * 100));
    }
    function fromEvent(e) {
      var r = stage.getBoundingClientRect();
      return (r.right - e.clientX) / r.width;   // RTL: right edge = 0 (before)
    }
    setP(0.5);

    stage.addEventListener('pointerdown', function (e) {
      dragging = true; touched = true;
      stage.setPointerCapture && stage.setPointerCapture(e.pointerId);
      setP(fromEvent(e));
      e.preventDefault();
    });
    stage.addEventListener('pointermove', function (e) { if (dragging) setP(fromEvent(e)); });
    ['pointerup', 'pointercancel'].forEach(function (ev) {
      stage.addEventListener(ev, function () { dragging = false; });
    });
    stage.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { touched = true; setP(p + 0.05); e.preventDefault(); }
      if (e.key === 'ArrowRight') { touched = true; setP(p - 0.05); e.preventDefault(); }
    });

    if ('IntersectionObserver' in window && !reduce) {
      var bio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting || demoDone || touched) return;
          demoDone = true;
          var t0 = performance.now(), dur = 2400;
          (function step(now) {
            if (touched) return;
            var k = Math.min(1, (now - t0) / dur);
            var eased = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
            setP(0.5 + 0.34 * Math.sin(eased * Math.PI));
            if (k < 1) requestAnimationFrame(step);
          })(t0);
          bio.disconnect();
        });
      }, { threshold: 0.45 });
      bio.observe(stage);
    }
  }

  /* ---------- gallery filters ---------- */
  var chips = document.querySelectorAll('.chip');
  var cards = Array.prototype.slice.call(document.querySelectorAll('.card'));
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      chips.forEach(function (c) { c.classList.remove('is-active'); c.setAttribute('aria-selected', 'false'); });
      chip.classList.add('is-active');
      chip.setAttribute('aria-selected', 'true');
      var f = chip.dataset.filter;
      cards.forEach(function (card) {
        var show = f === 'all' || card.dataset.cat === f;
        card.classList.toggle('is-hidden', !show);
        if (!show) { var cv = card.querySelector('video'); if (cv) cv.pause(); }
        if (show) { card.classList.remove('is-in'); void card.offsetWidth; card.classList.add('is-in'); }
      });
    });
  });

  /* ---------- hover / inview video playback ---------- */
  var vids = document.querySelectorAll('[data-inview-video]');
  vids.forEach(function (v) {
    v.addEventListener('playing', function () { v.classList.add('is-playing'); });
    v.addEventListener('pause', function () { v.classList.remove('is-playing'); });
    v.addEventListener('ended', function () { v.classList.remove('is-playing'); });
  });
  if ('IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting) {
          if (v.preload === 'none') v.preload = 'metadata';
          var pr = v.play();
          if (pr && pr.catch) pr.catch(function () {});
        } else { v.pause(); }
      });
    }, { threshold: 0.35 });
    vids.forEach(function (v) { vio.observe(v); });
  }

  /* ---------- hover playback (fine pointers only) ---------- */
  if (window.matchMedia('(hover:hover) and (pointer:fine)').matches) {
    cards.forEach(function (card) {
      var v = card.querySelector('video');
      if (!v) return;
      card.addEventListener('mouseenter', function () {
        if (v.preload === 'none') v.preload = 'metadata';
        var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
      });
      card.addEventListener('mouseleave', function () { v.pause(); });
    });
  }

  /* ---------- lightbox ---------- */
  var lb = document.getElementById('lightbox');
  var lbStage = document.getElementById('lbStage');
  var visible = cards.slice();
  var current = -1;

  function openLb(card) {
    visible = cards.filter(function (c) { return !c.classList.contains('is-hidden'); });
    current = visible.indexOf(card);
    render();
    lb.classList.add('is-open');
    lb.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
  }
  function render() {
    var card = visible[current];
    if (!card) return;
    lbStage.innerHTML = '';
    var src = card.dataset.src;
    var el;
    if (card.dataset.type === 'video') {
      el = document.createElement('video');
      el.src = src; el.controls = true; el.autoplay = true; el.loop = true; el.playsInline = true; el.muted = true;
    } else {
      el = document.createElement('img');
      el.src = src; el.alt = (card.querySelector('h3') || {}).textContent || '';
    }
    lbStage.appendChild(el);
  }
  function closeLb() {
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-locked');
    lbStage.innerHTML = '';
  }
  cards.forEach(function (card) { card.addEventListener('click', function () { openLb(card); }); });
  document.getElementById('lbClose').addEventListener('click', closeLb);
  document.getElementById('lbPrev').addEventListener('click', function () { current = (current - 1 + visible.length) % visible.length; render(); });
  document.getElementById('lbNext').addEventListener('click', function () { current = (current + 1) % visible.length; render(); });
  lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
  document.addEventListener('keydown', function (e) {
    if (!lb.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeLb();
    if (e.key === 'ArrowLeft') { current = (current + 1) % visible.length; render(); }
    if (e.key === 'ArrowRight') { current = (current - 1 + visible.length) % visible.length; render(); }
  });

  /* ---------- year ---------- */
  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();
