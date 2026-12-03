/* Dra. Fernanda Sales · interações e motion
   Mecânicas (slider, carrossel, formulário, storytelling) funcionam sem bibliotecas.
   GSAP + ScrollTrigger + Lenis só adicionam o motion, e somente sem prefers-reduced-motion. */
(() => {
"use strict";
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const root = document.documentElement;
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const FINE = matchMedia("(hover: hover) and (pointer: fine)").matches;
const DESK = matchMedia("(min-width: 901px)");
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const hasGsap = !!(window.gsap && window.ScrollTrigger);
const MOTION = hasGsap && !RM;
if (MOTION) window.__motion = true; else root.classList.remove("motion");
const safe = (name, fn) => { try { fn(); } catch (e) { console.error("[" + name + "]", e); } };

/* ---------- WhatsApp ---------- */
const WA = "5513991142775";
const waLink = t => `https://wa.me/${WA}?text=${encodeURIComponent(t)}`;
const BASE = "Olá, Dra. Fernanda! Vim pelo site e gostaria de agendar uma avaliação.";
$$(".wa-link").forEach(a => { a.href = waLink(BASE); a.target = "_blank"; a.rel = "noopener"; });
$("#y").textContent = new Date().getFullYear();

/* ---------- Smooth scroll (Lenis) ---------- */
let lenis = null;
if (!RM && FINE && window.Lenis) {
  lenis = new Lenis({ lerp: .1, smoothWheel: true, wheelMultiplier: 1 });
  root.classList.add("lenis");
  if (hasGsap) {
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  } else {
    const loop = t => { lenis.raf(t); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
}
if (hasGsap) gsap.registerPlugin(ScrollTrigger);
const hh = () => parseFloat(getComputedStyle(root).getPropertyValue("--hh")) || 76;
const scrollToY = y => lenis ? lenis.scrollTo(y, { duration: 1.4 }) : window.scrollTo({ top: y, behavior: RM ? "auto" : "smooth" });
const scrollToEl = el => {
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset: -hh() - 8, duration: 1.4 });
  else el.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "start" });
};
document.addEventListener("click", e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || a.target === "_blank") return;
  const id = a.getAttribute("href");
  if (id.length < 2) return;
  const el = document.getElementById(id.slice(1));
  if (!el) return;
  e.preventDefault();
  closeMenu();
  scrollToEl(el);
  history.replaceState(null, "", id);
});

/* ---------- Header, progresso, WhatsApp flutuante, link ativo ---------- */
const header = $("#header"), bar = $("#progress span"), waF = $("#waFloat"), hero = $("#inicio");
const navLinks = $$(".links a");
const secs = navLinks.map(a => document.getElementById(a.getAttribute("href").slice(1)));
let lastY = scrollY, menuOpen = false, ticking = false;
const scrollHooks = [];
function onScroll() {
  const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
  bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  header.classList.toggle("scrolled", y > 24);
  if (!menuOpen) header.classList.toggle("hide", y > lastY && y > 480);
  lastY = y;
  waF.classList.toggle("show", y > hero.offsetHeight * .55);
  let act = -1;
  secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * .4) act = i; });
  navLinks.forEach((a, i) => a.classList.toggle("act", i === act));
  scrollHooks.forEach(f => f());
  ticking = false;
}
addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
addEventListener("resize", () => requestAnimationFrame(onScroll));

/* ---------- Menu mobile ---------- */
const menuBtn = $("#menuBtn"), mnav = $("#mnav");
$$("#mnav nav a").forEach((a, i) => a.style.setProperty("--i", i));
function openMenu() {
  menuOpen = true; mnav.hidden = false; header.classList.remove("hide");
  requestAnimationFrame(() => requestAnimationFrame(() => mnav.classList.add("open")));
  menuBtn.setAttribute("aria-expanded", "true"); menuBtn.setAttribute("aria-label", "Fechar menu");
  lenis && lenis.stop(); document.body.style.overflow = "hidden";
  setTimeout(() => { const f = $("#mnav nav a"); f && f.focus(); }, 300);
}
function closeMenu() {
  if (!menuOpen) return;
  menuOpen = false; mnav.classList.remove("open");
  menuBtn.setAttribute("aria-expanded", "false"); menuBtn.setAttribute("aria-label", "Abrir menu");
  lenis && lenis.start(); document.body.style.overflow = "";
  setTimeout(() => { if (!menuOpen) mnav.hidden = true; }, RM ? 0 : 800);
}
menuBtn.addEventListener("click", () => menuOpen ? (closeMenu(), menuBtn.focus()) : openMenu());
addEventListener("keydown", e => { if (e.key === "Escape" && menuOpen) { closeMenu(); menuBtn.focus(); } });

/* ---------- Utilitário: dividir palavras ---------- */
function splitWords(el) {
  if (el.dataset.splitDone) return $$(".wi", el);
  const walk = node => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
          const w = document.createElement("span"); w.className = "w";
          const wi = document.createElement("span"); wi.className = "wi"; wi.textContent = part;
          w.appendChild(wi); frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
  };
  el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
  walk(el);
  $$(".w", el).forEach(w => w.setAttribute("aria-hidden", "true"));
  el.dataset.splitDone = "1";
  return $$(".wi", el);
}

