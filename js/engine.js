/* =========================================================
   engine.js — cálculos (a partir de CONFIG) + renderizadores SVG.
   viewBox 480×300; textos ≥ 13 unidades (≈ 20+ px na projeção).
   ========================================================= */
"use strict";

const MONO = "Consolas, 'DejaVu Sans Mono', monospace";
const SANS = "'Segoe UI', Arial, sans-serif";
const C = {
  blue: "#0B5CAD", blueL: "#DBEAFE", red: "#C81E1E", redL: "#FEE2E2",
  green: "#15803D", greenL: "#DCFCE7", amber: "#92400E", amberL: "#FEF3C7",
  ink: "#0F172A", grey: "#334155", line: "#64748B", mid: "#CBD5E1"
};

/* ---------- helpers numéricos ---------- */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const prog = (t, a, b) => ease((t - a) / (b - a));
const pulse = t => 0.5 - 0.5 * Math.cos(t * 2 * Math.PI);
const hold = t => t < 0.32 ? ease(t / 0.32) : t < 0.68 ? 1 : t < 0.92 ? ease(1 - (t - 0.68) / 0.24) : 0;
const fmt = (v, n = 1) => v.toFixed(n).replace(".", ",");
const fmtI = v => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/* ---------- helpers SVG ---------- */
function T(x, y, s, o = {}) {
  const { size = 14, color = C.ink, bold = false, anchor = "start", mono = false } = o;
  return `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" font-weight="${bold ? 800 : 600}" text-anchor="${anchor}" font-family="${mono ? MONO : SANS}">${s}</text>`;
}
const Ln = (x1, y1, x2, y2, c = C.ink, w = 3, dash = "") =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;
const Rc = (x, y, w, h, fill, stroke, sw = 3, rx = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const Pg = (pts, fill, stroke, sw = 3) =>
  `<polygon points="${pts}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
function Ar(x1, y1, x2, y2, c, w = 4, hs = 11) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const p1 = [x2 - hs * Math.cos(a - Math.PI / 6), y2 - hs * Math.sin(a - Math.PI / 6)];
  const p2 = [x2 - hs * Math.cos(a + Math.PI / 6), y2 - hs * Math.sin(a + Math.PI / 6)];
  return `${Ln(x1, y1, x2 - (hs * 0.6) * Math.cos(a), y2 - (hs * 0.6) * Math.sin(a), c, w)}<polygon points="${x2},${y2} ${p1[0]},${p1[1]} ${p2[0]},${p2[1]}" fill="${c}"/>`;
}
function pin(x, y, c = C.blue) {
  return `${Pg(`${x},${y} ${x - 14},${y + 22} ${x + 14},${y + 22}`, C.blueL, c)}<circle cx="${x}" cy="${y}" r="4.5" fill="#fff" stroke="${c}" stroke-width="3"/>${Ln(x - 23, y + 22, x + 23, y + 22, c, 3)}`;
}
function roller(x, y, c = C.blue) {
  return `${Pg(`${x},${y} ${x - 13},${y + 18} ${x + 13},${y + 18}`, C.blueL, c)}<circle cx="${x}" cy="${y}" r="4.5" fill="#fff" stroke="${c}" stroke-width="3"/><circle cx="${x - 7}" cy="${y + 23}" r="4" fill="#fff" stroke="${c}" stroke-width="2.5"/><circle cx="${x + 7}" cy="${y + 23}" r="4" fill="#fff" stroke="${c}" stroke-width="2.5"/>${Ln(x - 23, y + 31, x + 23, y + 31, c, 3)}`;
}
function beamSVG(x0, x1, yc, h, dyFn, fill = C.blueL, stroke = C.blue, n = 40) {
  const top = [], bot = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n, x = x0 + (x1 - x0) * s, dy = dyFn(s);
    top.push(`${x.toFixed(1)},${(yc + dy - h).toFixed(1)}`);
    bot.unshift(`${x.toFixed(1)},${(yc + dy + h).toFixed(1)}`);
  }
  return Pg(top.concat(bot).join(" "), fill, stroke, 3);
}
function distLoad(x0, x1, yTop, yBot, n = 8, c = C.red) {
  let s = Ln(x0, yTop, x1, yTop, c, 3);
  for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; s += Ar(x, yTop, x, yBot, c, 2.5, 8); }
  return s;
}

/* ---------- cálculos a partir de CONFIG ---------- */
const K = (() => {
  const r = CONFIG.ref, E = r.E, Lmm = r.L * 1000;
  const Ii = (d, bf, tf, tw) => (bf * d ** 3 - (bf - tw) * (d - 2 * tf) ** 3) / 12;
  const Ai = (d, bf, tf, tw) => 2 * bf * tf + tw * (d - 2 * tf);
  const p = r.perfil, I = Ii(p.d, p.bf, p.tf, p.tw), c = p.d / 2, W = I / c, A = Ai(p.d, p.bf, p.tf, p.tw), m = A * 7.85e-3;
  const q = r.P / r.L, Mp = r.P * r.L / 4, Mq = q * r.L ** 2 / 8;
  const sig = Mp * 1e6 * c / I;
  const dP = r.P * 1000 * Lmm ** 3 / (48 * E * I), dq = 5 * q * Lmm ** 4 / (384 * E * I);
  const sigAdm = r.fy / r.fsAdm;
  const qpp = m * 9.81 / 1000, Mpp = qpp * r.L ** 2 / 8, Mtot = Mp + Mpp;
  const sigTot = Mtot * 1e6 * c / I, dpp = 5 * qpp * Lmm ** 4 / (384 * E * I), dTot = dP + dpp, dLim = Lmm / r.flechaLim;
  const f = r.folgado, I2 = Ii(f.d, f.bf, f.tf, f.tw), W2 = I2 / (f.d / 2), m2 = Ai(f.d, f.bf, f.tf, f.tw) * 7.85e-3, sig2 = Mp * 1e6 / W2;
  // maquete
  const mq = CONFIG.maquete, IrF = mq.b * mq.h ** 3 / 12, IrU = mq.h * mq.b ** 3 / 12;
  const dMq = g => (g / 1000 * 9.81) * mq.L ** 3 / (48 * mq.E * IrF);
  // concreto
  const cc = CONFIG.concreto, Prup = cc.fct * cc.b * cc.h ** 2 / cc.L / 1000;
  // miolo ocioso (seção maciça × perfil I, mesma altura)
  const mi = CONFIG.miolo;
  const mAr = mi.b * mi.H, mIr = mi.b * mi.H ** 3 / 12, mWr = Math.round(mIr / (mi.H / 2));
  const mIv = (mi.b - mi.tw) * (mi.H - 2 * mi.tf) ** 3 / 12, mAI = 2 * mi.b * mi.tf + mi.tw * (mi.H - 2 * mi.tf);
  const mII = Math.round(Math.round(mIr * 10) / 10 - Math.round(mIv * 10) / 10 + 1e-6), mWI = mII / (mi.H / 2);
  const miolo = { Ar: mAr, Ir: mIr, Wr: mWr, Iv: mIv, AI: mAI, II: mII, WI: mWI, WAr: mWr / mAr, WAI: mWI / mAI,
    gain: (mWI / mAI / (mWr / mAr) - 1) * 100, dA: (1 - mAI / mAr) * 100, dI: (1 - mII / mIr) * 100 };
  // mezanino
  const mz = CONFIG.mezanino, Mm = mz.q * mz.L ** 2 / 8;
  const Wreq = Mm * 1e6 / mz.sigAdm / 1e3, dLimM = mz.L * 1000 / mz.flechaLim;
  const Ireq = 5 * mz.q * (mz.L * 1000) ** 4 / (384 * E * dLimM) / 1e4;
  return {
    I, W, A, m, q, Mp, Mq, sig, dP, dq, sigAdm, qpp, Mpp, Mtot, sigTot, dpp, dTot, dLim,
    WreqRef: Mtot * 1e6 / sigAdm / 1e3, FS: r.fy / sigTot, FSsimple: r.fy / sig,
    I2, W2, m2, sig2, FS2: r.fy / sig2, dm: (m2 / m - 1) * 100,
    IrF, IrU, ratioI: IrU / IrF, dMq,
    Prup, epsCr: cc.fct / cc.Ec * 1000, epsY: r.fy / E * 1000,
    Mm, Wreq, Ireq, miolo,
    Mbi: q * r.L ** 2 / 8, Mbal: q * r.L ** 2 / 2, Mcont: q * r.L ** 2 / 8,
    epsFibra: sig / E * 1000, // ‰  (= mm por metro)
    Ax: r.P * 0.5, Ay: r.P * Math.cos(Math.PI / 6) / 2
  };
})();

/* =============== MÓDULO 1 =============== */
function rRuler(svg, t) {
  const g = CONFIG.regua, w = hold(t);
  const Ifl = g.b * g.h ** 3 / 12, Iup = g.h * g.b ** 3 / 12;
  const dFl = g.F * g.L ** 3 / (48 * g.E * Ifl), dUp = g.F * g.L ** 3 / (48 * g.E * Iup);
  const bF = w * 34, bU = w * 0.8, y0 = 146;
  const col = (cx, c, title, dims, sec, stroke, bend, iLine, iVal, dVal, sub) => `
    ${T(cx, 44, title, { size: 16, bold: true, anchor: "middle", color: c })}
    ${sec}
    ${T(cx, 106, dims, { size: 13, bold: true, anchor: "middle", color: C.grey, mono: true })}
    <path d="M ${cx - 85},${y0} Q ${cx},${y0 + bend * 2} ${cx + 85},${y0}" fill="none" stroke="${c}" stroke-width="${stroke}" stroke-linecap="round"/>
    ${pin(cx - 85, y0 + 4)} ${roller(cx + 85, y0 + 4)}
    ${Ar(cx, 108, cx, y0 - 8 + bend, C.red, 4, 11)} ${T(cx + 10, 122, `F = ${g.F} N`, { size: 13, bold: true, color: C.red, mono: true })}
    ${T(cx - 112, 196, iLine, { size: 13.5, bold: true, mono: true })}
    ${T(cx - 112, 214, iVal, { size: 13.5, bold: true, mono: true, color: c })}
    ${T(cx - 112, 232, "δ = F·L³/(48·E·I)", { size: 13.5, bold: true, mono: true, color: C.grey })}
    ${Rc(cx - 90, 240, 180, 52, "#fff", c, 3, 8)}
    ${T(cx, 266, dVal, { size: 20, bold: true, anchor: "middle", mono: true, color: c })}
    ${T(cx, 284, sub, { size: 13, anchor: "middle", color: C.grey })}`;
  svg.innerHTML = `
    ${T(240, 18, `L = ${g.L} mm · F = ${g.F} N · E = ${fmtI(g.E)} MPa`, { size: 14.5, bold: true, anchor: "middle", mono: true })}
    ${Ln(240, 26, 240, 292, C.mid, 3, "6 6")}
    ${col(120, C.red, "1 · RÉGUA DEITADA", `b = ${g.b} · h = ${g.h} mm`, Rc(102, 64, g.b * 1.2, g.h * 1.2, C.redL, C.red, 2), 5, bF,
      `I = b·h³/12 = ${g.b}·${g.h}³/12`, `I = ${fmtI(Ifl)} mm⁴ (baixa inércia)`, `δ = ${fmt(dFl * w, 1)} mm`, "alta deformação")}
    ${col(360, C.green, "2 · RÉGUA EM PÉ", `b = ${g.h} · h = ${g.b} mm`, Rc(358, 50, g.h * 1.2 + 1, g.b * 1.2, C.greenL, C.green, 2), 14, bU,
      `I = b·h³/12 = ${g.h}·${g.b}³/12`, `I = ${fmtI(Iup)} mm⁴ (${fmt(Iup / Ifl, 0)}× maior)`, `δ = ${fmt(Math.floor(dUp * w * 100 + 1e-9) / 100, 2)} mm`, "quase imperceptível")}`;
}

function rTimeline(svg, t) {
  const k = Math.min(3, Math.floor(t * 4.2));
  const xs = [70, 190, 310, 430];
  const M = [
    ["1638", "Galileu", "σ uniforme", "erro de 3×"],
    ["~1750", "Euler-Bernoulli", "seções planas", "curvatura ∝ M"],
    ["1826", "Navier", "σ = M·y/I", "LN no centroide"],
    ["1940", "Tacoma", "pouca rigidez", "lição de projeto"]
  ];
  let s = Ln(30, 140, 450, 140, C.ink, 5);
  xs.forEach((x, i) => {
    const on = i <= k, cur = i === k, col = i === 3 ? C.red : C.blue;
    s += `<circle cx="${x}" cy="140" r="${cur ? 16 : 12}" fill="${on ? col : "#fff"}" stroke="${on ? col : C.line}" stroke-width="4"/>`;
    s += T(x, 100, M[i][0], { size: 22, bold: true, anchor: "middle", color: on ? col : C.line, mono: true });
    s += T(x, 186, M[i][1], { size: 15, bold: true, anchor: "middle", color: on ? C.ink : C.line });
    s += T(x, 212, M[i][2], { size: 14, anchor: "middle", color: on ? C.grey : C.mid });
    s += T(x, 232, M[i][3], { size: 14, anchor: "middle", color: on ? C.grey : C.mid });
  });
  svg.innerHTML = s;
}

