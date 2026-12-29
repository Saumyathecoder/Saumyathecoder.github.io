/* Loaded only when a visitor turns sound on. Everything is generated here: no audio files.
   A ringing phone during the intro, crickets at night, birds in the morning. */
window.nightSound = function () {
  var ctx = new (window.AudioContext || window.webkitAudioContext)();
  return window.buildNight(ctx, document.documentElement);
};
window.buildNight = function (ctx, root) {
  var out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
  var night = ctx.createGain(), day = ctx.createGain(), phone = ctx.createGain();
  night.gain.value = 1; day.gain.value = 0; phone.gain.value = 1;
  [night, day, phone].forEach(function (g) { g.connect(out); });
  var on = false, light = 0, timer = 0;

  function tone(dest, freq, at, len, vol, to) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(freq, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + Math.min(.02, len / 3)); g.gain.linearRampToValueAtTime(0, at + len);
    o.connect(g); g.connect(dest); o.start(at); o.stop(at + len + .02);
  }
  function cricket(at) { var f = 4200 + Math.random() * 500, v = .035 + Math.random() * .03; for (var i = 0; i < 4; i++) tone(night, f, at + i * .055, .04, v); }
  function bird(at) { var f = 2300 + Math.random() * 1500, n = 2 + Math.floor(Math.random() * 4); for (var i = 0; i < n; i++) tone(day, f * (1 + Math.random() * .2), at + i * .13, .09, .08, f * (.75 + Math.random() * .7)); }
  function ring(at) { for (var i = 0; i < 2; i++) { tone(phone, 440, at + i * .5, .38, .07); tone(phone, 480, at + i * .5, .38, .07); } }

  function loop() {
    var t = ctx.currentTime + .05;
    if (light < .75) { cricket(t); if (Math.random() < .6) cricket(t + .35 + Math.random() * .3); }
    if (light > .5 && Math.random() < .55) bird(t + Math.random() * .4);
    timer = setTimeout(loop, 800);
  }
  var ringTimer = 0;
  function ringLoop() { if (root.classList.contains('ringing') && !document.querySelector('.intro.connected')) { ring(ctx.currentTime + .05); ringTimer = setTimeout(ringLoop, 2600); } }
  root.addEventListener('daylight', function (e) {
    light = e.detail;
    night.gain.setTargetAtTime(1 - Math.min(1, light * 1.3), ctx.currentTime, .4);
    day.gain.setTargetAtTime(Math.max(0, light * 2 - 1), ctx.currentTime, .4);
  });
  document.addEventListener('answered', function () { clearTimeout(ringTimer); phone.gain.setTargetAtTime(0, ctx.currentTime, .03); });
  document.addEventListener('visibilitychange', function () { if (on) { document.hidden ? ctx.suspend() : ctx.resume(); } });
  return {
    ring: ring, cricket: cricket, bird: bird,
    set: function (v) {
      on = v; clearTimeout(timer); clearTimeout(ringTimer);
      out.gain.setTargetAtTime(v ? 1 : 0, ctx.currentTime, .08);
      if (v) { ctx.resume(); loop(); ringLoop(); }
    }
  };
};
