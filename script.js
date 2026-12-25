/* Menu */
const menu = document.querySelector('.menu'), links = document.querySelector('.links');
const setMenu = open => { links.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); menu.textContent = open ? 'Close' : 'Menu'; };
menu.addEventListener('click', () => setMenu(!links.classList.contains('open')));
links.addEventListener('click', e => e.target.closest('a') && setMenu(false));
addEventListener('keydown', e => e.key === 'Escape' && setMenu(false));

/* Plain-language summary in several languages */
const say = document.querySelector('.say');
document.querySelectorAll('.langs button').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.langs button').forEach(x => x.setAttribute('aria-pressed', x === b));
  say.lang = b.lang; say.dir = b.lang === 'ar' ? 'rtl' : 'ltr'; say.textContent = b.dataset.say;
}));

/* Publication list */
const list = document.querySelector('#papers');
if (list) {
  const color = { ad: 'red', human: 'green', pharm: 'blue' };
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const [q, strand, role, sort] = ['q', 'strand', 'role', 'sort'].map(id => document.getElementById(id));
  const mine = a => /^Al-Amin/.test(a) ? 'first' : /Al-Amin MM?$/.test(a) ? 'senior' : 'co';
  const url = (id, title) => !id ? 'https://scholar.google.com/scholar?q=' + encodeURIComponent(title)
    : id.startsWith('PMC') ? 'https://pmc.ncbi.nlm.nih.gov/articles/' + id + '/' : 'https://doi.org/' + id;
  const draw = () => {
    const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    const shown = PUBLICATIONS.filter(p => (!strand.value || p[1] === strand.value) && (!role.value || mine(p[3]) === role.value)
      && words.every(w => p.join(' ').toLowerCase().includes(w)));
    if (sort.value === 'cited') shown.sort((a, b) => b[7] - a[7]);
    document.querySelector('.count').textContent = shown.length
      ? `Showing ${shown.length} of ${PUBLICATIONS.length} papers. Citation counts from Google Scholar, ${CITED_ON}.`
      : 'No papers match. Try a shorter search or choose "All research".';
    list.innerHTML = shown.map(([year, s, title, authors, journal, vol, id, cited]) => `<li class="paper ${color[s]}"><span>${year}</span><div>
      <h3><a href="${url(id, title)}">${esc(title)}</a></h3><p>${esc(authors).replace(/Al-Amin MM?/, '<b>$&</b>')}</p><p><i>${esc(journal)}</i>, ${vol}</p></div>
      <span class="cited">${cited ? 'Cited ' + cited + (cited > 1 ? ' times' : ' time') : ''}</span></li>`).join('');
  };
  [q, strand, role, sort].forEach(el => el.addEventListener('input', draw));
  const wanted = new URLSearchParams(location.search).get('strand');
  if (color[wanted]) strand.value = wanted;
  draw();
}

/* Opening illustration: brain fibers colored by direction, as in diffusion MRI.
   Each fiber is a curve between two points; red = left-right, green = front-back, blue = up-down. */