function rGalileu(svg, t) {
  const w = prog(t, 0.05, 0.45), r = prog(t, 0.55, 0.85);
  const bw = 90 * w;
  svg.innerHTML = `
    ${T(125, 30, "GALILEU · 1638", { size: 17, bold: true, anchor: "middle", color: C.amber })}
    ${Rc(40, 60, 34, 130, "#E2E8F0", C.ink, 3)}
    ${Pg(`74,60 ${74 + bw},60 ${74 + bw},190 74,190`, C.amberL, C.amber)}
    ${w > 0.3 ? [75, 110, 150, 185].map(y => Ar(74, y - 5, 74 + bw - 8, y - 5, C.red, 3, 9)).join("") : ""}
    ${T(125, 218, "tração uniforme", { size: 15, anchor: "middle", color: C.grey })}
    ${T(125, 246, "M = σ·b·h²/2", { size: 17, bold: true, anchor: "middle", mono: true, color: C.amber })}
    ${Ln(240, 14, 240, 270, C.mid, 3, "6 6")}
    ${T(355, 30, "ELÁSTICO · EULER-NAVIER", { size: 17, bold: true, anchor: "middle", color: C.blue })}
    ${Rc(270, 60, 34, 130, "#E2E8F0", C.ink, 3)}
    ${Pg(`370,125 370,60 ${370 - 60 * w},60`, C.blueL, C.blue)}
    ${Pg(`370,125 370,190 ${370 + 60 * w},190`, C.redL, C.red)}
    ${Ln(300, 125, 450, 125, C.amber, 3, "7 5")} ${T(432, 117, "LN", { size: 14, bold: true, color: C.amber })}
    ${T(355, 218, "linear: comprime e traciona", { size: 15, anchor: "middle", color: C.grey })}
    ${T(355, 246, "M = σ·b·h²/6", { size: 17, bold: true, anchor: "middle", mono: true, color: C.blue })}
    ${r > 0.05 ? `${Rc(120, 258, 240, 36, C.amberL, C.amber, 3, 8)}${T(240, 283, "Galileu: 3× a resistência real", { size: 17, bold: true, anchor: "middle", color: C.amber })}` : ""}`;
}

function rTacoma(svg, t) {
  let amp = 0, broken = false;
  if (t < 0.78) amp = (t / 0.78) ** 2 * 42; else if (t < 0.94) { broken = true; amp = 42; }
  const f = t * Math.PI * 14, yD = 165, xL = 70, xR = 410, pts = [];
  for (let i = 0; i <= 40; i++) {
    const s = i / 40, x = xL + (xR - xL) * s;
    pts.push({ x, y: yD + Math.sin(Math.PI * s) * Math.sin(f) * amp + Math.sin(2 * Math.PI * s) * Math.cos(f) * amp * 0.45 });
  }
  const L = pts.slice(0, 21).map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const R = pts.slice(20).map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const col = amp > 24 ? C.red : C.amber;
  svg.innerHTML = `
    <g opacity="${0.5 + 0.5 * Math.min(1, t * 1.4)}">${Ar(20, 115, 72, 127, C.blue, 3.5, 10)}${Ar(16, 150, 68, 162, C.blue, 3.5, 10)}${T(18, 100, "VENTO", { size: 15, bold: true, color: C.blue })}</g>
    ${Rc(125, 75, 11, 155, C.mid, C.ink, 2.5)} ${Rc(344, 75, 11, 155, C.mid, C.ink, 2.5)}
    <path d="M 70,165 Q 100,120 130,78 Q 240,155 350,78 Q 380,120 410,165" fill="none" stroke="${C.grey}" stroke-width="3"/>
    ${!broken ? `<polyline points="${pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}" fill="none" stroke="${col}" stroke-width="7" stroke-linecap="round"/>`
      : `<polyline points="${L}" fill="none" stroke="${C.red}" stroke-width="7" stroke-linecap="round" transform="rotate(14,130,165)"/><polyline points="${R}" fill="none" stroke="${C.red}" stroke-width="7" stroke-linecap="round" transform="rotate(-14,350,165)"/>${Rc(130, 36, 220, 34, C.redL, C.red, 3, 8)}${T(240, 60, "COLAPSO · 7/11/1940", { size: 18, bold: true, anchor: "middle", color: C.red })}`}
    ${Rc(95, 248, 290, 40, "#fff", broken ? C.red : C.line, 3, 8)}
    ${T(240, 275, broken ? "≈ 4 meses após a abertura" : `Torção do tabuleiro: ${Math.round(amp / 42 * 100)}%`, { size: 17, bold: true, anchor: "middle", color: broken ? C.red : C.ink })}`;
}

