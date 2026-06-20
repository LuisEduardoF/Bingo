// ── A: Utilities ──────────────────────────────────────────────────────────────
const range = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const shuffle = arr => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const colOf = n => n <= 15 ? "B" : n <= 30 ? "I" : n <= 45 ? "N" : n <= 60 ? "G" : "O";
const pillLabel = p => p.kind === "row" ? `${p.idx + 1}` : p.kind === "col" ? COL_LTRS[p.idx] : "🏆";

function starSvgStr(size, color, opacity = 1, rotate = 0) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI * i) / 5 - Math.PI / 2;
    const r = i % 2 === 0 ? size / 2 : size / 4.6;
    return `${size / 2 + r * Math.cos(a)},${size / 2 + r * Math.sin(a)}`;
  }).join(" ");
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true" style="opacity:${opacity};transform:rotate(${rotate}deg);display:block;flex-shrink:0"><polygon points="${pts}" fill="${color}"/></svg>`;
}

function headStarSvgStr(size, color) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI * i) / 5 - Math.PI / 2;
    const r = i % 2 === 0 ? size / 2 : size / 5;
    return `${size / 2 + r * Math.cos(a)},${size / 2 + r * Math.sin(a)}`;
  }).join(" ");
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true" style="display:block;filter:drop-shadow(0 0 ${size * 0.4}px ${color})"><polygon points="${pts}" fill="${color}"/></svg>`;
}

// ── B: Constants ──────────────────────────────────────────────────────────────
// Palette is derived from the CSS design tokens (:root in style.css) so there is a
// single source of truth. Values come back as hex strings, which keeps the <canvas>
// favicon working (ctx.fillStyle can't read var()). `defer` guarantees the stylesheet
// is parsed before this runs, so the tokens resolve here at load time.
const cssVar = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const C = {
  cream: cssVar("--color-cream"), olive: cssVar("--color-olive"), oliveDim: cssVar("--color-olive-dim"),
  red: cssVar("--color-red"), dark: cssVar("--color-dark"), gold: cssVar("--color-gold"), goldDark: cssVar("--color-gold-dark"),
  yellow: cssVar("--color-yellow"),
};

const STAR_COLOR = cssVar("--color-star");

// ── Imagens das estrelas do background ────────────────────────────────────────
// Coloque PNGs na pasta star-images/ e configure o peso (weight) de cada uma.
// O peso é relativo: weight:60 + weight:30 + weight:10 = 100% de chance total.
// A imagem com maior weight aparece com mais frequência nas estrelas.
const STAR_IMAGES = [
  { src: "star-images/Ativo 1.png", weight: 10 },
  { src: "star-images/Ativo 2.png", weight: 40 },
  { src: "star-images/Ativo 3.png", weight: 10 },
  { src: "star-images/Ativo 4.png", weight: 40 }
];

function pickWeightedImage() {
  const images = STAR_IMAGES.filter(img => Number.isFinite(img.weight) && img.weight > 0);
  const total = images.reduce((s, img) => s + img.weight, 0);
  if (!total) return "";

  let r = Math.random() * total;
  for (const img of images) {
    r -= img.weight;
    if (r <= 0) return img.src;
  }
  return images[images.length - 1].src;
}

function buildWeightedImageDeck(slotCount) {
  const images = STAR_IMAGES.filter(img => Number.isFinite(img.weight) && img.weight > 0);
  if (!images.length || slotCount <= 0) return [];
  if (slotCount < images.length) {
    return Array.from({ length: slotCount }, pickWeightedImage);
  }

  const extraSlotCount = slotCount - images.length;
  const total = images.reduce((s, img) => s + img.weight, 0);
  const slots = images.map(img => {
    const exact = (img.weight / total) * extraSlotCount;
    const extra = Math.floor(exact);
    return { src: img.src, count: 1 + extra, remainder: exact - extra };
  });
  let remaining = slotCount - slots.reduce((sum, slot) => sum + slot.count, 0);

  shuffle(slots)
    .sort((a, b) => b.remainder - a.remainder)
    .slice(0, remaining)
    .forEach(slot => { slot.count += 1; });

  return shuffle(slots.flatMap(slot => Array.from({ length: slot.count }, () => slot.src)));
}

function starImgSvgStr(size, opacity, rotate, imgSrc) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI * i) / 5 - Math.PI / 2;
    const r = i % 2 === 0 ? size / 2 : size / 4.6;
    return `${size / 2 + r * Math.cos(a)},${size / 2 + r * Math.sin(a)}`;
  }).join(" ");
  const clipId = `sc${Math.random().toString(36).slice(2, 9)}`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true" style="opacity:${opacity};transform:rotate(${rotate}deg);display:block;flex-shrink:0"><defs><clipPath id="${clipId}"><polygon points="${pts}"/></clipPath></defs><image href="${imgSrc}" x="0" y="0" width="${size}" height="${size}" clip-path="url(#${clipId})" preserveAspectRatio="xMidYMid slice"/></svg>`;
}

const DRIFT_STARS = [
  { s: 300, x: "9%",  op: .18, dur: 34, delay: -5,  spin: 40 },
  { s: 150, x: "82%", op: .16, dur: 26, delay: -18, spin: -30 },
  { s: 220, x: "60%", op: .15, dur: 40, delay: -31, spin: 24 },
  { s: 100, x: "33%", op: .17, dur: 22, delay: -12, spin: -45 },
  { s: 130, x: "91%", op: .14, dur: 30, delay: -25, spin: 35 },
  { s: 80,  x: "47%", op: .16, dur: 20, delay: -8,  spin: -22 },
  { s: 64,  x: "72%", op: .15, dur: 24, delay: -20, spin: 50 },
  { s: 175, x: "21%", op: .15, dur: 37, delay: -28, spin: -16 },
];

const SHOOT = Array.from({ length: 12 }, (_, i) => ({
  id: i,
  x: 4 + (i * 6.7 + 11) % 84,
  y: (i * 13.1 + 3) % 70,
  angle: 28 + (i * 7.3 + 5) % 30,
  len: 70 + (i * 11 + 7) % 110,
  w: 2.4 + (i * 0.4 + 0.3) % 2.0,
  head: 13 + (i * 1.7) % 9,
  delay: (i * 1.37 + 0.5) % 11,
  dur: 5.5 + (i * 0.73 + 1) % 5,
}));

const COLS = [{ lo: 1, hi: 15 }, { lo: 16, hi: 30 }, { lo: 31, hi: 45 }, { lo: 46, hi: 60 }, { lo: 61, hi: 75 }];
const COL_LTRS = ["B", "I", "N", "G", "O"];

const ROW_PRIZES = [0, 1, 2, 3, 4].map(r => ({
  id: `row${r + 1}`, title: `Linha ${r + 1}`, detail: `Complete a ${r + 1}ª linha`,
  kind: "row", idx: r, activeColor: C.olive,
  bg: "#EEF3E0", border: C.olive, textColor: C.oliveDim, badge: null,
}));

const COL_PRIZES = [0, 1, 2, 3, 4].map(c => {
  if (c === 0) return {
    id: "colB", title: "Coluna B", detail: "Presente especial da Bonella",
    kind: "col", idx: 0, activeColor: C.red, bg: "#FEF0F0", border: C.red, textColor: C.red,
    badge: { label: "🎁 Bonella", bg: C.red, text: "#fff" }
  };
  if (c === 1) return {
    id: "colI", title: "Coluna I", detail: "Presente especial da Isa",
    kind: "col", idx: 1, activeColor: C.goldDark, bg: "#FFFAE8", border: C.gold, textColor: "#7A6010",
    badge: { label: "🎁 Isa", bg: C.gold, text: "#5A4008" }
  };
  const L = COL_LTRS[c];
  return {
    id: `col${L}`, title: `Coluna ${L}`, detail: `Complete a coluna ${L}`,
    kind: "col", idx: c, activeColor: C.olive, bg: "#EEF3E0", border: C.olive,
    textColor: C.oliveDim, badge: null
  };
});

const FULL_PRIZE = {
  id: "cartela", title: "Cartela Fechada", detail: "Complete os 25 números",
  kind: "full", idx: null, activeColor: C.gold, bg: C.dark, border: C.gold, textColor: C.gold,
  badge: { label: "🏆 Prêmio Maior", bg: C.gold, text: C.dark }
};

const PRIZES = [...ROW_PRIZES, ...COL_PRIZES, FULL_PRIZE];
const PRIZE_GROUPS = [
  { label: "Linhas",  items: ROW_PRIZES },
  { label: "Colunas", items: COL_PRIZES },
  { label: "Cartela", items: [FULL_PRIZE] },
];