/* ---------- Tratamentos ---------- */
const TREAT = [
  { n: "Invisalign", ic: "i-aligner", s: "Alinhadores transparentes e removíveis, planejados digitalmente.",
    d: "Alinhadores transparentes e removíveis, feitos sob medida e planejados digitalmente. Você vê a simulação do movimento dos dentes antes de começar.",
    li: ["Dentes desalinhados ou com espaços", "Quem quer discrição no dia a dia", "Adolescentes e adultos"] },
  { n: "Aparelho ortodôntico", ic: "i-brace", s: "Correção dos dentes e da mordida com acompanhamento de especialista.",
    d: "Correção do alinhamento e da mordida com aparelho, com cada manutenção acompanhada por especialista em Ortodontia.",
    li: ["Mordida cruzada, aberta ou profunda", "Dentes apinhados ou com espaços", "Casos em que o aparelho é a melhor indicação"] },
  { n: "Ortodontia infantil", ic: "i-kid", s: "Crescimento e mordida acompanhados na fase certa.",
    d: "Acompanhamento do crescimento e da mordida da criança, para tratar cedo o que pode ser corrigido na fase certa.",
    li: ["Primeira avaliação por volta dos 7 anos", "Hábitos como chupeta e respiração pela boca", "Mordidas que podem ser corrigidas cedo"] },
  { n: "Lentes em resina", ic: "i-veneer", s: "Forma, cor e proporção ajustadas em consultório.",
    d: "Ajuste de forma, cor e proporção dos dentes, feito em consultório e planejado para combinar com o seu rosto.",
    li: ["Dentes pequenos, desgastados ou com espaços", "Harmonia de cor e formato do sorriso", "Geralmente com pouco ou nenhum desgaste"] },
  { n: "Harmonização orofacial", ic: "i-face", s: "Toxina, preenchimento e microagulhamento com indicação individual.",
    d: "Toxina botulínica, preenchimento e microagulhamento, indicados a partir da sua anatomia, musculatura e movimentos.",
    li: ["Linhas de expressão", "Contorno e volume dos lábios", "Textura e qualidade da pele"] },
  { n: "Prevenção", form: "Prevenção e avaliação geral", ic: "i-shield", s: "Selantes, sensibilidade e higiene, antes de sentir dor.",
    d: "Selantes, cuidado com a sensibilidade e orientação de higiene, para cuidar da saúde bucal antes de sentir dor.",
    li: ["Selantes para crianças", "Sensibilidade ao frio", "Orientação de escovação e fio dental"] }
];
const chk = '<svg><use href="#i-check"/></svg>';
const arrow = '<svg class="arr"><use href="#i-arrow"/></svg>';
safe("tratamentos", () => {
  const grid = $("#specGrid"), panel = $("#specPanelIn"), bg = $("#specPanel .sp-bg use");
  grid.innerHTML = TREAT.map((t, i) => `
   <article class="sc" role="listitem" data-i="${i}">
    <button class="sc-btn" type="button" aria-pressed="false" aria-controls="specPanel sc-more-${i}">
     <span class="ic"><svg><use href="#${t.ic}"/></svg></span>
     <h3>${t.n}</h3><span class="sc-s">${t.s}</span>
     <span class="sc-go">Ver indicações<svg><use href="#i-arrow"/></svg></span>
    </button>
    <div class="sc-more" id="sc-more-${i}"><div>
     <h4>Indicado para</h4><ul>${t.li.map(l => `<li>${chk}<span>${l}</span></li>`).join("")}</ul>
     <a class="btn r sm" href="#agendar" data-book="${t.form || t.n}"><span>Agendar avaliação</span>${arrow}</a>
    </div></div>
   </article>`).join("");
  const cards = $$(".sc", grid);
  let cur = -1;
  function select(i) {
    if (i === cur) return;
    cur = i;
    cards.forEach((c, j) => { c.classList.toggle("on", j === i); $(".sc-btn", c).setAttribute("aria-pressed", j === i); });
    const t = TREAT[i];
    panel.classList.remove("sp-anim"); void panel.offsetWidth;
    panel.innerHTML = `
      <span class="ic" style="--d:0"><svg><use href="#${t.ic}"/></svg></span>
      <h3 style="--d:1">${t.n}</h3>
      <p style="--d:2">${t.d}</p>
      <h4 style="--d:3">Indicado para</h4>
      <ul style="--d:4">${t.li.map(l => `<li>${chk}<span>${l}</span></li>`).join("")}</ul>
      <div class="cta" style="--d:5"><a class="btn r" href="#agendar" data-book="${t.form || t.n}" data-magnetic><span>Agendar avaliação</span>${arrow}</a>
      <a class="btn g" href="${waLink(`Olá, Dra. Fernanda! Vim pelo site e tenho interesse em ${t.n}.`)}" target="_blank" rel="noopener"><svg><use href="#i-wa"/></svg><span>Tirar dúvidas</span></a></div>`;
    panel.classList.add("sp-anim");
    bg.setAttribute("href", "#" + t.ic);
    $("#specPanel .sp-bg").style.transform = `rotate(${i * 12 - 20}deg)`;
    bindMagnetic(panel);
  }
  cards.forEach((c, i) => {
    $(".sc-btn", c).addEventListener("click", () => select(i));
    if (FINE && !RM) {
      c.addEventListener("pointermove", e => {
        const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.setProperty("--mx", x * 100 + "%"); c.style.setProperty("--my", y * 100 + "%");
        c.style.setProperty("--ry", (x - .5) * 10 + "deg"); c.style.setProperty("--rx", (.5 - y) * 8 + "deg");
      });
      c.addEventListener("pointerleave", () => { c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); });
    }
  });
  select(0);
});

