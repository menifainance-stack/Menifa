/* זהב ביום: silk, coins, belts and entrances. Loads after site.js. Everything on the page works without it. */
(function () {
  'use strict';
  var R = document.documentElement;
  if (!R.classList.contains('gd')) return;
  var $ = function (q, r) { return (r || document).querySelector(q); };
  var $$ = function (q, r) { return Array.prototype.slice.call((r || document).querySelectorAll(q)); };
  var KEY = 'menifa-motion', paused = false, jobs = [];
  try { paused = localStorage.getItem(KEY) === 'off'; } catch (e) {}
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var still = function () { return paused || reduce.matches || R.classList.contains('a11y-nomotion'); };
  var wake = function () { if (!still()) jobs.forEach(function (f) { f(); }); };
  if ('IntersectionObserver' in window && !still()) R.classList.add('gd-js');

  /* pause button: on the rates strip, or in the header where there is no strip */
  var host = $('.ticker');
  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'gd-pause';
  var setPaused = function (v) {
    paused = v; R.classList.toggle('gd-still', v);
    btn.textContent = v ? '▶' : '❚❚';
    btn.setAttribute('aria-label', v ? 'הפעלת התנועה באתר' : 'עצירת התנועה באתר');
    wake();
  };
  if (host) {
    host.appendChild(btn);
    btn.addEventListener('click', function () { setPaused(!paused); try { localStorage.setItem(KEY, paused ? 'off' : 'on'); } catch (e) {} });
  }
  setPaused(paused);
  new MutationObserver(wake).observe(R, { attributes: true, attributeFilter: ['class'] });

  /* flowing silk, drawn by the graphics card. Without WebGL the CSS gradient under it stays. */
  var FS = 'precision highp float;uniform vec2 r;uniform float t;uniform vec2 m;' +
    'float f(vec2 p){float a=t*.12;p.x*=.75;p+=m*.12;for(float i=1.;i<5.;i++){p.x+=.55/i*sin(i*1.35*p.y+a*1.3+i*1.7);p.y+=.5/i*cos(i*1.2*p.x+a+i*2.1);}return .5+.5*sin(p.x*1.6+p.y*2.3);}' +
    'void main(){vec2 p=(gl_FragCoord.xy*2.-r)/min(r.x,r.y)*.8;float e=.012,h=f(p);vec2 d=vec2(f(p+vec2(e,0.))-h,f(p+vec2(0.,e))-h)/e;vec3 n=normalize(vec3(-d*.55,1.));' +
    'vec3 l=normalize(vec3(-.45,.65,.75));float df=max(dot(n,l),0.),sp=pow(max(dot(reflect(-l,n),vec3(0.,0.,1.)),0.),16.);' +
    'vec3 c=mix(vec3(.80,.50,.03),vec3(1.,.77,.16),smoothstep(.25,.95,df));c=mix(c,vec3(1.,.87,.45),h*.35);c=mix(c,vec3(1.,.95,.76),sp*.6);gl_FragColor=vec4(c,1.);}';
  var silk = function (sec) {
    var c = document.createElement('canvas'); c.className = 'gd-canvas'; c.setAttribute('aria-hidden', 'true');
    var g = c.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!g) return;
    var sh = function (t, s) { var o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); return o; };
    var p = g.createProgram();
    g.attachShader(p, sh(g.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    g.attachShader(p, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS)) return;
    g.useProgram(p); sec.insertBefore(c, sec.firstChild);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    var a = g.getAttribLocation(p, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
    var ur = g.getUniformLocation(p, 'r'), ut = g.getUniformLocation(p, 't'), um = g.getUniformLocation(p, 'm');
    var on = false, run = false, T = 20, last = 0, mx = 0, my = 0, tx = 0, ty = 0;
    var draw = function () { g.uniform2f(ur, c.width, c.height); g.uniform1f(ut, T); g.uniform2f(um, mx, my); g.drawArrays(g.TRIANGLES, 0, 3); };
    var size = function () {
      var w = c.clientWidth, h = c.clientHeight, k = Math.min(.5, 900 / Math.max(w, h, 1));
      c.width = Math.max(2, w * k); c.height = Math.max(2, h * k); g.viewport(0, 0, c.width, c.height); draw();
    };
    var step = function (n) {
      if (still() || !on || document.hidden) { run = false; return; }
      if (n - last > 30) { T += Math.min(.1, (n - last) / 1000); last = n; mx += (tx - mx) * .04; my += (ty - my) * .04; draw(); }
      requestAnimationFrame(step);
    };
    var go = function () { if (!run && on && !still() && !document.hidden) { run = true; last = performance.now(); requestAnimationFrame(step); } };
    jobs.push(go);
    c.addEventListener('webglcontextlost', function () { on = false; c.remove(); });
    if ('ResizeObserver' in window) new ResizeObserver(size).observe(c); else { size(); addEventListener('resize', size); }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { on = e[0].isIntersecting; go(); }).observe(c); else { on = true; go(); }
    document.addEventListener('visibilitychange', go);
    addEventListener('pointermove', function (e) { tx = e.clientX / innerWidth * 2 - 1; ty = 1 - e.clientY / innerHeight * 2; }, { passive: true });
  };
  $$('.bg-hero,.bg-cta,.gd-silk').filter(function (s) { return !(s.previousElementSibling && s.previousElementSibling.id === 'contact-home'); }).forEach(silk);

  /* header turns white after the first scroll; the process line fills */
  var head = $('.site-head'), steps = $('.gd-steps'), tick = 0;
  var onScroll = function () {
    tick = 0;
    if (head) head.classList.toggle('gd-on', scrollY > 40);
    if (steps) {
      var b = steps.getBoundingClientRect(), p = still() ? 1 : Math.max(0, Math.min(1, (innerHeight * .72 - b.top) / b.height));
      steps.style.setProperty('--p', p);
      $$('li', steps).forEach(function (s, i, a) { s.classList.toggle('lit', p >= (i + .15) / a.length); });
    }
  };
  addEventListener('scroll', function () { if (!tick) tick = requestAnimationFrame(onScroll); }, { passive: true });
  addEventListener('resize', onScroll); jobs.push(onScroll); onScroll();

  /* filled part of every slider */
  var fill = function (r) { r.style.setProperty('--f', ((r.value - r.min) / ((r.max - r.min) || 1) * 100) + '%'); };
  var fills = function () { $$('.rng').forEach(fill); };
  addEventListener('input', function () { requestAnimationFrame(fills); }, true);
  addEventListener('change', function () { requestAnimationFrame(fills); }, true); fills();
  /* interest share under the big number on the home page */
  var box = $('#calc [data-calc="mortgage"]'), share = $('.gd-share');
  if (box && share) {
    var num = function (k) { return +$('[data-out=' + k + ']', box).textContent.replace(/[^\d.]/g, '') || 0; };
    var upd = function () { var t = num('total'), v = t ? Math.round(num('interest') / t * 100) : 0; share.style.setProperty('--s', v + '%'); $('b', share).textContent = v + '%'; };
    new MutationObserver(upd).observe($('[data-out=total]', box), { childList: true, characterData: true, subtree: true }); upd();
  }

  /* bank logos: each list becomes an endless belt */
  $$('.wheel').forEach(function (w) {
    var rings = $$('.wheel-ring', w); if (!rings.length || still()) return;
    var belts = document.createElement('div'); belts.className = 'gd-belts';
    var inner = document.createElement('div'); inner.className = 'wheel'; belts.appendChild(inner);
    rings.forEach(function (ul) {
      $$('img', ul).forEach(function (i) { i.loading = 'eager'; });
      var belt = document.createElement('div'); belt.className = 'gd-belt'; belt.appendChild(ul);
      var one = ul.children.length * 140, n = Math.max(1, Math.ceil(Math.max(innerWidth, 1600) / one));
      for (var i = 0; i < n * 2 - 1; i++) { var d = ul.cloneNode(true); d.classList.add('gd-dup'); d.setAttribute('aria-hidden', 'true'); $$('img', d).forEach(function (m) { m.alt = ''; }); belt.appendChild(d); }
      inner.appendChild(belt);
    });
    w.parentElement.replaceWith(belts);
  });

  /* service coins on the home page: site.js owns the selection, this mirrors it beside the headline */
  var fan = $('#fan.coins'), plate = $('.gd-plate'), panel = $('#fan-panel'), P = window.MENIFA_PRODUCTS || [];
  if (fan && plate && P.length) {
    var coins = $$('.coin', fan), next = panel && $('[data-f=next]', panel), auto = true;
    var show = function () {
      var i = coins.findIndex(function (c) { return c.getAttribute('aria-pressed') === 'true'; }), s = P[i]; if (!s) return;
      $('b', plate).textContent = s.title; $('p', plate).textContent = s.lead; $('a', plate).href = s.href;
      plate.classList.remove('sw'); void plate.offsetWidth; plate.classList.add('sw');
    };
    var mo = new MutationObserver(show); coins.forEach(function (c) { mo.observe(c, { attributes: true, attributeFilter: ['aria-pressed'] }); });
    show();
    if (panel) panel.setAttribute('aria-live', 'off');
    var user = function (e) { if (e.isTrusted) { auto = false; if (panel) panel.setAttribute('aria-live', 'polite'); } };
    coins.forEach(function (c) {
      c.addEventListener('click', user); c.addEventListener('focus', function () { auto = false; });
      c.addEventListener('pointermove', function (e) { if (still()) return; var b = c.getBoundingClientRect(); c.style.setProperty('--rx', ((.5 - (e.clientY - b.top) / b.height) * 26) + 'deg'); c.style.setProperty('--ry', (((e.clientX - b.left) / b.width - .5) * 26) + 'deg'); });
      c.addEventListener('pointerleave', function () { c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); });
    });
    if (panel) panel.addEventListener('click', user);
    setInterval(function () { if (auto && next && !still() && scrollY < 400 && !document.hidden) next.click(); }, 4200);
  }
})();
