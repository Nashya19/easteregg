// ── Config ──────────────────────────────────────────────────────────────────
const COLORS = [
  { id:"rose",    value:"#F9A8D4" },
  { id:"sky",     value:"#7DD3FC" },
  { id:"mint",    value:"#6EE7B7" },
  { id:"lilac",   value:"#C4B5FD" },
  { id:"peach",   value:"#FCA5A5" },
  { id:"lemon",   value:"#FDE68A" },
  { id:"coral",   value:"#FB923C" },
  { id:"teal",    value:"#2DD4BF" },
  { id:"grad1",   value:"linear-gradient(135deg,#F9A8D4,#FDE68A)" },
  { id:"grad2",   value:"linear-gradient(135deg,#7DD3FC,#6EE7B7)" },
  { id:"grad3",   value:"linear-gradient(135deg,#C4B5FD,#F9A8D4)" },
  { id:"golden",  value:"linear-gradient(135deg,#F59E0B,#FCD34D,#D97706)" },
];
const PATTERNS = [
  {id:"none",label:"Plain"},{id:"stripes",label:"Stripes"},{id:"dots",label:"Dots"},
  {id:"zigzag",label:"Zigzag"},{id:"diamonds",label:"Diamonds"},
  {id:"floral",label:"Floral"},{id:"stars",label:"Stars"},{id:"waves",label:"Waves"},
];
const STICKERS = ["🐰","🌸","💛","⭐","🌼","🦋","🍀","🌈","🐣","💐","🎀","✨"];

// ── State ────────────────────────────────────────────────────────────────────
let state = {
  color: COLORS[0],
  pattern: "none",
  stickers: [],
  golden: false,
  recipient: "",
  message: "",
  sender: "",
  cracked: false,
  shareUrl: "",
};

// ── Sound ────────────────────────────────────────────────────────────────────
let audioCtx = null;
function getCtx() {
  if (!audioCtx || audioCtx.state === "closed") audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === "suspended") audioCtx.resume();
  return audioCtx;
}
function tone(freq, type, dur, vol = 0.15, delay = 0) {
  try {
    const ctx = getCtx();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, ctx.currentTime + delay);
    g.gain.linearRampToValueAtTime(vol, ctx.currentTime + delay + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(ctx.currentTime + delay);
    o.stop(ctx.currentTime + delay + dur + 0.05);
  } catch {}
}
function playCrack() {
  try {
    const ctx = getCtx();
    [0, 0.07, 0.15].forEach(delay => {
      const bufLen = ctx.sampleRate * 0.06;
      const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufLen, 4);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.value = delay === 0 ? 0.35 : delay === 0.07 ? 0.25 : 0.18;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 2200 + delay * 1000;
      filter.Q.value = 1.2;
      src.connect(filter); filter.connect(g); g.connect(ctx.destination);
      src.start(ctx.currentTime + delay);
    });
  } catch {}
  setTimeout(() => {
    [523, 659, 784, 1047, 1318].forEach((f, i) => tone(f, "sine", 0.2, 0.14, i * 0.08));
  }, 280);
}