// Uma cor por vencedor (ciclam se houver mais nomes que cores).
const WHEEL_COLORS = ["#CC1122", "#1368CE", "#D4AF37", "#7A3FA0", "#D89E00", "#26890C", "#E0529C", "#0FB5C4", "#8B5A2B", "#5F6E1A"];
const RETRY_COLOR = "#0E7A3A";   // verde "casa" para a casa "Tente de novo"
const WHEEL_DUR = 4.5;           // s — duração do giro da roleta
const BALL_DUR = 5.6;            // s — a bola roda um pouco mais que a roleta
const WHEEL_SPINS = 6;           // voltas mínimas da roleta
const BALL_SPINS = 9;            // voltas da bola (múltiplo inteiro → para no topo)

const BURST_COLORS = [C.gold, C.yellow, C.red, C.olive];
const makeParticles = () => Array.from({ length: 26 }, () => {
  const ang = Math.random() * Math.PI * 2;
  const dist = 42 + Math.random() * 95;
  return {
    tx: Math.cos(ang) * dist,
    ty: Math.sin(ang) * dist,
    rot: (Math.random() * 2 - 1) * 380,
    size: 9 + Math.random() * 14,
    color: BURST_COLORS[Math.floor(Math.random() * BURST_COLORS.length)],
    dur: 0.75 + Math.random() * 0.55,
    delay: Math.random() * 0.07,
  };
});

// ── C: State ──────────────────────────────────────────────────────────────────
const state = {
  called: [],
  bag: shuffle(range(1, 75)),
  dispNum: null,
  drawing: false,
  pWin: Object.fromEntries(PRIZES.map(p => [p.id, []])),
  pLocked: Object.fromEntries(PRIZES.map(p => [p.id, false])),  // prêmio confirmado/bloqueado
  tie: null,
  showDrawer: false,
  selGroupIdx: 0,
  selPrizeId: ROW_PRIZES[0].id,
};

// pInp lives outside state so keystrokes don't trigger re-render (and lose focus)
const pInp = Object.fromEntries(PRIZES.map(p => [p.id, ""]));

// transient flags (not persisted, not in render-state)
let confirmingReset = false;
let renderedDisplayNum;
let renderedDisplayDrawing;
let hasRenderedDisplay = false;
let renderedFaviconNum = Symbol("unrendered-favicon");

const timers = { slotMachine: null, countdown: null, transition: null, coinFlip: null, burstCleanup: [] };

// ── Persistence (localStorage backup) ─────────────────────────────────────────
const STORAGE_KEY = "bingo-aniversario-v1";

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      called: state.called,
      bag: state.bag,
      dispNum: state.dispNum,
      pWin: state.pWin,
      pLocked: state.pLocked,
      selGroupIdx: state.selGroupIdx,
      selPrizeId: state.selPrizeId,
    }));
  } catch (e) { /* private mode / quota — ignore */ }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (Array.isArray(data.called)) state.called = data.called;
    if (Array.isArray(data.bag)) state.bag = data.bag;
    if ("dispNum" in data) state.dispNum = data.dispNum;
    if (data.pWin) state.pWin = Object.fromEntries(PRIZES.map(p => [p.id, Array.isArray(data.pWin[p.id]) ? data.pWin[p.id] : []]));
    if (data.pLocked) state.pLocked = Object.fromEntries(PRIZES.map(p => [p.id, !!data.pLocked[p.id]]));
    if (typeof data.selGroupIdx === "number") state.selGroupIdx = data.selGroupIdx;
    if (typeof data.selPrizeId === "string" && PRIZES.some(p => p.id === data.selPrizeId)) state.selPrizeId = data.selPrizeId;
  } catch (e) { /* corrupt data — ignore, use defaults */ }
}

function clearSaved() {
  try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
}

function clearTimers(...keys) {
  keys.forEach(k => {
    if (k === "burstCleanup") {
      timers.burstCleanup.forEach(clearTimeout);
      timers.burstCleanup = [];
    } else if (timers[k] != null) {
      clearInterval(timers[k]);
      clearTimeout(timers[k]);
      timers[k] = null;
    }
  });
}

function setState(patch) {
  Object.assign(state, patch);
  saveState();
  render();
}

// ── D: One-time builders ──────────────────────────────────────────────────────
function buildBackground() {
  const bg = document.getElementById("bg");
  const starImages = buildWeightedImageDeck(DRIFT_STARS.length);

  DRIFT_STARS.forEach((s, i) => {
    const imgSrc = starImages[i] || pickWeightedImage();
    const wrap = document.createElement("div");
    wrap.style.cssText = `position:absolute;left:${s.x};top:0;`;
    wrap.style.setProperty("--spin", `${s.spin}deg`);
    wrap.style.animation = `drift ${s.dur}s linear ${s.delay}s infinite`;
    wrap.dataset.starImage = imgSrc;

    const inner = document.createElement("div");
    inner.style.cssText = `position:relative;width:${s.s}px;height:${s.s}px;`;
    inner.innerHTML = starImgSvgStr(s.s, s.op, 0, imgSrc);

    wrap.appendChild(inner);
    bg.appendChild(wrap);
  });

  SHOOT.forEach(s => {
    const wrap = document.createElement("div");
    wrap.style.cssText = `position:absolute;left:${s.x}%;top:${s.y}%;opacity:0;`;
    wrap.style.setProperty("--ang", `${s.angle}deg`);
    wrap.style.animation = `shootFwd ${s.dur}s ${s.delay}s linear infinite`;

    const inner = document.createElement("div");
    inner.style.cssText = `position:relative;height:${s.head}px;display:flex;align-items:center;`;
    inner.innerHTML = `<div style="width:${s.len}px;height:${s.w}px;border-radius:${s.w / 2}px;background:linear-gradient(to right,rgba(255,217,59,0),${C.yellow});"></div><div style="margin-left:${-s.w}px;display:flex;align-items:center;">${headStarSvgStr(s.head, C.yellow)}</div>`;
    wrap.appendChild(inner);
    bg.appendChild(wrap);
  });
}

const cellEls = {};

function buildBoard() {
  const headers = document.getElementById("board-headers");
  const board = document.getElementById("board");

  COL_LTRS.forEach((l, i) => {
    const h = document.createElement("div");
    h.style.cssText = `text-align:center;font-size:var(--text-lg);font-weight:900;color:${i % 2 === 0 ? C.red : C.olive};`;
    h.textContent = l;
    headers.appendChild(h);
  });

  // board: 15 rows × 5 cols, columns are major
  // COLS[ci].lo + row gives number for column ci, row row
  for (let row = 0; row < 15; row++) {
    COLS.forEach(({ lo }, ci) => {
      const num = lo + row;
      const wrap = document.createElement("div");
      wrap.className = "cell-wrap";

      const star = document.createElement("div");
      star.className = "cell-star";
      star.textContent = "★";

      const cell = document.createElement("div");
      cell.className = "bn cell--pending";
      cell.style.cssText = `height:26px;width:48px;border-radius:var(--radius-xs);display:flex;align-items:center;justify-content:center;font-size:var(--text-md);font-weight:900;font-family:var(--font-ui);border:1.5px solid var(--border-pending);`;
      cell.textContent = num;

      wrap.appendChild(star);
      wrap.appendChild(cell);
      board.appendChild(wrap);

      cellEls[num] = { wrap, cell };
    });
  }
}

// ── E: Render functions ───────────────────────────────────────────────────────
function renderFavicon() {
  const num = state.called[0] ?? null;
  if (Object.is(num, renderedFaviconNum)) return;
  renderedFaviconNum = num;

  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Match the drawn-number card: dark background, gold BINGO letter and red number.
  const radius = 25;
  ctx.beginPath();
  ctx.moveTo(radius, 4);
  ctx.lineTo(128 - radius, 4);
  ctx.quadraticCurveTo(124, 4, 124, radius);
  ctx.lineTo(124, 128 - radius);
  ctx.quadraticCurveTo(124, 124, 128 - radius, 124);
  ctx.lineTo(radius, 124);
  ctx.quadraticCurveTo(4, 124, 4, 128 - radius);
  ctx.lineTo(4, radius);
  ctx.quadraticCurveTo(4, 4, radius, 4);
  ctx.closePath();
  ctx.fillStyle = C.dark;
  ctx.fill();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (num == null) {
    ctx.fillStyle = C.gold;
    ctx.font = '900 64px "Arial Black", Arial, sans-serif';
    ctx.fillText("?", 64, 65);
  } else {
    ctx.fillStyle = C.gold;
    ctx.font = '900 47px "Arial Black", Arial, sans-serif';
    ctx.fillText(colOf(num), 29, 66);

    ctx.fillStyle = "rgba(212,175,55,.35)";
    ctx.fillRect(50, 30, 3, 72);

    ctx.fillStyle = C.red;
    ctx.font = `900 ${num >= 10 ? 52 : 68}px "Arial Black", Arial, sans-serif`;
    ctx.fillText(String(num), 89, 66);
  }

  let link = document.querySelector('link[rel~="icon"]');
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  link.type = "image/png";
  link.href = canvas.toDataURL("image/png");
}

