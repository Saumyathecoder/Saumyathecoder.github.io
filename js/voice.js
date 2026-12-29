/* The hero background: soft columns of light that rise and fall like someone talking.
   Plain WebGL, drawn at low resolution, and only while the hero is on screen. */
(function () {
  var canvas = document.getElementById('voice');
  if (!canvas) return;
  var gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) { canvas.remove(); return; } // the CSS gradient behind it stays

  var frag = [
    'precision mediump float;',
    'uniform vec2 r; uniform float t; uniform vec2 m;',
    'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
    // syllables inside words, with pauses between sentences
    'float say(float k){float s=.5+.5*sin(t*2.6+k*1.7)*sin(t*1.13+k*.9);float w=smoothstep(.12,.75,.5+.5*sin(t*.42+k*.16));return s*(.35+.65*w);}',
    'void main(){',
    ' vec2 u=gl_FragCoord.xy/r; float a=r.x/r.y;',
    ' vec2 q=vec2(u.x*a,u.y);',
    ' q.x+=.10*(n(q*2.2+vec2(0.,t*.16))-.5); q.y+=.07*(n(q*1.8+vec2(t*.13,4.))-.5);',
    ' float count=a>1.?11.:5.; float v=0.;',
    ' for(int i=0;i<11;i++){ float k=float(i); if(k>=count) break;',
    '  float cx=(k+.5)/count*a; float edge=1.-abs((k+.5)/count-.5)*1.25;',
    '  float near=exp(-pow((cx-m.x*a)/.22,2.))*m.y;',
    '  float amp=(.13+.47*say(k*1.31))*edge+.10*near;',
    '  float wx=.055*a/ (a>1.?1.75:.9)+.018; float dx=(q.x-cx)/wx; float dy=(q.y-.55)/(amp+.05);',
    '  v+=exp(-dx*dx*.75-dy*dy*1.35)*(.5+.6*amp);',
    ' }',
    ' float haze=n(q*1.3+vec2(t*.05,-t*.04));',
    ' vec3 c=mix(vec3(.018,.035,.115),vec3(.035,.075,.30),smoothstep(0.,.9,haze+.25*(1.-abs(u.y-.55)*2.)));',
    ' c=mix(c,vec3(.10,.23,.86),clamp(v*1.45,0.,1.));',
    ' // hold the light back behind the words, so they stay easy to read',
    ' float words=smoothstep(.36,.20,abs(u.x-.5)*(a>1.?1.:.75))*smoothstep(.30,.14,abs(u.y-.57));',
    ' c=mix(c,vec3(.36,.55,1.),smoothstep(.42,1.05,v)*.75*(1.-.75*words));',
    ' c+=(h(gl_FragCoord.xy+t)-.5)/110.;',
    ' gl_FragColor=vec4(c,1.);',
    '}'].join('\n');

  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  var p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, frag));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { canvas.remove(); return; }
  gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(p, 'a');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var ur = gl.getUniformLocation(p, 'r'), ut = gl.getUniformLocation(p, 't'), um = gl.getUniformLocation(p, 'm');

  function size() {
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * .5));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * .5));
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  var mx = .5, tx = .5, my = 0, ty = 0, clock = 7, last = 0, raf = 0, visible = true;
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  function draw(now) {
    raf = 0;
    if (now - last >= 30) { // about 30 frames a second is plenty for something this soft
      clock += Math.min(.1, (now - last) / 1000); last = now;
      mx += (tx - mx) * .08; my += (ty - my) * .06;
      gl.uniform2f(ur, canvas.width, canvas.height); gl.uniform1f(ut, clock); gl.uniform2f(um, mx, my);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (!calm.matches) next();
  }
  function next() { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(draw); }

  size(); next();
  addEventListener('resize', function () { size(); last = 0; next(); });
  document.addEventListener('visibilitychange', next);
  calm.addEventListener('change', next);
  new IntersectionObserver(function (e) { visible = e[0].isIntersecting; next(); }).observe(canvas);
  canvas.parentElement.addEventListener('pointermove', function (e) { tx = e.clientX / innerWidth; ty = 1; });
  canvas.parentElement.addEventListener('pointerleave', function () { ty = 0; });
})();