// ── SVG Egg Builder ──────────────────────────────────────────────────────────
function buildEggSVG(svgEl, colorObj, pattern, stickers, golden, cracked, size) {
  const w = size, h = size * 1.3;
  const cx = w / 2, cy = h / 2 + h * 0.04;
  const rx = w * 0.38, ryTop = h * 0.44, ryBot = h * 0.38;

  svgEl.setAttribute("width", w);
  svgEl.setAttribute("height", h);
  svgEl.setAttribute("viewBox", `0 0 ${w} ${h}`);
  svgEl.style.overflow = "visible";
  svgEl.style.filter = golden
    ? "drop-shadow(0 0 18px #F59E0B88)"
    : "drop-shadow(0 8px 24px rgba(0,0,0,0.13))";

  const NS = "http://www.w3.org/2000/svg";
  svgEl.innerHTML = "";

  const isGrad = colorObj.value.startsWith("linear-gradient");
  const gradId = "eg_" + colorObj.id;
  let c1 = "#F9A8D4", c2 = "#FDE68A";
  if (isGrad) {
    const m = colorObj.value.match(/#[0-9A-Fa-f]{6}/g);
    if (m) { c1 = m[0]; c2 = m[m.length - 1]; }
  }

  const eggPath = `M ${cx-rx} ${cy} C ${cx-rx} ${cy-ryTop}, ${cx+rx} ${cy-ryTop}, ${cx+rx} ${cy} C ${cx+rx} ${cy+ryBot}, ${cx-rx} ${cy+ryBot}, ${cx-rx} ${cy} Z`;
  const crackPath = `M ${cx} ${cy-ryTop*0.2} L ${cx-12} ${cy+4} L ${cx+6} ${cy+18} L ${cx-4} ${cy+36} M ${cx} ${cy-ryTop*0.2} L ${cx+14} ${cy+8} L ${cx-2} ${cy+22}`;

  // defs
  const defs = document.createElementNS(NS, "defs");

  if (isGrad) {
    const lg = document.createElementNS(NS, "linearGradient");
    lg.setAttribute("id", gradId);
    lg.setAttribute("x1","0%"); lg.setAttribute("y1","0%");
    lg.setAttribute("x2","100%"); lg.setAttribute("y2","100%");
    const s1 = document.createElementNS(NS, "stop");
    s1.setAttribute("offset","0%"); s1.setAttribute("stop-color", c1);
    const s2 = document.createElementNS(NS, "stop");
    s2.setAttribute("offset","100%"); s2.setAttribute("stop-color", c2);
    lg.appendChild(s1); lg.appendChild(s2);
    defs.appendChild(lg);
  }

  // pattern
  const pc = "rgba(255,255,255,0.35)";
  let patEl = null;
  if (pattern !== "none") {
    patEl = document.createElementNS(NS, "pattern");
    patEl.setAttribute("id","pat");
    patEl.setAttribute("patternUnits","userSpaceOnUse");
    switch(pattern) {
      case "stripes":
        patEl.setAttribute("width","16"); patEl.setAttribute("height","16");
        const sl = document.createElementNS(NS,"line");
        sl.setAttribute("x1","0"); sl.setAttribute("y1","0");
        sl.setAttribute("x2","16"); sl.setAttribute("y2","16");
        sl.setAttribute("stroke",pc); sl.setAttribute("stroke-width","3");
        patEl.appendChild(sl); break;
      case "dots":
        patEl.setAttribute("width","14"); patEl.setAttribute("height","14");
        const dc = document.createElementNS(NS,"circle");
        dc.setAttribute("cx","7"); dc.setAttribute("cy","7"); dc.setAttribute("r","3");
        dc.setAttribute("fill",pc); patEl.appendChild(dc); break;
      case "zigzag":
        patEl.setAttribute("width","20"); patEl.setAttribute("height","10");
        const zp = document.createElementNS(NS,"polyline");
        zp.setAttribute("points","0,10 10,0 20,10");
        zp.setAttribute("fill","none"); zp.setAttribute("stroke",pc); zp.setAttribute("stroke-width","2.5");
        patEl.appendChild(zp); break;
      case "diamonds":
        patEl.setAttribute("width","16"); patEl.setAttribute("height","16");
        const dp = document.createElementNS(NS,"polygon");
        dp.setAttribute("points","8,1 15,8 8,15 1,8");
        dp.setAttribute("fill","none"); dp.setAttribute("stroke",pc); dp.setAttribute("stroke-width","2");
        patEl.appendChild(dp); break;
      case "floral":
        patEl.setAttribute("width","22"); patEl.setAttribute("height","22");
        const fc = document.createElementNS(NS,"circle");
        fc.setAttribute("cx","11"); fc.setAttribute("cy","11"); fc.setAttribute("r","3"); fc.setAttribute("fill",pc);
        patEl.appendChild(fc);
        [0,60,120,180,240,300].forEach(a => {
          const pc2 = document.createElementNS(NS,"circle");
          pc2.setAttribute("cx", 11 + 6*Math.cos(a*Math.PI/180));
          pc2.setAttribute("cy", 11 + 6*Math.sin(a*Math.PI/180));
          pc2.setAttribute("r","2.5"); pc2.setAttribute("fill",pc);
          patEl.appendChild(pc2);
        }); break;
      case "stars":
        patEl.setAttribute("width","24"); patEl.setAttribute("height","24");
        const st = document.createElementNS(NS,"text");
        st.setAttribute("x","5"); st.setAttribute("y","18");
        st.setAttribute("font-size","14"); st.setAttribute("fill",pc);
        st.textContent = "★"; patEl.appendChild(st); break;
      case "waves":
        patEl.setAttribute("width","20"); patEl.setAttribute("height","12");
        const wp = document.createElementNS(NS,"path");
        wp.setAttribute("d","M0,6 Q5,0 10,6 Q15,12 20,6");
        wp.setAttribute("fill","none"); wp.setAttribute("stroke",pc); wp.setAttribute("stroke-width","2");
        patEl.appendChild(wp); break;
    }
    defs.appendChild(patEl);
  }

  // clip
  const clip = document.createElementNS(NS, "clipPath");
  clip.setAttribute("id","ec");
  const clipPath = document.createElementNS(NS,"path");
  clipPath.setAttribute("d", eggPath);
  clip.appendChild(clipPath);
  defs.appendChild(clip);

  // shine
  const shine = document.createElementNS(NS,"radialGradient");
  shine.setAttribute("id","shine"); shine.setAttribute("cx","35%"); shine.setAttribute("cy","28%"); shine.setAttribute("r","45%");
  const ss1 = document.createElementNS(NS,"stop"); ss1.setAttribute("offset","0%"); ss1.setAttribute("stop-color","rgba(255,255,255,0.55)");
  const ss2 = document.createElementNS(NS,"stop"); ss2.setAttribute("offset","100%"); ss2.setAttribute("stop-color","rgba(255,255,255,0)");
  shine.appendChild(ss1); shine.appendChild(ss2);
  defs.appendChild(shine);

  if (golden) {
    const gShimmer = document.createElementNS(NS,"radialGradient");
    gShimmer.setAttribute("id","gShimmer"); gShimmer.setAttribute("cx","50%"); gShimmer.setAttribute("cy","50%"); gShimmer.setAttribute("r","50%");
    const gs1 = document.createElementNS(NS,"stop"); gs1.setAttribute("offset","0%"); gs1.setAttribute("stop-color","rgba(255,215,0,0.3)");
    const anim = document.createElementNS(NS,"animate");
    anim.setAttribute("attributeName","stop-opacity"); anim.setAttribute("values","0.3;0.7;0.3"); anim.setAttribute("dur","2s"); anim.setAttribute("repeatCount","indefinite");
    gs1.appendChild(anim);
    const gs2 = document.createElementNS(NS,"stop"); gs2.setAttribute("offset","100%"); gs2.setAttribute("stop-color","rgba(255,215,0,0)");
    gShimmer.appendChild(gs1); gShimmer.appendChild(gs2);
    defs.appendChild(gShimmer);
  }

  svgEl.appendChild(defs);

  // egg body
  const body = document.createElementNS(NS,"path");
  body.setAttribute("d", eggPath);
  body.setAttribute("fill", isGrad ? `url(#${gradId})` : colorObj.value);
  svgEl.appendChild(body);

  // pattern overlay
  if (patEl) {
    const patOverlay = document.createElementNS(NS,"path");
    patOverlay.setAttribute("d", eggPath);
    patOverlay.setAttribute("fill","url(#pat)");
    patOverlay.setAttribute("clip-path","url(#ec)");
    svgEl.appendChild(patOverlay);
  }

  // golden shimmer
  if (golden) {
    const gs = document.createElementNS(NS,"path");
    gs.setAttribute("d", eggPath); gs.setAttribute("fill","url(#gShimmer)");
    svgEl.appendChild(gs);
  }

  // shine
  const shineOverlay = document.createElementNS(NS,"path");
  shineOverlay.setAttribute("d", eggPath); shineOverlay.setAttribute("fill","url(#shine)");
  svgEl.appendChild(shineOverlay);

  // stickers
  stickers.forEach((s, i) => {
    const a = (i / Math.max(stickers.length, 1)) * Math.PI * 2 - Math.PI / 2;
    const r = rx * 0.52;
    const t = document.createElementNS(NS,"text");
    t.setAttribute("x", cx + r*Math.cos(a));
    t.setAttribute("y", cy + r*Math.sin(a)*0.88 + 8);
    t.setAttribute("text-anchor","middle");
    t.setAttribute("font-size", size * 0.11);
    t.setAttribute("clip-path","url(#ec)");
    t.style.userSelect = "none";
    t.textContent = s;
    svgEl.appendChild(t);
  });

  // crack lines
  if (cracked) {
    const c1el = document.createElementNS(NS,"path");
    c1el.setAttribute("d", crackPath); c1el.setAttribute("fill","none");
    c1el.setAttribute("stroke","rgba(0,0,0,0.35)"); c1el.setAttribute("stroke-width","2.5"); c1el.setAttribute("stroke-linecap","round");
    svgEl.appendChild(c1el);
    const c2el = document.createElementNS(NS,"path");
    c2el.setAttribute("d", crackPath); c2el.setAttribute("fill","none");
    c2el.setAttribute("stroke","rgba(255,255,255,0.5)"); c2el.setAttribute("stroke-width","1"); c2el.setAttribute("stroke-linecap","round");
    svgEl.appendChild(c2el);
  }
}

// ── Render ───────────────────────────────────────────────────────────────────
function renderPreview() {
  const svg = document.getElementById("previewSvg");
  buildEggSVG(svg, state.color, state.pattern, state.stickers, state.golden, false, 180);
  const badge = document.getElementById("goldenBadge");
  badge.style.display = state.golden ? "block" : "none";
  if (state.golden) svg.style.animation = "gPulse 2s ease-in-out infinite";
  else svg.style.animation = "none";
}

function renderRevealEgg(cracked) {
  const svg = document.getElementById("revealSvg");
  buildEggSVG(svg, state.color, state.pattern, state.stickers, state.golden, cracked, 160);
}

// ── Init Controls ─────────────────────────────────────────────────────────────
function initColorGrid() {
  const grid = document.getElementById("colorGrid");
  grid.innerHTML = "";
  COLORS.forEach(c => {
    const btn = document.createElement("button");
    btn.className = "color-swatch" + (state.color.id === c.id ? " selected" : "");
    btn.style.background = c.value;
    btn.title = c.id;
    btn.onclick = () => {
      state.color = c;
      state.golden = c.id === "golden";
      document.querySelectorAll(".color-swatch").forEach(b => b.classList.remove("selected"));
      btn.classList.add("selected");
      updateGoldenBtn();
      renderPreview();
      updateSteps();
    };
    grid.appendChild(btn);
  });
}

function initPatternGrid() {
  const grid = document.getElementById("patternGrid");
  grid.innerHTML = "";
  PATTERNS.forEach(p => {
    const btn = document.createElement("button");
    btn.className = "pattern-btn" + (state.pattern === p.id ? " selected" : "");
    btn.textContent = p.label;
    btn.onclick = () => {
      state.pattern = p.id;
      document.querySelectorAll(".pattern-btn").forEach(b => b.classList.remove("selected"));
      btn.classList.add("selected");
      renderPreview();
    };
    grid.appendChild(btn);
  });
}

function initStickerGrid() {
  const grid = document.getElementById("stickerGrid");
  grid.innerHTML = "";
  STICKERS.forEach(s => {
    const btn = document.createElement("button");
    btn.className = "sticker-btn" + (state.stickers.includes(s) ? " selected" : "");
    btn.textContent = s;
    btn.onclick = () => {
      if (state.stickers.includes(s)) {
        state.stickers = state.stickers.filter(x => x !== s);
        btn.classList.remove("selected");
      } else if (state.stickers.length < 6) {
        state.stickers.push(s);
        btn.classList.add("selected");
      } else {
        showToast("Max 6 stickers! 🌸");
        return;
      }
      renderPreview();
    };
    grid.appendChild(btn);
  });
}

function updateGoldenBtn() {
  const btn = document.getElementById("goldenBtn");
  if (state.golden) { btn.textContent = "✨ Golden ON"; btn.classList.add("on"); }
  else { btn.textContent = "✨ Golden OFF"; btn.classList.remove("on"); }
}

function toggleGolden() {
  state.golden = !state.golden;
  if (state.golden) state.color = COLORS.find(c => c.id === "golden");
  updateGoldenBtn();
  renderPreview();
  initColorGrid();
}

function randomize() {
  state.color = COLORS[Math.floor(Math.random() * COLORS.length)];
  state.pattern = PATTERNS[Math.floor(Math.random() * PATTERNS.length)].id;
  const n = Math.floor(Math.random() * 4) + 1;
  state.stickers = [...STICKERS].sort(() => Math.random() - 0.5).slice(0, n);
  state.golden = Math.random() > 0.8;
  initColorGrid(); initPatternGrid(); initStickerGrid();
  updateGoldenBtn(); renderPreview();
  showToast("🎲 Randomized!");
}

// ── State Update ──────────────────────────────────────────────────────────────
function updateState() {
  state.recipient = document.getElementById("recipientInput").value;
  state.message = document.getElementById("messageInput").value;
  state.sender = document.getElementById("senderInput").value;
  document.getElementById("charCount").textContent = state.message.length;
  updateSteps();
}

function updateSteps() {
  const s1 = document.getElementById("step1");
  const s2 = document.getElementById("step2");
  const s3 = document.getElementById("step3");
  const l1 = document.getElementById("line1");
  const l2 = document.getElementById("line2");

  // Step 1 always done (color always selected)
  s1.classList.add("done"); s1.innerHTML = "✓";

  if (state.message || state.recipient) {
    s2.classList.add("done"); s2.innerHTML = "✓"; l1.classList.add("done");
  } else {
    s2.classList.remove("done"); s2.innerHTML = "<span>2</span>"; l1.classList.remove("done");
  }

  if (state.shareUrl) {
    s3.classList.add("done"); s3.innerHTML = "✓"; l2.classList.add("done");
  } else {
    s3.classList.remove("done"); s3.innerHTML = "<span>3</span>"; l2.classList.remove("done");
  }
}

// ── Tab Switching ─────────────────────────────────────────────────────────────
function switchTab(tabId) {
  document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  document.getElementById("tab-" + tabId).classList.add("active");
  document.querySelector(`[data-tab="${tabId}"]`).classList.add("active");

  if (tabId === "reveal") {
    state.cracked = false;
    renderRevealEgg(false);
    document.getElementById("revealEggWrap").classList.remove("cracked");
    document.getElementById("revealContent").style.display = "none";
    document.getElementById("revealBackBtn").style.display = "flex";
    document.getElementById("revealHint").textContent = "Click the egg to reveal! 🥚";
  }
}

// ── Share ─────────────────────────────────────────────────────────────────────
function generateLink() {
  try {
    const data = {
      color: state.color.id,
      pattern: state.pattern,
      stickers: state.stickers,
      golden: state.golden,
      recipient: state.recipient,
      message: state.message,
      sender: state.sender,
    };
    const url = `${window.location.origin}${window.location.pathname}?egg=${btoa(encodeURIComponent(JSON.stringify(data)))}`;
    state.shareUrl = url;
    document.getElementById("shareUrlBox").value = url;
    document.getElementById("shareResult").style.display = "flex";
    document.getElementById("shareResult").style.flexDirection = "column";
    document.getElementById("shareResult").style.gap = "8px";
    updateSteps();
    showToast("🔗 Link ready!");
  } catch { showToast("⚠️ Something went wrong"); }
}

function copyLink() {
  const url = state.shareUrl;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url).then(() => showToast("📋 Copied!")).catch(() => fallbackCopy(url));
  } else { fallbackCopy(url); }
}
function fallbackCopy(url) {
  const ta = document.createElement("textarea");
  ta.value = url; ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;";
  document.body.appendChild(ta); ta.focus(); ta.select();
  try { document.execCommand("copy"); showToast("📋 Copied!"); }
  catch { showToast("❌ Select the link and copy manually"); }
  document.body.removeChild(ta);
}