/* ---------- Planejamento do sorriso ---------- */
const PLAN = [
  { t: "Avaliação e registros", d: "Fotos, radiografias e registros do sorriso mostram a posição de cada dente e a relação com a mordida e a face.", lb: "Etapa 1 · Registro do sorriso" },
  { t: "Planejamento digital", d: "O movimento de cada dente é simulado etapa por etapa. Você vê o caminho até o resultado antes de começar.", lb: "Etapa 2 · Simulação do movimento" },
  { t: "Alinhadores sob medida", d: "Uso de cerca de 22 horas por dia, com trocas programadas e consultas de acompanhamento.", lb: "Etapa 3 · Alinhadores em uso" },
  { t: "Contenção", d: "Ao final, a contenção mantém os dentes na nova posição e preserva o resultado conquistado.", lb: "Etapa 4 · Resultado mantido" }
];
const HOTS = [
  { tooth: 5, t: "Movimento planejado", d: "Cada alinhador faz um pequeno movimento programado. A sequência completa é definida no planejamento digital.", dy: -1 },
  { tooth: 2, t: "Attachments", d: "Pequenos relevos na cor do dente que ajudam o alinhador a encaixar e a guiar o movimento, quando indicados.", dy: 0 },
  { tooth: 10, t: "Alinhador sob medida", d: "Plástico transparente e removível, feito a partir dos registros do seu sorriso. Você tira para comer e escovar.", dy: 0 }
];
let planAPI = null;
safe("planejamento", () => {
  const NS = "http://www.w3.org/2000/svg";
  const svg = $("#planSvg"), teethG = $("#pTeeth"), ghostG = $("#pGhost"), alG = $("#pAligner"), atG = $("#pAttach"), arG = $("#pArrows");
  const scan = $("#pScan"), glow = $("#pGlow"), badge = $("#pBadge"), label = $("#pLabel");
  const W = 560, H = 480, N = 12, cx = 280, cy = 372, rx = 205, ry = 250;
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  // grade técnica
  let gl = ""; for (let x = 40; x < W; x += 40) gl += `<path d="M${x} 0V${H}" stroke="#2e3a5a" stroke-width="1"/>`;
  for (let y = 40; y < H; y += 40) gl += `<path d="M0 ${y}H${W}" stroke="#2e3a5a" stroke-width="1"/>`;
  $("#pGrid").innerHTML = gl;
  // gengiva
  let gp = ""; for (let k = 0; k <= 40; k++) { const th = Math.PI * (.97 - .94 * k / 40); gp += (k ? "L" : "M") + (cx + (rx + 6) * Math.cos(th)).toFixed(1) + " " + (cy - (ry + 6) * Math.sin(th)).toFixed(1); }
  $("#pGum").setAttribute("d", gp);
  const T = [];
  for (let i = 0; i < N; i++) {
    const th = Math.PI * (.95 - .9 * (i + .5) / N);
    const x = cx + rx * Math.cos(th), y = cy - ry * Math.sin(th);
    const k = Math.abs(i - (N - 1) / 2);
    const w = (k < 1 ? 36 : k < 2 ? 30 : k < 3 ? 28 : 34) * 1.05, h = (k < 1 ? 46 : k < 2 ? 40 : k < 3 ? 44 : 36) * 1.05;
    const rot = -(th * 180 / Math.PI - 90);
    const crook = k < 3 ? 1.4 : .7;
    T.push({ x, y, w, h, rot, dx: (rnd() - .5) * 26 * crook, dy: (rnd() - .5) * 22 * crook, dr: (rnd() - .5) * 34 * crook });
  }
  const mk = (tag, attrs, parent) => { const el = document.createElementNS(NS, tag); for (const a in attrs) el.setAttribute(a, attrs[a]); parent && parent.appendChild(el); return el; };
  T.forEach((t, i) => {
    const g = mk("g", { class: "tw" }, teethG);
    const inner = mk("g", { class: "ti" }, g);
    mk("rect", { x: -t.w / 2 + 3, y: -t.h / 2 + 5, width: t.w, height: t.h, rx: t.w / 2.6, fill: "#111830", opacity: ".35" }, inner);
    mk("rect", { x: -t.w / 2, y: -t.h / 2, width: t.w, height: t.h, rx: t.w / 2.6, fill: "url(#tg)" }, inner);
    mk("rect", { x: -t.w / 2 + 5, y: -t.h / 2 + 5, width: t.w / 3.2, height: t.h - 16, rx: 4, fill: "#fff", opacity: ".75" }, inner);
    t.g = g;
    const gh = mk("g", { transform: `translate(${t.x.toFixed(1)} ${t.y.toFixed(1)}) rotate(${t.rot.toFixed(1)})` }, ghostG);
    mk("rect", { x: -t.w / 2, y: -t.h / 2, width: t.w, height: t.h, rx: t.w / 2.6, fill: "none", stroke: "#e2c3b4", "stroke-width": "1.5", "stroke-dasharray": "4 4" }, gh);
    const al = mk("g", { transform: `translate(${t.x.toFixed(1)} ${t.y.toFixed(1)}) rotate(${t.rot.toFixed(1)})` }, alG);
    mk("rect", { x: -t.w / 2 - 5, y: -t.h / 2 - 5, width: t.w + 10, height: t.h + 10, rx: t.w / 2.2, fill: "url(#ag)", stroke: "#fff", "stroke-opacity": ".85", "stroke-width": "1.5" }, al);
    if ([2, 4, 7, 9].includes(i)) {
      const at = mk("g", { transform: `translate(${t.x.toFixed(1)} ${t.y.toFixed(1)}) rotate(${t.rot.toFixed(1)})` }, atG);
      mk("rect", { x: -5, y: 2, width: 10, height: 8, rx: 2, fill: "#e8dccd", stroke: "#c49a86", "stroke-width": "1" }, at);
    }
    if ([1, 4, 6, 9].includes(i)) {
      const sx = t.x + t.dx, sy = t.y + t.dy;
      mk("path", { d: `M${sx.toFixed(1)} ${sy.toFixed(1)}L${t.x.toFixed(1)} ${t.y.toFixed(1)}`, stroke: "#e2c3b4", "stroke-width": "2", "stroke-linecap": "round", "marker-end": "" }, arG);
      mk("circle", { cx: t.x.toFixed(1), cy: t.y.toFixed(1), r: 3.5, fill: "#e2c3b4" }, arG);
    }
  });
  // hotspots
  const hsWrap = $("#hotspots"), pop = $("#pop");
  let openHs = null;
  HOTS.forEach(h => {
    const t = T[h.tooth];
    const b = document.createElement("button");
    b.className = "hs"; b.type = "button"; b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", "pop");
    b.setAttribute("aria-label", h.t + ": ver explicação");
    b.innerHTML = `<svg><use href="#i-plus"/></svg><span class="hs-l">${h.t}</span>`;
    const px = (t.x / W) * 100, py = ((t.y - t.h * .9 * (h.dy ? 1 : 0)) / H) * 100;
    b.style.left = px + "%"; b.style.top = (h.dy ? py : (t.y / H) * 100) + "%";
    b.addEventListener("click", e => {
      e.stopPropagation();
      if (openHs === b) return closePop();
      openPop(b, h, px);
    });
    hsWrap.appendChild(b);
  });
  function openPop(b, h, px) {
    if (openHs) openHs.setAttribute("aria-expanded", "false");
    openHs = b; b.setAttribute("aria-expanded", "true");
    $("#popT").textContent = h.t; $("#popD").textContent = h.d;
    pop.hidden = false; pop.style.animation = "none"; void pop.offsetWidth; pop.style.animation = "";
    const fig = $("#planFig").getBoundingClientRect(), br = b.getBoundingClientRect();
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    let left = br.left - fig.left + (px > 50 ? -pw - 14 : 30);
    left = clamp(left, 10, fig.width - pw - 10);
    let top = br.top - fig.top - ph / 2 + 17;
    top = clamp(top, 10, fig.height - ph - 10);
    pop.style.left = left + "px"; pop.style.top = top + "px";
  }
  function closePop() { if (openHs) { openHs.setAttribute("aria-expanded", "false"); openHs.focus({ preventScroll: true }); } openHs = null; pop.hidden = true; }
  $("#popX").addEventListener("click", closePop);
  document.addEventListener("click", e => { if (openHs && !pop.contains(e.target)) closePop(); });
  addEventListener("keydown", e => { if (e.key === "Escape" && openHs) closePop(); });

  // passos
  const stepsEl = $("#planSteps"), detail = $("#planDetail"), nextBtn = $("#planNext"), pbar = $("#planBar");
  stepsEl.innerHTML = '<span class="fill"></span>' + PLAN.map((s, i) => `<li><button class="ps" type="button" data-i="${i}"><i>${i + 1}</i><span>${s.t}</span></button></li>`).join("");
  const psBtns = $$(".ps", stepsEl), fill = $(".fill", stepsEl);
  let step = -1, p = 0;
  function setP(v) {
    p = clamp(v);
    const s = Math.min(p * 4, 3.999), st = Math.floor(s), t = s - st;
    const a = st === 0 ? 0 : st === 1 ? ease(clamp(t * 1.15)) : 1;
    T.forEach(tt => tt.g.setAttribute("transform", `translate(${(tt.x + tt.dx * (1 - a)).toFixed(1)} ${(tt.y + tt.dy * (1 - a)).toFixed(1)}) rotate(${(tt.rot + tt.dr * (1 - a)).toFixed(1)})`));
    scan.setAttribute("transform", `translate(${(-20 + ease(clamp(t * 1.1)) * (W + 60)).toFixed(1)} 0)`);
    scan.setAttribute("opacity", st === 0 ? clamp(Math.sin(t * Math.PI) * 1.4) : 0);
    ghostG.setAttribute("opacity", st === 1 ? (Math.sin(t * Math.PI) * .9).toFixed(2) : 0);
    arG.setAttribute("opacity", st === 1 ? clamp(1 - t * 1.6).toFixed(2) : st === 0 ? clamp(t * 2 - 1).toFixed(2) : 0);
    const al = st < 2 ? 0 : st === 2 ? ease(clamp(t * 1.4)) : 1;
    alG.setAttribute("opacity", al.toFixed(2));
    alG.setAttribute("transform", `translate(${cx} ${cy - 120}) scale(${(1.05 - .05 * al).toFixed(3)}) translate(${-cx} ${-(cy - 120)})`);
    atG.setAttribute("opacity", st < 2 ? 0 : st === 2 ? ease(clamp(t * 2)).toFixed(2) : 1);
    const fin = st === 3 ? ease(clamp(t * 1.5)) : 0;
    glow.setAttribute("opacity", fin.toFixed(2));
    badge.setAttribute("opacity", fin.toFixed(2));
    badge.setAttribute("transform", `translate(470 74) scale(${(.6 + .4 * fin).toFixed(2)})`);
    fill.style.setProperty("--f", (st / 3 + (st < 3 ? t / 3 : 0)).toFixed(3));
    pbar.style.transform = `scaleX(${p})`;
    if (st !== step) {
      step = st;
      psBtns.forEach((b, i) => { b.classList.toggle("on", i === st); b.classList.toggle("done", i < st); b.setAttribute("aria-current", i === st ? "step" : "false"); });
      detail.innerHTML = `<p>${PLAN[st].d}</p>`;
      label.textContent = PLAN[st].lb;
      $("span", nextBtn).textContent = st === 3 ? "Conhecer a Dra." : "Próxima etapa";
    }
  }
  const plan = $("#invisalign");
  let tw = null;
  function tweenTo(target, dur = 1600) {
    cancelAnimationFrame(tw);
    if (RM) return setP(target);
    const from = p, t0 = performance.now();
    const f = now => { const k = clamp((now - t0) / dur); setP(from + (target - from) * ease(k)); if (k < 1) tw = requestAnimationFrame(f); };
    tw = requestAnimationFrame(f);
  }
  const span = () => plan.offsetHeight - innerHeight;
  function goStep(i) {
    if (DESK.matches) {
      const top = plan.getBoundingClientRect().top + scrollY;
      scrollToY(top + span() * ((i + .62) / 4));
    } else tweenTo((i + .62) / 4);
  }
  psBtns.forEach((b, i) => b.addEventListener("click", () => goStep(i)));
  nextBtn.addEventListener("click", () => step >= 3 ? scrollToEl($("#sobre")) : goStep(step + 1));
  scrollHooks.push(() => {
    if (!DESK.matches) return;
    const r = plan.getBoundingClientRect();
    setP(-r.top / Math.max(1, span()));
  });
  setP(DESK.matches ? 0 : .02);
  if (!DESK.matches && !RM) {
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { tweenTo(.2, 2200); io.disconnect(); } }, { threshold: .5 });
    io.observe($("#planFig"));
  }
  DESK.addEventListener("change", () => { setP(DESK.matches ? 0 : .2); onScroll(); });
  planAPI = { T };
});

