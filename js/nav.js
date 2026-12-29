/* The menu bar on every page. It is always there, and it has no background of its own:
   the page's sky shows through, and text dissolves just before it would run under the menu. */
(function () {
  var nav = document.getElementById('nav');
  if (!nav) return;
  document.documentElement.classList.add('nav-live');
  var all = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var blocks = all('.hero-text > *, .call-head, .call-main, .call-side, main .wrap > :not(.cards):not(.contact-grid), .card, .contact-grid > *');
  var skies = all('main [data-tone]'), links = all('nav a', nav), menu = nav.querySelector('.nav-menu');
  var targets = links.map(function (a) { return a.pathname === location.pathname ? document.getElementById(a.hash.slice(1)) : null; });
  var CLEAR = 54, SOFT = 26, queued = false;

  function mask(el, v) { if (el._m === v) return; el._m = v; el.style.webkitMaskImage = v; el.style.maskImage = v; }
  function frame() {
    queued = false;
    blocks.map(function (el) { return [el, el.getBoundingClientRect()]; }).forEach(function (x) {
      var top = x[1].top;
      if (top >= CLEAR + SOFT || x[1].bottom < -200) { mask(x[0], ''); return; }
      var from = Math.round(CLEAR - top);
      mask(x[0], 'linear-gradient(transparent ' + from + 'px, #000 ' + (from + SOFT) + 'px)');
    });

    // white text at night, dark text once the sky behind the menu is light
    var tone = 'night';
    skies.forEach(function (el) {
      var r = el.getBoundingClientRect(), line = 32 - r.top;
      if (line < 0 || r.bottom <= 32) return;
      var at = +el.dataset.switch || 0;
      tone = at && line < (at < 1 ? at * r.height : at) ? 'night' : el.dataset.tone;
    });
    nav.dataset.tone = tone;

    var here = null;
    targets.forEach(function (t) { if (t && t.getBoundingClientRect().top <= innerHeight * .5) here = t; });
    links.forEach(function (a, i) { if (here && targets[i] === here) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  // once per frame while scrolling, and once more after it stops, when the cards have settled
  var settle;
  function queue() {
    if (!queued) { queued = true; requestAnimationFrame(frame); }
    clearTimeout(settle); settle = setTimeout(frame, 120);
  }
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  addEventListener('load', queue);
  frame();

  document.addEventListener('click', function (e) { if (menu.open && (!menu.contains(e.target) || e.target.closest('a'))) menu.open = false; });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });
})();