// ── Crack ─────────────────────────────────────────────────────────────────────
function crackEgg() {
  if (state.cracked) return;
  state.cracked = true;
  playCrack();
  document.getElementById("revealHint").textContent = "Cracking open…";
  document.getElementById("revealEggWrap").classList.add("cracked");
  renderRevealEgg(true);

  setTimeout(() => {
    document.getElementById("revealHint").textContent = "🎉 Happy Easter!";
    document.getElementById("revealBackBtn").style.display = "none";

    const content = document.getElementById("revealContent");
    const toEl = document.getElementById("revealTo");
    const msgEl = document.getElementById("revealMsg");
    const fromEl = document.getElementById("revealFrom");

    toEl.textContent = state.recipient ? `For ${state.recipient} 💝` : "";
    msgEl.textContent = state.message ? `"${state.message}"` : "";
    fromEl.textContent = state.sender ? `— with love, ${state.sender} 🌸` : "";

    toEl.style.display = state.recipient ? "block" : "none";
    msgEl.style.display = state.message ? "block" : "none";
    fromEl.style.display = state.sender ? "block" : "none";

    content.style.display = "flex";
    launchConfetti();
  }, 900);
}

// ── Confetti ──────────────────────────────────────────────────────────────────
function launchConfetti() {
  const wrap = document.getElementById("confetti");
  wrap.innerHTML = "";
  const colors = ["#F9A8D4","#7DD3FC","#FDE68A","#6EE7B7","#C4B5FD","#FB923C"];
  for (let i = 0; i < 52; i++) {
    const p = document.createElement("div");
    p.className = "confetti-piece";
    const size = 6 + Math.random() * 8;
    p.style.cssText = `
      left:${Math.random()*100}%;
      width:${size}px; height:${size*0.6}px;
      background:${colors[i%6]};
      transform:rotate(${Math.random()*360}deg);
      animation-duration:${1.8+Math.random()*1.2}s;
      animation-delay:${Math.random()*1.2}s;
    `;
    wrap.appendChild(p);
  }
  setTimeout(() => { wrap.innerHTML = ""; }, 3500);
}

// ── Toast ─────────────────────────────────────────────────────────────────────
let toastTimer = null;
function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
}

// ── Load from URL ─────────────────────────────────────────────────────────────
function loadFromURL() {
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get("egg");
    if (!raw) return;
    const data = JSON.parse(decodeURIComponent(atob(raw)));
    state.color = COLORS.find(c => c.id === data.color) || COLORS[0];
    state.pattern = data.pattern || "none";
    state.stickers = data.stickers || [];
    state.golden = data.golden || false;
    state.recipient = data.recipient || "";
    state.message = data.message || "";
    state.sender = data.sender || "";

    // fill inputs
    document.getElementById("recipientInput").value = state.recipient;
    document.getElementById("messageInput").value = state.message;
    document.getElementById("senderInput").value = state.sender;
    document.getElementById("charCount").textContent = state.message.length;

    initColorGrid(); initPatternGrid(); initStickerGrid();
    updateGoldenBtn(); renderPreview();
    switchTab("reveal");
  } catch {}
}

// ── Boot ──────────────────────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  initColorGrid();
  initPatternGrid();
  initStickerGrid();
  renderPreview();
  updateSteps();
  loadFromURL();
});