/* ---------- Sobre: troca de fotos ---------- */
safe("sobre", () => {
  const box = $("#abCycle"), imgs = $$("img", box), dots = $(".ab-dots", box);
  let i = 0, timer = null, inView = false, hold = false;
  dots.innerHTML = imgs.map((im, k) => `<button type="button" aria-label="Mostrar foto ${k + 1} de ${imgs.length}" aria-current="${k === 0}"></button>`).join("");
  const db = $$("button", dots);
  function show(k) {
    if (k === i) return;
    imgs[i].classList.remove("on"); imgs[i].classList.add("out");
    const prev = imgs[i];
    setTimeout(() => prev.classList.remove("out"), 1200);
    i = k; imgs[i].classList.add("on");
    db.forEach((b, j) => b.setAttribute("aria-current", j === i));
  }
  db.forEach((b, k) => b.addEventListener("click", () => { show(k); restart(); }));
  const tick = () => { if (inView && !hold) show((i + 1) % imgs.length); };
  const restart = () => { clearInterval(timer); if (!RM) timer = setInterval(tick, 4800); };
  box.addEventListener("pointerenter", () => hold = true); box.addEventListener("pointerleave", () => hold = false);
  box.addEventListener("focusin", () => hold = true); box.addEventListener("focusout", () => hold = false);
  new IntersectionObserver(es => { inView = es[0].isIntersecting; }, { threshold: .3 }).observe(box);
  restart();
});