function renderDisplay() {
  const el = document.getElementById("display");
  const { dispNum, drawing } = state;

  // Replacing the display HTML restarts its CSS animation. Leave the existing
  // nodes intact when an unrelated action (prizes, settings, etc.) re-renders.
  if (hasRenderedDisplay && dispNum === renderedDisplayNum && drawing === renderedDisplayDrawing) return;
  renderedDisplayNum = dispNum;
  renderedDisplayDrawing = drawing;
  hasRenderedDisplay = true;

  const gameOver = state.bag.length === 0;
  const letter = dispNum != null ? (drawing ? "·" : colOf(dispNum)) : null;

  let inner = "";
  if (!drawing && dispNum != null) {
    inner += `<div style="height:22px;display:flex;justify-content:center;align-items:center;margin-bottom:2px;"><span aria-hidden="true" style="font-size:var(--text-xl);color:${C.gold};line-height:1;animation:starFloat 1.4s ease-in-out infinite;">★</span></div>`;
  } else {
    inner += `<div style="height:22px;margin-bottom:2px;"></div>`;
  }

  inner += `<div class="draw-number-stage" aria-live="polite" aria-atomic="true">`;

  if (dispNum != null) {
    inner += `<div class="draw-letter" style="color:${C.gold};">${letter}</div>`;
    inner += `<div class="draw-divider"></div>`;
    inner += `<div class="draw-number${!drawing ? " draw-number--revealed" : ""}" style="color:${C.red};">${dispNum}</div>`;
  } else {
    inner += `<div class="draw-placeholder">?</div>`;
  }
  inner += `</div>`;

  el.innerHTML = `<div class="draw-card" style="background:${C.dark};">
    <div class="draw-card-label" style="color:${C.olive};">NÚMERO SORTEADO</div>
    ${inner}
  </div>`;
}

function renderLastNums() {
  const el = document.getElementById("last-nums");
  const { called } = state;
  if (called.length <= 1) { el.innerHTML = ""; return; }

  let html = `<div aria-label="Anteriores" style="display:flex;gap:var(--space-2);align-items:center;flex-wrap:wrap;justify-content:center;">
    <span style="font-family:var(--font-ui);font-weight:800;font-size:var(--text-2xs);color:var(--color-muted-mid);letter-spacing:var(--ls-2);text-transform:uppercase;white-space:nowrap;">Últimos:</span>`;
  called.slice(1, 6).forEach((n, i) => {
    html += `<div style="display:flex;flex-direction:column;align-items:center;opacity:${1 - i * 0.17};">
      <div style="font-size:8px;font-family:var(--font-ui);font-weight:900;color:${C.olive};line-height:1;margin-bottom:1px;">${colOf(n)}</div>
      <div style="width:34px;height:34px;border-radius:var(--radius-circle);display:flex;align-items:center;justify-content:center;font-size:var(--text-sm);font-weight:900;color:${C.dark};background:var(--color-white);border:2px solid ${C.olive};">${n}</div>
    </div>`;
  });
  html += `</div>`;
  el.innerHTML = html;
}

function renderStats() {
  const el = document.getElementById("stats-reset");
  const { called, bag } = state;
  el.innerHTML = `<div style="width:100%;background:var(--surface-card);border-radius:var(--radius-md);padding:var(--space-3) var(--space-4);box-shadow:var(--shadow-sm);display:grid;grid-template-columns:1fr 1fr;text-align:center;gap:var(--space-1);">
    <div>
      <div style="font-size:var(--text-3xl);font-weight:900;color:${C.red};">${called.length}</div>
      <div style="font-family:var(--font-ui);font-weight:800;font-size:var(--text-2xs);color:var(--color-muted-soft);letter-spacing:var(--ls-1);text-transform:uppercase;">Sorteados</div>
    </div>
    <div>
      <div style="font-size:var(--text-3xl);font-weight:900;color:${C.olive};">${bag.length}</div>
      <div style="font-family:var(--font-ui);font-weight:800;font-size:var(--text-2xs);color:var(--color-muted-soft);letter-spacing:var(--ls-1);text-transform:uppercase;">Restantes</div>
    </div>
  </div>`;
}

function renderDrawBtn() {
  const btn = document.getElementById("btn-draw");
  const { drawing, bag } = state;
  const gameOver = bag.length === 0;
  btn.disabled = drawing || gameOver;
  btn.style.background = gameOver ? "#999" : drawing ? "#a00" : C.red;
  btn.style.boxShadow = !gameOver ? "0 6px 22px rgba(204,17,34,.4)" : "none";
  btn.style.cursor = gameOver ? "default" : "pointer";
  btn.style.opacity = drawing ? "0.82" : "1";
  btn.textContent = gameOver ? "Fim!" : drawing ? "Sorteando..." : "🎲 Sortear Número";
}

function renderBoard() {
  const calledSet = new Set(state.called);
  const currentNum = state.called[0] ?? null;
  for (let n = 1; n <= 75; n++) {
    const { cell } = cellEls[n];
    const isCurrent = n === currentNum;
    const isCalled = calledSet.has(n) && !isCurrent;
    cell.classList.toggle("cell--current", isCurrent);
    cell.classList.toggle("cell--called", isCalled);
    cell.classList.toggle("cell--pending", !isCurrent && !isCalled);
  }
}

// ── F: HTML builder helpers ───────────────────────────────────────────────────
function miniBoardHtml(kind, idx, activeColor, cs = 5) {
  const active = (r, c) => kind === "row" ? r === idx : kind === "col" ? c === idx : true;
  let h = "";
  if (kind === "col") {
    h += `<div style="display:grid;grid-template-columns:repeat(5,${cs}px);gap:2px;margin-bottom:2px;">`;
    COL_LTRS.forEach((l, i) => {
      h += `<div style="font-size:5px;font-family:var(--font-ui);font-weight:900;text-align:center;color:${i === idx ? activeColor : "#DDD"};">${l}</div>`;
    });
    h += `</div>`;
  }
  h += `<div style="display:grid;grid-template-columns:repeat(5,${cs}px);gap:2px;">`;
  for (let k = 0; k < 25; k++) {
    const r = Math.floor(k / 5), c = k % 5;
    h += `<div style="width:${cs}px;height:${cs}px;border-radius:2px;background:${active(r, c) ? activeColor : "var(--border-pending)"};"></div>`;
  }
  h += `</div>`;
  return h;
}