/* =============== MÓDULO 2 =============== */
function rFlexao(svg, t) {
  const w = hold(t), x0 = 80, x1 = 400, xm = 240, y0 = 140, h = 13, bend = w * 40;
  const fy = 40 + w * 26;
  svg.innerHTML = `
    ${Ln(x0, y0, x1, y0, C.line, 2.5, "7 6")}
    ${beamSVG(x0, x1, y0, h, s => bend * Math.sin(Math.PI * s))}
    ${pin(x0, y0 + h)} ${roller(x1, y0 + h)}
    ${Ar(xm, fy + 8, xm, y0 + bend - h - 4, C.red, 5, 13)}
    ${T(xm + 14, fy + 22, `P = ${CONFIG.ref.P} kN`, { size: 18, bold: true, color: C.red, mono: true })}
    ${w > 0.1 ? `${Ln(xm + 30, y0, xm + 30, y0 + bend, C.amber, 3)}${Ln(xm + 22, y0, xm + 38, y0, C.amber, 3)}${Ln(xm + 22, y0 + bend, xm + 38, y0 + bend, C.amber, 3)}${T(xm + 44, y0 + bend + h + 24, `δ = ${fmt(K.dP * w, 1)} mm`, { size: 16, bold: true, color: C.amber, mono: true })}` : ""}
    ${Ar(x0, 248, x0, 200, C.green, 4, 12)} ${T(x0, 272, `R = ${fmt(CONFIG.ref.P / 2)} kN`, { size: 16, bold: true, anchor: "middle", color: C.green, mono: true })}
    ${Ar(x1, 248, x1, 200, C.green, 4, 12)} ${T(x1, 272, `R = ${fmt(CONFIG.ref.P / 2)} kN`, { size: 16, bold: true, anchor: "middle", color: C.green, mono: true })}
    ${T(xm, 266, `Mmáx = ${fmt(K.Mp)} kN·m`, { size: 18, bold: true, anchor: "middle", mono: true })}
    ${T(xm, 288, "L = " + CONFIG.ref.L + " m", { size: 14, anchor: "middle", color: C.grey })}`;
}

function rVigas(svg, t) {
  const rows = [
    { y: 84, name: "Biapoiada", sub: "isostática", val: `${fmt(K.Mbi)} kN·m`, c: C.green, type: "bi" },
    { y: 170, name: "Balanço", sub: "isostática", val: `${fmt(K.Mbal)} kN·m`, c: C.red, type: "bal" },
    { y: 246, name: "Contínua", sub: "hiperestática", val: `−${fmt(K.Mcont)} kN·m`, c: C.amber, type: "cont" }
  ];
  let s = "";
  rows.forEach((r, i) => {
    const w = prog(t, i * 0.25, i * 0.25 + 0.2), vis = t >= i * 0.25 - 0.001;
    if (!vis) return;
    const x0 = 140, x1 = 310, y = r.y;
    s += T(10, y - 6, r.name, { size: 17, bold: true });
    s += T(10, y + 16, r.sub, { size: 14, color: C.grey });
    s += Ln(x0, y, x1, y, C.blue, 9);
    s += distLoad(x0 + 6, x1 - 6, y - 36 + (1 - w) * 12, y - 12, 6);
    if (r.type === "bal") s += Rc(x0 - 14, y - 36, 14, 72, C.mid, C.ink, 3);
    else s += pin(x0, y + 4) + roller(x1, y + 4);
    if (r.type === "cont") s += roller((x0 + x1) / 2, y + 4);
    s += T(350, y - 8, "Mmáx", { size: 14, color: C.grey });
    s += T(350, y + 16, r.val, { size: 18, bold: true, mono: true, color: r.c });
  });
  svg.innerHTML = s;
}

function rApoioMovel(svg, t) {
  const w = pulse(t), dx = w * 34, x0 = 90, x1 = 380 + dx, y = 120;
  svg.innerHTML = `
    ${Rc(x0, y - 13, x1 - x0, 26, C.blueL, C.blue, 3)}
    ${T((x0 + x1) / 2, y + 7, "VIGA", { size: 15, bold: true, anchor: "middle", color: C.blue })}
    ${pin(x0, y + 13)} ${roller(x1 - 10, y + 13)}
    ${T(x0, 190, "fixo", { size: 15, anchor: "middle", color: C.grey, bold: true })}
    ${T(x1 - 10, 190, "móvel", { size: 15, anchor: "middle", color: C.grey, bold: true })}
    ${Ar(x1 - 10, 262, x1 - 10, 210, C.green, 5, 13)} ${T(x1 - 20, 252, "Ry", { size: 20, bold: true, anchor: "end", color: C.green, mono: true })}
    ${Ar(x1 + 4, 70, x1 + 40, 70, C.amber, 4, 12)} ${T(x1 + 2, 56, "Δx livre", { size: 16, bold: true, anchor: "end", color: C.amber })}
    ${Rc(20, 14, 230, 34, "#fff", C.green, 3, 8)} ${T(135, 38, "1 reação: só Ry", { size: 18, bold: true, anchor: "middle", color: C.green })}
    ${T(90, 262, "dilata, gira, sem tensão térmica", { size: 15, color: C.grey })}`;
}

function rApoioFixo(svg, t) {
  const w = prog(t, 0.05, 0.5), x0 = 100, x1 = 390, y = 130, xm = 245;
  svg.innerHTML = `
    ${Rc(x0, y - 13, x1 - x0, 26, C.blueL, C.blue, 3)}
    ${pin(x0, y + 13)} ${roller(x1, y + 13)}
    ${Ar(xm - 40 * w, y - 13 - 74 * w, xm, y - 15, C.red, 5, 13)}
    ${T(xm - 52, 36, "P = 10 kN a 30°", { size: 17, bold: true, anchor: "end", color: C.red, mono: true })}
    ${w > 0.5 ? `
      ${Ar(x0 - 12, y, 28, y, C.green, 5, 13)} ${T(10, y - 18, `Ax = ${fmt(K.Ax)} kN`, { size: 16, bold: true, color: C.green, mono: true })}
      ${Ar(x0, 250, x0, 196, C.green, 5, 13)} ${T(x0 + 12, 244, `Ay = ${fmt(K.Ay, 2)} kN`, { size: 16, bold: true, color: C.green, mono: true })}
      ${Ar(x1, 250, x1, 206, C.green, 5, 13)} ${T(x1 - 12, 244, `By = ${fmt(K.Ay, 2)} kN`, { size: 16, bold: true, anchor: "end", color: C.green, mono: true })}` : ""}
    ${Rc(170, 262, 170, 30, "#fff", C.green, 3, 8)} ${T(255, 283, "2 reações: Rx e Ry", { size: 16, bold: true, anchor: "middle", color: C.green })}`;
}

function rEngaste(svg, t) {
  const w = hold(t), tip = w * 36, x0 = 70, x1 = 400, y0 = 120, h = 14;
  svg.innerHTML = `
    ${Rc(40, 50, 30, 190, C.mid, C.ink, 3)}
    ${beamSVG(x0, x1, y0, h, s => tip * (1.5 * s * s - 0.5 * s ** 3), C.blueL, C.blue)}
    ${Ar(x1 - 10, 40 + tip, x1 - 10, y0 + tip - h - 4, C.red, 5, 13)}
    ${T(x1 - 24, 46 + tip, "P = 2 kN", { size: 17, bold: true, anchor: "end", color: C.red, mono: true })}
    ${Ln(x0, 216, x1, 216, C.grey, 2.5)} ${Ln(x0, 208, x0, 224, C.grey, 2.5)} ${Ln(x1, 208, x1, 224, C.grey, 2.5)} ${T((x0 + x1) / 2, 240, "L = 1,5 m", { size: 15, anchor: "middle", color: C.grey, bold: true })}
    ${w > 0.05 ? `
      <path d="M 120,190 A 44,44 0 0,0 120,100" fill="none" stroke="${C.amber}" stroke-width="5"/><polygon points="120,100 108,102 117,114" fill="${C.amber}"/>
      ${T(130, 82, `M = ${fmt(2 * 1.5)} kN·m`, { size: 18, bold: true, color: C.amber, mono: true })}
      ${Ar(94, 262, 94, 188, C.green, 5, 13)} ${T(106, 262, "Ry = 2,0 kN", { size: 16, bold: true, color: C.green, mono: true })}` : ""}
    ${Rc(236, 262, 234, 34, "#fff", C.amber, 3, 8)} ${T(353, 285, "3 reações: Rx, Ry e M", { size: 17, bold: true, anchor: "middle", color: C.amber })}
    ${T(20, 292, "Rx = 0", { size: 14, color: C.grey, bold: true })}`;
}

