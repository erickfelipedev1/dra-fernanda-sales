/* Dra. Maria Fernanda Sales · interações e motion
   As mecânicas (trilhos, slider, agendamento, storytelling) funcionam sem bibliotecas.
   GSAP + ScrollTrigger + Lenis adicionam o motion, e só sem prefers-reduced-motion. */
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

/* ---------- Rolagem suave ---------- */
let lenis = null;
if (!RM && FINE && window.Lenis) {
  lenis = new Lenis({ lerp: .075, smoothWheel: true, wheelMultiplier: .9 });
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
const hh = () => parseFloat(getComputedStyle(root).getPropertyValue("--hh")) || 84;
const scrollToY = y => lenis ? lenis.scrollTo(y, { duration: 1.6 }) : window.scrollTo({ top: y, behavior: RM ? "auto" : "smooth" });
const scrollToEl = el => {
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset: el.id === "inicio" ? 0 : -hh() + 1, duration: 1.6 });
  else el.scrollIntoView({ behavior: RM ? "auto" : "smooth", block: "start" });
};
document.addEventListener("click", e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const id = a.getAttribute("href");
  if (id.length < 2) return;
  const el = document.getElementById(id.slice(1));
  if (!el) return;
  e.preventDefault();
  closeMenu();
  scrollToEl(el);
  history.replaceState(null, "", id);
});

/* ---------- Cabeçalho, progresso, WhatsApp flutuante, link ativo ---------- */
const header = $("#header"), bar = $("#progressBar"), waF = $("#waFloat"), hero = $("#inicio");
const navLinks = $$(".links a");
const secs = navLinks.map(a => document.getElementById(a.getAttribute("href").slice(1)));
let lastY = scrollY, menuOpen = false, ticking = false;
const scrollHooks = [];
function onScroll() {
  const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
  bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  header.classList.toggle("scrolled", y > 30);
  if (!menuOpen) header.classList.toggle("hide", y > lastY + 2 && y > 600);
  if (y < lastY - 2) header.classList.remove("hide");
  lastY = y;
  waF.classList.toggle("show", y > hero.offsetHeight * .6);
  let act = 0;
  secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * .45) act = i; });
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
  setTimeout(() => { const f = $("#mnav nav a"); f && f.focus(); }, 350);
}
function closeMenu() {
  if (!menuOpen) return;
  menuOpen = false; mnav.classList.remove("open");
  menuBtn.setAttribute("aria-expanded", "false"); menuBtn.setAttribute("aria-label", "Abrir menu");
  lenis && lenis.start(); document.body.style.overflow = "";
  setTimeout(() => { if (!menuOpen) mnav.hidden = true; }, RM ? 0 : 900);
}
menuBtn.addEventListener("click", () => menuOpen ? (closeMenu(), menuBtn.focus()) : openMenu());
addEventListener("keydown", e => { if (e.key === "Escape" && menuOpen) { closeMenu(); menuBtn.focus(); } });

/* ---------- Diálogos (agendamento, tratamento, vídeo) ---------- */
function openDlg(d) {
  if (d.open) return;
  closeMenu();
  d.showModal();
  lenis && lenis.stop();
  requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add("show")));
}
function closeDlg(d) {
  if (!d.open) return;
  d.classList.remove("show");
  const v = $("video", d); v && v.pause();
  setTimeout(() => { d.close(); if (!$$("dialog[open]").length) lenis && lenis.start(); }, RM ? 0 : 650);
}
$$("dialog").forEach(d => {
  d.addEventListener("cancel", e => { e.preventDefault(); closeDlg(d); });
  d.addEventListener("click", e => { if (e.target === d || e.target.closest("[data-close]")) closeDlg(d); });
});
$("#openVideo").addEventListener("click", () => { const d = $("#vidDlg"); openDlg(d); const v = $("#modalVid"); v.play().catch(() => {}); });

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

