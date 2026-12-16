"use strict";
/* Funzioni comuni usate dalla schermata Operazioni (trades.js, analisi.js, info.js).
   Dal 16/12/2026 l'app ha solo Operazioni e statistiche: la parte dei segnali (Oggi, Grafico, Time Machine, Avvisi) è stata tolta. */
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const pct = (x, d = 0) => (x == null ? "–" : (x * 100).toFixed(d) + "%");

/* gruppo di pulsanti a scelta singola (es. Mensile / Trimestrale / Annuale) */
function seg(el, items, current, onPick) {
  el.innerHTML = "";
  items.forEach((it) => {
    const b = document.createElement("button");
    b.textContent = it.label; b.className = it.value === current ? "on" : ""; b.disabled = !!it.disabled; b.setAttribute("aria-pressed", it.value === current ? "true" : "false");
    b.onclick = () => onPick(it.value);
    el.appendChild(b);
  });
}

/* ---------- canvas ---------- */
const ARIA_GRAFICO = (cv) => { const card = cv.closest(".card"), t = card && card.querySelector("h3,h4"); cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "Grafico: " + (t ? t.textContent.trim() : "dati") + ". I valori principali sono nel testo vicino; tocca il grafico per i dettagli."); };
function setupCanvas(cv) {
  cv._hit = null; // dettagli al tocco: ogni grafico li registra quando si disegna
  const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
  if (!w || !h) return null;
  cv.width = w * dpr; cv.height = h * dpr;
  const c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
  if (!cv.hasAttribute("aria-label")) ARIA_GRAFICO(cv);
  c.font = "11px -apple-system,Segoe UI,Roboto,sans-serif";
  return { c, w, h };
}
function niceTicks(lo, hi, n) {
  const span = hi - lo, raw = span / n, mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) || raw;
  const out = []; for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) out.push(v); return out;
}
document.querySelectorAll("canvas").forEach(ARIA_GRAFICO);

/* ---------- app installabile ---------- */
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => { /* senza service worker funziona uguale */ });