/* =============== MÓDULO 3 =============== */
function rCargas(svg, t) {
  const dist = t >= 0.5, lt = dist ? (t - 0.5) / 0.5 : t / 0.5, w = Math.sin(lt * Math.PI);
  const bend = w * (dist ? 24 : 38), x0 = 80, x1 = 400, y0 = 150, h = 12;
  const load = dist
    ? distLoad(x0 + 10, x1 - 10, 72, y0 - h - 6, 8)
    : Ar(240, 66, 240, y0 + bend - h - 4, C.red, 6, 14);
  svg.innerHTML = `
    ${Rc(20, 8, 215, 32, !dist ? C.redL : "#fff", !dist ? C.red : C.mid, 3, 8)}
    ${T(127, 31, `PONTUAL P = ${CONFIG.ref.P} kN`, { size: 16, bold: true, anchor: "middle", color: !dist ? C.red : C.line })}
    ${Rc(245, 8, 215, 32, dist ? C.redL : "#fff", dist ? C.red : C.mid, 3, 8)}
    ${T(352, 31, `DISTRIB. q = ${fmt(K.q)} kN/m`, { size: 16, bold: true, anchor: "middle", color: dist ? C.red : C.line })}
    ${load}
    ${beamSVG(x0, x1, y0 + 0, h, s => bend * Math.sin(Math.PI * s))}
    ${pin(x0, y0 + h)} ${roller(x1, y0 + h)}
    ${Ar(x0, 250, x0, 200, C.green, 4, 12)} ${T(x0, 272, "R = 5,0 kN", { size: 15, bold: true, anchor: "middle", color: C.green, mono: true })}
    ${Ar(x1, 250, x1, 200, C.green, 4, 12)} ${T(x1, 272, "R = 5,0 kN", { size: 15, bold: true, anchor: "middle", color: C.green, mono: true })}
    ${Rc(130, 226, 220, 64, "#fff", C.amber, 3, 8)}
    ${T(240, 252, `Mmáx = ${fmt(dist ? K.Mq : K.Mp)} kN·m`, { size: 19, bold: true, anchor: "middle", color: C.amber, mono: true })}
    ${T(240, 278, `δ = ${fmt(dist ? K.dq : K.dP)} mm`, { size: 19, bold: true, anchor: "middle", color: C.amber, mono: true })}`;
}

function rMaquete(svg, t) {
  const m = CONFIG.maquete;
  const stage = t < 0.2 ? 0 : t < 0.4 ? 1 : t < 0.65 ? 2 : t < 0.9 ? 3 : 0;
  const g = stage ? m.massas[stage - 1] : 0;
  const meas = stage && m.medido[stage - 1] != null;
  const dmm = stage ? (meas ? m.medido[stage - 1] : K.dMq(g)) : 0;
  const delta = dmm * 1.8, x0 = 70, x1 = 370, xm = 220, y0 = 150, h = 8;
  let wts = "";
  for (let i = 0; i < stage; i++) {
    const wy = y0 + delta - h - 24 * (i + 1);
    wts += `${Rc(xm - 30, wy, 60, 22, C.red, "#7F1D1D", 2, 3)}${T(xm, wy + 16, `${m.massas[i]} g`, { size: 14, bold: true, anchor: "middle", color: "#fff", mono: true })}`;
  }
  svg.innerHTML = `
    ${Rc(40, 232, 340, 14, C.mid, C.ink, 2.5)} ${Rc(58, 168, 24, 64, "#E2E8F0", C.ink, 3)} ${Rc(358, 168, 24, 64, "#E2E8F0", C.ink, 3)}
    ${Ln(x0, y0, x1, y0, C.line, 2, "6 5")}
    ${beamSVG(x0, x1, y0, h, s => delta * Math.sin(Math.PI * s), C.greenL, C.green)}
    ${wts}
    ${Rc(300, 40, 170, 100, "#fff", C.ink, 3, 10)}
    ${T(385, 62, "DEFLECTÔMETRO", { size: 13, bold: true, anchor: "middle", color: C.grey })}
    ${T(385, 94, `δ = ${fmt(dmm, 1)} mm`, { size: 22, bold: true, anchor: "middle", mono: true, color: C.amber })}
    ${T(385, 118, `${g} g`, { size: 17, bold: true, anchor: "middle", mono: true, color: C.green })}
    ${T(385, 134, stage ? (meas ? "medido" : "previsto (ilustrativo)") : "sem carga", { size: 13, anchor: "middle", color: C.grey })}
    ${T(240, 280, stage === 0 ? "Sem carga: volta à posição original (elástico)" : `${g} g → δ proporcional`, { size: 17, bold: true, anchor: "middle" })}`;
}

function rFibras(svg, t) {
  const w = hold(t), sh = w * 26, cx = 240, cy = 140, hw = 130, hh = 62;
  const eps = fmt(K.epsFibra, 2);
  svg.innerHTML = `
    ${Pg(`${cx - hw + sh},${cy - hh} ${cx + hw - sh},${cy - hh} ${cx + hw},${cy} ${cx - hw},${cy}`, C.blueL, C.blue)}
    ${Pg(`${cx - hw},${cy} ${cx + hw},${cy} ${cx + hw + sh},${cy + hh} ${cx - hw - sh},${cy + hh}`, C.redL, C.red)}
    ${Ln(cx - hw - 24, cy, cx + hw + 20, cy, C.amber, 4, "8 5")}
    ${T(cx, cy - 22, w > 0.05 ? "COMPRESSÃO · encurta" : "fibras superiores", { size: 17, bold: true, anchor: "middle", color: C.blue })}
    ${T(cx, cy + 36, w > 0.05 ? "TRAÇÃO · alonga" : "fibras inferiores", { size: 17, bold: true, anchor: "middle", color: C.red })}
    ${Rc(cx + hw + 22, cy - 13, 62, 26, "#fff", C.amber, 3, 6)} ${T(cx + hw + 53, cy + 6, "LN", { size: 17, bold: true, anchor: "middle", color: C.amber })}
    ${w > 0.05 ? `${Ar(cx - hw - sh - 4, cy + hh + 18, cx - hw - sh - 40, cy + hh + 18, C.red, 3.5, 10)}${Ar(cx + hw + sh + 4, cy + hh + 18, cx + hw + sh + 40, cy + hh + 18, C.red, 3.5, 10)}` : ""}
    ${T(cx, 248, "Na linha neutra: ε = 0 e σ = 0", { size: 18, bold: true, anchor: "middle", color: C.amber })}
    ${T(cx, 280, `fibra inferior alonga ${eps} mm por metro`, { size: 16, anchor: "middle", color: C.grey })}`;
}

/* =============== MÓDULO 4 =============== */
function rDeducao(svg, t) {
  const rows = [
    ["Seções planas permanecem planas", "ε varia linearmente com y"],
    ["Geometria da curvatura", "ε = −y/ρ"],
    ["Material elástico (Hooke)", "σ = E·ε = −E·y/ρ"],
    ["Equilíbrio: M = ∫σ·y dA", "σ = −M·y/I"]
  ];
  let s = "";
  rows.forEach((r, i) => {
    if (t < i * 0.22 - 0.001) return;
    const cur = (i === 3) || (t < (i + 1) * 0.22), y = 24 + i * 68;
    const col = i === 3 ? C.green : C.blue;
    if (i === 3) s += Rc(14, y - 8, 452, 62, C.greenL, C.green, 3, 10);
    s += `<circle cx="34" cy="${y + 22}" r="15" fill="${col}"/>` + T(34, y + 29, String(i + 1), { size: 18, bold: true, anchor: "middle", color: "#fff" });
    s += T(62, y + 14, r[0], { size: 16, color: C.grey, bold: true });
    s += T(62, y + 42, r[1], { size: 22, bold: true, mono: true, color: i === 3 ? C.green : C.ink });
  });
  svg.innerHTML = s;
}