function prizeCardHtml(p, winners, inputVal, locked) {
  const cs = 8;

  // ── Estado CONFIRMADO (bloqueado): card amarelo, nome fixo, sem edição ──
  if (locked) {
    const winner = winners[0] || "";
    return `<div style="background:linear-gradient(135deg,#FFF1B8,var(--color-yellow));border:3px solid ${C.gold};border-radius:var(--radius-md);padding:var(--space-3);box-shadow:0 4px 16px rgba(212,175,55,.45);">
      <div style="display:flex;align-items:flex-start;gap:var(--space-2);margin-bottom:var(--space-3);">
        <div style="flex-shrink:0;margin-top:2px;">${miniBoardHtml(p.kind, p.idx, p.activeColor, cs)}</div>
        <div style="flex:1;min-width:0;">
          <div style="font-family:var(--font-display);font-size:var(--text-md);color:var(--color-gold-ink);line-height:1.15;">${p.title}</div>
          <div style="display:inline-block;margin-top:var(--space-1);background:${C.olive};color:var(--color-white);font-family:var(--font-display);font-size:var(--text-xs);padding:2px 9px;border-radius:var(--radius-pill);">✓ Confirmado</div>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:var(--space-2);background:rgba(255,255,255,.55);border:2px solid ${C.gold};border-radius:var(--radius-sm);padding:var(--space-3) var(--space-3);">
        <span style="font-size:var(--text-3xl);line-height:1;">🏆</span>
        <div style="min-width:0;">
          <div style="font-family:var(--font-ui);font-weight:800;font-size:var(--text-2xs);letter-spacing:var(--ls-2);color:${C.goldDark};text-transform:uppercase;">Ganhador</div>
          <div style="font-family:var(--font-display);font-size:var(--text-2xl);color:var(--color-gold-ink);line-height:1.15;word-break:break-word;">${escHtml(winner)}</div>
        </div>
      </div>
    </div>`;
  }

  // ── Estado de edição (rascunho): adicionar/remover nomes ──
  // Botão "Confirmar" no canto superior direito do card (só com exatamente 1 ganhador).
  const oneWinner = winners.length === 1;
  const cornerConfirm = oneWinner
    ? `<button data-action="confirm-prize" data-prize="${p.id}" title="Confirmar ganhador"
        style="position:absolute;top:8px;right:8px;z-index:2;padding:7px 12px;font-family:var(--font-display);font-size:var(--text-sm);background:${C.olive};color:var(--color-white);border:none;border-radius:var(--radius-sm);cursor:pointer;box-shadow:0 3px 10px rgba(139,154,43,.45);white-space:nowrap;">🏆 Confirmar</button>`
    : "";

  let h = `<div style="position:relative;background:${p.bg};border:2px solid ${p.border};border-radius:var(--radius-md);padding:var(--space-3);">
    ${cornerConfirm}
    <div style="display:flex;align-items:flex-start;gap:var(--space-2);margin-bottom:var(--space-2);">
      <div style="flex-shrink:0;margin-top:2px;">${miniBoardHtml(p.kind, p.idx, p.activeColor, cs)}</div>
      <div style="flex:1;min-width:0;${oneWinner ? "padding-right:96px;" : ""}">
        <div style="font-family:var(--font-display);font-size:var(--text-md);color:${p.textColor};line-height:1.15;">${p.title}</div>
        <div style="font-family:var(--font-ui);font-weight:700;font-size:var(--text-xs);color:${p.textColor};opacity:.75;line-height:1.3;">${p.detail}</div>`;
  if (p.badge) {
    h += `<div style="display:inline-block;margin-top:3px;background:${p.badge.bg};color:${p.badge.text};font-family:var(--font-display);font-size:var(--text-xs);padding:2px 7px;border-radius:var(--radius-pill);">${p.badge.label}</div>`;
  }
  h += `</div></div>`;

  if (winners.length > 0) {
    h += `<div style="display:flex;flex-wrap:wrap;gap:var(--space-1);margin-bottom:var(--space-2);">`;
    winners.forEach(w => {
      h += `<span style="display:inline-flex;align-items:center;gap:3px;background:${p.activeColor};color:var(--color-white);font-family:var(--font-ui);font-weight:800;font-size:var(--text-sm);padding:2px 7px;border-radius:var(--radius-pill);">
        ${escHtml(w)}
        <button data-action="remove-winner" data-prize="${p.id}" data-name="${escHtml(w)}" style="background:none;border:none;cursor:pointer;color:rgba(255,255,255,.75);font-size:var(--text-sm);padding:0;line-height:1;">✕</button>
      </span>`;
    });
    h += `</div>`;
  }

  h += `<div style="display:flex;gap:var(--space-1);">
    <input data-prize-input="${p.id}" value="${escHtml(inputVal)}" placeholder="Ganhador…"
      style="flex:1;min-width:0;padding:5px 8px;font-family:var(--font-ui);font-size:var(--text-sm);border:1.5px solid ${p.border};border-radius:var(--radius-xs);background:rgba(255,255,255,.85);outline:none;color:${C.dark};"/>
    <button data-action="add-winner" data-prize="${p.id}" ${!inputVal.trim() ? "disabled" : ""}
      style="padding:5px 9px;font-family:var(--font-display);font-size:var(--text-md);background:${inputVal.trim() ? p.activeColor : "var(--color-disabled)"};color:var(--color-white);border:none;border-radius:var(--radius-xs);cursor:${inputVal.trim() ? "pointer" : "default"};">✓</button>
  </div>`;

  // (Confirmar agora é o botão no canto superior direito do card — ver cornerConfirm.)

  // Com 2+ nomes: primeiro desempata (reduz para 1) e só então confirma.
  if (winners.length >= 2) {
    h += `<button data-action="start-tie" data-prize="${p.id}" style="width:100%;margin-top:var(--space-2);padding:7px;font-family:var(--font-display);font-size:var(--text-sm);background:${C.gold};color:var(--color-gold-ink);border:none;border-radius:var(--radius-xs);cursor:pointer;box-shadow:0 2px 8px rgba(212,175,55,.35);">⚖️ Desempatar (${winners.length} empatados)</button>`;
  }

  h += `</div>`;
  return h;
}

function renderPrizes() {
  const el = document.getElementById("prizes");
  const { selGroupIdx, selPrizeId, pWin, pLocked } = state;
  const selGroup = PRIZE_GROUPS[selGroupIdx];
  const selPrize = PRIZES.find(p => p.id === selPrizeId) ?? PRIZES[0];

  let h = `<div style="display:flex;align-items:center;justify-content:center;gap:var(--space-2);margin-bottom:var(--space-3);">
    ${starSvgStr(13, C.gold)}
    <span style="font-family:var(--font-ui);font-weight:800;font-size:var(--text-xs);letter-spacing:var(--ls-3);color:var(--color-muted-soft);text-transform:uppercase;">Prêmios</span>
    ${starSvgStr(13, C.gold)}
  </div>`;

  // group tabs
  h += `<div role="tablist" style="display:flex;gap:var(--space-2);margin-bottom:var(--space-3);">`;
  PRIZE_GROUPS.forEach((g, gi) => {
    const sel = gi === selGroupIdx;
    h += `<button role="tab" aria-selected="${sel}" data-action="pick-tab" data-value="${gi}"
      style="flex:1;padding:9px 0;font-family:var(--font-display);font-size:var(--text-md);border-radius:var(--radius-sm);border:none;cursor:pointer;transition:background .15s;background:${sel ? C.olive : "var(--surface-olive-faint)"};color:${sel ? "var(--color-white)" : C.oliveDim};">${g.label}</button>`;
  });
  h += `</div>`;

  // prize pills
  if (selGroup.items.length > 1) {
    h += `<div style="display:flex;flex-wrap:wrap;gap:var(--space-2);margin-bottom:var(--space-3);">`;
    selGroup.items.forEach(p => {
      const sel = p.id === selPrizeId;
      const wc = pWin[p.id].length;
      const lk = pLocked[p.id];
      const badge = lk
        ? `<span style="position:absolute;top:-6px;right:-6px;width:16px;height:16px;border-radius:9px;background:${C.gold};color:var(--color-gold-ink);font-size:var(--text-xs);font-weight:900;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 3px rgba(0,0,0,.3);">✓</span>`
        : wc > 0
          ? `<span style="position:absolute;top:-6px;right:-6px;min-width:16px;height:16px;padding:0 3px;border-radius:9px;background:${C.red};color:var(--color-white);font-size:var(--text-2xs);font-family:var(--font-ui);font-weight:900;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 3px rgba(0,0,0,.3);">${wc}</span>`
          : "";
      h += `<button data-action="pick-prize" data-value="${p.id}" aria-label="${p.title}"
        style="position:relative;min-width:42px;padding:8px 13px;border-radius:var(--radius-sm);cursor:pointer;font-family:var(--font-display);font-size:var(--text-lg);border:2px solid ${sel ? p.activeColor : "var(--border-pill)"};background:${sel ? p.activeColor : "var(--color-white)"};color:${sel ? "var(--color-white)" : C.dark};transition:all .12s;">
        ${pillLabel(p)}
        ${badge}
      </button>`;
    });
    h += `</div>`;
  }

  // prize card
  h += prizeCardHtml(selPrize, pWin[selPrize.id], pInp[selPrize.id], pLocked[selPrize.id]);

  // summary
  const delivered = PRIZES.filter(p => pLocked[p.id]).length;
  h += `<div style="margin-top:var(--space-3);text-align:center;font-family:var(--font-ui);font-weight:800;font-size:var(--text-xs);letter-spacing:var(--ls-1);color:var(--color-muted-soft);text-transform:uppercase;">${delivered} de ${PRIZES.length} prêmios entregues</div>`;

  el.innerHTML = h;
}

// ── Coin display HTML ─────────────────────────────────────────────────────────
function coinDisplayHtml(phase, result) {
  let innerStyle = "";
  if (phase === "flipping") {
    const animName = result === "coroa" ? "coinFlipCoroa" : "coinFlipCara";
    innerStyle = `animation:${animName} 3.3s cubic-bezier(.15,.85,.35,1) forwards;`;
  } else if (phase === "result") {
    innerStyle = `transform:${result === "coroa" ? "rotateY(180deg)" : "rotateY(0deg)"};transition:none;`;
  } else {
    innerStyle = `transform:rotateY(0deg);`;
  }
  return `<div id="coin-perspective"><div id="coin-inner" style="${innerStyle}">
    <div class="coin-face coin-cara">
      <div style="font-size:30px;line-height:1;">⭐</div>
      <div style="font-family:var(--font-display);font-size:var(--text-md);color:var(--color-gold-ink);margin-top:2px;">CARA</div>
    </div>
    <div class="coin-face coin-coroa">
      <div style="font-size:28px;line-height:1;">👑</div>
      <div style="font-family:var(--font-display);font-size:var(--text-md);color:var(--color-gold-ink);margin-top:2px;">COROA</div>
    </div>
  </div></div>`;
}

// ── Roleta (spinning wheel) SVG ───────────────────────────────────────────────
// Trunca nomes longos para caber na fatia.
// Distribui as casas como num cassino: cada vencedor recebe várias casas
// pequenas intercaladas (mantendo o total igual entre eles) + 1 casa "Tente de novo".
function wheelSlots(n) {
  const perPlayer = Math.max(3, Math.round(16 / n));
  const slots = [];
  for (let r = 0; r < perPlayer; r++)
    for (let p = 0; p < n; p++)
      slots.push({ type: "player", idx: p });
  slots.splice(Math.floor(slots.length / 2), 0, { type: "retry" });
  return slots;
}

