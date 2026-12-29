/* The video is a plain link until it is pressed. Nothing loads from YouTube before that. */
(function () {
  var start = document.getElementById('video-start');
  if (!start) return;
  start.addEventListener('click', function (e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/ITYyuj_2JVQ?autoplay=1&rel=0';
    f.title = 'Video: the AI intake agent, full flow';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.allowFullscreen = true;
    document.getElementById('video').replaceChildren(f);
    f.focus();
  });
})();