/* ---------- Antes e depois ---------- */
safe("resultados", () => {
  const cmp = $("#cmp"), handle = $("#cmpHandle");
  let val = 50, intro = null, dragging = false;
  function set(v) {
    val = clamp(v, 0, 100);
    cmp.style.setProperty("--p", val + "%");
    handle.setAttribute("aria-valuenow", Math.round(val));
    handle.setAttribute("aria-valuetext", `${Math.round(val)}% mostrando o antes`);
  }
  const fromX = x => { const r = cmp.getBoundingClientRect(); return ((x - r.left) / r.width) * 100; };
  cmp.addEventListener("pointerdown", e => {
    if (e.button !== 0) return;
    cancelAnimationFrame(intro); dragging = true;
    cmp.setPointerCapture(e.pointerId); cmp.classList.add("drag"); set(fromX(e.clientX));
  });
  cmp.addEventListener("pointermove", e => { if (dragging) set(fromX(e.clientX)); });
  const end = () => { dragging = false; cmp.classList.remove("drag"); };
  cmp.addEventListener("pointerup", end); cmp.addEventListener("pointercancel", end);
  handle.addEventListener("keydown", e => {
    const k = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5, PageDown: -20, PageUp: 20 }[e.key];
    if (k) { e.preventDefault(); cancelAnimationFrame(intro); set(val + k); }
    if (e.key === "Home") { e.preventDefault(); set(0); }
    if (e.key === "End") { e.preventDefault(); set(100); }
  });
  set(50);
  if (!RM) {
    const io = new IntersectionObserver(es => {
      if (!es[0].isIntersecting) return; io.disconnect();
      const keys = [50, 78, 22, 50], dur = 2600, t0 = performance.now() + 500;
      const f = now => {
        const k = clamp((now - t0) / dur), seg = Math.min(2, Math.floor(k * 3)), lt = k * 3 - seg;
        set(keys[seg] + (keys[seg + 1] - keys[seg]) * ease(clamp(lt)));
        if (k < 1) intro = requestAnimationFrame(f);
      };
      intro = requestAnimationFrame(f);
    }, { threshold: .6 });
    io.observe(cmp);
  }
  // galeria
  const tabs = $$('.res-tabs [role="tab"]'), track = $("#resTrack"), prev = $("#resPrev"), next = $("#resNext"), tl = $(".res-tabs");
  const pill = document.createElement("span"); pill.className = "pill"; tl.prepend(pill);
  let cur = 0;
  function go(i) {
    cur = clamp(i, 0, tabs.length - 1);
    track.style.transform = `translateX(${-cur * 100}%)`;
    tabs.forEach((t, j) => { t.setAttribute("aria-selected", j === cur); t.tabIndex = j === cur ? 0 : -1; });
    $$(".res-slide").forEach((s, j) => s.setAttribute("aria-hidden", j !== cur));
    $("#cmpHandle").tabIndex = cur === 0 ? 0 : -1;
    pill.style.left = tabs[cur].offsetLeft + "px"; pill.style.width = tabs[cur].offsetWidth + "px";
    prev.disabled = cur === 0; next.disabled = cur === tabs.length - 1;
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => go(i));
    t.addEventListener("keydown", e => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); const n = (i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length; go(n); tabs[n].focus(); }
    });
  });
  prev.addEventListener("click", () => go(cur - 1)); next.addEventListener("click", () => go(cur + 1));
  addEventListener("resize", () => go(cur));
  document.fonts && document.fonts.ready.then(() => go(cur));
  go(0);
});

/* ---------- Experiência (storytelling com imagem fixa) ---------- */
safe("experiencia", () => {
  const steps = $$("#xpSteps .xp-step"), layers = $$("#xpFrame .xp-l"), num = $("#xpNum"), xbar = $("#xpBar");
  const vid = $("#xpVid"), vbtn = $("#xpPlay");
  let cur = 0, userPaused = false;
  function set(i) {
    if (i === cur) return; cur = i;
    layers.forEach((l, j) => l.classList.toggle("on", j <= i));
    steps.forEach((s, j) => s.classList.toggle("on", j === i));
    num.textContent = i + 1;
    xbar.style.transform = `scaleX(${(i + 1) / steps.length})`;
    vbtn.hidden = i !== 3;
    if (i === 3 && !RM && !userPaused) vid.play().catch(() => {}); else if (i !== 3) vid.pause();
  }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) set(steps.indexOf(e.target)); }), { rootMargin: "-45% 0px -45% 0px" });
  steps.forEach(s => io.observe(s));
  const syncBtn = () => { vbtn.innerHTML = `<svg><use href="#i-${vid.paused ? "play" : "pause"}"/></svg>`; vbtn.setAttribute("aria-label", vid.paused ? "Reproduzir vídeo" : "Pausar vídeo"); };
  vbtn.addEventListener("click", () => { if (vid.paused) { userPaused = false; vid.play().catch(() => {}); } else { userPaused = true; vid.pause(); } });
  vid.addEventListener("play", syncBtn); vid.addEventListener("pause", syncBtn); syncBtn();
});