function rTensoes(svg, t) {
  const w = hold(t), len = 15 + w * 90, cx = 285, cy = 158, hh = 76, s = K.sig * w;
  svg.innerHTML = `
    ${T(24, 30, "σ = −M·y / I", { size: 24, bold: true, mono: true, color: C.blue })}
    ${Rc(64, cy - hh, 38, hh * 2, "#E2E8F0", C.ink, 3)} ${Ln(48, cy, 118, cy, C.amber, 3, "7 5")} ${T(44, cy + 5, "y=0", { size: 14, anchor: "end", color: C.amber, bold: true })}
    ${Ln(cx, cy - hh - 10, cx, cy + hh + 10, C.ink, 3)} ${Ln(cx - 125, cy, cx + 125, cy, C.amber, 3, "7 5")}
    ${Pg(`${cx},${cy} ${cx},${cy - hh} ${cx - len},${cy - hh}`, C.blueL, C.blue)}
    ${Pg(`${cx},${cy} ${cx},${cy + hh} ${cx + len},${cy + hh}`, C.redL, C.red)}
    ${T(cx - len - 6, cy - hh - 8, `−${fmt(s, 0)} MPa`, { size: 18, bold: true, anchor: "end", color: C.blue, mono: true })}
    ${T(cx + len + 6, cy + hh + 20, `+${fmt(s, 0)} MPa`, { size: 18, bold: true, color: C.red, mono: true })}
    ${T(cx + 12, cy - 8, "LN: σ = 0", { size: 15, bold: true, color: C.amber })}
    ${T(240, 290, `M = ${fmt(K.Mp, 0)} kN·m · I = ${fmt(K.I / 1e4, 0)} cm⁴ · y = ${CONFIG.ref.perfil.d / 2} mm`, { size: 15, bold: true, anchor: "middle", color: C.grey, mono: true })}`;
}

function rHooke(svg, t) {
  const w = hold(t);
  const panel = (ox, title, sub, endLbl, col, yLbl, xLbl, xEnd) => {
    const px = ox + 10 + w * (xEnd - 10), py = 220 - w * 130;
    return `${T(ox + 85, 28, title, { size: 17, bold: true, anchor: "middle", color: col })}
      ${T(ox + 85, 48, sub, { size: 14, anchor: "middle", color: C.grey, mono: true })}
      ${Ar(ox, 220, ox, 70, C.ink, 3, 9)} ${Ar(ox, 220, ox + 180, 220, C.ink, 3, 9)}
      ${T(ox + 8, 76, yLbl, { size: 14, bold: true, color: col })} ${T(ox + 178, 242, "ε", { size: 16, bold: true, anchor: "end" })}
      ${Ln(ox, 220, ox + xEnd, 90, col, 5)}
      ${Ln(ox, py, px, py, C.mid, 2, "4 4")} ${Ln(px, 220, px, py, C.mid, 2, "4 4")}
      <circle cx="${px}" cy="${py}" r="7" fill="${C.amber}" stroke="#fff" stroke-width="2"/>
      ${T(ox + 85, 268, endLbl, { size: 15, bold: true, anchor: "middle", color: col })}
      ${T(ox + 85, 288, xLbl, { size: 13, anchor: "middle", color: C.grey })}`;
  };
  svg.innerHTML =
    panel(30, "AÇO", "E = 200 GPa", `escoa a ε = ${fmt(K.epsY, 2)}‰`, C.green, "σ ≤ 250 MPa", "escala: até 1,4‰", 160) +
    Ln(240, 14, 240, 290, C.mid, 3, "6 6") +
    panel(270, "CONCRETO (tração)", "E ≈ 27 GPa", `fissura a ε ≈ ${fmt(K.epsCr, 2)}‰`, C.red, "σ ≤ 4,5 MPa", "escala: até 0,2‰", 150);
}

function rEnsaio(svg, t) {
  const load = Math.min(1, t / 0.72), cracked = t >= 0.62 && t < 0.97;
  const drop = load * 10, x0 = 70, x1 = 410, y0 = 170, h = 24;
  const a = CONFIG.concreto.a / CONFIG.concreto.L * (x1 - x0), xa = x0 + a, xb = x1 - a;
  const P = load * K.Prup;
  svg.innerHTML = `
    ${Rc(xa - 36, 34 + drop, xb - xa + 72, 22, C.mid, C.ink, 3, 4)} ${T(240, 50 + drop, "PRENSA", { size: 14, bold: true, anchor: "middle" })}
    ${Ar(xa, 58 + drop, xa, y0 - h - 3 + drop * 0.5, C.red, 5, 12)} ${Ar(xb, 58 + drop, xb, y0 - h - 3 + drop * 0.5, C.red, 5, 12)}
    ${Rc(x0, y0 - h + drop * 0.5, x1 - x0, h * 2, "#E2E8F0", C.ink, 3)}
    ${Rc(xa, y0 - h + drop * 0.5, xb - xa, h * 2, C.amberL, C.amber, 3)}
    ${T(240, y0 + h + 40 + drop * 0.5, "V = 0 · M constante", { size: 16, bold: true, anchor: "middle", color: C.amber })}
    ${cracked ? `<polyline points="240,${y0 + h + drop * 0.5} 236,${y0 + 6 + drop * 0.5} 244,${y0 - 6 + drop * 0.5} 239,${y0 - 14 + drop * 0.5}" fill="none" stroke="${C.red}" stroke-width="5" stroke-linecap="round"/>` : ""}
    ${pin(x0 + 22, y0 + h + drop * 0.5)} ${roller(x1 - 22, y0 + h + drop * 0.5)}
    ${cracked
      ? `${Rc(70, 246, 340, 40, C.redL, C.red, 3, 8)}${T(240, 273, `FISSURA NA BASE · fct,f = ${fmt(CONFIG.concreto.fct)} MPa`, { size: 16, bold: true, anchor: "middle", color: C.red })}`
      : T(240, 272, `P = ${fmt(P, 1)} kN (concreto simples)`, { size: 18, bold: true, anchor: "middle", mono: true })}`;
}

/* =============== MÓDULO 5 =============== */
function rAltura(svg, t) {
  const w = hold(t), by = 170;
  const cols = [
    { x: 90, bw: 40, bh: 48, lbl: "BASE", f: 1, c: C.blue, leg: "momento de inércia original" },
    { x: 240, bw: 40 + 40 * w, bh: 48, lbl: "DOBRAR b", f: 1 + w, c: C.amber, leg: "só a base: dobra I" },
    { x: 390, bw: 40, bh: 48 + 48 * w, lbl: "DOBRAR h", f: 1 + 7 * w, c: C.red, leg: "só a altura: × 8!" }
  ];
  let s = "";
  cols.forEach(c => {
    s += T(c.x, 30, c.lbl, { size: 17, bold: true, anchor: "middle", color: c.c });
    s += Rc(c.x - c.bw / 2, by - c.bh, c.bw, c.bh, "#fff", c.c, 4);
    s += T(c.x, 212, `I × ${fmt(c.f, 1)}`, { size: 22, bold: true, anchor: "middle", mono: true, color: c.c });
    s += T(c.x, 234, c.leg, { size: 13, bold: true, anchor: "middle", color: C.grey });
  });
  svg.innerHTML = s + Ln(30, by, 450, by, C.ink, 3) +
    T(240, 262, "I = b·h³/12   →   (2h)³ = 8·h³", { size: 17, bold: true, anchor: "middle", mono: true }) +
    T(240, 288, "A altura (h) tem impacto cúbico na inércia!", { size: 15, bold: true, anchor: "middle", color: C.amber });
}