function slotColor(slot) {
  return slot.type === "retry" ? RETRY_COLOR : WHEEL_COLORS[slot.idx % WHEEL_COLORS.length];
}

// Legenda cor → nome (cada vencedor tem uma cor na roleta) + a casa "Tente de novo".
function wheelLegend(names) {
  let h = `<div style="display:flex;flex-wrap:wrap;gap:6px 12px;justify-content:center;margin-top:14px;">`;
  names.forEach((nm, i) => {
    const c = WHEEL_COLORS[i % WHEEL_COLORS.length];
    h += `<span style="display:inline-flex;align-items:center;gap:5px;font-family:var(--font-ui);font-weight:800;font-size:var(--text-sm);color:${C.dark};">
      <span style="width:13px;height:13px;border-radius:4px;background:${c};border:1.5px solid rgba(0,0,0,.2);box-shadow:0 1px 2px rgba(0,0,0,.18);"></span>${escHtml(nm)}</span>`;
  });
  h += `<span style="display:inline-flex;align-items:center;gap:5px;font-family:var(--font-ui);font-weight:800;font-size:var(--text-sm);color:${C.dark};">
      <span style="width:13px;height:13px;border-radius:4px;background:${RETRY_COLOR};border:1.5px solid rgba(0,0,0,.2);box-shadow:0 1px 2px rgba(0,0,0,.18);"></span>↻ Tente de novo</span>`;
  return h + `</div>`;
}

// Converte ângulo (graus, horário a partir do topo) em coordenada de tela.
function wheelPoint(cx, cy, r, angDeg) {
  const rad = (angDeg * Math.PI) / 180;
  return [cx + r * Math.sin(rad), cy - r * Math.cos(rad)];
}

function wheelSvgHtml(names) {
  const slots = wheelSlots(names.length);
  const total = slots.length;
  const cx = 150, cy = 150;
  const ro = 120, ri = 56;            // raio externo/interno do anel de casas
  const seg = 360 / total;
  const P = (r, a) => wheelPoint(cx, cy, r, a);

  let pockets = "", frets = "", glyphs = "";
  for (let i = 0; i < total; i++) {
    const a0 = i * seg, a1 = (i + 1) * seg;
    const [xo0, yo0] = P(ro, a0), [xo1, yo1] = P(ro, a1);
    const [xi1, yi1] = P(ri, a1), [xi0, yi0] = P(ri, a0);
    const large = seg > 180 ? 1 : 0;
    pockets += `<path d="M${xo0.toFixed(2)} ${yo0.toFixed(2)} A${ro} ${ro} 0 ${large} 1 ${xo1.toFixed(2)} ${yo1.toFixed(2)} L${xi1.toFixed(2)} ${yi1.toFixed(2)} A${ri} ${ri} 0 ${large} 0 ${xi0.toFixed(2)} ${yi0.toFixed(2)} Z" fill="${slotColor(slots[i])}"/>`;
    const [fx0, fy0] = P(ri, a0), [fx1, fy1] = P(ro, a0);
    frets += `<line x1="${fx0.toFixed(2)}" y1="${fy0.toFixed(2)}" x2="${fx1.toFixed(2)}" y2="${fy1.toFixed(2)}" stroke="#FBF4DE" stroke-width="1.4" stroke-opacity=".6"/>`;
    if (slots[i].type === "retry") {
      const [gx, gy] = P((ri + ro) / 2, a0 + seg / 2);
      glyphs += `<text x="${gx.toFixed(2)}" y="${gy.toFixed(2)}" text-anchor="middle" dominant-baseline="central" font-size="13" font-weight="900" fill="#fff">↻</text>`;
    }
  }

  let studs = "";
  for (let a = 0; a < 360; a += 15) {
    const [sx, sy] = P(127, a);
    studs += `<circle cx="${sx.toFixed(2)}" cy="${sy.toFixed(2)}" r="2.6" fill="#F4D77A"/>`;
  }

  const arms = [0, 90, 180, 270].map(a => {
    const [x, y] = P(50, a);
    return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(2)}" y2="${y.toFixed(2)}" stroke="url(#hubGrad)" stroke-width="5" stroke-linecap="round"/>`;
  }).join("");

  return `<svg viewBox="0 0 300 300" width="100%" height="100%" aria-hidden="true">
    <defs>
      <radialGradient id="hubGrad" cx="38%" cy="32%" r="72%">
        <stop offset="0%" stop-color="#FCECB0"/><stop offset="52%" stop-color="#D4AF37"/><stop offset="100%" stop-color="#9A7010"/>
      </radialGradient>
    </defs>
    <circle cx="${cx}" cy="${cy}" r="148" fill="#241608"/>
    <circle cx="${cx}" cy="${cy}" r="145" fill="none" stroke="url(#hubGrad)" stroke-width="6"/>
    <circle cx="${cx}" cy="${cy}" r="134" fill="#3A2912"/>
    ${studs}
    <circle cx="${cx}" cy="${cy}" r="122" fill="#160F06"/>
    ${pockets}
    ${frets}
    ${glyphs}
    <circle cx="${cx}" cy="${cy}" r="${ro}" fill="none" stroke="url(#hubGrad)" stroke-width="2.5"/>
    <circle cx="${cx}" cy="${cy}" r="${ri}" fill="#20160A"/>
    <circle cx="${cx}" cy="${cy}" r="${ri}" fill="none" stroke="url(#hubGrad)" stroke-width="3"/>
    ${arms}
    <circle cx="${cx}" cy="${cy}" r="34" fill="url(#hubGrad)"/>
    <circle cx="${cx}" cy="${cy}" r="18" fill="#2A1B0A"/>
    <circle cx="${cx}" cy="${cy}" r="7" fill="url(#hubGrad)"/>
  </svg>`;
}