/* ---------- Trilho arrastável (tratamentos e conteúdos) ---------- */
function makeRail(track, prev, next, barEl) {
  const gap = () => parseFloat(getComputedStyle(track).columnGap) || 16;
  const stepW = () => (track.firstElementChild ? track.firstElementChild.offsetWidth : 200) + gap();
  const by = d => track.scrollBy({ left: d * stepW(), behavior: RM ? "auto" : "smooth" });
  prev && prev.addEventListener("click", () => by(-1));
  next && next.addEventListener("click", () => by(1));
  track.addEventListener("keydown", e => { if (e.key === "ArrowRight") { e.preventDefault(); by(1); } if (e.key === "ArrowLeft") { e.preventDefault(); by(-1); } });
  function upd() {
    const max = track.scrollWidth - track.clientWidth;
    if (prev) prev.disabled = track.scrollLeft < 4;
    if (next) next.disabled = track.scrollLeft > max - 4;
    if (barEl) { const w = track.clientWidth / track.scrollWidth; barEl.style.width = w * 100 + "%"; barEl.style.left = (max > 0 ? track.scrollLeft / max * (1 - w) : 0) * 100 + "%"; }
  }
  track.addEventListener("scroll", () => requestAnimationFrame(upd), { passive: true });
  addEventListener("resize", upd); addEventListener("load", upd); upd();
  // arraste com inércia no mouse; o toque usa a rolagem nativa
  let down = false, sx = 0, sl = 0, moved = false, vx = 0, lx = 0, lt = 0, raf = null;
  track.addEventListener("pointerdown", e => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    cancelAnimationFrame(raf);
    down = true; moved = false; sx = lx = e.clientX; sl = track.scrollLeft; lt = performance.now(); vx = 0;
  });
  addEventListener("pointermove", e => {
    if (!down) return;
    const dx = e.clientX - sx;
    if (!moved && Math.abs(dx) > 5) { moved = true; track.classList.add("dragging"); }
    if (moved) { track.scrollLeft = sl - dx; const now = performance.now(); vx = .8 * vx + .2 * (e.clientX - lx) / Math.max(1, now - lt); lx = e.clientX; lt = now; }
  });
  addEventListener("pointerup", () => {
    if (!down) return; down = false;
    if (!moved) return;
    let v = -vx * 16;
    const glide = () => {
      track.scrollLeft += v; v *= .92;
      if (Math.abs(v) > .4) raf = requestAnimationFrame(glide);
      else { track.classList.remove("dragging"); const w = stepW(); track.scrollTo({ left: Math.round(track.scrollLeft / w) * w, behavior: RM ? "auto" : "smooth" }); }
    };
    raf = requestAnimationFrame(glide);
    setTimeout(() => moved = false, 60);
  });
  track.addEventListener("click", e => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
  track.addEventListener("dragstart", e => e.preventDefault());
  track.addEventListener("wheel", e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) e.stopPropagation(); }, { passive: true });
  return { upd };
}