function rMiolo(svg, t) {
  const mi = CONFIG.miolo, k = K.miolo, sc = 4, y0 = 42, hb = mi.H * sc;
  const rh2 = v => fmt(Math.round(v * 100 + 1e-9) / 100, 2);
  const cL = 120, cR = 360, bw = mi.b * sc, tf = mi.tf * sc, tw = mi.tw * sc;
  let s = `${Ln(240, 8, 240, 224, C.mid, 3, "6 6")}
    ${T(cL, 16, "SEÇÃO MACIÇA", { size: 15, bold: true, anchor: "middle", color: C.blue })}
    ${T(cR, 16, "PERFIL I OTIMIZADO", { size: 15, bold: true, anchor: "middle", color: C.green })}
    ${Rc(cL - bw / 2, y0, bw, hb, C.blueL, C.blue, 3)}
    ${Rc(cL - bw / 2, y0 + 24, bw, 32, C.amberL, C.amber, 2, 0)}
    ${T(cL + bw / 2 + 8, y0 + 44, "miolo ocioso", { size: 13, bold: true, color: C.amber })}
    ${T(cL - bw / 2 - 6, y0 + 44, `${mi.H} cm`, { size: 13, bold: true, anchor: "end", mono: true })}
    ${T(cL, y0 - 6, `${mi.b} cm`, { size: 13, bold: true, anchor: "middle", mono: true })}
    ${Rc(cR - bw / 2, y0, bw, tf, C.greenL, C.green, 3)} ${Rc(cR - bw / 2, y0 + hb - tf, bw, tf, C.greenL, C.green, 3)}
    ${Rc(cR - tw / 2, y0 + tf, tw, hb - 2 * tf, C.greenL, C.green, 3)}
    ${Rc(cR - bw / 2, y0 + tf, bw / 2 - tw / 2, hb - 2 * tf, "none", C.amber, 2)} ${Rc(cR + tw / 2, y0 + tf, bw / 2 - tw / 2, hb - 2 * tf, "none", C.amber, 2)}
    ${T(cR + bw / 2 + 8, y0 + 12, `mesas ${mi.b}×${mi.tf}`, { size: 13, bold: true, mono: true, color: C.grey })}
    ${T(cR + bw / 2 + 8, y0 + 46, `alma ${fmt(mi.tw)}`, { size: 13, bold: true, mono: true, color: C.grey })}`;
  const L = (x, y, txt, col, sz = 14) => T(x, y, txt, { size: sz, bold: true, mono: true, color: col });
  if (t > 0.05) s += L(10, 138, `A = ${fmtI(k.Ar)} cm²`, C.blue) + L(10, 156, `I = ${mi.b}·${mi.H}³/12`, C.blue) + L(10, 172, `  = ${fmtI(k.Ir)} cm⁴`, C.blue) + L(10, 192, `W = ${fmtI(k.Ir)}/${mi.H / 2} = ${fmtI(k.Wr)} cm³`, C.blue);
  if (t > 0.3) s += L(250, 138, `A = ${fmt(k.AI)} cm² (−${fmt(k.dA, 0)}%)`, C.green) + L(250, 156, `I = ${fmtI(k.Ir)} − ${fmtI(k.Iv)}`, C.green) + L(250, 172, `  = ${fmtI(k.II)} cm⁴ (−${fmt(k.dI, 0)}%)`, C.green) + L(250, 192, `W = ${fmtI(k.II)}/${mi.H / 2} = ${fmtI(k.WI)} cm³`, C.green);
  if (t > 0.6) s += L(10, 216, `W/A = ${fmtI(k.Wr)}/${fmtI(k.Ar)} = ${rh2(k.Wr / k.Ar)} cm`, C.blue, 13.5) + L(250, 216, `W/A = ${fmtI(k.WI)}/${fmt(k.AI)} = ${rh2(k.WI / k.AI)} cm`, C.green, 13.5);
  if (t > 0.8) s += `${Rc(14, 230, 452, 62, C.greenL, C.green, 3, 10)}
    ${T(240, 254, `Ganho = (${rh2(k.WI / k.AI)} − ${rh2(k.Wr / k.Ar)}) / ${rh2(k.Wr / k.Ar)} = +${fmt(k.gain, 0)}% de eficiência (W/A)`, { size: 15, bold: true, anchor: "middle", color: C.green })}
    ${T(240, 277, `Corta ${fmt(k.dA, 0)}% do peso e perde só ${fmt(k.dI, 0)}% da inércia`, { size: 15, bold: true, anchor: "middle", color: C.ink })}`;
  svg.innerHTML = s;
}

function rMezanino(svg, t) {
  const mz = CONFIG.mezanino, Mr = Math.round(K.Mm * 10) / 10, limCm = mz.L * 100 / mz.flechaLim;
  const rows = [
    [96, `Dados: L = ${mz.L} m (${mz.L * 100} cm) · q = ${mz.q} kN/m`, C.ink],
    [120, `M = q·L²/8 = ${mz.q}·${mz.L}²/8 = ${fmt(K.Mm)} kN·m`, C.ink],
    [146, `Resistência: Wx ≥ M/σadm`, C.blue],
    [164, `= ${fmtI(Mr * 100)} / ${fmt(mz.sigAdm / 10)} = ${fmt(K.Wreq, 0)} cm³ (menor)`, C.blue],
    [190, `Flecha ≤ L/${mz.flechaLim} = ${fmt(limCm, 2)} cm  →`, C.red],
    [208, `I ≥ 5·q·L³·${mz.flechaLim}/(384·E) = ${fmtI(K.Ireq)} cm⁴ (maior)`, C.red]
  ];
  let s = distLoad(110, 370, 8, 26, 9) + Ln(110, 34, 370, 34, C.blue, 8) + pin(110, 38) + roller(370, 38);
  s += T(472, 16, "NBR 8800", { size: 14, bold: true, anchor: "end", color: C.grey });
  rows.forEach((r, i) => { if (t >= i * 0.14 - 0.001) s += T(10, r[0], r[1], { size: 14.5, bold: true, mono: true, color: r[2] }); });
  if (t > 0.86) s += Rc(14, 230, 452, 52, C.greenL, C.green, 3, 10) + T(240, 263, "A flecha manda: exige perfil maior", { size: 19, bold: true, anchor: "middle", color: C.green });
  svg.innerHTML = s;
}

/* =============== MÓDULO 6 =============== */
function diagBase(svg, kind, t) {
  const r = CONFIG.ref, R = r.P / 2, a = r.L / 2;
  const sweep = clamp(t / 0.72, 0, 1), x0 = 95, x1 = 385, xm = 240, curX = x0 + sweep * (x1 - x0);
  const VB = 150, MB = 212, vamp = 28, mamp = 46;
  let dec, dmf, mLbl;
  if (kind === "P") {
    dec = `M ${x0},${VB} L ${x0},${VB - vamp} ` + (curX <= xm ? `L ${curX},${VB - vamp} L ${curX},${VB} Z` : `L ${xm},${VB - vamp} L ${xm},${VB + vamp} L ${curX},${VB + vamp} L ${curX},${VB} Z`);
    const my = x => x <= xm ? MB + (x - x0) / (xm - x0) * mamp : MB + (x1 - x) / (x1 - xm) * mamp;
    dmf = `M ${x0},${MB} ` + (curX <= xm ? `L ${curX},${my(curX)} L ${curX},${MB} Z` : `L ${xm},${MB + mamp} L ${curX},${my(curX)} L ${curX},${MB} Z`);
    mLbl = `Mmáx = P·L/4 = ${fmt(K.Mp)} kN·m (= área do V)`;
  } else {
    const vy = x => VB - vamp * (1 - 2 * (x - x0) / (x1 - x0));
    let p = `M ${x0},${VB} L ${x0},${vy(x0)} `; for (let x = x0; x <= curX; x += 4) p += `L ${x},${vy(x)} `;
    dec = p + `L ${curX},${vy(curX)} L ${curX},${VB} Z`;
    const my = x => { const q = (x - x0) / (x1 - x0); return MB + mamp * 4 * q * (1 - q); };
    let q = `M ${x0},${MB} `; for (let x = x0; x <= curX; x += 4) q += `L ${x},${my(x)} `;
    dmf = q + `L ${curX},${my(curX)} L ${curX},${MB} Z`;
    mLbl = `Mmáx = q·L²/8 = ${fmt(K.Mq)} kN·m (= área do triângulo)`;
  }
  const load = kind === "P" ? Ar(xm, 12, xm, 50, C.red, 5, 12) + T(xm + 12, 28, `P = ${r.P} kN`, { size: 15, bold: true, color: C.red, mono: true })
    : distLoad(x0, x1, 24, 46, 10) + T(xm, 13, `q = ${fmt(K.q)} kN/m`, { size: 14, bold: true, anchor: "middle", color: C.red, mono: true });
  const pts = d => d.replace(/[MLZ]/g, "").replace(/\s+/g, " ").trim();
  const sg = n => (n >= 0 ? "+" : "−") + fmt(Math.abs(n));
  const vL = kind === "P" ? `${sg(R)} = Ay` : `${sg(R)} = Ay`;
  const vR = kind === "P" ? `${sg(-R)} = Ay − P` : `${sg(-R)} = −By`;
  const areaL = kind === "P" ? T(x0 + 12, VB - 8, `A = ${fmt(R, 0)}·${fmt(a, 0)} = ${fmt(R * a, 0)}`, { size: 14, bold: true, color: C.blue, mono: true }) : T(x0 + 8, VB - 5, `A = ${fmt(R * a / 2, 0)}`, { size: 13, bold: true, color: C.blue, mono: true });
  const areaR = kind === "P" ? T(x1 - 12, VB + 20, `A = −${fmt(R, 0)}·${fmt(a, 0)} = −${fmt(R * a, 0)}`, { size: 14, bold: true, anchor: "end", color: C.blue, mono: true }) : T(x1 - 8, VB + 18, `A = −${fmt(R * a / 2, 0)}`, { size: 13, bold: true, anchor: "end", color: C.blue, mono: true });
  svg.innerHTML = `
    ${Ln(x0, 56, x1, 56, C.blue, 8)} ${load}
    ${pin(x0, 58)} ${roller(x1, 58)}
    ${T(6, 24, `Ay = ${fmt(R, 0)} kN`, { size: 13, bold: true, color: C.green, mono: true })} ${T(474, 24, `By = ${fmt(R, 0)} kN`, { size: 13, bold: true, anchor: "end", color: C.green, mono: true })}
    ${T(x0, 102, "x = 0", { size: 13, bold: true, anchor: "middle", color: C.grey })} ${T(xm, 102, `x = ${fmt(a, 0)} m`, { size: 13, bold: true, anchor: "middle", color: C.grey })} ${T(x1, 102, `x = ${fmt(r.L, 0)} m`, { size: 13, bold: true, anchor: "middle", color: C.grey })}
    ${T(8, VB + 5, "V", { size: 18, bold: true, color: C.blue })} ${Ln(x0, VB, x1, VB, C.line, 2)}
    ${Pg(pts(dec), C.blueL, C.blue, 3)}
    ${T(8, MB + 5, "M", { size: 18, bold: true, color: C.amber })} ${Ln(x0, MB, x1, MB, C.line, 2)}
    ${Pg(pts(dmf), C.amberL, C.amber, 3)}
    ${sweep > (kind === "P" ? 0.3 : 0.15) ? areaL : ""} ${sweep > 0.85 ? areaR : ""}
    ${sweep > 0.08 ? T(x0 + 6, VB - vamp - 6, vL, { size: 14, bold: true, color: C.blue, mono: true }) : ""}
    ${sweep > 0.9 ? T(x1 - 6, VB + vamp + 18, vR, { size: 14, bold: true, anchor: "end", color: C.blue, mono: true }) : ""}
    ${sweep >= 0.5 ? `<circle cx="${xm}" cy="${MB + mamp}" r="5" fill="${C.amber}"/>${T(xm, 294, mLbl, { size: 14, bold: true, anchor: "middle", color: C.amber, mono: true })}` : ""}
    ${Ln(curX, 108, curX, MB + mamp + 4, C.grey, 1.5, "4 4")}`;
}
const rDiagP = (svg, t) => diagBase(svg, "P", t);
const rDiagQ = (svg, t) => diagBase(svg, "Q", t);