// ── Tie modal HTML ─────────────────────────────────────────────────────────────
function renderTieModal() {
  const el = document.getElementById("tie-modal");
  const { tie } = state;

  if (!tie) { el.style.display = "none"; el.innerHTML = ""; return; }
  el.style.display = "flex";

  const prizeTitle = (PRIZES.find(p => p.id === tie.prizeId) ?? {}).title ?? "";
  const [a, b] = tie.players;
  const decided = tie.coinWinner || tie.wheelWinner;

  const spinningNow = tie.mode === "wheel" && tie.wheelPhase === "spinning";
  const closeBtn = (!decided && tie.coinPhase !== "flipping" && !spinningNow)
    ? `<button data-action="close-tie" aria-label="Fechar" class="modal-close">✕</button>`
    : "";

  const shell = inner => `<div class="modal-box" style="border:3px solid ${C.gold};">${closeBtn}${inner}</div>`;

  // ── MENU ──
  if (tie.mode === "menu") {
    const names = tie.players;
    const namesLabel = names.length === 2
      ? `${escHtml(names[0])} e ${escHtml(names[1])}`
      : names.map(escHtml).join(" · ");
    const onlyTwo = names.length === 2;
    el.innerHTML = shell(`
      <div style="font-size:30px;margin-bottom:6px;">⚖️</div>
      <div style="font-family:var(--font-display);font-size:var(--text-2xl);color:${C.dark};margin-bottom:3px;">Empate!</div>
      <div style="font-family:var(--font-ui);font-weight:700;font-size:var(--text-sm);color:var(--color-muted);margin-bottom:20px;">${namesLabel} empataram em "${escHtml(prizeTitle)}". Como decidir?</div>
      <div style="display:flex;flex-direction:column;gap:11px;">
        <button data-action="pick-mode" data-value="wheel" style="padding:16px;font-family:var(--font-display);font-size:var(--text-xl);background:${C.red};color:var(--color-white);border:none;border-radius:var(--radius-lg);cursor:pointer;box-shadow:0 4px 14px rgba(204,17,34,.35);">🎡 Roleta da Sorte</button>
        ${onlyTwo ? `<button data-action="pick-mode" data-value="coin" style="padding:16px;font-family:var(--font-display);font-size:var(--text-xl);background:${C.gold};color:var(--color-gold-ink);border:none;border-radius:var(--radius-lg);cursor:pointer;box-shadow:0 4px 14px rgba(212,175,55,.4);">🪙 Cara ou Coroa</button>` : ""}
      </div>`);
    return;
  }

  // ── COIN ──
  if (tie.mode === "coin") {
    const { coinPhase, coinPick: cpick, coinAssign, coinResult, coinWinner } = tie;
    let body = `
      <div style="font-size:26px;margin-bottom:4px;">🪙</div>
      <div style="font-family:var(--font-display);font-size:var(--text-xl);color:${C.dark};margin-bottom:2px;">Cara ou Coroa!</div>
      <div style="font-family:var(--font-ui);font-weight:700;font-size:var(--text-sm);color:var(--color-muted);margin-bottom:16px;">${escHtml(prizeTitle)}</div>
      <div style="margin-bottom:18px;">${coinDisplayHtml(coinPhase, coinResult)}</div>`;

    if (coinPhase === "choosing" && !cpick) {
      body += `<div style="font-family:var(--font-ui);font-weight:800;font-size:var(--text-md);color:${C.dark};margin-bottom:4px;"><strong>${escHtml(a)}</strong>, escolha seu lado:</div>
        <div style="font-family:var(--font-ui);font-weight:700;font-size:var(--text-sm);color:var(--color-muted);margin-bottom:12px;">${escHtml(b)} fica automaticamente com o outro lado.</div>
        <div style="display:flex;gap:10px;">
          <button data-action="coin-pick" data-value="cara" style="flex:1;padding:13px 0;font-family:var(--font-display);font-size:var(--text-lg);background:${C.gold};color:var(--color-gold-ink);border:none;border-radius:var(--radius-md);cursor:pointer;">⭐ CARA</button>
          <button data-action="coin-pick" data-value="coroa" style="flex:1;padding:13px 0;font-family:var(--font-display);font-size:var(--text-lg);background:#8B6914;color:var(--color-white);border:none;border-radius:var(--radius-md);cursor:pointer;">👑 COROA</button>
        </div>`;
    }

    if (coinPhase === "choosing" && cpick) {
      body += `<div style="display:flex;gap:8px;justify-content:center;margin-bottom:16px;flex-wrap:wrap;">
        <span style="background:var(--color-white);border:2px solid #E0E0D8;border-radius:var(--radius-pill);padding:6px 14px;font-family:var(--font-ui);font-weight:800;font-size:var(--text-md);color:${C.dark};">${escHtml(a)}: ${coinAssign[a].toUpperCase()}</span>
        <span style="background:var(--color-white);border:2px solid #E0E0D8;border-radius:var(--radius-pill);padding:6px 14px;font-family:var(--font-ui);font-weight:800;font-size:var(--text-md);color:${C.dark};">${escHtml(b)}: ${coinAssign[b].toUpperCase()}</span>
      </div>
      <button data-action="coin-flip" style="width:100%;padding:15px;font-family:var(--font-display);font-size:var(--text-xl);background:${C.red};color:var(--color-white);border:none;border-radius:var(--radius-lg);cursor:pointer;box-shadow:0 4px 16px rgba(204,17,34,.4);">🎲 Lançar a Moeda!</button>`;
    }

    if (coinPhase === "flipping") {
      body += `<div style="font-family:var(--font-ui);font-weight:800;font-size:var(--text-md);color:${C.olive};margin-top:4px;animation:floatText 0.8s ease-in-out infinite;">A moeda está no ar… ✨</div>`;
    }

    if (coinPhase === "result") {
      body += `<div style="font-family:var(--font-display);font-size:var(--text-3xl);color:${C.olive};margin-bottom:4px;">${coinResult?.toUpperCase()}!</div>
        <div style="font-family:var(--font-display);font-size:var(--text-3xl);color:${C.red};margin-bottom:18px;animation:resultBounce .5s ease-out;">🎉 ${escHtml(coinWinner)} ganhou!</div>
        <button data-action="close-tie" style="padding:12px 28px;font-family:var(--font-display);font-size:var(--text-lg);background:${C.olive};color:var(--color-white);border:none;border-radius:var(--radius-md);cursor:pointer;">Confirmar e Fechar</button>`;
    }

    if (coinPhase !== "result" && coinPhase !== "flipping") {
      body += `<button data-action="back-to-menu" style="margin-top:14px;background:none;border:none;cursor:pointer;font-family:var(--font-ui);font-weight:800;font-size:var(--text-sm);color:var(--color-muted-soft);text-decoration:underline;">‹ trocar tipo de desempate</button>`;
    }

    el.innerHTML = shell(body);
    return;
  }

  // ── ROLETA (cassino) ──
  if (tie.mode === "wheel") {
    const { wheelPhase, wheelWinner, winnerIdx, retry, rotation = 0, prevRotation = 0,
            ballRotation = 0, prevBallRotation = 0 } = tie;
    const names = tie.players;
    const spinning = wheelPhase === "spinning";
    const winResult = wheelPhase === "result" && !retry;

    const wDur = tie.spinWDur ?? WHEEL_DUR;
    const bDur = tie.spinBDur ?? BALL_DUR;

    let wheelStyle, ballStyle;
    if (spinning) {
      wheelStyle = `transform:rotate(${prevRotation}deg);--wheel-to:${rotation}deg;animation:wheelSpin ${wDur}s cubic-bezier(.17,.93,.27,1) forwards;`;
      ballStyle = `transform:rotate(${prevBallRotation}deg);--wheel-to:${ballRotation}deg;animation:wheelSpin ${bDur}s cubic-bezier(.12,.72,.2,1) forwards;`;
    } else if (wheelPhase === "result") {
      wheelStyle = `transform:rotate(${rotation}deg);`;
      ballStyle = `transform:rotate(${ballRotation}deg);`;   // bola fica parada na casa vencedora
    } else {
      wheelStyle = `transform:rotate(0deg);`;
      ballStyle = `transform:rotate(0deg);`;
    }

    let body = `<div style="font-size:26px;margin-bottom:2px;">🎰</div>
      <div style="font-family:var(--font-display);font-size:var(--text-xl);color:${C.dark};margin-bottom:2px;">Roleta da Sorte</div>
      <div style="font-family:var(--font-ui);font-weight:700;font-size:var(--text-sm);color:var(--color-muted);margin-bottom:14px;">${escHtml(prizeTitle)} · a cor sorteada leva o prêmio</div>

      <div id="roleta-stage">
        <div id="roleta-spin" style="${wheelStyle}">${wheelSvgHtml(names)}</div>
        <div id="roleta-ball-track" style="${ballStyle}"><div id="roleta-ball"></div></div>
      </div>`;

    if (!winResult) body += wheelLegend(names);

    if (wheelPhase === "ready") {
      body += `<button data-action="spin-wheel" style="width:100%;margin-top:16px;padding:15px;font-family:var(--font-display);font-size:var(--text-xl);background:${C.red};color:var(--color-white);border:none;border-radius:var(--radius-lg);cursor:pointer;box-shadow:0 4px 16px rgba(204,17,34,.4);">🎯 Girar a Roleta!</button>`;
    }

    if (spinning) {
      body += `<div style="font-family:var(--font-ui);font-weight:800;font-size:var(--text-md);color:${C.olive};margin-top:14px;animation:floatText 0.8s ease-in-out infinite;">A bola está rolando… ✨</div>`;
    }

    if (winResult) {
      const wc = WHEEL_COLORS[(winnerIdx ?? 0) % WHEEL_COLORS.length];
      body += `<div style="font-family:var(--font-display);font-size:var(--text-3xl);color:${C.red};margin:18px 0 16px;animation:resultBounce .5s ease-out;">🎉 <span style="display:inline-block;width:17px;height:17px;border-radius:5px;background:${wc};border:2px solid var(--color-white);box-shadow:0 1px 3px rgba(0,0,0,.35);vertical-align:-2px;margin-right:3px;"></span>${escHtml(wheelWinner)} ganhou!</div>
        <button data-action="close-tie" style="padding:12px 28px;font-family:var(--font-display);font-size:var(--text-lg);background:${C.olive};color:var(--color-white);border:none;border-radius:var(--radius-md);cursor:pointer;">Confirmar e Fechar</button>`;
    }

    if (wheelPhase === "result" && retry) {
      body += `<div style="font-family:var(--font-display);font-size:var(--text-2xl);color:${RETRY_COLOR};margin:16px 0 14px;animation:resultBounce .5s ease-out;">↻ Caiu em "Tente de novo"!</div>
        <button data-action="spin-wheel" style="width:100%;padding:14px;font-family:var(--font-display);font-size:var(--text-lg);background:${C.red};color:var(--color-white);border:none;border-radius:var(--radius-md);cursor:pointer;box-shadow:0 4px 14px rgba(204,17,34,.4);">🎯 Girar novamente</button>`;
    }

    if (wheelPhase === "ready" && names.length === 2) {
      body += `<button data-action="back-to-menu" style="margin-top:14px;background:none;border:none;cursor:pointer;font-family:var(--font-ui);font-weight:800;font-size:var(--text-sm);color:var(--color-muted-soft);text-decoration:underline;">‹ trocar tipo de desempate</button>`;
    }

    el.innerHTML = shell(body);
    return;
  }

  el.style.display = "none";
}