/* ---------- Tratamentos ---------- */
const TREAT = [
  { n: "Invisalign", ic: "i-aligner", s: "Alinhadores transparentes, planejados digitalmente.",
    d: "Alinhadores transparentes e removíveis, feitos sob medida e planejados digitalmente. Você vê a simulação do movimento dos dentes antes de começar.",
    li: ["Dentes desalinhados ou com espaços", "Quem quer discrição no dia a dia", "Adolescentes e adultos"] },
  { n: "Aparelho ortodôntico", ic: "i-brace", s: "Alinhamento e mordida com acompanhamento de especialista.",
    d: "Correção do alinhamento e da mordida com aparelho, com cada manutenção acompanhada por especialista em Ortodontia.",
    li: ["Mordida cruzada, aberta ou profunda", "Dentes apinhados ou com espaços", "Casos em que o aparelho é a melhor indicação"] },
  { n: "Ortodontia infantil", ic: "i-kid", s: "Crescimento e mordida acompanhados na fase certa.",
    d: "Acompanhamento do crescimento e da mordida da criança, para tratar cedo o que pode ser corrigido na fase certa.",
    li: ["Primeira avaliação por volta dos 7 anos", "Hábitos como chupeta e respiração pela boca", "Mordidas que podem ser corrigidas cedo"] },
  { n: "Lentes em resina", ic: "i-veneer", s: "Forma, cor e proporção ajustadas em consultório.",
    d: "Ajuste de forma, cor e proporção dos dentes, feito em consultório e planejado para combinar com o seu rosto.",
    li: ["Dentes pequenos, desgastados ou com espaços", "Harmonia de cor e formato do sorriso", "Geralmente com pouco ou nenhum desgaste"] },
  { n: "Harmonização orofacial", ic: "i-face", s: "Toxina, preenchimento e microagulhamento sob medida.",
    d: "Toxina botulínica, preenchimento e microagulhamento, indicados a partir da sua anatomia, musculatura e movimentos.",
    li: ["Linhas de expressão", "Contorno e volume dos lábios", "Textura e qualidade da pele"] },
  { n: "Prevenção", form: "Prevenção e avaliação geral", ic: "i-shield", s: "Selantes, sensibilidade e higiene, antes de sentir dor.",
    d: "Selantes, cuidado com a sensibilidade e orientação de higiene, para cuidar da saúde bucal antes de sentir dor.",
    li: ["Selantes para crianças", "Sensibilidade ao frio", "Orientação de escovação e fio dental"] }
];
safe("tratamentos", () => {
  const track = $("#specTrack");
  track.innerHTML = TREAT.map((t, i) => `
   <button class="tc" type="button" data-i="${i}" aria-haspopup="dialog">
    <span class="halo" aria-hidden="true"></span>
    <svg class="ill" aria-hidden="true"><use href="#${t.ic}"/></svg>
    <span class="tc-b"><span><h3>${t.n}</h3><span class="tc-d">${t.s}</span></span><span class="go" aria-hidden="true"><svg><use href="#i-arrow"/></svg></span></span>
   </button>`).join("");
  makeRail(track, $("#specPrev"), $("#specNext"));
  const dlg = $("#tratDlg"), body = $("#tratBody");
  $$(".tc", track).forEach(c => {
    c.addEventListener("click", () => {
      const t = TREAT[+c.dataset.i];
      body.innerHTML = `<div class="trat">
        <svg class="ill" aria-hidden="true"><use href="#${t.ic}"/></svg>
        <p class="eyebrow">Tratamento</p><h3 id="tratTitle">${t.n}</h3><p>${t.d}</p>
        <h4>Indicado para</h4><ul>${t.li.map(l => `<li><svg><use href="#i-check"/></svg><span>${l}</span></li>`).join("")}</ul>
        <div class="cta"><button class="btn gold" type="button" data-book="${t.form || t.n}"><span>Agendar avaliação</span><svg class="arr"><use href="#i-arrow"/></svg></button>
        <a class="btn ghost" href="${waLink(`Olá, Dra. Fernanda! Vim pelo site e tenho interesse em ${t.n}.`)}" target="_blank" rel="noopener"><svg><use href="#i-wa"/></svg><span>Tirar dúvidas</span></a></div></div>`;
      openDlg(dlg);
    });
    if (FINE && !RM) c.addEventListener("pointermove", e => {
      const r = c.getBoundingClientRect();
      c.style.setProperty("--mx", (e.clientX - r.left) + "px"); c.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  });
});

/* ---------- Planejamento do sorriso ---------- */
const PLAN = [
  { t: "Análise facial e registros", d: "Fotos, radiografias e registros do sorriso mostram a posição de cada dente e a relação com a mordida e a face." },
  { t: "Planejamento digital", d: "O movimento de cada dente é simulado etapa por etapa. Você vê o caminho até o resultado antes de começar." },
  { t: "Alinhadores sob medida", d: "Uso de cerca de 22 horas por dia, com trocas programadas e consultas de acompanhamento." },
  { t: "Resultado previsível", d: "Ao final, a contenção mantém os dentes na nova posição e preserva o resultado conquistado." }
];
const HOTS = [
  { tooth: 5, t: "Movimento planejado", d: "Cada alinhador faz um pequeno movimento programado. A sequência completa é definida no planejamento digital.", up: true },
  { tooth: 2, t: "Attachments", d: "Pequenos relevos na cor do dente que ajudam o alinhador a encaixar e a guiar o movimento, quando indicados." },
  { tooth: 10, t: "Alinhador sob medida", d: "Plástico transparente e removível, feito a partir dos registros do seu sorriso. Você tira para comer e escovar." }
];
safe("planejamento", () => {
  const NS = "http://www.w3.org/2000/svg";
  const teethG = $("#pTeeth"), ghostG = $("#pGhost"), alG = $("#pAligner"), atG = $("#pAttach"), arG = $("#pArrows");
  const scan = $("#pScan"), glow = $("#pGlow"), badge = $("#pBadge");
  const W = 560, H = 480, N = 12, cx = 280, cy = 372, rx = 205, ry = 250;
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const mk = (tag, attrs, parent) => { const el = document.createElementNS(NS, tag); for (const a in attrs) el.setAttribute(a, attrs[a]); parent && parent.appendChild(el); return el; };
  // malha em estilo raio-x
  const wire = $("#pWire");
  for (let k = 0; k < 5; k++) {
    let d = ""; const r1 = rx + 40 + k * 22, r2 = ry + 40 + k * 22;
    for (let s = 0; s <= 48; s++) { const th = Math.PI * (1.02 - 1.04 * s / 48); d += (s ? "L" : "M") + (cx + r1 * Math.cos(th)).toFixed(1) + " " + (cy - r2 * Math.sin(th)).toFixed(1); }
    mk("path", { d, "stroke-width": k ? .6 : 1 }, wire);
  }
  for (let s = 0; s <= 12; s++) { const th = Math.PI * (1 - s / 12); mk("path", { d: `M${(cx + (rx - 70) * Math.cos(th)).toFixed(1)} ${(cy - (ry - 70) * Math.sin(th)).toFixed(1)}L${(cx + (rx + 130) * Math.cos(th)).toFixed(1)} ${(cy - (ry + 130) * Math.sin(th)).toFixed(1)}`, "stroke-width": .5 }, wire); }
  const T = [];
  for (let i = 0; i < N; i++) {
    const th = Math.PI * (.95 - .9 * (i + .5) / N);
    const x = cx + rx * Math.cos(th), y = cy - ry * Math.sin(th);
    const k = Math.abs(i - (N - 1) / 2);
    const w = (k < 1 ? 36 : k < 2 ? 30 : k < 3 ? 28 : 34) * 1.05, h = (k < 1 ? 46 : k < 2 ? 40 : k < 3 ? 44 : 36) * 1.05;
    const rot = -(th * 180 / Math.PI - 90);
    const crook = k < 3 ? 1.4 : .7;
    T.push({ x, y, w, h, rot, th, dx: (rnd() - .5) * 26 * crook, dy: (rnd() - .5) * 22 * crook, dr: (rnd() - .5) * 34 * crook });
  }
  const roots = $("#pRoots");
  T.forEach((t, i) => {
    // raízes apontando para fora do arco
    const ox = Math.cos(t.th), oy = -Math.sin(t.th);
    for (const off of [-.22, .22]) {
      const bx = t.x + ox * t.h * .35 - oy * off * t.w, by = t.y + oy * t.h * .35 + ox * off * t.w;
      mk("path", { d: `M${bx.toFixed(1)} ${by.toFixed(1)}q${(ox * 30).toFixed(1)} ${(oy * 30).toFixed(1)} ${(ox * 58).toFixed(1)} ${(oy * 58).toFixed(1)}`, "stroke-width": 1 }, roots);
    }
    const g = mk("g", { class: "tw" }, teethG);
    const inner = mk("g", { class: "ti" }, g);
    mk("rect", { x: -t.w / 2, y: -t.h / 2, width: t.w, height: t.h, rx: t.w / 2.6, fill: "url(#tg)", "fill-opacity": ".92", stroke: "#ffffff", "stroke-opacity": ".6", "stroke-width": "1" }, inner);
    mk("rect", { x: -t.w / 2 + 5, y: -t.h / 2 + 5, width: t.w / 3.2, height: t.h - 16, rx: 4, fill: "#fff", opacity: ".8" }, inner);
    t.g = g;
    const tf = `translate(${t.x.toFixed(1)} ${t.y.toFixed(1)}) rotate(${t.rot.toFixed(1)})`;
    mk("rect", { transform: tf, x: -t.w / 2, y: -t.h / 2, width: t.w, height: t.h, rx: t.w / 2.6, fill: "none", stroke: "#e5c9a8", "stroke-width": "1.2", "stroke-dasharray": "4 4" }, ghostG);
    mk("rect", { transform: tf, x: -t.w / 2 - 5, y: -t.h / 2 - 5, width: t.w + 10, height: t.h + 10, rx: t.w / 2.2, fill: "url(#ag)", stroke: "#cfe2ff", "stroke-opacity": ".8", "stroke-width": "1.2" }, alG);
    if ([2, 4, 7, 9].includes(i)) mk("rect", { transform: tf, x: -5, y: 2, width: 10, height: 8, rx: 2, fill: "#efe2d1", stroke: "#c9a27e", "stroke-width": "1" }, atG);
    if ([1, 4, 6, 9].includes(i)) {
      mk("path", { d: `M${(t.x + t.dx).toFixed(1)} ${(t.y + t.dy).toFixed(1)}L${t.x.toFixed(1)} ${t.y.toFixed(1)}`, stroke: "#e5c9a8", "stroke-width": "1.5", "stroke-linecap": "round" }, arG);
      mk("circle", { cx: t.x.toFixed(1), cy: t.y.toFixed(1), r: 3, fill: "#e5c9a8" }, arG);
    }
  });
  // pontos explicativos
  const hsWrap = $("#hotspots"), pop = $("#pop");
  let openHs = null;
  HOTS.forEach(hd => {
    const t = T[hd.tooth];
    const b = document.createElement("button");
    b.className = "hs"; b.type = "button"; b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", "pop");
    b.setAttribute("aria-label", hd.t + ": ver explicação");
    b.innerHTML = `<svg><use href="#i-plus"/></svg><span class="hs-l">${hd.t}</span>`;
    const px = t.x / W * 100, py = (hd.up ? t.y - t.h : t.y) / H * 100;
    b.style.left = px + "%"; b.style.top = py + "%";
    b.addEventListener("click", e => { e.stopPropagation(); openHs === b ? closePop() : openPop(b, hd, px); });
    hsWrap.appendChild(b);
  });
  function openPop(b, hd, px) {
    if (openHs) openHs.setAttribute("aria-expanded", "false");
    openHs = b; b.setAttribute("aria-expanded", "true");
    $("#popT").textContent = hd.t; $("#popD").textContent = hd.d;
    pop.hidden = false; pop.style.animation = "none"; void pop.offsetWidth; pop.style.animation = "";
    const fig = $("#planFig").getBoundingClientRect(), br = b.getBoundingClientRect();
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    pop.style.left = clamp(br.left - fig.left + (px > 50 ? -pw - 14 : 30), 6, fig.width - pw - 6) + "px";
    pop.style.top = clamp(br.top - fig.top - ph / 2 + 15, 6, fig.height - ph - 6) + "px";
  }
  function closePop() { if (openHs) { openHs.setAttribute("aria-expanded", "false"); openHs.focus({ preventScroll: true }); } openHs = null; pop.hidden = true; }
  $("#popX").addEventListener("click", closePop);
  document.addEventListener("click", e => { if (openHs && !pop.contains(e.target)) closePop(); });
  addEventListener("keydown", e => { if (e.key === "Escape" && openHs) closePop(); });

  // linha do tempo
  const stepsEl = $("#planSteps"), detail = $("#planDetail");
  stepsEl.innerHTML = '<span class="fill"></span>' + PLAN.map((s, i) => `<li><button class="ps" type="button" data-i="${i}"><i></i><span>${s.t}</span></button></li>`).join("");
  const psBtns = $$(".ps", stepsEl), fill = $(".fill", stepsEl);
  let step = -1, p = 0;
  function render(v) {
    p = clamp(v);
    const s = Math.min(p * 4, 3.999), st = Math.floor(s), t = s - st;
    const a = st === 0 ? 0 : st === 1 ? ease(clamp(t * 1.15)) : 1;
    T.forEach(tt => tt.g.setAttribute("transform", `translate(${(tt.x + tt.dx * (1 - a)).toFixed(2)} ${(tt.y + tt.dy * (1 - a)).toFixed(2)}) rotate(${(tt.rot + tt.dr * (1 - a)).toFixed(2)})`));
    scan.setAttribute("transform", `translate(${(-20 + ease(clamp(t * 1.1)) * (W + 60)).toFixed(1)} 0)`);
    scan.setAttribute("opacity", st === 0 ? clamp(Math.sin(t * Math.PI) * 1.4).toFixed(2) : 0);
    ghostG.setAttribute("opacity", st === 1 ? (Math.sin(t * Math.PI) * .9).toFixed(2) : 0);
    arG.setAttribute("opacity", st === 1 ? clamp(1 - t * 1.6).toFixed(2) : st === 0 ? clamp(t * 2 - 1).toFixed(2) : 0);
    const al = st < 2 ? 0 : st === 2 ? ease(clamp(t * 1.4)) : 1;
    alG.setAttribute("opacity", al.toFixed(2));
    alG.setAttribute("transform", `translate(${cx} ${cy - 120}) scale(${(1.05 - .05 * al).toFixed(3)}) translate(${-cx} ${-(cy - 120)})`);
    atG.setAttribute("opacity", st < 2 ? 0 : st === 2 ? ease(clamp(t * 2)).toFixed(2) : 1);
    const fin = st === 3 ? ease(clamp(t * 1.5)) : 0;
    glow.setAttribute("opacity", fin.toFixed(2)); badge.setAttribute("opacity", fin.toFixed(2));
    badge.setAttribute("transform", `translate(478 70) scale(${(.6 + .4 * fin).toFixed(2)})`);
    fill.style.setProperty("--f", (st / 3 + (st < 3 ? t / 3 : 0)).toFixed(3));
    if (st !== step) {
      step = st;
      psBtns.forEach((b, i) => { b.classList.toggle("on", i === st); b.classList.toggle("done", i < st); b.setAttribute("aria-current", i === st ? "step" : "false"); });
      detail.innerHTML = `<p>${PLAN[st].d}</p>`;
    }
  }
  // no desktop a rolagem define o alvo e a ilustração segue com amortecimento
  const plan = $("#invisalign");
  let target = 0, raf = null;
  const span = () => plan.offsetHeight - innerHeight;
  const follow = () => {
    const d = target - p;
    if (Math.abs(d) < .0006) { render(target); raf = null; return; }
    render(p + d * (RM ? 1 : .09));
    raf = requestAnimationFrame(follow);
  };
  const setTarget = v => { target = clamp(v); if (!raf) raf = requestAnimationFrame(follow); };
  function goStep(i) {
    const v = (i + .62) / 4;
    if (DESK.matches) scrollToY(plan.getBoundingClientRect().top + scrollY + span() * v);
    else setTarget(v);
  }
  psBtns.forEach((b, i) => b.addEventListener("click", () => goStep(i)));
  scrollHooks.push(() => { if (DESK.matches) setTarget(-plan.getBoundingClientRect().top / Math.max(1, span())); });
  render(0);
  if (!DESK.matches && !RM) {
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { setTarget(.2); io.disconnect(); } }, { threshold: .5 });
    io.observe($("#planFig"));
  }
  DESK.addEventListener("change", () => { setTarget(DESK.matches ? 0 : .2); onScroll(); });
});