/* ---- tela de cálculo (reações + V e M por trecho) ---- */
function calcScreen(svg, t, kind) {
  const r = CONFIG.ref, L = r.L, P = r.P, a = L / 2, R = P / 2, q = K.q;
  const x0 = 100, x1 = 380, xm = 240, yb = 40, f0 = n => fmt(n, 0), f1 = n => fmt(n, 1);
  let s = Ln(x0, yb, x1, yb, C.blue, 8);
  s += kind === "P" ? Ar(xm, 6, xm, yb - 6, C.red, 4, 11) + T(xm + 10, 20, `P = ${P} kN`, { size: 15, bold: true, color: C.red, mono: true })
    : distLoad(x0, x1, 18, yb - 6, 10) + T(xm, 12, `q = ${fmt(q)} kN/m`, { size: 14, bold: true, anchor: "middle", color: C.red, mono: true });
  s += pin(x0, yb + 4) + roller(x1, yb + 4);
  s += T(x0 - 38, 64, "A", { size: 17, bold: true, anchor: "middle" }) + T(x1 + 38, 64, "B", { size: 17, bold: true, anchor: "middle" });
  s += Ln(x0, 90, x1, 90, C.grey, 1.5) + [x0, xm, x1].map(x => Ln(x, 84, x, 96, C.grey, 1.5)).join("");
  s += T((x0 + xm) / 2, 86, `${f0(a)} m`, { size: 13, bold: true, anchor: "middle", color: C.grey }) + T((xm + x1) / 2, 86, `${f0(a)} m`, { size: 13, bold: true, anchor: "middle", color: C.grey });
  const rows = kind === "P" ? [
    [`1 REAÇÕES  (Ax, Ay, By)`, "h"],
    [`ΣFx = 0  →  Ax = 0`, C.green],
    [`ΣMA = 0:  By·${f0(L)} − ${P}·${f0(a)} = 0  →  By = ${f0(R)} kN`, C.green],
    [`ΣFy = 0:  Ay + ${f0(R)} − ${P} = 0  →  Ay = ${f0(R)} kN`, C.green],
    [`2 ESFORÇOS POR TRECHO`, "h"],
    [`0 ≤ x < ${f0(a)}:  V = Ay = +${f0(R)} kN;  M = ${f0(R)}·x`, C.blue],
    [`2 < x ≤ ${f0(L)}:  V = ${f0(R)} − ${P} = −${f0(R)} kN;  M = ${f0(R)}x − ${P}(x−${f0(a)})`, C.blue],
    [`x = ${f0(a)}: M = ${f0(R)}·${f0(a)} = ${f0(R * a)} kN·m  |  x = ${f0(L)}: M = 0 ✓`, C.blue],
    [`Mmáx = ${f0(R * a)} kN·m onde V muda de sinal`, C.amber]
  ] : [
    [`1 REAÇÕES  (Ax, Ay, By)`, "h"],
    [`Q = q·L = ${fmt(q)}·${f0(L)} = ${P} kN, aplicada em x = ${f0(a)} m`, C.green],
    [`ΣMA = 0:  By·${f0(L)} − ${P}·${f0(a)} = 0  →  By = ${f0(R)} kN`, C.green],
    [`ΣFy = 0:  Ay = ${P} − ${f0(R)} = ${f0(R)} kN   (Ax = 0)`, C.green],
    [`2 ESFORÇOS  (corte em x)`, "h"],
    [`V(x) = Ay − q·x = ${f0(R)} − ${fmt(q)}·x`, C.blue],
    [`V = 0  →  x = ${f0(R)}/${fmt(q)} = ${f0(a)} m  (V(${f0(L)}) = −${f0(R)} kN)`, C.blue],
    [`M(x) = ${f0(R)}·x − ${fmt(q / 2, 2)}·x²  →  M(${f0(a)}) = ${f0(R * a - q / 2 * a * a)} kN·m`, C.blue],
    [`Mmáx = q·L²/8 = ${f0(K.Mq)} kN·m  (parábola)`, C.amber]
  ];
  const ys = [112, 131, 150, 169, 192, 211, 230, 249, 280];
  rows.forEach((rw, i) => {
    if (t < i * 0.105 - 0.001) return;
    if (rw[1] === "h") s += T(10, ys[i], rw[0], { size: 13, bold: true, color: C.grey });
    else s += T(10, ys[i], rw[0], { size: 14.5, bold: true, mono: true, color: rw[1] });
  });
  svg.innerHTML = s;
}
const rCalcP = (svg, t) => calcScreen(svg, t, "P");
const rCalcQ = (svg, t) => calcScreen(svg, t, "Q");