/* ---------- Carrossel de conteúdos ---------- */
safe("carrossel", () => {
  const POSTS = [["post2", "Contexto e duração do sintoma importam"], ["post4", "Seu dente dói quando você toma algo gelado?"], ["post3", "Cárie ou problema no dente"], ["post9", "Selante não é restauração"], ["post13", "Avaliação antes da toxina botulínica"], ["post6", "Como funciona o microagulhamento"], ["post12", "Escovação e fio dental"], ["post16", "Não quero só corrigir o que você vê no espelho"]];
  const car = $("#car");
  car.innerHTML = POSTS.map(([f, t]) => `<a class="card" href="https://www.instagram.com/dra_fernandasales" target="_blank" rel="noopener" draggable="false"><img src="img/${f}.jpg" alt="${t}" loading="lazy" draggable="false"><span class="cap"><span>${t}</span><svg><use href="#i-ig"/></svg></span></a>`).join("");
  const prev = $("#carPrev"), next = $("#carNext"), cbar = $("#carBar");
  const stepW = () => { const c = car.firstElementChild; return c.offsetWidth + 18; };
  const by = d => car.scrollBy({ left: d * stepW(), behavior: RM ? "auto" : "smooth" });
  prev.addEventListener("click", () => by(-1)); next.addEventListener("click", () => by(1));
  car.addEventListener("keydown", e => { if (e.key === "ArrowRight") { e.preventDefault(); by(1); } if (e.key === "ArrowLeft") { e.preventDefault(); by(-1); } });
  function upd() {
    const max = car.scrollWidth - car.clientWidth;
    prev.disabled = car.scrollLeft < 4; next.disabled = car.scrollLeft > max - 4;
    const w = car.clientWidth / car.scrollWidth;
    cbar.style.width = w * 100 + "%"; cbar.style.left = (max > 0 ? (car.scrollLeft / max) * (1 - w) : 0) * 100 + "%";
  }
  car.addEventListener("scroll", () => requestAnimationFrame(upd), { passive: true });
  addEventListener("resize", upd); addEventListener("load", upd); upd();
  // arraste com mouse (toque usa a rolagem nativa)
  let down = false, sx = 0, sl = 0, moved = false, vx = 0, lx = 0, lt = 0;
  car.addEventListener("pointerdown", e => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    down = true; moved = false; sx = lx = e.clientX; sl = car.scrollLeft; lt = performance.now(); vx = 0;
  });
  addEventListener("pointermove", e => {
    if (!down) return;
    const dx = e.clientX - sx;
    if (!moved && Math.abs(dx) > 5) { moved = true; car.classList.add("dragging"); }
    if (moved) { car.scrollLeft = sl - dx; const now = performance.now(); vx = (e.clientX - lx) / Math.max(1, now - lt); lx = e.clientX; lt = now; }
  });
  addEventListener("pointerup", () => {
    if (!down) return; down = false;
    if (!moved) return;
    const target = car.scrollLeft - vx * 260;
    car.classList.remove("dragging");
    const w = stepW(), idx = Math.round(target / w);
    car.scrollTo({ left: idx * w, behavior: RM ? "auto" : "smooth" });
    setTimeout(() => moved = false, 60);
  });
  car.addEventListener("click", e => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
  car.addEventListener("dragstart", e => e.preventDefault());
  car.addEventListener("wheel", e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) e.stopPropagation(); }, { passive: true });
});

/* ---------- Agendamento em etapas ---------- */
let bookTreatment = null;
safe("agendamento", () => {
  const OPTS = [["Invisalign", "i-aligner"], ["Aparelho ortodôntico", "i-brace"], ["Ortodontia infantil", "i-kid"], ["Lentes em resina", "i-veneer"], ["Harmonização orofacial", "i-face"], ["Prevenção e avaliação geral", "i-shield"], ["Ainda não sei", "i-chat"]];
  $("#tratOpts").innerHTML = OPTS.map(([n, ic], i) => `<input type="radio" name="trat" id="t${i}" value="${n}"><label for="t${i}" class="opt${i === OPTS.length - 1 ? " wide" : ""}"><svg><use href="#${ic}"/></svg><b>${n}</b></label>`).join("");
  const form = $("#wiz"), body = $("#wizBody"), panes = $$(".wiz-pane", form), lis = $$(".wiz-steps li", form);
  const back = $("#wizBack"), next = $("#wizNext"), send = $("#wizSend"), nome = $("#nome"), msg = $("#msg"), sum = $("#sum");
  const val = n => (form.querySelector(`[name="${n}"]:checked`) || {}).value || "";
  let step = 0;
  const err = (i, t) => { $("#err" + i).textContent = t || ""; $("#err" + i).style.color = ""; };
  function valid(i) {
    if (i === 0 && !val("trat")) { err(0, "Escolha um tratamento para continuar."); return false; }
    if (i === 1 && !val("uni")) { err(1, "Escolha uma unidade."); return false; }
    if (i === 1 && !val("per")) { err(1, "Escolha o melhor período."); return false; }
    err(i); return true;
  }
  function message() {
    const n = nome.value.trim(), m = msg.value.trim();
    let t = `Olá, Dra. Fernanda! ${n ? `Meu nome é ${n}. ` : ""}Vim pelo site e gostaria de agendar uma avaliação para ${val("quem")}.\n\nTratamento: ${val("trat")}\nUnidade: ${val("uni")}\nMelhor período: ${val("per")}`;
    if (m) t += `\n\n${m}`;
    return t;
  }
  function renderSum() {
    const rows = [["Para", val("quem") === "mim" ? "Mim" : "Meu filho(a)", 0], ["Tratamento", val("trat"), 0], ["Unidade", val("uni"), 1], ["Período", val("per"), 1]];
    sum.innerHTML = rows.map(([k, v, s]) => `<div><span>${k}</span><b>${v || "-"}<button type="button" data-go="${s}">Editar</button></b></div>`).join("");
    $$("[data-go]", sum).forEach(b => b.addEventListener("click", () => go(+b.dataset.go)));
    send.href = waLink(message());
  }
  function go(n, focus = true) {
    if (n === step) return;
    if (n > step) for (let i = step; i < n; i++) if (!valid(i)) { go(i, false); return; }
    const dir = n > step ? "in-r" : "in-l";
    const h0 = body.offsetHeight;
    panes[step].classList.remove("on", "in-r", "in-l");
    step = n;
    const p = panes[step];
    p.classList.add("on");
    if (!RM) { p.classList.remove("in-r", "in-l"); void p.offsetWidth; p.classList.add(dir); }
    const h1 = body.offsetHeight;
    if (!RM && h0 !== h1) {
      body.style.height = h0 + "px"; void body.offsetHeight; body.style.height = h1 + "px";
      setTimeout(() => body.style.height = "", 520);
    }
    lis.forEach((l, i) => { l.classList.toggle("on", i === step); l.classList.toggle("done", i < step); });
    back.hidden = step === 0; next.hidden = step === 2; send.hidden = step !== 2;
    if (step === 2) renderSum();
    if (focus) { const f = step === 2 ? nome : p.querySelector("input:checked, input"); f && f.focus({ preventScroll: true }); }
  }
  next.addEventListener("click", () => go(step + 1));
  back.addEventListener("click", () => go(step - 1));
  form.addEventListener("change", e => { if (e.target.name) err(step); if (step === 2) renderSum(); });
  form.addEventListener("submit", e => e.preventDefault());
  [nome, msg].forEach(f => { const s = () => f.parentElement.classList.toggle("has", f.value.length > 0); f.addEventListener("input", s); f.addEventListener("change", s); s(); });
  nome.addEventListener("input", () => { nome.parentElement.classList.toggle("valid", nome.value.trim().length >= 2); nome.parentElement.classList.remove("bad"); err(2); renderSum(); });
  msg.addEventListener("input", renderSum);
  send.addEventListener("click", e => {
    if (nome.value.trim().length < 2) { e.preventDefault(); nome.parentElement.classList.add("bad"); err(2, "Informe seu nome para enviarmos a mensagem."); nome.focus(); return; }
    send.href = waLink(message());
    setTimeout(() => { $("#err2").textContent = "Abrimos o WhatsApp com a sua mensagem pronta."; $("#err2").style.color = "#1f8f4e"; }, 200);
  });
  bookTreatment = name => {
    const r = form.querySelector(`[name="trat"][value="${name}"]`);
    if (r) r.checked = true;
    err(0);
    if (step !== 1) { if (step === 0) go(1, false); else go(1, false); }
  };
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-book]");
    if (!b) return;
    bookTreatment(b.dataset.book);
  });
});