/* ---------- Resultados ---------- */
safe("resultados", () => {
  const cmp = $("#cmp"), handle = $("#cmpHandle");
  let val = 50, intro = null, dragging = false;
  function set(v) {
    val = clamp(v, 0, 100);
    cmp.style.setProperty("--p", val + "%");
    handle.setAttribute("aria-valuenow", Math.round(val));
    handle.setAttribute("aria-valuetext", `${Math.round(val)}% mostrando o antes`);
  }
  const fromX = x => { const r = cmp.getBoundingClientRect(); return (x - r.left) / r.width * 100; };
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
      const keys = [50, 76, 24, 50], dur = 3000, t0 = performance.now() + 600;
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
  const slides = $$(".res-slide"), dots = $("#resDots"), prev = $("#resPrev"), next = $("#resNext");
  const names = ["Comparar antes e depois", "Publicação original"];
  dots.innerHTML = slides.map((s, i) => `<button role="tab" aria-label="${names[i]}" aria-selected="${i === 0}" aria-controls="${s.id}"></button>`).join("");
  const db = $$("button", dots);
  let cur = 0;
  function go(i) {
    cur = clamp(i, 0, slides.length - 1);
    slides.forEach((s, j) => { s.style.transform = `translateX(${-cur * 100}%)`; s.setAttribute("aria-hidden", j !== cur); });
    db.forEach((b, j) => { b.setAttribute("aria-selected", j === cur); b.tabIndex = j === cur ? 0 : -1; });
    handle.tabIndex = cur === 0 ? 0 : -1;
    prev.disabled = cur === 0; next.disabled = cur === slides.length - 1;
  }
  db.forEach((b, i) => {
    b.addEventListener("click", () => go(i));
    b.addEventListener("keydown", e => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); const n = (i + (e.key === "ArrowRight" ? 1 : -1) + db.length) % db.length; go(n); db[n].focus(); } });
  });
  prev.addEventListener("click", () => go(cur - 1)); next.addEventListener("click", () => go(cur + 1));
  go(0);
});

