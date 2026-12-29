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
  var nav = $('nav'), corner = $('corner'), clock = $('clock'), dial = $('dial'), sun = $('sun'), dawn = $('dawn');
  var marks = all('[data-clock]'), cards = all('.card'), links = all('.nav nav a');
  var lastY = scrollY, queued = false;
  function timeText(min) {
    var h = Math.floor(min / 60), m = Math.floor(min % 60);
    return h + ':' + (m < 10 ? '0' : '') + m + ' AM';
  }
  function onFrame() {
    queued = false;
    var y = scrollY, vh = innerHeight, middle = vh * .5;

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

    // text colour of the fixed parts
    var toneAt = function (line) {
      var t = 'night';
      all('main [data-tone]').forEach(function (el) { var r = el.getBoundingClientRect(); if (r.top <= line && r.bottom > line) t = el.dataset.tone; });
      return t;
    };
    var dawnBox = dawn.getBoundingClientRect();
    nav.dataset.tone = dawnBox.top < -dawnBox.height * .3 ? 'day' : toneAt(32);

    if (Math.abs(y - lastY) > 6) { nav.classList.toggle('away', y > lastY && y > vh * .5); lastY = y; }
    var menu = document.querySelector('.nav-menu'); if (menu.open && nav.classList.contains('away')) menu.open = false;

    var here = '';
    ['projects', 'services', 'experience', 'contact'].forEach(function (id) { if ($(id).getBoundingClientRect().top <= middle) here = id; });
    links.forEach(function (a) { if (a.hash === '#' + here) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });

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
  all('.nav-menu a').forEach(function (a) { a.addEventListener('click', function () { document.querySelector('.nav-menu').open = false; }); });

  /* ---------- India time, live ---------- */
  function fmt(date, zone, o) { return new Intl.DateTimeFormat('en-US', Object.assign({ timeZone: zone }, o)).format(date).replace(/[\u202f\u00a0]/g, ' '); }
  function tick() { $('india-time').textContent = ', ' + fmt(new Date(), 'Asia/Kolkata', { hour: 'numeric', minute: '2-digit' }); }
  try { tick(); setInterval(tick, 15000); } catch (e) {}

  /* ---------- When I'm online: weekdays, 10 PM to 1 AM in India ---------- */
  (function () {
    var week = $('free-week'), zonesEl = $('free-zones'), now = $('free-now');
    var mine;
    try { mine = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { return; }
    // next Monday, 10 PM India time (16:30 UTC)
    var mon = new Date(); mon.setUTCHours(16, 30, 0, 0);
    mon.setUTCDate(mon.getUTCDate() + ((8 - mon.getUTCDay()) % 7 || 7));
    var DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    var short = function (d, z) { return fmt(d, z, { hour: 'numeric', minute: '2-digit' }).replace(':00', ''); };
    var range = function (z) {
      var a = short(mon, z), b = short(new Date(+mon + 108e5), z);
      return (a.slice(-2) === b.slice(-2) ? a.slice(0, -3) : a) + ' to ' + b;
    };
    $('us-hours').textContent = range('America/New_York');
    $('uk-hours').textContent = range('Europe/London');

    var zones = [['US Eastern', 'America/New_York'], ['UK', 'Europe/London'], ['India', 'Asia/Kolkata']];
    if (mine === 'Asia/Calcutta') mine = 'Asia/Kolkata';
    var home = zones.filter(function (z) { return z[1] === mine; })[0];
    if (!home) { home = ['Your time', mine]; zones.unshift(home); }

    var html = '<span></span>' + DAYS.map(function (d) { return '<span class="dn">' + d + '</span>'; }).join('') +
      '<div class="axis"><span style="top:25%">6 AM</span><span style="top:50%">Noon</span><span style="top:75%">6 PM</span></div>' +
      DAYS.map(function () { return '<div class="dc"></div>'; }).join('');
    week.innerHTML = html;
    var cols = all('.dc', week), slots = [];
    for (var i = 0; i < 10; i++) { var s = document.createElement('div'); s.className = 'slot'; s.style.setProperty('--i', i % 5); slots.push(s); }

    function show(zone, label) {
      var first = 0;
      for (var d = 0; d < 5; d++) {
        var start = new Date(+mon + d * 864e5);
        var p = {}; new Intl.DateTimeFormat('en-US', { timeZone: zone, weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(start).forEach(function (x) { p[x.type] = x.value; });
        var col = DAYS.indexOf(p.weekday), from = +p.hour + p.minute / 60, over = Math.max(0, from + 3 - 24);
        if (!d) first = col;
        place(slots[d], col, from, 3 - over); place(slots[d + 5], (col + 1) % 7, 0, over);
      }
      now.textContent = (first ? 'Tuesday to Saturday, ' : 'Weekdays, ') + range(zone) + (label === 'Your time' ? ' your time' : label === 'India' ? ' India time' : label === 'UK' ? ' UK time' : ' US Eastern');
      all('button', zonesEl).forEach(function (b) { b.setAttribute('aria-pressed', String(b.textContent === label)); });
    }
    function place(el, col, from, len) {
      if (!len) { el.remove(); return; }
      if (el.parentElement !== cols[col]) cols[col].appendChild(el);
      el.style.top = from / 24 * 100 + '%'; el.style.height = len / 24 * 100 + '%';
    }
    zones.forEach(function (z) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = z[0];
      b.addEventListener('click', function () { show(z[1], z[0]); }); zonesEl.appendChild(b);
    });
    now.setAttribute('aria-live', 'polite');
    show(home[1], home[0]);
    week.hidden = false; zonesEl.hidden = false;
    if (calm) week.classList.add('on');
    else new IntersectionObserver(function (e, o) { if (e[0].isIntersecting) { week.classList.add('on'); o.disconnect(); } }, { threshold: .5 }).observe(week);
  })();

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