function renderDrawer() {
  const overlay = document.getElementById("drawer-overlay");
  const drawer = document.getElementById("drawer");
  const open = state.showDrawer;
  overlay.classList.toggle("open", open);
  drawer.classList.toggle("open", open);

  const resetBlock = confirmingReset
    ? `<div style="background:var(--surface-red-tint);border:2px solid ${C.red};border-radius:var(--radius-md);padding:var(--space-4);">
        <div style="font-family:var(--font-ui);font-weight:800;font-size:var(--text-md);color:${C.red};line-height:1.4;margin-bottom:var(--space-3);">
          Tem certeza? Isso apaga <strong>todo o progresso</strong> salvo (números sorteados e ganhadores).
        </div>
        <div style="display:flex;gap:var(--space-2);">
          <button data-action="confirm-reset-cancel" style="flex:1;padding:11px;font-family:var(--font-display);font-size:var(--text-md);background:var(--color-white);color:${C.dark};border:2px solid ${C.dark};border-radius:var(--radius-sm);cursor:pointer;">Cancelar</button>
          <button data-action="confirm-reset-yes" style="flex:1;padding:11px;font-family:var(--font-display);font-size:var(--text-md);background:${C.red};color:var(--color-white);border:none;border-radius:var(--radius-sm);cursor:pointer;">Sim, reiniciar</button>
        </div>
      </div>`
    : `<button data-action="confirm-reset-ask" style="width:100%;padding:13px;font-family:var(--font-display);font-size:var(--text-lg);background:${C.red};color:var(--color-white);border:none;border-radius:var(--radius-md);cursor:pointer;box-shadow:0 4px 14px rgba(204,17,34,.3);">⟳ Reiniciar Bingo</button>`;

  const audioApi = window.BingoAudio;
  const muted = audioApi && typeof audioApi.isMuted === "function" ? audioApi.isMuted() : false;
  // Remain compatible if an older audio.js is still present in the browser cache.
  const audioSettings = audioApi && typeof audioApi.getSettings === "function"
    ? audioApi.getSettings()
    : {};
  const audioToggle = (key, icon, label, description) => {
    const on = !muted && audioSettings[key] !== false;
    return `<button class="audio-setting" data-action="toggle-audio-setting" data-value="${key}" role="switch" aria-checked="${on}" ${muted ? "disabled" : ""}>
      <span class="audio-setting-icon">${icon}</span>
      <span class="audio-setting-copy"><strong>${label}</strong><small>${description}</small></span>
      <span class="audio-switch ${on ? "on" : ""}" aria-hidden="true"><i></i></span>
    </button>`;
  };

  const soundEffects = [
    ["draw", "🔔", "Novo número", "Sininho ao sortear"],
    ["applause", "👏", "Aplausos", "Celebração do ganhador"],
    ["wheel", "🎡", "Roleta", "Giro e batidas da bola"],
    ["coin", "🪙", "Moeda", "Giro e queda da moeda"],
    ["reveal", "✨", "Resultado do desempate", "Floreio ao revelar o vencedor"],
    ["retry", "↩️", "Tente novamente", "Som da casa de nova tentativa"],
  ].map(item => audioToggle(...item)).join("");

  const narrators = [
    ["numberNarrator", "🔢", "Números sorteados", "Anuncia a letra e o número"],
    ["winnerNarrator", "🏆", "Ganhadores", "Anuncia nome e prêmio"],
  ].map(item => audioToggle(...item)).join("");

  const masterSound = `<button data-action="toggle-sound" class="audio-master ${muted ? "muted" : ""}">
      ${muted ? "🔇 Ativar todos os áudios" : "🔊 Desligar todos os áudios"}
    </button>`;

  drawer.innerHTML = `
    <button data-action="close-drawer" aria-label="Fechar" class="modal-close" style="top:var(--space-4);right:var(--space-4);">✕</button>
    <div style="font-family:var(--font-display);font-size:var(--text-xl);color:${C.dark};margin-bottom:var(--space-1);">⚙ Configurações</div>
    <div style="font-family:var(--font-ui);font-weight:700;font-size:var(--text-sm);color:var(--color-muted);line-height:1.4;margin-bottom:var(--space-6);">💾 Backup automático ativado — seu progresso fica salvo neste navegador.</div>

    ${masterSound}

    <div class="audio-section-title">Efeitos sonoros</div>
    <div class="audio-settings-list">${soundEffects}</div>

    <div class="audio-section-title">Narrador</div>
    <div class="audio-settings-list">${narrators}</div>

    <div style="font-family:var(--font-ui);font-weight:900;font-size:var(--text-xs);letter-spacing:var(--ls-2);color:var(--color-muted-soft);text-transform:uppercase;margin:var(--space-6) 0 var(--space-2);">Zona de reinício</div>
    ${resetBlock}`;
}

function render() {
  renderFavicon();
  renderDisplay();
  renderDrawBtn();
  renderLastNums();
  renderStats();
  renderBoard();
  renderPrizes();
  renderTieModal();
  renderDrawer();
}

// ── G: Action functions ───────────────────────────────────────────────────────
function logNumber(num) {
  fetch("/log-number", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ num, letter: colOf(num) }),
  }).catch(() => {});
}

function clearLog() {
  fetch("/reset-log", { method: "POST" }).catch(() => {});
}

function draw() {
  if (state.drawing || state.bag.length === 0) return;
  clearTimers("slotMachine");
  setState({ drawing: true });
  let tick = 0;
  timers.slotMachine = setInterval(() => {
    state.dispNum = Math.floor(Math.random() * 75) + 1;
    renderDisplay();
    if (++tick > 13) {
      clearTimers("slotMachine");
      const num = state.bag[0];
      const newBag = state.bag.slice(1);
      const newCalled = [num, ...state.called];
      setState({ dispNum: num, called: newCalled, bag: newBag, drawing: false });
      logNumber(num);
      spawnBurst();
      announceNumber(num);
    }
  }, 58);
}

function spawnBurst() {
  const layer = document.getElementById("burst-layer");
  const container = document.createElement("div");
  container.style.cssText = "position:absolute;left:50%;top:50%;width:0;height:0;pointer-events:none;";
  const parts = makeParticles();
  parts.forEach(p => {
    const span = document.createElement("span");
    span.style.cssText = `position:absolute;left:0;top:0;font-size:${p.size}px;color:${p.color};line-height:1;text-shadow:0 0 6px ${p.color};`;
    span.style.setProperty("--tx", `${p.tx}px`);
    span.style.setProperty("--ty", `${p.ty}px`);
    span.style.setProperty("--rot", `${p.rot}deg`);
    span.style.animation = `burstFly ${p.dur}s ${p.delay}s cubic-bezier(.2,.7,.3,1) forwards`;
    span.textContent = "★";
    container.appendChild(span);
  });
  layer.appendChild(container);
  const tid = setTimeout(() => layer.removeChild(container), 1400);
  timers.burstCleanup.push(tid);
}

// ── Locução: sininho + voz anunciando o número sorteado ────────────────────────
function announceNumber(num) {
  if (!window.BingoAudio) return;
  BingoAudio.playDraw();
  // Fala depois do sininho para não ser abafada por ele. Em pt-BR a letra é
  // lida pelo nome ("B" → "bê") e o número por extenso ("12" → "doze").
  setTimeout(() => BingoAudio.speak(`${colOf(num)}, ${num}`, { channel: "numberNarrator" }), 480);
}

// ── Locução: aplausos + voz anunciando o ganhador do prêmio ────────────────────
function celebrateWinner(name, prizeId) {
  if (!window.BingoAudio || !name) return;
  const prize = PRIZES.find(p => p.id === prizeId);
  const prizeTitle = prize ? prize.title : "";
  BingoAudio.playApplause();
  // Anuncia depois que os aplausos já entraram, para a voz não competir com eles.
  setTimeout(() => BingoAudio.speak(`Parabéns, ${name}! Ganhou ${prizeTitle}!`, { channel: "winnerNarrator" }), 750);
}

function reset() {
  clearTimers("slotMachine", "coinFlip", "burstCleanup");
  document.getElementById("burst-layer").innerHTML = "";
  PRIZES.forEach(p => { pInp[p.id] = ""; });
  confirmingReset = false;
  clearSaved();
  clearLog();
  // setState writes the fresh state back to the backup, so a reload stays clean.
  setState({
    called: [], bag: shuffle(range(1, 75)), dispNum: null, drawing: false,
    pWin: Object.fromEntries(PRIZES.map(p => [p.id, []])),
    pLocked: Object.fromEntries(PRIZES.map(p => [p.id, false])),
    tie: null, showDrawer: false, selGroupIdx: 0, selPrizeId: ROW_PRIZES[0].id,
  });
}

function addWinner(prizeId) {
  if (state.pLocked[prizeId]) return;             // prêmio confirmado é imutável
  const name = pInp[prizeId]?.trim();
  if (!name) return;
  const current = state.pWin[prizeId];
  if (current.includes(name)) { pInp[prizeId] = ""; renderPrizes(); return; }
  pInp[prizeId] = "";
  setState({ pWin: { ...state.pWin, [prizeId]: [...current, name] } });
}

function removeWinner(prizeId, name) {
  if (state.pLocked[prizeId]) return;             // prêmio confirmado é imutável
  setState({ pWin: { ...state.pWin, [prizeId]: state.pWin[prizeId].filter(w => w !== name) } });
}