/* ---------- Experiência ---------- */
safe("experiencia", () => {
  const steps = $$("#xpSteps .xp-step"), layers = $$("#xpFrame .xp-l"), num = $("#xpNum"), xbar = $("#xpBar");
  const vid = $("#xpVid"), vbtn = $("#xpPlay");
  let cur = 0, userPaused = false;
  function set(i) {
    if (i === cur) return; cur = i;
    layers.forEach((l, j) => l.classList.toggle("on", j <= i));
    steps.forEach((s, j) => s.classList.toggle("on", j === i));
    num.textContent = String(i + 1).padStart(2, "0");
    xbar.style.transform = `scaleY(${(i + 1) / steps.length})`;
    vbtn.hidden = i !== 3;
    if (i === 3 && !RM && !userPaused) vid.play().catch(() => {}); else if (i !== 3) vid.pause();
  }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) set(steps.indexOf(e.target)); }), { rootMargin: "-45% 0px -45% 0px" });
  steps.forEach(s => io.observe(s));
  const sync = () => { vbtn.innerHTML = `<svg><use href="#i-${vid.paused ? "play" : "pause"}"/></svg>`; vbtn.setAttribute("aria-label", vid.paused ? "Reproduzir vídeo" : "Pausar vídeo"); };
  vbtn.addEventListener("click", () => { if (vid.paused) { userPaused = false; vid.play().catch(() => {}); } else { userPaused = true; vid.pause(); } });
  vid.addEventListener("play", sync); vid.addEventListener("pause", sync); sync();
});

