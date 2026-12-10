/* ==========================================================
   Mocho Reparatec · script.js
   Todo es mejora progresiva: si algo falla, el contenido ya es visible.
   ========================================================== */

/* ÚNICA fuente del número de WhatsApp (formato internacional sin +). */
const WHATSAPP_NUMBER = "524732861449";

(function () {
  "use strict";
  const root = document.documentElement;
  root.classList.add("ready");

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduce = root.classList.contains("flat");
  const fine = window.matchMedia && matchMedia("(pointer:fine)").matches;
  let vh = window.innerHeight, vw = window.innerWidth;

  /* ---------- WhatsApp ---------- */
  const DEFAULT_MSG = "Hola Mocho Reparatec, quiero información.";
  function waLink(msg) {
    return "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(msg || DEFAULT_MSG);
  }
  function setupWA() {
    const els = $$("[data-wa]");
    if (!WHATSAPP_NUMBER) {
      root.classList.add("wa-off");
      els.forEach(a => { a.hidden = true; a.style.display = "none"; });
      const s = $("#send"); if (s) s.hidden = true;
      return;
    }
    els.forEach(a => {
      a.href = waLink(a.dataset.msg);
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    });
  }
  setupWA();

  /* ---------- Separar titular en letras ---------- */
  function splitText(el) {
    let idx = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            const w = document.createElement("span"); w.className = "w";
            Array.from(part).forEach(c => {
              const s = document.createElement("span"); s.className = "ch"; s.textContent = c;
              s.style.setProperty("--i", idx++); w.appendChild(s);
            });
            frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
  }
  $$(".split").forEach(el => {
    const label = el.textContent.trim();
    splitText(el);
    el.setAttribute("aria-label", label);
    $$(".w", el).forEach(w => w.setAttribute("aria-hidden", "true"));
  });
  // degradado por letra en la 2.ª línea (azul → cian)
  (function () {
    const chs = $$(".h1b .ch"); const n = chs.length || 1;
    chs.forEach((c, i) => {
      const t = i / (n - 1 || 1);
      c.style.color = "rgb(" + Math.round(lerp(61, 34, t)) + "," + Math.round(lerp(139, 200, t)) + ",255)";
    });
  })();

  /* ---------- Cargador ---------- */
  const loader = $("#loader");
  let heroStarted = false;
  function startHero() {
    if (heroStarted) return; heroStarted = true;
    root.classList.add("hero-in");
    if (window.anime && !reduce) {
      try { anime({ targets: ".piece-svg", scale: [0.9, 1], duration: 1600, easing: "easeOutExpo" }); } catch (e) {}
    }
  }
  (function runLoader() {
    if (!loader || reduce) { startHero(); if (loader) loader.remove(); return; }
    const ring = $("#lRing"), pct = $("#lPct");
    const t0 = performance.now(); let done = false;
    const DUR = 1550;
    function tick(now) {
      if (done) return;
      const p = clamp((now - t0) / DUR);
      const e = 1 - Math.pow(1 - p, 3);
      if (ring) ring.style.strokeDashoffset = String(100 - e * 100);
      if (pct) pct.textContent = Math.round(e * 100);
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    function out() {
      if (done) return; done = true;
      if (ring) ring.style.strokeDashoffset = "0"; if (pct) pct.textContent = "100";
      loader.classList.add("out");
      setTimeout(startHero, 250);
      setTimeout(() => loader.remove(), 800);
    }
    setTimeout(out, 1700);
    setTimeout(() => { out(); if (loader.parentNode) loader.remove(); }, 2300);
  })();

  /* ---------- Engrane del hero (24 dientes) ---------- */
  (function gear() {
    const p = $("#gearPath"); if (!p) return;
    const cx = 300, cy = 300, teeth = 24, rO = 258, rR = 232, rIn = 196;
    let d = "";
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2, s = (Math.PI * 2) / teeth;
      const pts = [[a - s * .28, rR], [a - s * .17, rO], [a + s * .17, rO], [a + s * .28, rR]];
      pts.forEach((q, k) => {
        const x = cx + Math.cos(q[0]) * q[1], y = cy + Math.sin(q[0]) * q[1];
        d += (i === 0 && k === 0 ? "M" : "L") + x.toFixed(1) + " " + y.toFixed(1) + " ";
      });
    }
    d += "Z M" + (cx + rIn) + " " + cy + " A" + rIn + " " + rIn + " 0 1 0 " + (cx - rIn) + " " + cy + " A" + rIn + " " + rIn + " 0 1 0 " + (cx + rIn) + " " + cy + " Z";
    p.setAttribute("d", d);
  })();

  /* ---------- Canvas del hero: circuitos + pulsos + polvo ---------- */
  (function fx() {
    const cv = $("#fx"); if (!cv || !cv.getContext) return;
    const ctx = cv.getContext("2d"); const hero = $("#inicio");
    let W = 0, H = 0, dpr = 1, traces = [], pulses = [], dust = [], bg = null, visible = true, last = 0;
    const G = 48;
    function build() {
      const r = hero.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
      cv.width = W * dpr; cv.height = H * dpr;
      const small = W < 700;
      traces = [];
      const n = small ? 14 : 30;
      const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
      for (let i = 0; i < n; i++) {
        let x = Math.round(Math.random() * W / G) * G, y = Math.round(Math.random() * H / G) * G;
        let di = Math.floor(Math.random() * 4); const pts = [[x, y]]; let len = 0;
        const segs = 5 + Math.floor(Math.random() * 5);
        for (let s = 0; s < segs; s++) {
          const steps = 2 + Math.floor(Math.random() * 5); const dv = dirs[di];
          let nx = x + dv[0] * G * steps, ny = y + dv[1] * G * steps;
          pts.push([nx, ny]); len += G * steps; x = nx; y = ny;
          if (Math.random() < .5) { // quiebre a 45°
            const ddx = dv[0] ? dv[0] : (Math.random() < .5 ? 1 : -1), ddy = dv[1] ? dv[1] : (Math.random() < .5 ? 1 : -1);
            nx = x + ddx * G; ny = y + ddy * G; pts.push([nx, ny]); len += G * 1.41; x = nx; y = ny;
          }
          di = (di + (Math.random() < .5 ? 1 : 3)) % 4;
        }
        traces.push({ pts, len });
      }
      // capa estática
      bg = document.createElement("canvas"); bg.width = cv.width; bg.height = cv.height;
      const b = bg.getContext("2d"); b.scale(dpr, dpr);
      b.strokeStyle = "#16264A"; b.lineWidth = 1.5; b.fillStyle = "#16264A";
      traces.forEach(t => {
        b.beginPath(); t.pts.forEach((q, k) => k ? b.lineTo(q[0], q[1]) : b.moveTo(q[0], q[1])); b.stroke();
        const e = t.pts[t.pts.length - 1]; b.beginPath(); b.arc(e[0], e[1], 3.5, 0, 7); b.fill();
      });
      pulses = [];
      for (let i = 0; i < (small ? 6 : 12); i++) pulses.push(newPulse());
      dust = [];
      for (let i = 0; i < (small ? 22 : 40); i++) dust.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * 8, vy: -2 - Math.random() * 6, r: .6 + Math.random() * 1.4, a: .2 + Math.random() * .5 });
    }
    function newPulse() { return { t: traces[Math.floor(Math.random() * traces.length)], d: 0, v: 60 + Math.random() * 90 }; }
    function at(t, dist) {
      let rem = dist;
      for (let i = 1; i < t.pts.length; i++) {
        const a = t.pts[i - 1], b = t.pts[i]; const sl = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (rem <= sl) { const k = rem / sl; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
        rem -= sl;
      }
      const e = t.pts[t.pts.length - 1]; return [e[0], e[1]];
    }
    function frame(dt) {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
      if (bg) ctx.drawImage(bg, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pulses.forEach((p, i) => {
        p.d += p.v * dt;
        if (p.d > p.t.len + 70) { pulses[i] = newPulse(); return; }
        for (let k = 0; k < 8; k++) {
          const q = at(p.t, Math.max(0, p.d - k * 9)); const a = (1 - k / 8) * .9;
          ctx.fillStyle = "rgba(34,200,255," + a.toFixed(2) + ")";
          ctx.beginPath(); ctx.arc(q[0], q[1], 2.6 - k * .2, 0, 7); ctx.fill();
        }
      });
      dust.forEach(p => {
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.y < -5) { p.y = H + 5; p.x = Math.random() * W; } if (p.x < -5) p.x = W + 5; if (p.x > W + 5) p.x = -5;
        ctx.fillStyle = "rgba(180,220,255," + p.a + ")"; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
      });
    }
    function loop(now) {
      requestAnimationFrame(loop);
      if (!visible || document.hidden) { last = now; return; }
      const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; frame(dt);
    }
    build();
    if (reduce) { frame(0); }
    else { requestAnimationFrame(loop); }
    if ("IntersectionObserver" in window) new IntersectionObserver(e => { visible = e[0].isIntersecting; }, { threshold: 0 }).observe(hero);
    let rt; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { build(); if (reduce) frame(0); }, 200); });
  })();

  /* ---------- Parallax de puntero del hero ---------- */
  (function tilt() {
    const piece = $("#piece"), hero = $("#inicio"); if (!piece || !fine || reduce) return;
    let tx = 0, ty = 0, cx = 0, cy = 0, on = false, vis = true;
    hero.addEventListener("pointermove", e => {
      const r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - .5) * 2; ty = ((e.clientY - r.top) / r.height - .5) * 2;
      if (!on) { on = true; piece.classList.add("tilt"); }
    });
    hero.addEventListener("pointerleave", () => { tx = 0; ty = 0; });
    if ("IntersectionObserver" in window) new IntersectionObserver(e => { vis = e[0].isIntersecting; }, {}).observe(hero);
    (function l() {
      requestAnimationFrame(l);
      if (!on || !vis) return;
      cx = lerp(cx, tx, .06); cy = lerp(cy, ty, .06);
      piece.style.transform = "rotateY(" + (cx * 8).toFixed(2) + "deg) rotateX(" + (-cy * 8).toFixed(2) + "deg)";
    })();
  })();

  /* ---------- Halo de cursor ---------- */
  (function halo() {
    const h = $(".halo"); if (!h || !fine || reduce) return;
    let x = vw / 2, y = vh / 2, hx = x, hy = y;
    window.addEventListener("pointermove", e => { x = e.clientX; y = e.clientY; h.classList.add("on"); }, { passive: true });
    document.addEventListener("pointerover", e => { h.style.scale = e.target.closest && e.target.closest("a,button") ? ".55" : "1"; });
    (function l() { requestAnimationFrame(l); hx = lerp(hx, x, .12); hy = lerp(hy, y, .12); h.style.transform = "translate(" + hx.toFixed(1) + "px," + hy.toFixed(1) + "px)"; })();
  })();

  /* ---------- Menú móvil ---------- */
  (function menu() {
    const b = $("#burger"), m = $("#menu"); if (!b || !m) return;
    const set = (open) => {
      b.setAttribute("aria-expanded", open); b.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
      m.classList.toggle("open", open); m.setAttribute("aria-hidden", !open);
      document.body.style.overflow = open ? "hidden" : "";
    };
    b.addEventListener("click", () => set(b.getAttribute("aria-expanded") !== "true"));
    $$("a", m).forEach(a => a.addEventListener("click", () => set(false)));
    document.addEventListener("keydown", e => { if (e.key === "Escape") set(false); });
    window.addEventListener("resize", () => { if (innerWidth >= 900) set(false); });
  })();

  /* ---------- Progreso de scroll por sección (--p) ---------- */
  const pEls = $$("[data-p]");
  const hdr = $("#hdr");
  let lastY = scrollY, ticking = false;
  const tickers = $$("[data-mq]");
  let mqRate = 1, lastSY = scrollY, lastT = performance.now();
  const gearAnim = () => { const g = $(".gear-wrap"); return g && g.getAnimations ? g.getAnimations()[0] : null; };
  let gA = null;

  const anat = $(".anat"); const layers = $$(".layer", anat || document);
  const steps = $$(".step"), rail = $$(".rail li"), anN = $("#anN");
  let curStep = -1;
  function setStep(i) {
    if (i === curStep) return; curStep = i;
    anat.classList.add("has-step");
    const map = [0, 1, 2, 3]; // paso → capa (l1..l4)
    layers.forEach(l => l.classList.remove("is-on"));
    const target = $(".l" + (map[i] + 1), anat); if (target) target.classList.add("is-on");
    steps.forEach((s, k) => s.classList.toggle("on", k === i));
    rail.forEach((r, k) => r.classList.toggle("on", k === i));
    if (anN) anN.textContent = "0" + (i + 1);
  }

  const mas = $("#mas-servicios"), masTrack = $("#masTrack");
  function calcMax() {
    if (!mas || !masTrack) return;
    const max = innerWidth >= 768 ? Math.max(0, masTrack.scrollWidth - innerWidth) : 0;
    mas.style.setProperty("--max-x", max + "px");
  }

  const procList = $(".proc-list"), pstepsEls = $$(".pstep");

  function updateP() {
    ticking = false;
    const y = scrollY;
    const docH = document.documentElement.scrollHeight - vh;
    root.style.setProperty("--page-p", docH > 0 ? clamp(y / docH).toFixed(4) : 0);
    // header
    if (hdr) { hdr.classList.toggle("hide", y > lastY && y > 300 && !$("#menu.open")); }
    lastY = y;

    pEls.forEach(el => {
      const r = el.getBoundingClientRect(); const mode = el.dataset.p; let p;
      if (mode === "sticky") p = r.height - vh > 0 ? -r.top / (r.height - vh) : 0;
      else if (mode === "hero") p = r.height > 0 ? -r.top / r.height : 0;
      else if (mode === "line") p = r.height > 0 ? (vh * .62 - r.top) / r.height : 0;
      else p = (vh - r.top) / (vh + r.height);
      p = clamp(p);
      const v = p.toFixed(4);
      if (el._p !== v) { el._p = v; el.style.setProperty("--p", v); }
    });

    // hero: engrane acelera con el scroll
    const hp = parseFloat($("#inicio")._p || 0);
    if (!gA) gA = gearAnim();
    if (gA) gA.playbackRate = 1 + hp * 5;

    // taller: apertura del marco
    const tl = $("#taller"); if (tl) { const p = parseFloat(tl._p || 0); tl.style.setProperty("--e", clamp(p / .6).toFixed(4)); }

    // anatomía
    if (anat) {
      const p = parseFloat(anat._p || 0);
      anat.style.setProperty("--s", clamp(p / .25).toFixed(4));
      if (!root.classList.contains("flat")) setStep(Math.min(3, Math.floor(p * 4 + .0001)));
    }

    // proceso: pasos activos por geometría
    if (procList && pstepsEls.length) {
      const lineY = vh * .62;
      pstepsEls.forEach(s => {
        const r = s.getBoundingClientRect();
        s.classList.toggle("on", r.top + r.height * .35 < lineY && r.bottom > 0);
      });
    }

    // ticker: velocidad según scroll
    const now = performance.now(); const dtm = Math.max(16, now - lastT);
    const vel = Math.abs(y - lastSY) / dtm * 16; lastSY = y; lastT = now;
    const target = clamp(1 + vel / 6, 1, 4);
    mqRate = lerp(mqRate, target, .25);
    tickers.forEach(t => { if (t.getAnimations) t.getAnimations().forEach(a => { a.playbackRate = mqRate; }); });
    if (vel > .2 || Math.abs(mqRate - 1) > .05) requestAnimationFrame(requestTick);

    revealAll();
  }
  function requestTick() { if (!ticking) { ticking = true; requestAnimationFrame(updateP); } }

  /* ---------- Revelado con respaldo por geometría ---------- */
  const revEls = $$(".rv,.tile");
  function revealAll() {
    for (let i = 0; i < revEls.length; i++) {
      const el = revEls[i]; if (el.classList.contains("in")) continue;
      const r = el.getBoundingClientRect();
      if (r.top < vh * .92 && r.bottom > 0) el.classList.add("in");
    }
  }
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    revEls.forEach(el => io.observe(el));
  }
  window.addEventListener("scroll", requestTick, { passive: true });
  window.addEventListener("resize", () => { vh = innerHeight; vw = innerWidth; calcMax(); requestTick(); });
  window.addEventListener("load", () => { calcMax(); requestTick(); });
  setTimeout(() => { calcMax(); requestTick(); revealAll(); }, 2000);
  setTimeout(() => { calcMax(); requestTick(); }, 3500);
  calcMax(); requestTick();
  // red de seguridad final: nada se queda invisible
  setTimeout(() => { revEls.forEach(el => { const r = el.getBoundingClientRect(); if (r.top < vh && r.bottom > 0) el.classList.add("in"); }); }, 5000);

  /* ---------- Marquee de miniaturas ---------- */
  (function thumbs() {
    const box = $("#thumbs"); if (!box) return;
    const imgs = $$("#wall .tile img");
    const inner = document.createElement("div"); inner.className = "tr-in";
    const mk = () => imgs.forEach(i => { const t = document.createElement("img"); t.src = i.currentSrc || i.src; t.alt = ""; t.width = 110; t.height = 146; t.loading = "lazy"; inner.appendChild(t); });
    mk(); mk();
    box.appendChild(inner);
    if (!reduce) box.classList.add("run");
  })();

  /* ---------- Diagnóstico interactivo ---------- */
  (function diag() {
    const box = $("#diag"); if (!box) return;
    const tabs = $$(".chip", box), panels = $$(".panel", box);
    panels.forEach(p => p.removeAttribute("hidden"));
    let cur = 0, timer = null, inView = false, user = false;
    function show(i, byUser) {
      cur = i;
      tabs.forEach((t, k) => { const on = k === i; t.classList.toggle("is-on", on); t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; });
      panels.forEach((p, k) => p.classList.toggle("is-on", k === i));
      if (byUser) { user = true; box.classList.remove("auto"); clearInterval(timer); }
      else { // reinicia barra
        const b = tabs[i].querySelector(".bar"); b.style.animation = "none"; void b.offsetWidth; b.style.animation = "";
      }
      if (window.innerWidth < 1024 && tabs[i].scrollIntoView && byUser) tabs[i].scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
    }
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => show(i, true));
      t.addEventListener("keydown", e => {
        let n = null;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") n = (i + 1) % tabs.length;
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") n = (i - 1 + tabs.length) % tabs.length;
        if (e.key === "Home") n = 0; if (e.key === "End") n = tabs.length - 1;
        if (n !== null) { e.preventDefault(); show(n, true); tabs[n].focus(); }
      });
    });
    function start() {
      if (reduce || user || timer) return;
      box.classList.add("auto"); show(cur, false);
      timer = setInterval(() => { if (inView && !user) show((cur + 1) % tabs.length, false); }, 4500);
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(es => { inView = es[0].isIntersecting; if (inView) start(); }, { threshold: .25 }).observe(box);
    } else { inView = true; start(); }
  })();

  /* ---------- Spotlight del bento ---------- */
  (function spot() {
    const cells = $$(".bento .cell"); if (!cells.length) return;
    cells.forEach(c => c.addEventListener("pointermove", e => {
      const r = c.getBoundingClientRect(); c.style.setProperty("--mx", (e.clientX - r.left) + "px"); c.style.setProperty("--my", (e.clientY - r.top) + "px");
    }));
    if (fine || reduce) return;
    let vis = false, t0 = performance.now();
    if ("IntersectionObserver" in window) new IntersectionObserver(e => { vis = e[0].isIntersecting; }, {}).observe($(".bento"));
    (function l(now) {
      requestAnimationFrame(l); if (!vis) return;
      const t = (now - t0) / 1000;
      cells.forEach((c, i) => { c.style.setProperty("--mx", (50 + Math.sin(t * .8 + i) * 40) + "%"); c.style.setProperty("--my", (50 + Math.cos(t * .6 + i * 2) * 40) + "%"); });
    })(t0);
  })();

  /* ---------- FAQ ---------- */
  (function faq() {
    const btns = $$("#acc button"); if (!btns.length) return;
    function toggle(b, open) {
      b.setAttribute("aria-expanded", open);
      const a = document.getElementById(b.getAttribute("aria-controls")); if (a) a.classList.toggle("open", open);
    }
    btns.forEach(b => b.addEventListener("click", () => {
      const was = b.getAttribute("aria-expanded") === "true";
      btns.forEach(o => toggle(o, false)); toggle(b, !was);
    }));
    toggle(btns[0], true);
  })();

  /* ---------- Lightbox ---------- */
  (function lightbox() {
    const dlg = $("#lb"); if (!dlg || !dlg.showModal) return;
    const tiles = $$("#wall .tile"); const img = $("#lbImg"), cnt = $("#lbC");
    let cur = 0, sx = 0;
    const pad = n => String(n).padStart(2, "0");
    function load(i) {
      cur = (i + tiles.length) % tiles.length;
      const t = tiles[cur].querySelector("img");
      img.src = t.currentSrc || t.src; img.alt = t.alt;
      cnt.textContent = pad(cur + 1) + " / " + pad(tiles.length);
    }
    function open(i) {
      load(i);
      const r = tiles[cur].getBoundingClientRect();
      dlg.style.transformOrigin = (r.left + r.width / 2) + "px " + (r.top + r.height / 2) + "px";
      dlg.showModal();
    }
    tiles.forEach((t, i) => t.addEventListener("click", () => open(i)));
    $("#lbX").addEventListener("click", () => dlg.close());
    $("#lbP").addEventListener("click", () => load(cur - 1));
    $("#lbN").addEventListener("click", () => load(cur + 1));
    dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("keydown", e => { if (e.key === "ArrowLeft") load(cur - 1); if (e.key === "ArrowRight") load(cur + 1); });
    dlg.addEventListener("touchstart", e => { sx = e.changedTouches[0].clientX; }, { passive: true });
    dlg.addEventListener("touchend", e => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) load(cur + (dx < 0 ? 1 : -1)); }, { passive: true });
    $(".lb-cta", dlg).addEventListener("click", () => dlg.close());
  })();

  /* ---------- Videos opcionales («En acción») ---------- */
  (function vids() {
    const sec = $("#en-accion"); if (!sec) return;
    $$("video", sec).forEach(v => {
      v.addEventListener("loadeddata", () => {
        sec.hidden = false;
        if ("IntersectionObserver" in window) new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } else v.pause(); }), { threshold: .4 }).observe(v);
      });
      v.addEventListener("error", () => { v.remove(); });
    });
  })();

  /* ---------- Formulario → WhatsApp ---------- */
  (function form() {
    const f = $("#form"); if (!f) return;
    const msg = $("#fmsg"); const btn = $("#send");
    f.addEventListener("submit", e => {
      e.preventDefault();
      const nombre = f.nombre.value.trim(), modelo = f.modelo.value.trim(), servicio = f.servicio.value.trim(), detalle = f.mensaje.value.trim();
      [f.nombre, f.modelo, f.servicio].forEach(x => x.classList.remove("err"));
      msg.className = "fmsg";
      if (!nombre) { f.nombre.classList.add("err"); msg.textContent = "Dinos tu nombre para saber con quién hablamos."; f.nombre.focus(); return; }
      if (!modelo) { f.modelo.classList.add("err"); msg.textContent = "Escribe la marca y el modelo de tu equipo."; f.modelo.focus(); return; }
      if (!servicio) { f.servicio.classList.add("err"); msg.textContent = "Elige qué necesitas para orientarte mejor."; f.servicio.focus(); return; }
      if (!WHATSAPP_NUMBER) { msg.textContent = "El envío por WhatsApp no está disponible por ahora. Intenta llamarnos."; return; }
      const texto = "Hola Mocho Reparatec, soy " + nombre + ". Mi equipo: " + modelo + ". Necesito: " + servicio + "." + (detalle ? " Detalle: " + detalle : "");
      msg.className = "fmsg ok"; msg.textContent = "Abriendo WhatsApp con tu mensaje…";
      btn.classList.add("sent");
      setTimeout(() => { window.open(waLink(texto), "_blank", "noopener"); btn.classList.remove("sent"); }, reduce ? 0 : 650);
    });
  })();

  /* ---------- Tooltip del botón flotante ---------- */
  (function tip() {
    const t = $(".wa-float .tip"); if (!t) return;
    setTimeout(() => { t.classList.add("show"); setTimeout(() => t.classList.remove("show"), 3000); }, 6000);
  })();
})();
