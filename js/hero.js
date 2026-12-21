// Brings the opening photo to life: light runs down the strings, the mirror ball turns and throws its spots
// around the room, the clouds roll, the sparks fly, and gold dust drifts in front of it all.
// The plain <img> underneath stays visible if WebGL is missing or the visitor prefers less motion.
(() => {
  const hero = document.querySelector('.hero'), img = hero.querySelector('.hero-img'), cv = document.getElementById('hero-gl');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return;

  const FRAG = `
  precision highp float;
  uniform sampler2D T; uniform vec2 R,S,I,M,F,P; uniform float D,Y,X,Z,t,G;
  float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){return n(p)*.6+n(p*2.1+7.)*.28+n(p*4.3+3.)*.12;}
  void main(){
    vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/D; p.y+=Y; vec2 p0=p; p=F+(p-F)/Z+P;
    float s=max(S.x/I.x,S.y/I.y); vec2 d=I*s; vec2 uv=(p-vec2((S.x-d.x)*X,0.))/d;
    float c=smoothstep(.62,.76,uv.y)*smoothstep(.85,1.7,length((uv-vec2(.467,.61))/vec2(.1,.11)));
    if(c>0.){ vec2 q=uv*vec2(4.,6.);
      uv+=(vec2(fb(q+vec2(t*.24,0.)),fb(q+vec2(9.,-t*.17)))-.5)*c*vec2(.10,.06); }
    vec3 o=texture2D(T,uv).rgb; float L=dot(o,vec3(.3,.59,.11));
    float top=1.-smoothstep(.31,.40,uv.y); o=mix(o,L*vec3(1.30,1.02,.60),top*.42*smoothstep(.94,1.02,length((uv-vec2(.407,.2125))/vec2(.082,.0502)))); // warm the garlands towards gold
    vec2 e=vec2(7.,0.)/I; vec3 w=vec3(.3,.59,.11);
    float avg=(dot(texture2D(T,uv+e).rgb,w)+dot(texture2D(T,uv-e).rgb,w)+dot(texture2D(T,uv+e.yx*I.x/I.y).rgb,w)+dot(texture2D(T,uv-e.yx*I.x/I.y).rgb,w))*.25;
    float bulb=smoothstep(.04,.24,L-avg); // brighter than its surroundings: a bulb or a spark, not a wall
    float b=bulb*smoothstep(.40,.66,L)*top;
    float a=n(uv*I/13.), col=n(vec2(uv.x*I.x/16.,3.));
    float run=pow(.5+.5*sin(uv.y*24.-t*1.5+col*6.283),3.);
    float tw=.5+.5*sin(t*(1.2+2.*a)+a*24.);
    float lit=smoothstep(0.,.5,G*1.5-uv.y*2.6);
    o*=mix(1.,mix(.30,1.,lit),top);
    // Light falling down each string, brightest at its head
    float cr=h(vec2(floor(uv.x*I.x/11.),1.)), fall=pow(fract(uv.y*5.-t*(.24+.26*cr)+cr*9.),7.)*step(.3,cr);
    o*=1.+b*lit*(fall*3.2+run*.9+tw*.6-.35); o+=b*lit*fall*vec3(.55,.40,.12);
    // The mirror ball: turning facets, and the spots it throws around the room
    vec2 bp=uv-vec2(.407,.2125); float br=length(bp/vec2(.082,.0502));
    if(br<1.){ vec2 q=bp/vec2(.082,.0502); float z=sqrt(1.-br*br);
      vec2 cell=floor(vec2(atan(q.x,z)*12.+t*2.6,asin(q.y)*12.)); float k=h(cell+3.);
      float e1=smoothstep(1.,.93,br)*lit;
      o*=mix(1.,.72+.7*k,e1); o+=pow(.5+.5*sin(k*50.+t*2.2),14.)*vec3(1.,.90,.66)*.95*e1*(.35+.65*z); }
    else { vec2 v=bp*I/I.x; float rr=length(v);
      vec2 g=vec2((atan(v.y,v.x)/6.28319+.5)*24.+t*.85,log(rr+.03)*5.5); g.x+=floor(g.y)*.5;
      vec2 id=vec2(mod(floor(g.x),24.),floor(g.y)); float k=h(id+11.);
      vec2 j=fract(g)-.5-(vec2(h(id+2.),h(id+5.))-.5)*.4;
      float spot=smoothstep(.27,.10,length(j))*step(.42,k)*(.55+.45*sin(t*1.7+k*30.));
      spot*=smoothstep(1.02,1.35,br)*exp(-rr*1.3)*(1.-smoothstep(.40,.56,uv.y))*smoothstep(.5,1.,G);
      o+=spot*(o*1.7+vec3(.26,.19,.07)); }
    vec2 m=p0-M; o+=o*b*exp(-dot(m,m)/26000.)*1.6;
    float z=smoothstep(.34,.42,uv.y)*(1.-smoothstep(.60,.67,uv.y))*smoothstep(.5,.8,L)*bulb;
    o*=1.+z*(n(uv*I/9.+floor(t*14.)*17.)-.45)*2.2;
    // Fresh fog rolling over the floor, behind the couple
    float f=smoothstep(.60,.72,uv.y)*smoothstep(.95,1.7,length((uv-vec2(.467,.61))/vec2(.1,.11)));
    if(f>0.){ float m1=fb(vec2(uv.x*3.-t*.13,uv.y*5.+t*.05)),m2=fb(vec2(uv.x*6.+t*.19,uv.y*9.-t*.08)+3.);
      o=mix(o,vec3(.93,.90,.94)*(.72+.4*m2),smoothstep(.40,.70,m1*.62+m2*.45)*f*.55); }
    gl_FragColor=vec4(o,1.);
  }`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.bindAttribLocation(pr, 0, 'a');
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = {}; 'T R S I M F P D Y X Z t G'.split(' ').forEach(k => U[k] = gl.getUniformLocation(pr, k));

  const upload = el => {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]
      .forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, el);
    U.iw = el.naturalWidth; U.ih = el.naturalHeight; gl.uniform2f(U.I, U.iw, U.ih);
  };

  let dpr = 1, W = 0, H = 0, SH = 0, seen = true, start = 0, slow = 0, last = 0;
  const mouse = { x: -999, y: -999 }, lean = { x: 0, y: 0 };
  const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, rnd = (a, b) => a + Math.random() * (b - a);

  /* Gold dust in the air, and sparks from the fountains and the wheel in the photo (positions are fractions of the photo) */
  const dustCv = document.getElementById('hero-dust'), dx = dustCv.getContext('2d');
  const glow = (() => {
    const c = document.createElement('canvas'), g = c.getContext('2d'), f = g.createRadialGradient(32, 32, 0, 32, 32, 32); c.width = c.height = 64;
    f.addColorStop(0, 'rgba(255,246,214,1)'); f.addColorStop(.18, 'rgba(255,214,120,.85)'); f.addColorStop(.5, 'rgba(226,170,70,.22)'); f.addColorStop(1, 'rgba(226,170,70,0)');
    g.fillStyle = f; g.fillRect(0, 0, 64, 64); return c;
  })();
  let dust = [], sparks = [], owed = 0, wasY = 0;
  const scatter = () => dust = Array.from({ length: W < 700 ? 80 : 170 }, (_, i) => {
    const far = i % 9 === 0; // a few large, soft, out-of-focus lights among the glitter
    return { x: Math.random(), y: Math.random(), z: rnd(.3, 1), r: far ? rnd(16, 38) : rnd(2.2, 6.5), a: far ? rnd(.10, .22) : rnd(.45, 1), w: Math.random() * 6.28, s: rnd(.8, 2.6) };
  });
  const drawDust = (t, dt, y, cam) => {
    dx.setTransform(dpr, 0, 0, dpr, 0, 0); dx.clearRect(0, 0, W, H); dx.globalCompositeOperation = 'lighter';
    const s = y / Math.max(SH - H, 1), fade = Math.min(t / 1.5, 1) * (1 - smooth(.62, .9, s)), vel = y - wasY; wasY = y;
    if (fade > 0) for (const d of dust) {
      d.y += (d.z * 26 * dt - vel * d.z * .45) / H; d.x += Math.sin(t * .5 + d.w) * d.z * 12 * dt / W;
      d.y -= Math.floor(d.y); d.x -= Math.floor(d.x);
      const tw = .35 + .65 * Math.pow(.5 + .5 * Math.sin(t * d.s + d.w), 2), r = d.r * (.6 + d.z * .6);
      dx.globalAlpha = d.a * tw * fade;
      dx.drawImage(glow, d.x * W - r - lean.x * d.z * 3, d.y * (H + 60) - 30 - r - lean.y * d.z * 3, r * 2, r * 2);
    }
    const at = (u, v) => [cam.fx + (cam.ox + u * cam.w - cam.px - cam.fx) * cam.z, cam.fy + (v * cam.h - cam.py - cam.fy) * cam.z - y], k = cam.w * cam.z / 1000;
    const spout = [[.09, .645], [.86, .648]].map(p => at(...p)), wheel = at(.497, .503), couple = at(.467, .605), fog = at(0, .665)[1], seenAt = smooth(.02, .1, s); // sparks die in the fog, and wait until you scroll towards them
    owed = Math.min(owed + dt * (W < 700 ? 90 : 170), 12);
    for (; owed >= 1; owed--) {
      const i = Math.floor(Math.random() * 5), lit = p => p[1] > -80 && p[1] < H + 200;
      if (i < 2 && lit(spout[i])) sparks.push({ x: spout[i][0], y: spout[i][1] + y, vx: rnd(-55, 55) * k, vy: rnd(-460, -250) * k, g: 400 * k, l: rnd(.8, 1.3), n: 0 });
      else if (i > 1 && lit(wheel)) {
        const a = t * 1.9 + Math.floor(Math.random() * 6) * 1.0472 + rnd(-.09, .09), v = rnd(230, 400) * k;
        sparks.push({ x: wheel[0] + Math.cos(a) * 12 * k, y: wheel[1] + y + Math.sin(a) * 12 * k, vx: Math.cos(a) * v - Math.sin(a) * 110 * k, vy: Math.sin(a) * v + Math.cos(a) * 110 * k, g: 120 * k, l: rnd(.45, .8), n: 0, w: 1 });
      }
    }
    dx.lineCap = 'round';
    sparks = sparks.filter(p => (p.n += dt) < p.l);
    for (const p of sparks) {
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const X = p.x, Y = p.y - y, q = p.n / p.l;
      if (p.w && ((X - couple[0]) / (78 * k)) ** 2 + ((Y - couple[1]) / (128 * k)) ** 2 < 1) continue; // never across the couple
      if (Y > fog) { p.n = p.l; continue; }
      dx.globalAlpha = (1 - q * q) * seenAt; dx.strokeStyle = q < .35 ? '#FFF8E2' : q < .7 ? '#FFDD8E' : '#E9A93F'; dx.lineWidth = Math.max(1, 2.6 * k * (1 - q * .6));
      dx.beginPath(); dx.moveTo(X, Y); dx.lineTo(X - p.vx * .035, Y - p.vy * .035); dx.stroke();
    }
    dx.globalAlpha = 1;
  };
  const size = () => {
    dpr = Math.min(devicePixelRatio || 1, 1.5) * (slow > 40 ? .6 : 1);
    W = cv.clientWidth; H = cv.clientHeight; SH = hero.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; gl.viewport(0, 0, cv.width, cv.height);
    dustCv.width = cv.width; dustCv.height = cv.height; if (!dust.length) scatter();
  };
  const frame = now => {
    if (!seen || document.hidden) { start && (last = 0); return requestAnimationFrame(frame); }
    start = start || now;
    if (last && now - last > 40 && slow <= 40 && ++slow > 40) size(); // drop resolution once on weak GPUs
    const dt = last ? Math.min((now - last) / 1000, .05) : 0; last = now;
    const y = Math.min(Math.max(-hero.getBoundingClientRect().top, 0), SH - H), t = (now - start) / 1000;
    // Camera: pulls back as the lights come on, breathes, leans towards the pointer, and closes in on the couple as you scroll
    const s = y / Math.max(SH - H, 1), open = 1 - Math.pow(1 - clamp(t / 3.4), 3), still = mouse.x < -900;
    lean.x += ((still ? 0 : mouse.x / W - .5) - lean.x) * Math.min(dt * 3, 1); lean.y += ((still ? 0 : mouse.y / H - .5) - lean.y) * Math.min(dt * 3, 1);
    const z = 1.095 + .42 * (1 - open) + .022 * Math.sin(t * .35) + .24 * smooth(.1, .6, s) * (1 - smooth(.72, 1, s));
    const sc = Math.max(W / U.iw, SH / U.ih), w = U.iw * sc, cam = { z, w, h: U.ih * sc, ox: (W - w) * .45, fx: W * .47, fy: y + H * .5, px: W * (.007 * Math.sin(t * .27) + .024 * lean.x), py: W * (.005 * Math.cos(t * .33) + .014 * lean.y) };
    gl.uniform1f(U.Z, z); gl.uniform2f(U.F, cam.fx, cam.fy); gl.uniform2f(U.P, cam.px, cam.py);
    gl.uniform2f(U.R, cv.width, cv.height); gl.uniform2f(U.S, W, SH); gl.uniform2f(U.M, mouse.x, mouse.y + y);
    gl.uniform1f(U.D, dpr); gl.uniform1f(U.Y, y); gl.uniform1f(U.X, .45); gl.uniform1f(U.t, t);
    const g = Math.min(t / 1.9, 1); gl.uniform1f(U.G, 1 - Math.pow(1 - g, 3));
    gl.drawArrays(gl.TRIANGLES, 0, 3); drawDust(t, dt, y, cam);
    cv.classList.add('on');
    requestAnimationFrame(frame);
  };
  const run = el => {
    upload(el); size();
    new ResizeObserver(size).observe(hero);
    new IntersectionObserver(e => seen = e[0].isIntersecting).observe(hero);
    if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
    cv.addEventListener('webglcontextlost', () => { cv.remove(); dustCv.remove(); });
    requestAnimationFrame(frame);
  };
  const boot = () => {
    try { run(img); } catch (e) {
      // Browsers block textures when the page is opened straight from disk, so load an embedded copy.
      const s = document.createElement('script'); s.src = 'js/hero-offline.js';
      s.onload = () => { const i = new Image(); i.onload = () => run(i); i.src = window.HERO_OFFLINE; };
      document.head.append(s);
    }
  };
  img.complete && img.naturalWidth ? boot() : img.addEventListener('load', boot, { once: true });
})();