const canvas = document.querySelector('.brain canvas');
const gl = canvas && canvas.getContext('webgl', { alpha: false, antialias: true });
if (gl) {
  let seed = 7;
  const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };
  const side = () => rnd() < .5 ? -1 : 1;
  /* a point on the brain surface: y runs back to front, angle runs from the top down */
  const surface = (y, angle, k = 1) => { const r = Math.sqrt(Math.max(0, 1 - (y / .98) ** 2)) * k; return [.74 * r * Math.sin(angle), y, .7 * r * Math.cos(angle)]; };
  const verts = [];
  const fiber = (a, b, c, d) => {
    const n = 26, at = t => { const u = 1 - t; return a.map((_, i) => u*u*u*a[i] + 3*u*u*t*b[i] + 3*u*t*t*c[i] + t*t*t*d[i]); };
    let p = at(0);
    for (let i = 1; i <= n; i++) {
      const next = at(i / n), v = next.map((x, j) => Math.abs(x - p[j])), m = Math.hypot(...v) || 1, col = v.map(x => x / m);
      verts.push(...p, ...col, (i - 1) / n, ...next, ...col, i / n); p = next;
    }
  };
  for (let i = 0; i < 1000; i++) { /* corpus callosum */
    const y = rnd(-.55, .5), a = rnd(.12, 1.45), e = y * rnd(1.1, 1.65), k = rnd(.86, .99), z = .16 - y * y * .35;
    const l = surface(e, -a, k), r = surface(e + rnd(-.06, .06), a + rnd(-.1, .1), k);
    fiber(l, [-.2, y, z - .1], [.2, y, z - .1], r);
  }
  for (let i = 0; i < 700; i++) { /* corticospinal tract and corona radiata */
    const s = side(), y = rnd(-.6, .6), e = surface(y, s * rnd(.08, 1.05), rnd(.85, .99));
    fiber([s * rnd(.02, .09), rnd(-.2, -.1), -.86], [s * .1, -.1, -.4], [s * .26, y * .3, .02], e);
  }
  for (let i = 0; i < 900; i++) { /* long front-to-back tracts */
    const s = side(), h = rnd(), f = surface(rnd(.5, .88), s * rnd(.3, 1.75), .92), b = surface(rnd(-.9, -.45), s * rnd(.4, 1.8), .92);
    const x = s * (h < .3 ? .08 : rnd(.3, .56)), z = h < .3 ? .34 : rnd(-.3, .26);
    fiber(f, [x, .35, z], [x, -.35, z], b);
  }
  for (let i = 0; i < 1500; i++) { /* short links between neighboring folds */
    const y = rnd(-.88, .88), a = side() * rnd(.05, 1.95), w = rnd(-.22, .22), v = rnd(-.2, .2), t = Math.max(-.93, Math.min(.93, y + v));
    fiber(surface(y, a, .99), surface(y, a, .78), surface(t, a + w, .78), surface(t, a + w, .99));
  }
  for (let i = 0; i < 380; i++) { /* cerebellum */
    const y = rnd(-.72, -.36), z = rnd(-.74, -.5), w = Math.sqrt(Math.max(0, 1 - ((y + .54) / .2) ** 2)) * .42;
    fiber([-w, y + .06, z + .1], [-w * .8, y - .1, z - .06], [w * .8, y - .1, z - .06], [w, y + .06, z + .1]);
  }
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); };
  const prog = gl.createProgram();
  shader(gl.VERTEX_SHADER, `attribute vec3 p, c; attribute float t; uniform vec4 r; uniform vec2 s; varying vec4 v; varying float u;
    void main(){ vec3 q = vec3(p.x*r.x - p.y*r.y, p.x*r.y + p.y*r.x, p.z);
    vec3 w = vec3(q.x, q.z*r.z + q.y*r.w, q.y*r.z - q.z*r.w);
    gl_Position = vec4((w.xy + vec2(0., .06))*s, 0., 1.); v = vec4(c*c*.85 + c*.3 + .05, .13 + .2*smoothstep(.8, -.9, w.z)); u = t; }`);
  shader(gl.FRAGMENT_SHADER, `precision mediump float; varying vec4 v; varying float u; uniform float g, b;
    void main(){ if (abs(u - .5)*2. > g) discard; gl_FragColor = vec4(v.rgb*v.a*b, 1.); }`);
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  [['p', 3, 0], ['c', 3, 12], ['t', 1, 24]].forEach(([n, size, off]) => { const l = gl.getAttribLocation(prog, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 28, off); });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  const u = n => gl.getUniformLocation(prog, n), uR = u('r'), uS = u('s'), uG = u('g'), uB = u('b');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let turn = 2.2, tilt = .3, drag = null, visible = true, grown = still ? 1 : 0, last = 0, waiting = false;
  const render = now => {
    waiting = false;
    const dt = Math.min(50, now - last); last = now;
    const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    if (!still) { grown = Math.min(1, grown + dt / 2600); if (!drag) turn += dt * .00009; }
    const k = Math.min(w, h * 1.05) * .92;
    gl.uniform4f(uR, Math.cos(turn), Math.sin(turn), Math.cos(tilt), Math.sin(tilt));
    gl.uniform2f(uS, k / w, k / h); gl.uniform1f(uG, grown * 1.01);
    gl.uniform1f(uB, Math.min(1, .8 * k * d / 760));
    gl.drawArrays(gl.LINES, 0, verts.length / 7);
    if (!still && visible) ask();
  };
  const ask = () => { if (!waiting) { waiting = true; requestAnimationFrame(render); } };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) ask(); }).observe(canvas);
  addEventListener('resize', ask);
  canvas.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY, turn, tilt]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (!drag) return; turn = drag[2] + (e.clientX - drag[0]) * .008; tilt = Math.max(-.4, Math.min(1.5, drag[3] + (e.clientY - drag[1]) * .006)); ask(); });
  ['pointerup', 'pointercancel'].forEach(n => canvas.addEventListener(n, () => { drag = null; }));
  ask();
}