/* ---------- Conteúdos ---------- */
safe("conteudos", () => {
  const POSTS = [["post2", "Contexto e duração do sintoma importam"], ["post4", "Seu dente dói quando você toma algo gelado?"], ["post3", "Cárie ou problema no dente"], ["post9", "Selante não é restauração"], ["post13", "Avaliação antes da toxina botulínica"], ["post6", "Como funciona o microagulhamento"], ["post12", "Escovação e fio dental"], ["post16", "Não quero só corrigir o que você vê no espelho"]];
  const car = $("#car");
  car.innerHTML = POSTS.map(([f, t]) => `<a class="card" href="https://www.instagram.com/dra_fernandasales" target="_blank" rel="noopener" draggable="false"><img src="img/${f}.jpg" alt="${t}" loading="lazy" draggable="false"><span class="cap">${t}</span></a>`).join("");
  makeRail(car, $("#carPrev"), $("#carNext"), $("#carBar"));
});

/* ---------- Agendamento ---------- */
safe("agendamento", () => {
  const OPTS = [["Invisalign", "i-aligner"], ["Aparelho ortodôntico", "i-brace"], ["Ortodontia infantil", "i-kid"], ["Lentes em resina", "i-veneer"], ["Harmonização orofacial", "i-face"], ["Prevenção e avaliação geral", "i-shield"], ["Ainda não sei", "i-chat"]];
  $("#tratOpts").innerHTML = OPTS.map(([n, ic], i) => `<input type="radio" name="trat" id="t${i}" value="${n}"><label for="t${i}" class="opt${i === OPTS.length - 1 ? " wide" : ""}"><svg><use href="#${ic}"/></svg><b>${n}</b></label>`).join("");
  const dlg = $("#bookDlg"), form = $("#wiz"), body = $("#wizBody"), panes = $$(".wiz-pane", form), lis = $$(".wiz-steps li", form);
  const back = $("#wizBack"), next = $("#wizNext"), send = $("#wizSend"), nome = $("#nome"), msg = $("#msg"), sum = $("#sum");
  const val = n => (form.querySelector(`[name="${n}"]:checked`) || {}).value || "";
  let step = 0;
  const err = (i, t, ok) => { const e = $("#err" + i); e.textContent = t || ""; e.classList.toggle("ok", !!ok); };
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
    if (n > step) for (let i = step; i < n; i++) if (!valid(i)) { if (i !== step) go(i, false); return; }
    const dir = n > step ? "in-r" : "in-l", h0 = body.offsetHeight;
    panes[step].classList.remove("on", "in-r", "in-l");
    step = n;
    const p = panes[step];
    p.classList.add("on");
    if (!RM) { void p.offsetWidth; p.classList.add(dir); }
    const h1 = body.offsetHeight;
    if (!RM && h0 !== h1) { body.style.height = h0 + "px"; void body.offsetHeight; body.style.height = h1 + "px"; setTimeout(() => body.style.height = "", 620); }
    lis.forEach((l, i) => { l.classList.toggle("on", i === step); l.classList.toggle("done", i < step); });
    back.hidden = step === 0; next.hidden = step === 2; send.hidden = step !== 2;
    if (step === 2) renderSum();
    if (focus) { const f = step === 2 ? nome : p.querySelector("input:checked, input"); f && f.focus({ preventScroll: true }); }
  }
  next.addEventListener("click", () => go(step + 1));
  back.addEventListener("click", () => go(step - 1));
  form.addEventListener("change", e => { if (e.target.name) err(step); if (step === 2) renderSum(); });
  form.addEventListener("submit", e => e.preventDefault());
  [nome, msg].forEach(f => { const s = () => f.parentElement.classList.toggle("has", f.value.length > 0); f.addEventListener("input", s); s(); });
  nome.addEventListener("input", () => { nome.parentElement.classList.toggle("valid", nome.value.trim().length >= 2); nome.parentElement.classList.remove("bad"); err(2); renderSum(); });
  msg.addEventListener("input", renderSum);
  send.addEventListener("click", e => {
    if (nome.value.trim().length < 2) { e.preventDefault(); nome.parentElement.classList.add("bad"); err(2, "Informe seu nome para enviarmos a mensagem."); nome.focus(); return; }
    send.href = waLink(message());
    setTimeout(() => err(2, "Abrimos o WhatsApp com a sua mensagem pronta.", true), 200);
  });
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-book]");
    if (!b) return;
    const name = b.dataset.book;
    const fromDlg = b.closest("dialog");
    if (fromDlg && fromDlg !== dlg) closeDlg(fromDlg);
    if (name) {
      const r = form.querySelector(`[name="trat"][value="${name}"]`);
      if (r) { r.checked = true; err(0); if (step === 0) go(1, false); }
    }
    setTimeout(() => openDlg(dlg), fromDlg && fromDlg !== dlg ? 350 : 0);
  });
});

