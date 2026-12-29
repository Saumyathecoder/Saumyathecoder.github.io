(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (id) { return document.getElementById(id); };
  var all = function (sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ---------- Intro ---------- */
  var intro = $('intro'), main = $('main');
  if (root.classList.contains('ringing')) {
    intro.hidden = false;
    var behind = all('body > header, body > main, body > footer, body > .skip-link');
    behind.forEach(function (el) { el.inert = true; });
    intro.focus({ preventScroll: true });
    var timers = [], done = false;
    var close = function () {
      if (done) return; done = true;
      timers.forEach(clearTimeout);
      try { localStorage.setItem('answered', '1'); } catch (e) {}
      behind.forEach(function (el) { el.inert = false; });
      root.classList.remove('ringing');
      intro.hidden = true;
      main.focus({ preventScroll: true });
      off();
    };
    var answered = false;
    var answer = function () {
      if (answered) return; answered = true;
      document.dispatchEvent(new Event('answered'));
      intro.classList.add('connected');
      $('phone-name').textContent = 'You picked up.';
      $('phone-place').textContent = '00:01';
      $('intro-title').textContent = 'That’s the whole job.';
      timers.push(setTimeout(function () { intro.classList.add('opening'); }, 1300));
      timers.push(setTimeout(close, 2150));
    };
    var onKey = function (e) { if (e.key === 'Escape') close(); };
    var onScroll = function () { answer(); };
    var off = function () { removeEventListener('keydown', onKey); removeEventListener('wheel', onScroll); removeEventListener('touchmove', onScroll); };
    $('intro-answer').addEventListener('click', answer);
    $('intro-skip').addEventListener('click', close);
    addEventListener('keydown', onKey);
    addEventListener('wheel', onScroll, { passive: true });
    addEventListener('touchmove', onScroll, { passive: true });
  }

  /* ---------- Sound waves drawn as bars ---------- */
  function bars(el, n) {
    var html = '';
    for (var i = 0; i < n; i++) {
      var mid = 1 - Math.abs(i / (n - 1) - .5) * 1.3;
      var h = Math.round((18 + 82 * Math.abs(Math.sin(i * 1.9) * Math.cos(i * .7 + 1))) * clamp(mid, .25, 1));
      html += '<i style="--h:' + h + '%;--d:' + (.45 + (i * 37 % 50) / 100) + 's;animation-delay:-' + (i * 53 % 90) / 100 + 's"></i>';
    }
    el.innerHTML = html;
  }
  var wave = $('wave');
  if (wave) bars(wave, 64);
  all('.art-bars').forEach(function (el) { bars(el, 21); });

  /* ---------- Run looping art only while it can be seen ---------- */
  var live = new IntersectionObserver(function (es) {
    es.forEach(function (e) { e.target.classList.toggle('live', e.isIntersecting && !calm); });
  }, { threshold: .25 });
  all('.card').forEach(function (el) { live.observe(el); });

  /* ---------- The call ---------- */
  var call = $('call'), steps = all('[data-step]', call), says = all('.say', call), LAST = 8;
  var wide = matchMedia('(min-width: 900px) and (min-height: 620px)');
  var pinned = false, shown = -1;
  function showStep(n) {
    if (n === shown) return; shown = n;
    steps.forEach(function (el) { el.classList.toggle('on', +el.dataset.step <= n); });
    var current = says[Math.min(n, says.length) - 1];
    wave.classList.toggle('live', !!current && n < LAST && !calm);
    wave.classList.toggle('riley', !!current && current.classList.contains('riley'));
    if (pinned && current) {
      var roll = Math.min(0, $('talk').clientHeight - (current.offsetTop + current.offsetHeight + 12));
      $('talk-list').style.setProperty('--roll', roll + 'px'); $('talk').classList.toggle('rolled', roll < 0);
    }
  }
  var reveal = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting || pinned) return;
      e.target.classList.add('on');
      if (e.target.classList.contains('say')) { wave.classList.add('live'); wave.classList.toggle('riley', e.target.classList.contains('riley')); }
    });
  }, { rootMargin: '0px 0px -14% 0px' });
  function setPin() {
    pinned = wide.matches && !calm;
    root.classList.toggle('pin', pinned);
    shown = -1;
    if (calm) steps.forEach(function (el) { el.classList.add('on'); });
    else if (!pinned) steps.forEach(function (el) { reveal.observe(el); });
  }
  if (call) { setPin(); wide.addEventListener('change', function () { setPin(); onFrame(); }); }

  /* ---------- Everything tied to scroll position ---------- */
  var clock = $('clock'), dial = $('dial'), sun = $('sun'), dawn = $('dawn');
  var marks = all('[data-clock]'), cards = all('.card');
  var queued = false;
  function timeText(min) {
    var h = Math.floor(min / 60), m = Math.floor(min % 60);
    return h + ':' + (m < 10 ? '0' : '') + m + ' AM';
  }
  function onFrame() {
    queued = false;
    var y = scrollY, vh = innerHeight;

    // the clock runs from 2:07 AM at the top to 8 AM at the end
    var pts = [];
    marks.forEach(function (el) {
      var r = el.getBoundingClientRect();
      pts.push([r.top, +el.dataset.clock]);
      if (el.dataset.clockEnd) pts.push([r.bottom - vh, +el.dataset.clockEnd]);
    });
    pts[0][0] = -y;
    var maxY = root.scrollHeight - vh, mins = pts[0][1];
    for (var i = 0; i < pts.length; i++) {
      var next = pts[i + 1] || [pts[i][0] + Math.max(1, maxY - (y + pts[i][0])), 480];
      if (pts[i][0] <= 0) mins = pts[i][1] + (next[1] - pts[i][1]) * clamp(-pts[i][0] / Math.max(1, next[0] - pts[i][0]), 0, 1);
    }
    if (y >= maxY - 2) mins = 480;
    clock.textContent = timeText(mins);
    var light = clamp((mins - 131) / (400 - 131), 0, 1);
    dial.style.setProperty('--sunrise', light); dial.classList.toggle('sun-up', mins >= 400);
    root.dispatchEvent(new CustomEvent('daylight', { detail: light }));

    var dawnBox = dawn.getBoundingClientRect();

    if (calm) return;
    if (pinned) {
      var r = call.getBoundingClientRect(), span = r.height - vh;
      var prog = -r.top / span;
      showStep(r.top > vh * .35 ? 0 : clamp(1 + Math.floor(prog * 8.6), 1, LAST));
    }
    // project cards fly in and settle
    var small = innerWidth < 760;
    cards.forEach(function (c) {
      var top = c.parentElement.getBoundingClientRect().top + (small ? c.offsetTop : 0);
      var k = clamp((vh * 1.02 - top) / (vh * .62), 0, 1), e = Math.pow(1 - k, 2.2), s = c.dataset.from === 'left' ? -1 : 1;
      c.style.transform = e < .001 ? '' : small
        ? 'translate3d(' + s * 26 * e + 'px,' + 70 * e + 'px,0) rotate(' + s * 5 * e + 'deg)'
        : 'translate3d(' + s * 24 * e + 'vw,' + 190 * e + 'px,0) rotateY(' + -s * 38 * e + 'deg) rotateZ(' + s * 13 * e + 'deg)';
    });
    var d = clamp((vh - dawnBox.top) / (dawnBox.height + vh * .5), 0, 1);
    sun.style.transform = 'translateY(' + (96 - 118 * d) + '%)';
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(onFrame); } }
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  onFrame();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { shown = -1; onFrame(); });

  /* ---------- After you email me: the steps fill in one by one ---------- */
  var next = $('next');
  if (calm) next.classList.add('on');
  else new IntersectionObserver(function (e, o) { if (e[0].isIntersecting) { next.classList.add('on'); o.disconnect(); } }, { threshold: .45 }).observe(next);

  /* ---------- Sound: off until asked for ---------- */
  var sound = $('sound');
  if (window.AudioContext || window.webkitAudioContext) {
    sound.hidden = false;
    var kit = null;
    sound.addEventListener('click', function () {
      var on = sound.getAttribute('aria-pressed') !== 'true';
      sound.setAttribute('aria-pressed', String(on));
      sound.querySelector('.sound-label').textContent = on ? 'Sound on' : 'Sound off';
      if (kit) { kit.set(on); return; }
      var s = document.createElement('script'); s.src = '/js/sound.js';
      s.onload = function () { kit = window.nightSound(); kit.set(sound.getAttribute('aria-pressed') === 'true'); onFrame(); };
      document.head.appendChild(s);
    });
  }
})();
