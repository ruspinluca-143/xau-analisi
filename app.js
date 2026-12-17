"use strict";
/* Funzioni comuni usate dalla schermata Operazioni (trades.js, analisi.js, info.js).
   Dal 16/12/2026 l'app ha solo Operazioni e statistiche: la parte dei segnali (Oggi, Grafico, Time Machine, Avvisi) è stata tolta. */
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const pct = (x, d = 0) => (x == null ? "–" : (x * 100).toFixed(d) + "%");

/* ---------- importi scritti a mano (saldo, risultato, depositi e prelievi, capitale, obiettivo, lotto) ----------
   Si leggono solo scritture chiare: 1250 · 1250,5 · 1.250,50 · 1 250,50 · 1.250.000 · 35.5 · -20 · 1,250.50.
   «7.250» o «7,250» (punto o virgola + tre cifre dopo un numero di 1-3 cifre) può voler dire 7250 oppure 7,25:
   non si indovina, si chiede. euro(s) → { v: numero | null (campo vuoto) | NaN (non valido), err: testo per l'utente | "" } */
/* XAUNUM-INIZIO */
const XAUnum = (() => {
  function euro(s) {
    const raw = String(s == null ? "" : s).trim();
    if (raw === "") return { v: null, err: "" };
    let t = raw.replace(/[\s €]/g, "").replace(/[−–]/g, "-"), sg = 1;
    if (/^[+-]/.test(t)) { if (t[0] === "-") sg = -1; t = t.slice(1); }
    let v = NaN;
    if (/^\d+$/.test(t)) v = +t; // 1250
    else if (/^[1-9]\d{0,2}[.,]\d{3}$/.test(t)) { // 7.250 · 7,250: ambiguo
      const i = t.search(/[.,]/), whole = (sg < 0 ? "-" : "") + t.slice(0, i), frac = t.slice(i + 1), dec = frac.replace(/0+$/, "");
      return { v: NaN, err: `«${raw}» non è chiaro: sono ${whole + frac} oppure ${dec ? whole + "," + dec : whole}? Scrivi ${whole + frac} (senza punto) oppure ${dec ? whole + "," + dec : whole} (con la virgola per i decimali).` };
    } else if (/^\d+,\d+$/.test(t)) v = +t.replace(",", "."); // 1250,5 · 0,250
    else if (/^\d+\.\d+$/.test(t)) v = +t; // 35.5 · 1234.567
    else if (/^\d{1,3}(\.\d{3})+,\d+$/.test(t)) v = +t.replace(/\./g, "").replace(",", "."); // 1.250,50
    else if (/^\d{1,3}(\.\d{3}){2,}$/.test(t)) v = +t.replace(/\./g, ""); // 1.250.000
    else if (/^\d{1,3}(,\d{3})+\.\d+$/.test(t)) v = +t.replace(/,/g, ""); // 1,250.50
    else if (/^\d{1,3}(,\d{3}){2,}$/.test(t)) v = +t.replace(/,/g, ""); // 1,250,000
    if (!isFinite(v)) return { v: NaN, err: `Non capisco «${raw}»: scrivi solo cifre e, per i decimali, la virgola (per esempio 7250 oppure 7250,50).` };
    return { v: sg * v, err: "" };
  }
  /* lettura silenziosa di un valore già salvato: numero oppure NaN (vuoto o non chiaro = non impostato) */
  const val = (s) => { const r = euro(s); return r.v == null ? NaN : r.v; };
  /* scrive un numero salvato dentro un campo, con la virgola; se così sembrerebbe «ambiguo» (12,345) aggiunge uno zero (12,3450) */
  const fmt = (n) => { const t = String(n).replace(".", ","); return /^-?[1-9]\d{0,2},\d{3}$/.test(t) ? t + "0" : t; };
  return { euro, val, fmt };
})();
/* XAUNUM-FINE */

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