/* ---------- Perguntas frequentes ---------- */
safe("faq", () => {
  if (RM) return;
  $$(".faq details").forEach(d => {
    const s = $("summary", d), a = $(".ans", d);
    let anim = null;
    s.addEventListener("click", e => {
      e.preventDefault();
      anim && anim.cancel();
      if (d.open) {
        anim = a.animate([{ height: a.offsetHeight + "px", opacity: 1 }, { height: "0px", opacity: 0 }], { duration: 520, easing: "cubic-bezier(.65,0,.35,1)" });
        anim.onfinish = () => { d.open = false; anim = null; };
      } else {
        d.open = true;
        const h = a.offsetHeight;
        anim = a.animate([{ height: "0px", opacity: 0 }, { height: h + "px", opacity: 1 }], { duration: 700, easing: "cubic-bezier(.22,1,.36,1)" });
        anim.onfinish = () => anim = null;
      }
    });
  });
});

/* ---------- Botões magnéticos e cursor contextual ---------- */
if (FINE && !RM) {
  $$("[data-magnetic]").forEach(b => {
    b.addEventListener("pointermove", e => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .2}px, ${(e.clientY - r.top - r.height / 2) * .32}px)`;
    });
    b.addEventListener("pointerleave", () => { b.style.transform = ""; });
  });
  const cc = $("#cueCursor");
  let x = 0, y = 0, tx = 0, ty = 0, raf = null;
  const loop = () => { x += (tx - x) * .18; y += (ty - y) * .18; cc.style.left = x + "px"; cc.style.top = y + "px"; raf = Math.abs(tx - x) + Math.abs(ty - y) > .3 ? requestAnimationFrame(loop) : null; };
  $$("[data-cue]").forEach(el => {
    el.addEventListener("pointerenter", e => { cc.textContent = el.dataset.cue; x = tx = e.clientX; y = ty = e.clientY; loop(); cc.classList.add("on"); });
    el.addEventListener("pointermove", e => { tx = e.clientX; ty = e.clientY; if (!raf) raf = requestAnimationFrame(loop); });
    el.addEventListener("pointerleave", () => cc.classList.remove("on"));
  });
}

/* ---------- Motion (GSAP + ScrollTrigger) ---------- */
if (MOTION) safe("motion", () => {
  const E = "expo.out", SCRUB = 1.2;
  // HERO
  const h1 = $("#heroTitle"), words = splitWords(h1);
  gsap.set(h1, { opacity: 1 });
  const tl = gsap.timeline({ defaults: { ease: E } });
  tl.fromTo(".hero-photo", { opacity: 0 }, { opacity: 1, duration: 2.2, ease: "power2.out" }, 0)
    .fromTo(".hero-photo img", { scale: 1.14 }, { scale: 1, duration: 3.2, ease: "power3.out" }, 0)
    .from(header, { yPercent: -100, opacity: 0, duration: 1.4, clearProps: "transform,opacity" }, .2)
    .fromTo(".hero .eyebrow", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 1.2 }, .35)
    .fromTo(words, { yPercent: 120 }, { yPercent: 0, duration: 1.6, stagger: .08 }, .45)
    .fromTo(".hero .lead, .hero .cta, .scroll-cue", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.4, stagger: .14 }, 1.05)
    .to(".hero .curve path", { strokeDashoffset: 0, duration: 3, ease: "power2.inOut", stagger: .4 }, .6);
  // parallax e saída suave do hero
  gsap.to(".hero-photo img", { yPercent: -10, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: SCRUB } });
  gsap.to(".hero-in", { y: -90, opacity: .2, ease: "none", scrollTrigger: { trigger: hero, start: "35% top", end: "bottom top", scrub: SCRUB } });
  if (FINE) {
    const img = $(".hero-photo"), qx = gsap.quickTo(img, "x", { duration: 1.8, ease: "power3" }), qy = gsap.quickTo(img, "y", { duration: 1.8, ease: "power3" });
    hero.addEventListener("pointermove", e => { qx((e.clientX / innerWidth - .5) * -18); qy((e.clientY / innerHeight - .5) * -12); });
  }
  // curvas das seções desenham conforme a rolagem
  $$(".curve:not(.c-hero1):not(.c-hero2) path, .duo-curve .draw").forEach(p => {
    gsap.to(p, { strokeDashoffset: 0, ease: "none", scrollTrigger: { trigger: p.closest("section"), start: "top 85%", end: "center 40%", scrub: SCRUB } });
  });
  // títulos por palavra
  $$("[data-split]").forEach(el => {
    const w = splitWords(el); gsap.set(el, { opacity: 1 });
    gsap.fromTo(w, { yPercent: 120 }, { yPercent: 0, duration: 1.5, ease: E, stagger: .07, scrollTrigger: { trigger: el, start: "top 88%", once: true } });
  });
  $$("[data-reveal]").forEach(el => gsap.fromTo(el, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 1.5, ease: E, scrollTrigger: { trigger: el, start: "top 92%", once: true } }));
  $$("[data-stagger]").forEach(el => gsap.fromTo(el.children, { opacity: 0, y: 36 }, { opacity: 1, y: 0, duration: 1.4, ease: E, stagger: .1, scrollTrigger: { trigger: el, start: "top 88%", once: true } }));
  $$("[data-img-reveal]").forEach(el => gsap.to(el, { clipPath: "inset(0% 0 0 0)", duration: 1.8, ease: "expo.inOut", scrollTrigger: { trigger: el, start: "top 85%", once: true } }));
  $$("[data-parallax]").forEach(im => {
    const v = +im.dataset.parallax || -10;
    gsap.fromTo(im, { yPercent: v }, { yPercent: -v, ease: "none", scrollTrigger: { trigger: im.closest("section, .about"), start: "top bottom", end: "bottom top", scrub: SCRUB } });
  });
  // cards de tratamento deslizam em sequência
  gsap.fromTo("#specTrack .tc", { opacity: 0, x: 120 }, { opacity: 1, x: 0, duration: 1.6, ease: E, stagger: .1, clearProps: "transform", scrollTrigger: { trigger: "#specTrack", start: "top 88%", once: true } });
  gsap.fromTo("#specPrev, #specNext", { opacity: 0, scale: .6 }, { opacity: 1, scale: 1, duration: 1, ease: "back.out(1.6)", delay: .6, clearProps: "transform", scrollTrigger: { trigger: "#specTrack", start: "top 88%", once: true } });
  // planejamento: arcada entra
  gsap.fromTo("#planFig", { opacity: 0, scale: .9 }, { opacity: 1, scale: 1, duration: 1.8, ease: E, scrollTrigger: { trigger: "#invisalign", start: "top 75%", once: true } });
  gsap.fromTo("#pWire path", { opacity: 0 }, { opacity: 1, duration: 1.4, stagger: .03, ease: "power2.out", scrollTrigger: { trigger: "#invisalign", start: "top 70%", once: true } });
  gsap.fromTo("#pTeeth .ti", { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: 1.1, ease: "back.out(1.7)", stagger: { each: .06, from: "center" }, scrollTrigger: { trigger: "#invisalign", start: "top 65%", once: true } });
  gsap.fromTo("#pRoots path", { opacity: 0 }, { opacity: 1, duration: 1.2, stagger: .015, delay: .5, scrollTrigger: { trigger: "#invisalign", start: "top 65%", once: true } });
  gsap.fromTo(".hs", { scale: 0 }, { scale: 1, duration: .9, ease: "back.out(2)", stagger: .2, delay: 1, clearProps: "transform", scrollTrigger: { trigger: "#invisalign", start: "top 60%", once: true } });
  gsap.fromTo("#planSteps li, #planDetail", { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: 1.3, ease: E, stagger: .1, scrollTrigger: { trigger: "#invisalign", start: "top 65%", once: true } });
  // citação acende palavra por palavra
  const q = $("#quote"), qText = q.textContent;
  q.setAttribute("aria-label", qText);
  q.innerHTML = qText.split(" ").map(w => `<span aria-hidden="true">${w}</span>`).join(" ");
  gsap.fromTo($$("span", q), { opacity: .15 }, { opacity: 1, ease: "none", stagger: .1, scrollTrigger: { trigger: q, start: "top 82%", end: "bottom 50%", scrub: SCRUB } });
  // diferenciais e conteúdos
  gsap.fromTo("#car .card", { opacity: 0, x: 90 }, { opacity: 1, x: 0, duration: 1.5, ease: E, stagger: .08, clearProps: "transform", scrollTrigger: { trigger: "#car", start: "top 88%", once: true } });
  gsap.fromTo(".cta-card", { y: 60 }, { y: -20, ease: "none", scrollTrigger: { trigger: "#conteudos", start: "top bottom", end: "bottom top", scrub: SCRUB } });
  addEventListener("load", () => ScrollTrigger.refresh());
  document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
});

onScroll();
})();