/* ---- telas 3D: viga real em perspectiva + diagramas V e M alinhados ---- */
function viga3D(svg, kind, t) {
  const r = CONFIG.ref, R = r.P / 2, isP = kind === "P";
  const x0 = 70, x1 = 392, xm = (x0 + x1) / 2, ox = 22, oy = -12;     // oy < 0: profundidade sobe
  const yc = 88, H = 28, tf = 6, D = 13;                              // D = flecha exagerada (unid. SVG)
  const bend = prog(t, 0.04, 0.28), sweep = prog(t, 0.25, 0.75), tag = t > 0.8;
  const X = s => x0 + s * (x1 - x0);
  const shape = s => isP
    ? (s <= 0.5 ? 3 * s - 4 * s ** 3 : 3 * (1 - s) - 4 * (1 - s) ** 3)
    : 3.2 * (s - 2 * s ** 3 + s ** 4);
  const dy = s => bend * D * shape(s);
  const yT = s => yc - H / 2 + dy(s), yB = s => yc + H / 2 + dy(s);
  const N = 36, S = Array.from({ length: N + 1 }, (_, i) => i / N);
  const P2 = a => a.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const band = (f1, f2, ex = 0, ey = 0) =>   // faixa entre duas curvas (com deslocamento de profundidade)
    P2(S.map(s => [X(s) + ex, f1(s) + ey]).concat(S.slice().reverse().map(s => [X(s) + ex, f2(s) + ey])));
  const SURF = "#EFF6FF", WEB = "#BFDBFE", END = "#93C5FD";

  /* --- viga em perspectiva (alma recuada, mesas com profundidade) --- */
  let s = Pg(band(s => yT(s) + tf, s => yB(s) - tf, ox / 2, oy / 2), WEB, C.blue, 2);                 // alma
  s += Pg(P2(S.map(q => [X(q), yB(q) - tf]).concat(S.slice().reverse().map(q => [X(q) + ox / 2, yB(q) - tf + oy / 2]))), SURF, C.blue, 2); // mesa inf. (topo)
  s += Pg(band(q => yB(q) - tf, q => yB(q)), C.blueL, C.blue, 3);                                      // mesa inf. (frente)
  s += Pg(`${x1},${yB(1) - tf} ${x1 + ox},${yB(1) - tf + oy} ${x1 + ox},${yB(1) + oy} ${x1},${yB(1)}`, END, C.blue, 2);   // topo da mesa inf. (fim)
  s += Pg(`${x1},${yT(1)} ${x1 + ox},${yT(1) + oy} ${x1 + ox},${yT(1) + tf + oy} ${x1},${yT(1) + tf}`, END, C.blue, 2);    // fim mesa sup.
  s += Pg(P2(S.map(q => [X(q), yT(q)]).concat(S.slice().reverse().map(q => [X(q) + ox, yT(q) + oy]))), SURF, C.blue, 3);   // mesa sup. (topo)
  s += Pg(band(q => yT(q), q => yT(q) + tf), C.blueL, C.blue, 3);                                      // mesa sup. (frente)
  s += pin(x0, yB(0)) + roller(x1, yB(1));

  /* --- carga --- */
  const tipY = q => yT(q) + oy / 2 - 1, cx = q => X(q) + ox / 2;
  if (isP) {
    s += Ar(cx(0.5), 30, cx(0.5), tipY(0.5), C.red, 5, 12) + T(cx(0.5) + 14, 30, `P = ${r.P} kN`, { size: 15, bold: true, color: C.red, mono: true });
  } else {
    s += Ln(cx(0), 38, cx(1), 38, C.red, 3);
    for (let i = 0; i <= 10; i++) { const q = i / 10; s += Ar(cx(q), 38, cx(q), tipY(q), C.red, 2.5, 8); }
    s += T(cx(0.5), 22, `q = ${fmt(K.q)} kN/m`, { size: 14, bold: true, anchor: "middle", color: C.red, mono: true });
  }
  s += T(8, 18, isP ? "Ex.: viga de ponte rolante" : "Ex.: viga de mezanino", { size: 13, bold: true, color: C.grey });
  s += T(x0, 150, `Ay = ${fmt(R, 0)} kN`, { size: 13, bold: true, anchor: "middle", color: C.green, mono: true });
  s += T(x1, 158, `By = ${fmt(R, 0)} kN`, { size: 13, bold: true, anchor: "middle", color: C.green, mono: true });

  /* --- setas apontando tópicos (aparecem no fim) --- */
  if (tag) {
    s += T(100, 134, "Cortante máx.", { size: 13.5, bold: true, color: C.blue }) + Ar(112, 121, x0 + 28, yB(0.04) + 1, C.blue, 2.5, 9);
    s += T(245, 146, "Flecha máx.", { size: 13.5, bold: true, anchor: "middle", color: C.red }) + Ar(xm, 132, xm, yB(0.5) + 2, C.red, 2.5, 9);
    s += T(300, 134, "Momento máx.", { size: 13.5, bold: true, color: C.amber }) + Ar(312, 121, X(0.6), yB(0.6) + 1, C.amber, 2.5, 9);
  }

  /* --- diagramas V e M alinhados com a viga --- */
  const VB = 194, MB = 234, va = 20, ma = 34, cut = sweep;
  const dV = isP
    ? (cut <= 0.5 ? [[0, 1], [cut, 1]] : [[0, 1], [0.5, 1], [0.5, -1], [cut, -1]])
    : [[0, 1], [cut, 1 - 2 * cut]];
  const dM = [];
  for (let i = 0; i <= 40; i++) { const q = cut * i / 40; dM.push([q, isP ? (q <= 0.5 ? 2 * q : 2 * (1 - q)) : 4 * q * (1 - q)]); }
  if (isP && cut > 0.5) dM.splice(dM.findIndex(p => p[0] > 0.5), 0, [0.5, 1]);
  s += T(8, VB + 6, "V", { size: 18, bold: true, color: C.blue }) + Ln(x0, VB, x1, VB, C.line, 2);
  s += Pg(P2([[x0, VB]].concat(dV.map(p => [X(p[0]), VB - va * p[1]]), [[X(cut), VB]])), C.blueL, C.blue, 3);
  s += T(8, MB + 6, "M", { size: 18, bold: true, color: C.amber }) + Ln(x0, MB, x1, MB, C.line, 2);
  s += Pg(P2([[x0, MB]].concat(dM.map(p => [X(p[0]), MB + ma * p[1]]), [[X(cut), MB]])), C.amberL, C.amber, 3);
  if (sweep > 0.1) s += T(x0 + 6, VB - va - 5, `+${fmt(R, 0)} kN`, { size: 13, bold: true, color: C.blue, mono: true });
  if (sweep > 0.92) s += T(x1 - 6, VB + va + 15, `−${fmt(R, 0)} kN`, { size: 13, bold: true, anchor: "end", color: C.blue, mono: true });
  if (sweep > 0.55) s += `<circle cx="${xm}" cy="${MB + ma}" r="5" fill="${C.amber}"/>`;
  if (tag) {
    const Mx = isP ? K.Mp : K.Mq;
    s += T(262, 288, `Mmáx = ${fmt(Mx)} kN·m (meio)`, { size: 14, bold: true, color: C.amber, mono: true }) + Ar(258, 279, xm + 4, MB + ma + 3, C.amber, 2.5, 9);
    s += T(x1 + 8, VB - 6, "Vmáx", { size: 13, bold: true, color: C.blue, mono: true }) + T(x1 + 8, VB + 9, `${fmt(R, 0)} kN`, { size: 13, bold: true, color: C.blue, mono: true });
  }
  if (sweep < 0.98) s += Ln(X(cut), 160, X(cut), MB + ma + 4, C.grey, 1.5, "4 4");
  svg.innerHTML = s;
}
const rViga3DP = (svg, t) => viga3D(svg, "P", t);
const rViga3DQ = (svg, t) => viga3D(svg, "Q", t);


function rCivilProd(svg, t) {
  const g = prog(t, 0.05, 0.6), maxM = K.m2, maxF = K.FS2;
  const bar = (y, label, v1, v2, max, unit, d) => `
    ${T(14, y, label, { size: 17, bold: true })}
    ${Rc(14, y + 10, 330 * (v1 / max) * g, 28, C.greenL, C.green, 3, 4)} ${T(14 + 330 * (v1 / max) * g + 8, y + 31, `${fmt(v1)} ${unit}`, { size: 16, bold: true, mono: true, color: C.green })}
    ${Rc(14, y + 46, 330 * (v2 / max) * g, 28, C.redL, C.red, 3, 4)} ${T(14 + 330 * (v2 / max) * g + 8, y + 67, `${fmt(v2)} ${unit}${d}`, { size: 16, bold: true, mono: true, color: C.red })}`;
  svg.innerHTML = `
    ${bar(30, "Massa", K.m, K.m2, maxM * 1.35, "kg/m", `  (+${fmt(K.dm, 0)}%)`)}
    ${bar(128, "Fator de segurança", K.FSsimple, K.FS2, maxF * 1.35, "", "")}
    ${Rc(14, 232, 12, 12, C.green, C.green, 1)} ${T(32, 243, "perfil de referência (mais leve que passa)", { size: 14, color: C.grey, bold: true })}
    ${Rc(14, 254, 12, 12, C.red, C.red, 1)} ${T(32, 265, "perfil folgado (200×100×6×5)", { size: 14, color: C.grey, bold: true })}
    ${t > 0.6 ? T(240, 292, "Folga que ninguém pediu = custo e peso a mais", { size: 16, bold: true, anchor: "middle", color: C.amber }) : ""}`;
}

function rConclusao(svg, t) {
  const L = [
    "A teoria evoluiu errando e corrigindo.",
    "Apoios definem reações; reações, o momento.",
    "Mesma carga espalhada: metade do momento.",
    "σ = −M·y/I: tração embaixo, compressão em cima.",
    "A forma é de graça: h³ vale mais que material.",
    "O melhor perfil é o mais leve que passa."
  ];
  const k = Math.min(6, Math.floor(t * 7));
  let s = "";
  L.forEach((txt, i) => {
    if (i >= k) return;
    const y = 36 + i * 46;
    s += `<circle cx="28" cy="${y - 6}" r="14" fill="${C.blue}"/>` + T(28, y, String(i + 1), { size: 17, bold: true, anchor: "middle", color: "#fff" });
    s += T(54, y, txt, { size: 18, bold: true });
  });
  svg.innerHTML = s;
}

window.RENDERERS = { rRuler, rTimeline, rGalileu, rTacoma, rFlexao, rVigas, rApoioMovel, rApoioFixo, rEngaste, rCargas, rMaquete, rFibras, rDeducao, rTensoes, rHooke, rEnsaio, rAltura, rMiolo, rMezanino, rDiagP, rDiagQ, rCalcP, rCalcQ, rViga3DP, rViga3DQ, rCivilProd, rConclusao };
window.K = K;