// Confirma o prêmio: trava o card (fica amarelo), bloqueia edição e celebra.
function confirmPrize(prizeId) {
  if (state.pLocked[prizeId]) return;
  const winners = state.pWin[prizeId] || [];
  if (winners.length !== 1) return;               // só confirma com exatamente 1 ganhador
  pInp[prizeId] = "";
  setState({ pLocked: { ...state.pLocked, [prizeId]: true } });
  celebrateWinner(winners[0], prizeId);
}

function startTie(prizeId) {
  setState({ tie: { prizeId, players: [...state.pWin[prizeId]], mode: "menu" } });
}

function backToMenu() {
  clearTimers("coinFlip");
  const t = state.tie;
  if (!t) return;
  setState({ tie: { prizeId: t.prizeId, players: t.players, mode: "menu" } });
}

function pickMode(mode) {
  const t = state.tie;
  if (!t) return;
  if (mode === "coin") {
    setState({ tie: { ...t, mode: "coin", coinPhase: "choosing", coinPick: null, coinAssign: null, coinResult: null, coinWinner: null } });
  } else if (mode === "wheel") {
    setState({ tie: { ...t, mode: "wheel", wheelPhase: "ready", rotation: 0, wheelWinner: null, winnerIdx: null } });
  }
}

function coinPick(side) {
  const t = state.tie;
  const [a, b] = t.players;
  setState({ tie: { ...t, coinPick: side, coinAssign: { [a]: side, [b]: side === "cara" ? "coroa" : "cara" } } });
}

function coinFlip() {
  clearTimers("coinFlip");
  const t = state.tie;
  const result = Math.random() < 0.5 ? "cara" : "coroa";
  const [a, b] = t.players;
  const winner = t.coinAssign[a] === result ? a : b;
  setState({ tie: { ...t, coinPhase: "flipping", coinResult: result, coinWinner: winner } });
  if (window.BingoAudio) BingoAudio.playCoinFlip();
  timers.coinFlip = setTimeout(() => {
    setState({ tie: { ...state.tie, coinPhase: "result" } });
    if (window.BingoAudio) BingoAudio.playReveal();
  }, 3400);
}

function spinWheel() {
  const t = state.tie;
  if (!t || t.mode !== "wheel" || t.wheelPhase === "spinning") return;
  clearTimers("coinFlip");
  const slots = wheelSlots(t.players.length);
  const total = slots.length;
  const seg = 360 / total;
  const slotIdx = Math.floor(Math.random() * total); // sorteio uniforme por casa → jogadores empatados têm chance igual
  const within = seg * (0.18 + Math.random() * 0.64);
  const slotAngle = slotIdx * seg + within;  // ângulo da casa vencedora na roda (horário a partir do topo)

  // ── Tempo de giro IMPREVISÍVEL (sorteado a cada giro) ──
  // Não afeta o resultado: o vencedor depende só de slotIdx abaixo.
  const rnd = (lo, hi) => lo + Math.random() * (hi - lo);
  const rndInt = (lo, hi) => Math.floor(rnd(lo, hi + 1));
  const bDur = rnd(3.6, 8.6);                 // duração da bolinha — às vezes roda mais, às vezes para mais rápido
  const wDur = Math.max(2.6, bDur - rnd(0.8, 1.6)); // roda assenta um pouco antes da bolinha
  const wSpins = rndInt(5, 9);                // voltas da roda
  const bSpins = rndInt(8, 13);               // voltas da bola

  // A roda para numa orientação ALEATÓRIA (não força a casa vencedora para o topo).
  const cur = t.rotation || 0;
  const rotation = cur + wSpins * 360 + Math.random() * 360;
  // Posição final, na tela, da casa vencedora — a bola para EXATAMENTE aqui (qualquer lugar da roleta).
  const bFinal = (((slotAngle + rotation) % 360) + 360) % 360;
  // Bola gira ao contrário (sentido anti-horário) e assenta sobre a casa vencedora.
  const curBall = t.ballRotation || 0;
  const ccwToTarget = (((curBall - bFinal) % 360) + 360) % 360;
  const ballRotation = curBall - bSpins * 360 - ccwToTarget;

  const slot = slots[slotIdx];
  const winnerIdx = slot.type === "player" ? slot.idx : null;
  setState({ tie: { ...t, wheelPhase: "spinning", prevRotation: cur, rotation,
    prevBallRotation: curBall, ballRotation, slotIdx,
    retry: slot.type === "retry", winnerIdx,
    wheelWinner: winnerIdx != null ? t.players[winnerIdx] : null,
    spinWDur: wDur, spinBDur: bDur, spinBSpins: bSpins } });
  if (window.BingoAudio) BingoAudio.playWheelSpin(bDur);
  // Espera o fim da animação mais longa (a bola, bDur sorteado).
  timers.coinFlip = setTimeout(() => {
    const c = state.tie;
    if (!c || c.mode !== "wheel") return;
    setState({ tie: { ...c, wheelPhase: "result" } });
    if (window.BingoAudio) (c.retry ? BingoAudio.playRetry() : BingoAudio.playReveal());
  }, bDur * 1000 + 150);
}

function closeTie() {
  clearTimers("coinFlip");
  const t = state.tie;
  const winner = t?.coinWinner || t?.wheelWinner;
  const newPWin = { ...state.pWin };
  // O desempate reduz para 1 ganhador; o botão "Confirmar" aparece em seguida
  // no card do prêmio — a celebração só acontece após confirmar.
  if (winner && t?.prizeId) newPWin[t.prizeId] = [winner];
  setState({ tie: null, pWin: newPWin });
}

// ── I: Event listeners ────────────────────────────────────────────────────────
document.addEventListener("click", e => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const a = btn.dataset.action;
  const v = btn.dataset.value;
  switch (a) {
    case "draw":         draw(); break;
    case "reset":        reset(); break;
    case "add-winner":   addWinner(btn.dataset.prize); break;
    case "remove-winner": removeWinner(btn.dataset.prize, btn.dataset.name); break;
    case "start-tie":    startTie(btn.dataset.prize); break;
    case "pick-tab":     setState({ selGroupIdx: +v, selPrizeId: PRIZE_GROUPS[+v].items[0].id }); break;
    case "pick-prize":   setState({ selPrizeId: v }); break;
    case "pick-mode":    pickMode(v); break;
    case "coin-pick":    coinPick(v); break;
    case "coin-flip":    coinFlip(); break;
    case "back-to-menu": backToMenu(); break;
    case "spin-wheel":   spinWheel(); break;
    case "close-tie":    closeTie(); break;
    case "confirm-prize": confirmPrize(btn.dataset.prize); break;
    case "toggle-sound":
      if (window.BingoAudio) {
        const turningOn = BingoAudio.isMuted();
        BingoAudio.setMuted(!turningOn);
        if (turningOn) BingoAudio.ensureCtx();
      }
      renderDrawer();
      break;
    case "toggle-audio-setting":
      if (window.BingoAudio && typeof BingoAudio.getSettings === "function" && typeof BingoAudio.setEnabled === "function") {
        const current = BingoAudio.getSettings()[v];
        BingoAudio.setEnabled(v, !current);
        if (!current) BingoAudio.ensureCtx();
      }
      renderDrawer();
      break;
    case "toggle-drawer": confirmingReset = false; setState({ showDrawer: !state.showDrawer }); break;
    case "close-drawer": confirmingReset = false; setState({ showDrawer: false }); break;
    case "confirm-reset-ask": confirmingReset = true; renderDrawer(); break;
    case "confirm-reset-cancel": confirmingReset = false; renderDrawer(); break;
    case "confirm-reset-yes": reset(); break;
  }
});

// Prize winner input: update pInp without re-rendering
document.addEventListener("input", e => {
  const inp = e.target.closest("[data-prize-input]");
  if (inp) { pInp[inp.dataset.prizeInput] = inp.value; return; }
});

// Enter in prize winner input
document.addEventListener("keydown", e => {
  if (e.key === "Enter") {
    const inp = e.target.closest("[data-prize-input]");
    if (inp && pInp[inp.dataset.prizeInput]?.trim()) { addWinner(inp.dataset.prizeInput); return; }
  }
});

// ── J: HTML helpers ───────────────────────────────────────────────────────────
function escHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ── K: Init ───────────────────────────────────────────────────────────────────
(function init() {
  // Header: badge stars
  document.getElementById("badge-star-l").innerHTML = starSvgStr(13, C.olive);
  document.getElementById("badge-star-r").innerHTML = starSvgStr(13, C.olive);

  // Header: BINGO letters
  const titleEl = document.getElementById("title-letters");
  "BINGO".split("").forEach((l, i) => {
    const span = document.createElement("span");
    span.textContent = l;
    span.style.color = i % 2 === 0 ? C.red : C.olive;
    span.style.animationDelay = `${i * 0.13}s`;
    titleEl.appendChild(span);
  });

  loadState();   // restore backup from localStorage before first render
  buildBackground();
  buildBoard();
  render();
})();