/* ---------- FAQ com abertura suave ---------- */
safe("faq", () => {
  if (RM) return;
  $$(".faq details").forEach(d => {
    const s = $("summary", d), a = $(".ans", d);
    let anim = null;
    s.addEventListener("click", e => {
      e.preventDefault();
      anim && anim.cancel();
      if (d.open) {
        anim = a.animate([{ height: a.offsetHeight + "px", opacity: 1 }, { height: "0px", opacity: 0 }], { duration: 420, easing: "cubic-bezier(.65,0,.35,1)" });
        anim.onfinish = () => { d.open = false; anim = null; };
      } else {
        d.open = true;
        const h = a.offsetHeight;
        anim = a.animate([{ height: "0px", opacity: 0 }, { height: h + "px", opacity: 1 }], { duration: 520, easing: "cubic-bezier(.22,1,.36,1)" });
        anim.onfinish = () => anim = null;
      }
    });
  });
});

/* ---------- Botões magnéticos e cursor contextual ---------- */
function bindMagnetic(scope = document) {
  if (!FINE || RM) return;
  $$("[data-magnetic]", scope).forEach(b => {
    if (b.dataset.magBound) return; b.dataset.magBound = 1;
    b.addEventListener("pointermove", e => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .18}px, ${(e.clientY - r.top - r.height / 2) * .3}px)`;
    });
    b.addEventListener("pointerleave", () => { b.style.transition = "transform .6s cubic-bezier(.22,1,.36,1), color .35s, border-color .35s"; b.style.transform = ""; setTimeout(() => b.style.transition = "", 600); });
  });
}
bindMagnetic();
safe("cursor", () => {
  if (!FINE || RM) return;
  const cc = $("#cueCursor");
  let x = 0, y = 0, tx = 0, ty = 0, raf = null;
  const loop = () => { x += (tx - x) * .25; y += (ty - y) * .25; cc.style.left = x + "px"; cc.style.top = y + "px"; raf = Math.abs(tx - x) + Math.abs(ty - y) > .3 ? requestAnimationFrame(loop) : null; };
  $$("[data-cue]").forEach(el => {
    el.addEventListener("pointerenter", e => { cc.textContent = el.dataset.cue; x = tx = e.clientX; y = ty = e.clientY; loop(); cc.classList.add("on"); });
    el.addEventListener("pointermove", e => { tx = e.clientX; ty = e.clientY; if (!raf) raf = requestAnimationFrame(loop); });
    el.addEventListener("pointerleave", () => cc.classList.remove("on"));
  });
});

/* ---------- Motion (GSAP + ScrollTrigger) ---------- */
if (MOTION) safe("motion", () => {
  const ST = ScrollTrigger;
  const E = "expo.out";

  // HERO
  const h1 = $("#heroTitle"), words = splitWords(h1);
  gsap.set(h1, { opacity: 1 });
  const tl = gsap.timeline({ defaults: { ease: E } });
  tl.from(header, { yPercent: -100, duration: 1, clearProps: "transform" }, 0)
    .to(".hero-pic .arch", { clipPath: "inset(0% 0 0 0)", duration: 1.6, ease: "expo.inOut" }, 0)
    .from(".hero-pic .arch img", { scale: 1.3, duration: 2.2 }, 0)
    .to(".arch-line path", { strokeDashoffset: 0, duration: 2.2, ease: "power2.inOut" }, .5)
    .fromTo(".hero [data-hero]:first-child", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 1 }, .2)
    .fromTo(words, { yPercent: 115, rotate: 4 }, { yPercent: 0, rotate: 0, duration: 1.3, stagger: .07 }, .25)
    .fromTo(".hero .lead, .hero .cta", { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 1.1, stagger: .12 }, .75)
    .fromTo(".creds li", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 1, stagger: .1 }, 1)
    .fromTo(".hero-pic .tag", { opacity: 0, scale: .85, y: 20 }, { opacity: 1, scale: 1, y: 0, duration: 1, stagger: .18, ease: "back.out(1.6)" }, 1.2)
    .fromTo(".scroll-cue", { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .8 }, 1.7);
  gsap.to(".hero-pic .tag", { yPercent: -10, duration: 3.2, ease: "sine.inOut", yoyo: true, repeat: -1, stagger: .7, delay: 2.2 });
  // parallax do hero ao rolar
  gsap.to(".hero-pic .arch img", { yPercent: -14, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
  gsap.to(".hero-txt", { y: -60, opacity: .35, ease: "none", scrollTrigger: { trigger: hero, start: "40% top", end: "bottom top", scrub: true } });
  gsap.to(".hero-mono", { rotate: -12, y: -80, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
  // profundidade com o mouse
  if (FINE) {
    const layers = $$("[data-depth]", $("#heroPic")).map(el => ({ d: +el.dataset.depth, x: gsap.quickTo(el, "x", { duration: 1.2, ease: "power3" }), y: gsap.quickTo(el, "y", { duration: 1.2, ease: "power3" }) }));
    hero.addEventListener("pointermove", e => {
      const mx = e.clientX / innerWidth - .5, my = e.clientY / innerHeight - .5;
      layers.forEach(l => { l.x(mx * l.d * 36); l.y(my * l.d * 26); });
    });
    hero.addEventListener("pointerleave", () => layers.forEach(l => { l.x(0); l.y(0); }));
  }

  // contadores
  $$("[data-count]").forEach(el => {
    const end = +el.dataset.count, o = { v: 0 };
    el.textContent = "0";
    gsap.to(o, { v: end, duration: 1.8, ease: "power3.out", onUpdate: () => el.textContent = Math.round(o.v), scrollTrigger: { trigger: el, start: "top 90%", once: true } });
  });

  // títulos por palavra
  $$("[data-split]").forEach(el => {
    const w = splitWords(el); gsap.set(el, { opacity: 1 });
    gsap.fromTo(w, { yPercent: 115 }, { yPercent: 0, duration: 1.2, ease: E, stagger: .06, scrollTrigger: { trigger: el, start: "top 88%", once: true } });
  });
  // revelações simples e em grupo
  $$("[data-reveal]").forEach(el => gsap.fromTo(el, { opacity: 0, y: 36 }, { opacity: 1, y: 0, duration: 1.1, ease: E, scrollTrigger: { trigger: el, start: "top 90%", once: true } }));
  $$("[data-stagger]").forEach(el => gsap.fromTo(el.children, { opacity: 0, y: 32 }, { opacity: 1, y: 0, duration: 1, ease: E, stagger: .09, scrollTrigger: { trigger: el, start: "top 88%", once: true } }));
  // imagens com revelação progressiva
  $$("[data-img-reveal]").forEach(el => {
    gsap.to(el, { clipPath: "inset(0% 0 0 0)", duration: 1.5, ease: "expo.inOut", scrollTrigger: { trigger: el, start: "top 85%", once: true } });
    const im = $("img", el);
    if (im && !im.dataset.parallax) gsap.from(im, { scale: 1.25, duration: 2, ease: E, scrollTrigger: { trigger: el, start: "top 85%", once: true } });
  });
  // parallax em fotos
  $$("[data-parallax]").forEach(im => {
    const v = +im.dataset.parallax || -10;
    gsap.fromTo(im, { yPercent: v }, { yPercent: 0, ease: "none", scrollTrigger: { trigger: im.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
  });

  // cards de tratamento
  gsap.fromTo(".sc", { opacity: 0, y: 50, rotateX: -10 }, { opacity: 1, y: 0, rotateX: 0, duration: 1.1, ease: E, stagger: .08, clearProps: "transform", scrollTrigger: { trigger: "#specGrid", start: "top 85%", once: true } });
  gsap.fromTo(".spec-panel", { opacity: 0, x: 40 }, { opacity: 1, x: 0, duration: 1.2, ease: E, scrollTrigger: { trigger: "#specGrid", start: "top 80%", once: true } });

  // planejamento: entrada da ilustração
  gsap.fromTo("#planFig", { opacity: 0, scale: .92, y: 40 }, { opacity: 1, scale: 1, y: 0, duration: 1.4, ease: E, scrollTrigger: { trigger: "#invisalign", start: "top 75%", once: true } });
  gsap.fromTo("#pTeeth .ti", { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: .9, ease: "back.out(1.8)", stagger: { each: .05, from: "center" }, scrollTrigger: { trigger: "#invisalign", start: "top 65%", once: true } });
  gsap.fromTo(".hs", { scale: 0 }, { scale: 1, duration: .7, ease: "back.out(2)", stagger: .15, delay: .6, clearProps: "transform", scrollTrigger: { trigger: "#invisalign", start: "top 60%", once: true } });
  gsap.fromTo(".plan-steps li, .plan-detail, .plan-next", { opacity: 0, x: -24 }, { opacity: 1, x: 0, duration: 1, ease: E, stagger: .08, scrollTrigger: { trigger: "#invisalign", start: "top 70%", once: true } });

  // sobre: palavra gigante e citação lida ao rolar
  gsap.fromTo(".about-word", { xPercent: -42 }, { xPercent: -58, ease: "none", scrollTrigger: { trigger: "#sobre", start: "top bottom", end: "bottom top", scrub: true } });
  gsap.fromTo(".ab-cycle", { yPercent: 14 }, { yPercent: -6, ease: "none", scrollTrigger: { trigger: "#sobre", start: "top bottom", end: "bottom top", scrub: true } });
  const q = $("#quote");
  const qText = q.textContent; q.setAttribute("aria-label", qText);
  q.innerHTML = qText.split(" ").map(w => `<span class="qw" aria-hidden="true">${w}</span>`).join(" ");
  gsap.fromTo($$(".qw", q), { opacity: .15 }, { opacity: 1, ease: "none", stagger: .1, scrollTrigger: { trigger: q, start: "top 80%", end: "bottom 45%", scrub: true } });

  // experiência: seção escura "sobe" com cantos arredondados
  gsap.fromTo(".xp", { clipPath: "inset(0% 3.5% 0% 3.5% round 48px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none", scrollTrigger: { trigger: ".xp", start: "top bottom", end: "top 25%", scrub: true } });
  gsap.fromTo("#closing", { scale: .92, borderRadius: "64px" }, { scale: 1, borderRadius: "36px", ease: "none", scrollTrigger: { trigger: "#closing", start: "top bottom", end: "center center", scrub: true } });

  // carrossel
  gsap.fromTo("#car .card", { opacity: 0, x: 90 }, { opacity: 1, x: 0, duration: 1.2, ease: E, stagger: .08, scrollTrigger: { trigger: "#car", start: "top 85%", once: true } });

  addEventListener("load", () => ST.refresh());
  document.fonts && document.fonts.ready.then(() => ST.refresh());
});

onScroll();
})();
