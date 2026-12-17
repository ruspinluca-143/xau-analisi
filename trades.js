/* Le mie operazioni (MetaTrader 5): importo il rapporto, statistiche e grafici per periodo (dal 9 al 8 del mese dopo).
   I dati restano SOLO nel browser di questo telefono (localStorage): non vanno mai sul server. */
(function () {
  const KEY = "xau_trades_v1", START_DAY = 9;
  const MESI = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];
  const GIORNI = ["Dom", "Lun", "Mar", "Mer", "Gio", "Ven", "Sab"];
  let T = [], view = { period: "all", sym: "all", horizon: "1" };
  /* OKDATI-INIZIO */
  // Quello che si legge dalla memoria del telefono si controlla: un elemento vuoto o senza data/risultato numerici (memoria toccata a mano) si ignora, non rompe le schede.
  const fin = (x) => typeof x === "number" && isFinite(x);
  const okTrade = (t) => !!t && typeof t === "object" && fin(t.ct) && fin(t.net);
  const okMov = (m) => !!m && typeof m === "object" && (m.t === "d" || m.t === "w") && fin(m.amt) && m.amt > 0 && fin(m.ts) && m.id != null;
  const fixTrade = (t) => (fin(t.ot) ? t : Object.assign({}, t, { ot: t.ct })); // senza apertura valida si usa la chiusura (come fa il ripristino da copia)
  /* OKDATI-FINE */
  try { T = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { T = []; }
  T = Array.isArray(T) ? T.filter(okTrade).map(fixTrade).sort((a, b) => a.ct - b.ct) : []; // sempre in ordine di chiusura, anche se i dati arrivano da una copia
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(T)); return true; } catch (e) { return false; } }; // chi chiama controlla il risultato: un messaggio verde non deve coprire un errore
  const FULL = "Memoria piena o bloccata: la modifica NON è stata salvata su questo telefono. Salva una copia di sicurezza (sezione Conto), libera spazio e riprova.";
  const TAX = 0.26, afterTax = (v) => (v > 0 ? v * (1 - TAX) : v); // stima: 26% sul guadagno netto positivo
  const zero = (x, d) => (Math.abs(x) < 0.5 * Math.pow(10, -d) ? 0 : Number(x)); // un valore che a video diventa «0,00» è zero: niente «-0,00» né «+0,00»
  const num = (x, d = 2) => (x == null || isNaN(x) ? "–" : zero(x, d).toLocaleString("it-IT", { minimumFractionDigits: d, maximumFractionDigits: d }));
  const sg = (x, d = 2) => (zero(x, d) > 0 ? "+" : "") + num(x, d);
  const cls = (x) => (x > 0 ? "g" : x < 0 ? "r" : "");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const P = window.Parla, box = P.box, B = P.B; // box(etichetta, valore, colore, id): tessera di statistica che, toccata, spiega da dove viene (testi in parla.js)
  const D = 86400000;

  /* ---------- lettura del file ---------- */
  function decode(buf) {
    const u = new Uint8Array(buf);
    if (u[0] === 0xff && u[1] === 0xfe) return new TextDecoder("utf-16le").decode(buf);
    if (u[0] === 0xfe && u[1] === 0xff) return new TextDecoder("utf-16be").decode(buf);
    return new TextDecoder("utf-8").decode(buf);
  }
  function splitLine(line, d) {
    const out = []; let cur = "", q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
      else if (ch === d && !q) { out.push(cur); cur = ""; } else cur += ch;
    }
    out.push(cur); return out.map((x) => x.trim());
  }
  function toRows(text) {
    if (/<tr[\s>]/i.test(text)) {
      const doc = new DOMParser().parseFromString(text, "text/html");
      return [...doc.querySelectorAll("tr")].map((tr) => [...tr.children].map((c) => c.textContent.replace(/ /g, " ").trim()));
    }
    const lines = text.replace(/\r/g, "").split("\n").filter((l) => l.trim());
    const cnt = (ch) => lines.slice(0, 30).reduce((a, l) => a + (l.split(ch).length - 1), 0);
    const d = [["\t", cnt("\t")], [";", cnt(";")], [",", cnt(",")]].sort((a, b) => b[1] - a[1])[0][0];
    return lines.map((l) => splitLine(l, d));
  }
  const norm = (s) => String(s).toLowerCase().replace(/[^a-zàèéìòù]/g, "");
  const H = {
    time: ["time", "orario", "ora", "data", "opentime", "closetime"], pos: ["position", "posizione", "ticket", "deal", "order", "ordine"],
    sym: ["symbol", "simbolo", "item"], type: ["type", "tipo"], dir: ["direction", "direzione", "entry"], vol: ["volume", "size", "lots"],
    price: ["price", "prezzo"], comm: ["commission", "commissione", "commissioni", "fee"], swap: ["swap"], profit: ["profit", "profitto", "utile"],
    bal: ["balance", "saldo"], src: ["origine", "source", "origin"],
  };
  const idxs = (hdr, names) => hdr.map((h, i) => (names.includes(h) ? i : -1)).filter((i) => i >= 0);
  function parseNum(s) {
    if (s == null) return NaN;
    let t = String(s).replace(/[\s ']/g, "").replace(/[^\d.,\-+]/g, "");
    if (!t) return NaN;
    const lc = t.lastIndexOf(","), ld = t.lastIndexOf(".");
    if (lc >= 0 && ld >= 0) t = lc > ld ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "");
    else if (lc >= 0) t = t.replace(",", ".");
    return parseFloat(t);
  }
  function parseTime(s) {
    if (!s) return NaN;
    const mk = (y, mo, d, h, mi, se) => { // la data deve esistere davvero: «11/25/2026» (mese 25) non si «riporta» al 2028, si rifiuta
      if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59 || se > 59) return NaN;
      const t = Date.UTC(y, mo - 1, d, h, mi, se), x = new Date(t);
      return x.getUTCMonth() === mo - 1 && x.getUTCDate() === d ? t : NaN;
    };
    let m = String(s).trim().match(/^(\d{4})[.\-/](\d{1,2})[.\-/](\d{1,2})[ T]+(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if (m) return mk(+m[1], +m[2], +m[3], +m[4], +m[5], +(m[6] || 0));
    m = String(s).trim().match(/^(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{4})[ T]+(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if (m) return mk(+m[3], +m[2], +m[1], +m[4], +m[5], +(m[6] || 0));
    return NaN;
  }
  function parseReport(text) {
    const rows = toRows(text), out = [];
    let hi = -1, hdr = null, bad = 0; // bad = righe di operazioni scartate perché la data non è valida
    for (let i = 0; i < rows.length; i++) {
      const n = rows[i].map(norm);
      if (idxs(n, H.profit).length && idxs(n, H.sym).length && idxs(n, H.type).length) { hi = i; hdr = n; break; }
    }
    if (hi < 0) return { trades: [], error: "Non riconosco il formato: servono almeno le colonne Simbolo, Tipo e Profitto (rapporto MT5 → Posizioni)." };
    const T_ = idxs(hdr, H.time), P_ = idxs(hdr, H.price), pos = idxs(hdr, H.pos)[0], sym = idxs(hdr, H.sym)[0], typ = idxs(hdr, H.type)[0];
    const dirc = idxs(hdr, H.dir)[0], vol = idxs(hdr, H.vol)[0], comm = idxs(hdr, H.comm)[0], swp = idxs(hdr, H.swap)[0], pr = idxs(hdr, H.profit).slice(-1)[0];
    const srcc = idxs(hdr, H.src)[0];
    const deals = dirc != null; // elenco "Operazioni" (deal) invece di "Posizioni"
    const openQ = {}; // deal di apertura non ancora abbinati: simbolo|direzione|volume -> [{t, p}]
    for (let r = hi + 1; r < rows.length; r++) {
      const c = rows[r];
      if (/^(positions|posizioni|working orders|ordini|a\/c summary|orders)/i.test((c[0] || "").trim())) break; // fine della tabella
      if (c.length < hdr.length - 2) continue;
      const ty = norm(c[typ] || "");
      const prov = srcc != null && norm(c[srcc] || "") === "video"; // riga provvisoria (trascritta da video): la sostituisce l'estratto vero
      if (ty === "swap" && !deals) { // rettifica dello swap di un periodo, ricavata dai totali del conto
        const tt = parseTime(c[T_[T_.length - 1]]), sw0 = swp != null ? parseNum(c[swp]) : NaN;
        if (!isNaN(tt) && !isNaN(sw0)) out.push({ id: String(c[sym] || "").toUpperCase() + "#" + (pos != null ? c[pos] : tt), sym: String(c[sym] || "").toUpperCase(), kind: "adj", dir: null, vol: null, ot: tt, ct: tt, op: 0, cp: 0, comm: 0, swap: sw0, profit: 0, net: sw0, src: "video" });
        continue;
      }
      if (ty !== "buy" && ty !== "sell") continue;
      const profit = parseNum(c[pr]); if (isNaN(profit)) continue;
      let ot, ct, op, cp, dir = ty;
      if (deals) {
        const d = norm(c[dirc] || ""), qk = String(c[sym] || "").toUpperCase() + "|" + ty + "|" + (vol != null ? parseNum(c[vol]) : "");
        if (d === "in") { (openQ[qk] = openQ[qk] || []).push({ t: parseTime(c[T_[0]]), p: parseNum(c[P_[0]]) }); continue; } // apertura: la ricordo
        if (!d.includes("out")) continue; // conta solo la chiusura
        ct = parseTime(c[T_[0]]); cp = parseNum(c[P_[0]]); dir = ty === "buy" ? "sell" : "buy"; // chiusura di un buy = sell
        const q = openQ[String(c[sym] || "").toUpperCase() + "|" + dir + "|" + (vol != null ? parseNum(c[vol]) : "")], o = q && q.length ? q.shift() : null;
        ot = o ? o.t : ct; op = o ? o.p : cp;
      } else {
        if (T_.length < 2 || P_.length < 2) continue;
        ot = parseTime(c[T_[0]]); ct = parseTime(c[T_[1]]); op = parseNum(c[P_[0]]); cp = parseNum(c[P_[1]]);
      }
      if (isNaN(ct)) { bad++; continue; }
      const cm = comm != null ? parseNum(c[comm]) || 0 : 0, sw = swp != null ? parseNum(c[swp]) || 0 : 0;
      const sy = String(c[sym] || "").toUpperCase();
      const id = (pos != null && c[pos] ? sy + "#" + c[pos] : sy + "|" + ot + "|" + ct + "|" + dir + "|" + (vol != null ? c[vol] : ""));
      out.push({ id, sym: sy, dir, vol: vol != null ? parseNum(c[vol]) : null, ot: isNaN(ot) ? ct : ot, ct, op, cp, comm: cm, swap: sw, profit, net: profit + cm + sw, src: prov ? "video" : undefined });
    }
    return { trades: out, bad, error: out.length ? "" : bad ? `Non ho importato niente: ${bad} ${bad === 1 ? "riga ha" : "righe hanno"} una data non valida (servono anno.mese.giorno, per esempio 2026.12.02, oppure giorno/mese/anno).` : "Ho trovato le colonne ma nessuna operazione chiusa." };
  }
  function importText(text) {
    const r = parseReport(text);
    if (r.error) return msg(r.error, true);
    const day = (ms) => Math.floor(ms / 86400000), real = r.trades.filter((t) => t.src !== "video");
    let tolte = 0;
    if (real.length) { // dati veri (estratto): tolgo le righe provvisorie dei giorni coperti
      const lo = Math.min(...real.map((t) => day(t.ct))), hi = Math.max(...real.map((t) => day(t.ct)));
      const keep = T.filter((t) => !(t.src === "video" && day(t.ct) >= lo && day(t.ct) <= hi));
      tolte = T.length - keep.length; T = keep;
    }
    const prevT = T, have = new Map(T.map((t) => [t.id, t])); let nuove = 0;
    r.trades.forEach((t) => { if (!have.has(t.id)) { nuove++; have.set(t.id, t); } }); // le operazioni già salvate non si toccano
    T = [...have.values()].sort((a, b) => a.ct - b.ct);
    if (!save()) { T = prevT; msg(FULL, true); return render(); }
    msg(`Letto: ${r.trades.length} operazioni, di cui ${nuove} nuove (le altre c'erano già).` + (r.bad ? ` Scartate ${r.bad} ${r.bad === 1 ? "riga" : "righe"} con data non valida.` : "") + (tolte ? ` Sostituite ${tolte} righe provvisorie con i dati veri.` : ""));
    render();
  }
  /* contatore: quante operazioni sono davvero salvate in questo browser (riletto dalla memoria, non da quello che è in pagina) */
  let persisted = null;
  function updateCount() {
    const el = document.querySelector("#opCount"); if (!el) return;
    let stored = [];
    try { stored = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { el.textContent = "Memoria del browser non leggibile."; el.style.color = "var(--red)"; return; }
    stored = Array.isArray(stored) ? stored.filter(okTrade).sort((a, b) => a.ct - b.ct) : []; // si contano solo le operazioni valide, le stesse che usa l'app
    const real = stored.filter((t) => !t.kind), prov = stored.filter((t) => t.src === "video" && !t.kind).length;
    const range = real.length ? ` dal ${dd(real[0].ct)} al ${dd(real[real.length - 1].ct)}` : "";
    el.textContent = `Salvate su questo telefono: ${real.length} operazioni${range}` + (prov ? ` (di cui ${prov} provvisorie da video)` : "") + (persisted === false ? " · memoria non protetta: il browser potrebbe cancellarla" : persisted === true ? " · memoria protetta" : "");
    el.style.color = real.length ? "var(--green)" : "var(--muted)";
  }
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().then((ok) => { persisted = !!ok; updateCount(); }).catch(() => {}); } catch (e) { /* senza: funziona uguale */ }
  function msg(t, bad) { const el = document.querySelector("#opMsg"); if (el) { el.textContent = t; el.style.color = bad ? "var(--red)" : "var(--green)"; } }

  /* ---------- periodi dal 9 al 8 ---------- */
  function periodStart(ms) {
    const d = new Date(ms), y = d.getUTCFullYear(), m = d.getUTCMonth();
    return d.getUTCDate() >= START_DAY ? Date.UTC(y, m, START_DAY) : Date.UTC(y, m - 1, START_DAY);
  }
  function periodLabel(st) {
    const a = new Date(st), b = new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + 1, START_DAY - 1));
    return `${a.getUTCDate()} ${MESI[a.getUTCMonth()]} – ${b.getUTCDate()} ${MESI[b.getUTCMonth()]} ${b.getUTCFullYear()}`;
  }
  /* Il calendario decide qual è il periodo in corso (ora del broker ≈ ora italiana + 1, come nel resto dell'app), anche se non ci sono ancora operazioni:
     il 9 di ogni mese parte da solo il periodo nuovo, e i periodi senza operazioni non lasciano buchi nell'elenco. */
  const nextStart = (st) => { const d = new Date(st); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, START_DAY); };
  const curStart = () => periodStart(Date.now() + 3600000);
  function allStarts(pool) { // dal primo periodo con operazioni fino a quello in corso, dal più recente al più vecchio
    let lo = curStart(), hi = lo;
    pool.forEach((t) => { const s = periodStart(t.ct); if (s < lo) lo = s; if (s > hi) hi = s; });
    const out = []; for (let s = lo; s <= hi; s = nextStart(s)) out.push(s);
    return out.reverse();
  }
  function stats(L0) {
    const L = L0.filter((t) => !t.kind), adj = L0.filter((t) => t.kind === "adj").reduce((a, t) => a + t.net, 0);
    const n = L.length, w = L.filter((t) => t.net > 0), l = L.filter((t) => t.net < 0);
    const gw = w.reduce((a, t) => a + t.net, 0), gl = -l.reduce((a, t) => a + t.net, 0);
    const dur = L.filter((t) => t.ot < t.ct).map((t) => (t.ct - t.ot) / 60000);
    return {
      n, net: L.reduce((a, t) => a + t.net, 0) + adj, win: n ? w.length / n : null, pf: gl > 0 ? gw / gl : gw > 0 ? Infinity : null,
      avgW: w.length ? gw / w.length : null, avgL: l.length ? -gl / l.length : null, best: n ? Math.max(...L.map((t) => t.net)) : null,
      worst: n ? Math.min(...L.map((t) => t.net)) : null, dur: dur.length ? dur.reduce((a, b) => a + b, 0) / dur.length : null,
      cost: L.reduce((a, t) => a + t.comm + t.swap, 0) + adj, exp: n ? L.reduce((a, t) => a + t.net, 0) / n : null,
    };
  }
  const fdur = (m) => (m == null ? "–" : m >= 180 ? num(m / 60, 1) + " ore" : Math.round(m) + " min");

  /* ---------- grafici ---------- */
  function lineChart(id, pts, opts) { // opts: { noZero: true } = l'asse non include lo zero (per i saldi); { label } = parola davanti al valore
    const cv = document.querySelector(id); if (!cv) return; const k = setupCanvas(cv); if (!k) return; const { c, w, h } = k, o = opts || {};
    if (pts.length < 2) { c.fillStyle = css("--muted"); c.font = "13px sans-serif"; c.fillText(o.noZero ? "Servono almeno due giorni con il saldo." : "Servono almeno due operazioni.", 8, 24); return; }
    const ml = 8, mr = 50, mt = 10, mb = 18, ys = pts.map((p) => p.v).concat(o.noZero ? [] : [0]), span = Math.max(...ys) - Math.min(...ys) || 1;
    const lo = Math.min(...ys) - span * 0.08, hi = Math.max(...ys) + span * 0.08;
    const X = (i) => ml + (i / (pts.length - 1)) * (w - ml - mr), Y = (v) => mt + ((hi - v) / (hi - lo)) * (h - mt - mb);
    c.strokeStyle = css("--line"); c.fillStyle = css("--muted"); c.textAlign = "left"; c.lineWidth = 1;
    niceTicks(lo, hi, 4).forEach((t) => { c.beginPath(); c.moveTo(ml, Y(t)); c.lineTo(w - mr, Y(t)); c.stroke(); c.fillText(num(t, 0), w - mr + 5, Y(t) + 4); });
    const last = pts[pts.length - 1].v; c.strokeStyle = (o.noZero ? last >= pts[0].v : last >= 0) ? css("--green") : css("--red"); c.lineWidth = 2.4; c.beginPath();
    pts.forEach((p, i) => (i ? c.lineTo(X(i), Y(p.v)) : c.moveTo(X(i), Y(p.v)))); c.stroke();
    c.fillStyle = css("--muted"); c.textAlign = "left"; c.fillText(pts[0].t, ml, h - 4); c.textAlign = "right"; c.fillText(pts[pts.length - 1].t, w - mr, h - 4);
    cv._hit = (x) => { if (x > w - mr + 4) return null; const i = Math.max(0, Math.min(pts.length - 1, Math.round(((x - ml) / (w - ml - mr)) * (pts.length - 1)))), p = pts[i]; return `<b>${p.t}</b><br>${o.label || "Totale"}: <b class="${o.noZero ? "" : cls(p.v)}">${o.noZero ? num(p.v) : sg(p.v)}</b>` + (p.d ? "<br>" + p.d : ""); };
  }

  /* ---------- prospettive: stime dai risultati passati (non sono previsioni) ---------- */
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const pctile = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(q * (sorted.length - 1))))];
  function weekdaysBetween(a, b) { // giorni lavorativi da a (escluso) a b (incluso), in UTC
    let n = 0; for (let d = Math.floor(a / 86400000) + 1; d <= Math.floor(b / 86400000); d++) { const w = new Date(d * 86400000).getUTCDay(); if (w >= 1 && w <= 5) n++; } return n;
  }
  /* risultato di ogni giorno di mercato (lun-ven) dal primo all'ultimo giorno con operazioni; i giorni senza operazioni valgono 0 */
  function dailySeries(list, val, useAdj) {
    const real = list.filter((t) => !t.kind), adj = list.filter((t) => t.kind === "adj");
    if (!real.length) return [];
    const D = 86400000, d0 = Math.floor(Math.min(...real.map((t) => t.ct)) / D), d1 = Math.floor(Math.max(...real.map((t) => t.ct)) / D), days = [];
    for (let d = d0; d <= d1; d++) { const w = new Date(d * D).getUTCDay(); if (w >= 1 && w <= 5) days.push(d); }
    const idx = new Map(days.map((d, i) => [d, i])), out = new Array(days.length).fill(0);
    real.forEach((t) => { let d = Math.floor(t.ct / D); while (!idx.has(d) && d <= d1) d++; while (!idx.has(d) && d >= d0) d--; if (idx.has(d)) out[idx.get(d)] += val(t); });
    if (useAdj) adj.forEach((a) => { const from = Math.floor(periodStart(a.ct) / D), ds = days.filter((d) => d >= from && d <= Math.floor(a.ct / D)); ds.forEach((d) => { out[idx.get(d)] += a.net / ds.length; }); });
    return out;
  }
  function projection(pool) {
    const txt = document.querySelector("#opProjTxt"), note = document.querySelector("#opProjNote"); if (!txt) return;
    const trades = pool.filter((t) => !t.kind);
    const clr = (id) => { const cv = document.querySelector(id); if (cv) { const k = setupCanvas(cv); if (k) { k.c.fillStyle = css("--muted"); k.c.font = "13px sans-serif"; k.c.fillText("Servono più operazioni.", 8, 24); } } };
    if (trades.length < 30) { txt.textContent = "Servono almeno 30 operazioni per fare una stima."; clr("#cvOpProj"); clr("#cvOpProjH"); note.textContent = ""; return; }
    const nets = dailySeries(pool, (t) => t.net, true); // un valore per ogni giorno di mercato: la base della stima
    if (nets.length < 10) { txt.textContent = "Servono almeno 10 giorni di mercato con operazioni per fare una stima."; clr("#cvOpProj"); clr("#cvOpProjH"); note.textContent = ""; return; }
    const last = Math.max(...pool.map((t) => t.ct)), now = Math.max(Date.now(), last);
    let st = periodStart(last); const endOf = (s0) => { const a = new Date(s0); return Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + 1, START_DAY - 1, 23, 59, 59); };
    const M = horizonMonths(), endH = (s0) => { const a = new Date(s0); return Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + M, START_DAY - 1, 23, 59, 59); };
    const dl = (ms) => { const d = new Date(ms); return `${d.getUTCDate()} ${MESI[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
    const endWord = M === 1 ? "periodo" : M === 3 ? "trimestre" : M === 12 ? "anno" : M / 12 + " anni", endPhrase = M <= 12 ? "di fine " + endWord : "fra " + endWord;
    let ended = now > endOf(st), base, label;
    if (ended) { st = periodStart(endOf(st) + 86400000); base = 0; label = "prossimo periodo (" + periodLabel(st) + ")"; }
    else { base = pool.filter((t) => periodStart(t.ct) === st).reduce((a, t) => a + t.net, 0); label = "periodo in corso (" + periodLabel(st) + ")"; }
    const days = new Set(trades.map((t) => Math.floor(t.ct / 86400000))).size, tpd = trades.length / Math.max(1, days);
    if (M > 1) label = (ended || M > 12 ? "prossimi " : "") + (M === 3 ? "tre periodi" : M === 12 ? "dodici periodi" : M / 12 + " anni") + " (" + dl(st) + " – " + dl(endH(st)) + ")";
    const from = ended ? st - 86400000 : now, rem = weekdaysBetween(from, endH(st)), N = rem; // giorni di mercato rimasti
    const R = 1500, rand = rng(12345), ends = [], dds = [], long = N > 3000;
    const mu = nets.reduce((a, b) => a + b, 0) / nets.length, sd = Math.sqrt(nets.reduce((a, b) => a + (b - mu) * (b - mu), 0) / Math.max(1, nets.length - 1));
    const gauss = () => { let u = 0; while (u === 0) u = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand()); };
    const steps = Math.max(2, Math.min(N, 120)), per = N / steps; // punti sul grafico
    const grid = Array.from({ length: steps + 1 }, () => []);
    if (!long) { // fino a ~6000 operazioni: si rimescolano davvero le tue operazioni
      for (let r = 0; r < R; r++) {
        let cum = base, peak = base, dd = 0, k = 0;
        grid[0].push(base);
        for (let i = 1; i <= N; i++) {
          cum += nets[Math.floor(rand() * nets.length)]; if (cum > peak) peak = cum; if (peak - cum > dd) dd = peak - cum;
          if (i >= (k + 1) * per - 1e-9 && k < steps) { k++; grid[k].push(cum); }
        }
        while (k < steps) { k++; grid[k].push(cum); }
        ends.push(cum); dds.push(dd);
      }
    } else { // orizzonti lunghi (anni): somma di moltissime operazioni = media e variabilità dei tuoi risultati, a passi
      const Sx = Math.min(N, 480), m = N / Sx, every = Sx / steps;
      for (let r = 0; r < R; r++) {
        let cum = base, peak = base, dd = 0, k = 0; grid[0].push(base);
        for (let i = 1; i <= Sx; i++) {
          cum += mu * m + sd * Math.sqrt(m) * gauss(); if (cum > peak) peak = cum; if (peak - cum > dd) dd = peak - cum;
          if (i >= (k + 1) * every - 1e-9 && k < steps) { k++; grid[k].push(cum); }
        }
        while (k < steps) { k++; grid[k].push(cum); }
        ends.push(cum); dds.push(dd);
      }
    }
    ends.sort((a, b) => a - b); dds.sort((a, b) => a - b);
    const band = grid.map((g) => { g.sort((a, b) => a - b); return [pctile(g, 0.1), pctile(g, 0.5), pctile(g, 0.9)]; });
    const shown = (q) => (q > 0.99 ? "oltre il 99%" : q < 0.01 ? "meno dell'1%" : pct(q));
    const pos = ends.filter((v) => v > 0).length / R, med = pctile(ends, 0.5), lo = pctile(ends, 0.1), hi = pctile(ends, 0.9);
    // scenario prudente: stessa variabilità ma nessun vantaggio medio (media per operazione = 0)
    const mean = nets.reduce((a, b) => a + b, 0) / nets.length, flat = nets.map((v) => v - mean), r2 = rng(777), e0 = [];
    for (let r = 0; r < 800; r++) { let cum = base; if (long) { cum += sd * Math.sqrt(N) * gauss(); } else { for (let i = 0; i < N; i++) cum += flat[Math.floor(r2() * flat.length)]; } e0.push(cum); }
    e0.sort((a, b) => a - b); const med0 = pctile(e0, 0.5), pos0 = e0.filter((v) => v > 0).length / e0.length, lo0 = pctile(e0, 0.1);
    txt.innerHTML = `Stima per ${M === 1 ? "il" : "i"} <b>${label}</b>. ${M > 1 ? "Finora nel periodo in corso" : "Finora"}: <b class="${cls(base)}">${sg(base)}</b>. Restano circa <b>${rem}</b> giorni di mercato. Finora hai fatto in media <b class="${cls(mu)}">${sg(mu)}</b> per giorno di mercato (circa <b>${sg(mu * 21)}</b> per ogni periodo di un mese), calcolato su ${nets.length} giorni di mercato.<br>`
      + `Risultato ${endPhrase}: mediano <b class="${cls(med)}">${sg(med)}</b> (dopo il 26% di tasse circa <b>${sg(afterTax(med))}</b>); nel 10% dei casi peggiori <b class="${cls(lo)}">${sg(lo)}</b> o meno; nel 10% dei migliori <b class="${cls(hi)}">${sg(hi)}</b> o più.<br>`
      + (capitalEst().has ? `Conto stimato ${endPhrase}: mediano <b>${num(capitalEst().cap + (med - base), 0)}</b> (oggi circa ${num(capitalEst().cap, 0)}, senza altri prelievi o depositi).<br>` : "")
      + `Probabilità di chiudere il periodo in positivo: <b>${shown(pos)}</b>. Calo massimo che potresti incontrare nel periodo (95% dei casi): <b>${num(pctile(dds, 0.95), 0)}</b> dal punto più alto.<br>`
      + `<b>Scenario prudente</b> (se in media ogni operazione non guadagnasse nulla, cioè senza vantaggio): mediano <b class="${cls(med0)}">${sg(med0)}</b>, nel 10% dei casi peggiori <b class="${cls(lo0)}">${sg(lo0)}</b> o meno, probabilità di chiudere in positivo <b>${shown(pos0)}</b>. Più i due scenari sono distanti, più la stima dipende da un periodo andato bene.` + (M > 12 ? `<br><b>Attenzione:</b> su ${M / 12} anni questi importi sono solo un calcolo aritmetico (stesso ritmo e stessi lotti per sempre), non una previsione di quanto guadagnerai.` : "");
    note.textContent = `Stima fatta rimescolando 1.500 volte i tuoi ${nets.length} giorni di mercato (anche quelli senza operazioni), cioè sulla media di quello che hai fatto finora diviso per i giorni. Non è una previsione: assume che le operazioni future somiglino a quelle passate e non tiene conto delle serie di vincite o perdite. Con pochi mesi di storico è molto indicativa, non sicura.` + (M > 1 ? " Su un orizzonte lungo conta ancora di più: la stima presuppone che per tutto questo tempo tu faccia lo stesso numero di operazioni con gli stessi risultati di questi pochi mesi. Prendila come un esercizio, non come un obiettivo." : "") + (M > 12 ? " Per più anni il calcolo usa la media e la variabilità dei tuoi risultati (non rimescola ogni singolo giorno), con lotti costanti: non considera reinvestimento, inflazione, cambi di strategia né periodi in cui non operi." : "");
    fan("#cvOpProj", band, base, per, M <= 12 ? "fine " + endWord : endWord);
    hist("#cvOpProjH", ends);
  }
  function fan(id, band, base, per, endLabel) {
    const cv = document.querySelector(id); if (!cv) return; const k = setupCanvas(cv); if (!k) return; const { c, w, h } = k;
    const ml = 8, mr = 50, mt = 10, mb = 18, ys = band.flatMap((b) => b).concat([0, base]), span = Math.max(...ys) - Math.min(...ys) || 1;
    const lo = Math.min(...ys) - span * 0.06, hi = Math.max(...ys) + span * 0.06, n = band.length - 1 || 1;
    const X = (i) => ml + (i / n) * (w - ml - mr), Y = (v) => mt + ((hi - v) / (hi - lo)) * (h - mt - mb);
    c.strokeStyle = css("--line"); c.fillStyle = css("--muted"); c.textAlign = "left"; c.lineWidth = 1;
    niceTicks(lo, hi, 4).forEach((t) => { c.beginPath(); c.moveTo(ml, Y(t)); c.lineTo(w - mr, Y(t)); c.stroke(); c.fillText(num(t, 0), w - mr + 5, Y(t) + 4); });
    c.beginPath(); band.forEach((b, i) => (i ? c.lineTo(X(i), Y(b[2])) : c.moveTo(X(i), Y(b[2])))); for (let i = band.length - 1; i >= 0; i--) c.lineTo(X(i), Y(band[i][0])); c.closePath();
    c.fillStyle = "rgba(120,200,160,.22)"; c.fill();
    c.strokeStyle = css("--green"); c.lineWidth = 2.2; c.beginPath(); band.forEach((b, i) => (i ? c.lineTo(X(i), Y(b[1])) : c.moveTo(X(i), Y(b[1])))); c.stroke();
    c.strokeStyle = css("--muted"); c.setLineDash([4, 4]); c.lineWidth = 1; c.beginPath(); c.moveTo(ml, Y(0)); c.lineTo(w - mr, Y(0)); c.stroke(); c.setLineDash([]);
    c.fillStyle = css("--muted"); c.textAlign = "left"; c.fillText("oggi", ml, h - 4); c.textAlign = "right"; c.fillText(endLabel || "fine periodo", w - mr, h - 4);
    cv._hit = (x) => { if (x > w - mr) return null; const i = Math.max(0, Math.min(band.length - 1, Math.round(((x - ml) / (w - ml - mr)) * n))), b = band[i], ops = Math.round(i * per); return `<b>${i === 0 ? "Oggi" : "Dopo circa " + ops + " giorni di mercato"}</b><br>Caso mediano: <b class="${cls(b[1])}">${sg(b[1])}</b> (dopo tasse ${sg(afterTax(b[1]))})<br>Nel 10% dei casi peggiori: ${sg(b[0])} o meno<br>Nel 10% dei migliori: ${sg(b[2])} o più`; };
  }
  function hist(id, ends) {
    const cv = document.querySelector(id); if (!cv) return; const k = setupCanvas(cv); if (!k) return; const { c, w, h } = k;
    const B = 24, lo = ends[0], hi = ends[ends.length - 1], bw0 = (hi - lo) / B || 1, cnt = new Array(B).fill(0);
    ends.forEach((v) => { cnt[Math.min(B - 1, Math.floor((v - lo) / bw0))]++; });
    const mx = Math.max(...cnt), ml = 8, mr = 8, mt = 10, mb = 18, bw = (w - ml - mr) / B;
    cnt.forEach((n, i) => { const mid = lo + (i + 0.5) * bw0; c.fillStyle = mid >= 0 ? css("--green") : css("--red"); const bh = (n / mx) * (h - mt - mb); c.fillRect(ml + i * bw + 1, h - mb - bh, bw - 2, bh); });
    c.fillStyle = css("--muted"); c.font = "11px sans-serif"; c.textAlign = "left"; c.fillText(num(lo, 0), ml, h - 4); c.textAlign = "right"; c.fillText(num(hi, 0), w - mr, h - 4);
    if (lo < 0 && hi > 0) { const x = ml + ((0 - lo) / (hi - lo)) * (w - ml - mr); c.strokeStyle = css("--muted"); c.setLineDash([4, 4]); c.beginPath(); c.moveTo(x, mt); c.lineTo(x, h - mb); c.stroke(); c.setLineDash([]); c.textAlign = "center"; c.fillText("0", x, h - 4); }
    cv._hit = (x) => { const i = Math.floor((x - ml) / bw); if (i < 0 || i >= B || x > w - mr) return null; const a = lo + i * bw0, b2 = a + bw0, above = cnt.slice(i).reduce((q, v) => q + v, 0) / ends.length; return `<b>Da ${sg(a)} a ${sg(b2)}</b><br>${pct(cnt[i] / ends.length, 1)} degli scenari chiude qui<br>${pct(above)} degli scenari chiude a ${sg(a)} o più`; };
  }

  /* ---------- dati veri: calo massimo, serie, giorni migliori e peggiori, dimensione delle operazioni ---------- */
  function extra(L0) {
    const el = document.querySelector("#opExtra"); if (!el) return;
    const L = L0.filter((t) => !t.kind).sort((a, b) => a.ct - b.ct);
    if (!L.length) { el.innerHTML = '<p class="muted">Nessuna operazione.</p>'; return; }
    let run = 0, peak = 0, dd = 0, ddFrom = null, ddTo = null, pkT = L[0].ct;
    L.forEach((t) => { run += t.net; if (run > peak) { peak = run; pkT = t.ct; } if (peak - run > dd) { dd = peak - run; ddFrom = pkT; ddTo = t.ct; } });
    let w = 0, l = 0, bw = 0, bl = 0; L.forEach((t) => { if (t.net > 0) { w++; l = 0; } else if (t.net < 0) { l++; w = 0; } else { w = 0; l = 0; } bw = Math.max(bw, w); bl = Math.max(bl, l); });
    const byDay = new Map(); L.forEach((t) => { const k = Math.floor(t.ct / 86400000); const o = byDay.get(k) || { net: 0, n: 0 }; o.net += t.net; o.n++; byDay.set(k, o); });
    const days = [...byDay.entries()].sort((a, b) => b[1].net - a[1].net), best = days[0], worst = days[days.length - 1];
    const pos = days.filter((d) => d[1].net > 0).length;
    P.set("X", { dd, from: ddFrom != null ? dd2(Math.floor(ddFrom / 86400000)) : "", to: ddTo != null ? dd2(Math.floor(ddTo / 86400000)) : "", bw, bl, nDays: byDay.size, pos, n: L.length, net: run, best: [dd2(best[0]), best[1].net], worst: [dd2(worst[0]), worst[1].net] });
    const sizes = [["fino a 0,02 lotti", (v) => v != null && v <= 0.02], ["0,03 – 0,04 lotti", (v) => v != null && v > 0.02 && v < 0.05], ["0,05 lotti o più", (v) => v != null && v >= 0.05]];
    el.innerHTML = '<div class="statrow">'
      + box("Calo massimo", num(-dd, 2), dd ? "r" : "", "x_dd") + box("Serie vinte (max)", bw, "", "x_bw") + box("Serie perse (max)", bl, "", "x_bl")
      + box("Giorni operativi", byDay.size, "", "x_days") + box("Giorni in positivo", pct(pos / byDay.size), "", "x_pos") + box("Operazioni al giorno", num(L.length / byDay.size, 1), "", "x_opsday")
      + box("Media al giorno", sg(run / byDay.size), cls(run), "x_avgday") + box("Giorno migliore", `${dd2(best[0])} ${sg(best[1].net)}`, "g", "x_best") + box("Giorno peggiore", `${dd2(worst[0])} ${num(worst[1].net)}`, worst[1].net < 0 ? "r" : "", "x_worst")
      + "</div>" + (dd ? `<p class="muted small">Il calo massimo è la discesa più grande dal punto più alto del conto, dal ${dd2(Math.floor(ddFrom / 86400000))} al ${dd2(Math.floor(ddTo / 86400000))}.</p>` : "")
      + "<div class=\"ctl-label\" style=\"margin-top:8px\">Per dimensione dell'operazione</div>"
      + sizes.map(([name, f]) => { const x = stats(L.filter((t) => f(t.vol))); return x.n ? `<div class="sigrow" data-talk="x_size" role="button" tabindex="0"><div class="sr1"><b>${name}</b><span class="when ${cls(x.net)}" style="font-weight:700">${sg(x.net)}</span></div><div class="sr2"><span>Operazioni <b>${x.n}</b></span><span>Vinte <b>${pct(x.win)}</b></span><span>Media <b>${sg(x.exp)}</b></span></div></div>` : ""; }).join("");
  }
  const dd2 = (day) => { const d = new Date(day * 86400000); return `${d.getUTCDate()}/${d.getUTCMonth() + 1}`; };


  /* ---------- conto: depositi e prelievi segnati a mano; il capitale si ricalcola da solo ---------- */
  const MKEY = "xau_movimenti_v1";
  let MOV = [];
  try { MOV = JSON.parse(localStorage.getItem(MKEY) || "[]"); } catch (e) { MOV = []; }
  MOV = Array.isArray(MOV) ? MOV.filter(okMov) : [];
  const saveMov = () => { try { localStorage.setItem(MKEY, JSON.stringify(MOV)); return true; } catch (e) { return false; } };
  const dmy = (ms) => { const d = new Date(ms); return `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}`; };
  function capitalEst() {
    const dep = MOV.filter((m) => m.t === "d").reduce((a, m) => a + m.amt, 0), wd = MOV.filter((m) => m.t === "w").reduce((a, m) => a + m.amt, 0);
    const net = T.reduce((a, t) => a + t.net, 0);
    return { dep, wd, net, cap: dep - wd + net, has: MOV.length > 0 };
  }
  function movements() {
    const st = document.querySelector("#movStats"), ls = document.querySelector("#movList"); if (!st) return;
    const e = capitalEst(); P.set("cap", e);
    st.innerHTML = e.has
      ? box("Depositi", num(e.dep, 2), "", "m_dep") + box("Prelievi", num(e.wd, 2), e.wd ? "r" : "", "m_wd") + box("Risultato delle operazioni", sg(e.net), cls(e.net), "m_res") + box("Capitale stimato oggi", num(e.cap, 2), e.cap >= 0 ? "g" : "r", "m_cap")
      : '<p class="muted small">Segna qui i soldi che metti sul conto (deposito) e quelli che tiri fuori (prelievo): il capitale si calcola da solo e lo usano il consiglio sul lotto e le prospettive. Il credito o bonus del broker non è capitale: non segnarlo.</p>';
    ls.innerHTML = [...MOV].sort((a, b) => b.ts - a.ts).map((m) => `<div class="sigrow" data-talk="mov:${esc(m.id)}" role="button" tabindex="0"><div class="sr1"><b>${m.t === "w" ? "Prelievo" : "Deposito"}</b><span>${dmy(m.ts)}</span><span class="when ${m.t === "w" ? "r" : "g"}" style="font-weight:700">${m.t === "w" ? "−" : "+"}${num(m.amt, 2)}</span><button class="btn" data-del="${esc(m.id)}" style="margin-left:8px;height:30px;padding:0 10px;font-size:12px">Elimina</button></div></div>`).join("");
    ls.querySelectorAll("[data-del]").forEach((b) => (b.onclick = () => { if (confirm("Elimino questo movimento?")) { const prevM = MOV; MOV = MOV.filter((m) => m.id !== b.dataset.del); if (!saveMov()) { MOV = prevM; return movMsg(FULL, true); } movMsg("Movimento eliminato. Il capitale stimato è stato ricalcolato."); render(); } }));
  }
  const movMsg = (t, bad) => { const el = document.querySelector("#movMsg"); if (el) { el.textContent = t; el.style.color = bad ? "var(--red)" : "var(--green)"; } };
  function addMovement() {
    const t = document.querySelector("#movType").value, d = document.querySelector("#movDate").value, rA = XAUnum.euro(document.querySelector("#movAmt").value), a = rA.v;
    if (rA.err) return movMsg(rA.err, true);
    if (!(a > 0)) return movMsg("Scrivi l'importo in euro (maggiore di zero).", true);
    if (!d) return movMsg("Scegli la data.", true);
    MOV.push({ id: String(Date.now()) + Math.floor(Math.random() * 1000), t, ts: Date.parse(d + "T12:00:00Z"), amt: Math.round(a * 100) / 100 });
    if (!saveMov()) { MOV.pop(); return movMsg(FULL, true); }
    document.querySelector("#movAmt").value = "";
    movMsg(`${t === "w" ? "Prelievo" : "Deposito"} di ${num(a, 2)} segnato. Statistiche, capitale e consiglio sul lotto sono aggiornati.`);
    render();
  }

  /* ---------- che lotto usare: in base ai soldi sul conto e a come operi davvero ---------- */
  const LKEY = "xau_lotto";
  let LOT = { cap: "", dd: "20" };
  try { LOT = Object.assign(LOT, JSON.parse(localStorage.getItem(LKEY) || "{}")); } catch (e) { /* senza: valori di partenza */ }
  const saveLot = () => { try { localStorage.setItem(LKEY, JSON.stringify(LOT)); } catch (e) { /* senza: funziona uguale */ } };
  function lotAdvice(pool) {
    const el = document.querySelector("#opLot"); if (!el) return;
    const capEl = document.querySelector("#opCap"), ddEl = document.querySelector("#opDdLim");
    if (capEl && document.activeElement !== capEl) capEl.value = LOT.cap;
    if (ddEl) ddEl.value = LOT.dd;
    const trades = pool.filter((t) => !t.kind && t.vol > 0);
    if (trades.length < 30) { el.innerHTML = '<p class="muted">Servono almeno 30 operazioni con la dimensione (lotti) per dare un consiglio.</p>'; return; }
    const capManual = XAUnum.val(LOT.cap), est = capitalEst();
    const cap = capManual > 0 ? capManual : est.has && est.cap > 0 ? est.cap : NaN, capSrc = capManual > 0 ? "scritto da te" : "calcolato dai tuoi depositi e prelievi", ddPct = (+LOT.dd || 20) / 100;
    const u = trades.map((t) => t.net / (t.vol / 0.01)); // risultato di ogni operazione se fosse stata di 0,01 lotti
    const worstU = Math.min(...u), vols = trades.map((t) => t.vol).sort((a, b) => a - b);
    const q = (a, f) => a[Math.min(a.length - 1, Math.max(0, Math.round(f * (a.length - 1))))];
    const days = new Set(trades.map((t) => Math.floor(t.ct / 86400000))).size, du = dailySeries(trades, (t) => t.net / (t.vol / 0.01), false);
    const N = 21, rand = rng(4242), fin = [], dds = []; // un periodo = circa 21 giorni di mercato
    for (let r = 0; r < 1200; r++) { let cum = 0, peak = 0, dd = 0; for (let i = 0; i < N; i++) { cum += du[Math.floor(rand() * du.length)]; if (cum > peak) peak = cum; if (peak - cum > dd) dd = peak - cum; } fin.push(cum); dds.push(dd); }
    fin.sort((a, b) => a - b); dds.sort((a, b) => a - b);
    const dd1 = Math.max(q(dds, 0.95), 0.01), med1 = q(fin, 0.5), p101 = q(fin, 0.1), w1 = Math.abs(worstU);
    const typ = q(vols, 0.5), high = q(vols, 0.9), lf = (x) => num(x, 2);
    const rows = (lots) => lots.map((L) => {
      const k = L / 0.01, dd = dd1 * k, wr = w1 * k, okDd = cap > 0 ? dd <= ddPct * cap : null, okTr = cap > 0 ? wr <= 0.05 * cap : null;
      const tone = cap > 0 ? (okDd && okTr ? "green" : okDd || okTr ? "amber" : "red") : "";
      return `<div class="sigrow"><div class="sr1"><b>${lf(L)} lotti</b><span class="pill ${tone}" style="margin-left:auto">${cap > 0 ? (okDd && okTr ? "dentro i limiti" : okDd || okTr ? "al limite" : "troppo grande") : ""}</span></div>
        <div class="sr2"><span>Calo massimo in un periodo (95%) <b>${num(dd, 0)}</b>${cap > 0 ? ` (${pct(dd / cap)})` : ""}</span><span>Perdita peggiore vista su una operazione <b>${num(wr, 0)}</b>${cap > 0 ? ` (${pct(wr / cap)})` : ""}</span><span>Risultato mediano del periodo <b class="${cls(med1 * k)}">${sg(med1 * k)}</b></span></div></div>`;
    }).join("");
    const base = [0.01, 0.02, 0.03, 0.05, 0.1];
    if (!(cap > 0)) {
      el.innerHTML = `<p class="small">Scrivi qui sopra quanti soldi <b>tuoi</b> hai sul conto (senza credito o bonus del broker), oppure segna sotto i tuoi depositi e prelievi, e ti dico quale lotto è coerente con come operi. Intanto, sui tuoi risultati passati:</p>`
        + `<p class="small">Il tuo lotto abituale è <b>${lf(typ)}</b> (metà delle operazioni fino a ${lf(typ)}, il 90% fino a ${lf(high)}). Ogni 0,01 lotti, in un periodo di ${N} giorni di mercato, hanno dato un calo massimo di <b>${num(dd1, 0)}</b> (95% dei casi) e la peggiore operazione ha perso <b>${num(w1, 0)}</b>.</p>` + rows(base);
      return;
    }
    const lotDD = Math.floor((ddPct * cap) / dd1), lotTr = Math.floor((0.05 * cap) / w1), recU = Math.max(1, Math.min(lotDD, lotTr)), rec = recU * 0.01;
    const bind = lotTr < lotDD ? "la perdita di una singola operazione (non più del 5% del capitale)" : "il calo massimo che accetti nel periodo";
    const set = [...new Set([...base, rec, Math.round(typ * 100) / 100].map((v) => Math.round(v * 100) / 100))].sort((a, b) => a - b);
    const tk = typ / 0.01, ddT = dd1 * tk, wT = w1 * tk;
    P.set("lot", { cap, ddPct, rec, bind });
    el.innerHTML = `<div class="statrow">${box("Lotto consigliato", lf(rec), "g", "lot_rec")}</div>`
      + `<p class="small">Con <b>${num(cap, 0)}</b> di capitale (${capSrc}), accettando un calo massimo del <b>${pct(ddPct)}</b> (${num(ddPct * cap, 0)}) e una perdita su singola operazione non oltre il <b>5%</b> (${num(0.05 * cap, 0)}), in base a come hai operato finora il lotto massimo coerente è <b>${lf(rec)}</b>. A pesare di più è ${bind}.</p>`
      + `<p class="small">Tu usi di solito <b>${lf(typ)}</b> (metà delle operazioni fino a ${lf(typ)}, il 90% fino a ${lf(high)}): con quel lotto il calo massimo atteso in un periodo (95% dei casi) è <b>${num(ddT, 0)}</b> (${pct(ddT / cap)}), e un'operazione andata male come la peggiore vista varrebbe <b>${num(wT, 0)}</b> (${pct(wT / cap)} del capitale).</p>`
      + rows(set)
      + `<p class="muted small">Calcolo sui tuoi ${trades.length} risultati passati (${days} giorni), rapportati a ogni 0,01 lotti: i numeri crescono in proporzione al lotto. Non è un consiglio finanziario. Se spesso tieni aperte posizioni senza stop, la perdita vera può essere più grande di quella vista. Controlla anche il margine richiesto dal broker: con lotti grandi e poco capitale il margine libero si consuma in fretta. Il credito o bonus non è tuo capitale: non contarlo.</p>`;
  }
  function barChart(id, items) {
    const cv = document.querySelector(id); if (!cv) return; const k = setupCanvas(cv); if (!k) return; const { c, w, h } = k;
    if (!items.length) { c.fillStyle = css("--muted"); c.font = "13px sans-serif"; c.fillText("Nessun dato.", 8, 24); return; }
    const ml = 6, mr = 50, mt = 10, mb = 18, vs = items.map((i) => i.v).concat([0]), span = Math.max(...vs) - Math.min(...vs) || 1;
    const lo = Math.min(...vs) - span * 0.06, hi = Math.max(...vs) + span * 0.06;
    const Y = (v) => mt + ((hi - v) / (hi - lo)) * (h - mt - mb), bw = (w - ml - mr) / items.length;
    c.strokeStyle = css("--line"); c.fillStyle = css("--muted"); c.textAlign = "left"; c.lineWidth = 1;
    niceTicks(lo, hi, 4).forEach((t) => { c.beginPath(); c.moveTo(ml, Y(t)); c.lineTo(w - mr, Y(t)); c.stroke(); c.fillText(num(t, 0), w - mr + 5, Y(t) + 4); });
    items.forEach((it, i) => {
      c.fillStyle = it.v >= 0 ? css("--green") : css("--red"); const x = ml + i * bw + bw * 0.15, y0 = Y(0), y1 = Y(it.v);
      c.fillRect(x, Math.min(y0, y1), bw * 0.7, Math.max(1, Math.abs(y1 - y0)));
    });
    c.fillStyle = css("--muted"); c.textAlign = "center"; const every = Math.ceil(items.length / Math.max(1, Math.floor((w - ml - mr) / 34)));
    items.forEach((it, i) => { if (i % every === 0) c.fillText(it.t, ml + i * bw + bw / 2, h - 4); });
    cv._hit = (x) => { const i = Math.floor((x - ml) / bw), it = items[i]; if (!it || x > w - mr) return null; return `<b>${it.t}</b><br>Risultato: <b class="${cls(it.v)}">${sg(it.v)}</b>` + (it.d ? "<br>" + it.d : ""); };
  }

  /* ---------- analisi dei risultati: numeri e osservazioni sulle abitudini (solo analisi, nessun consiglio operativo) ---------- */
  function maxDD(list) { let run = 0, peak = 0, dd = 0; list.forEach((t) => { run += t.net; if (run > peak) peak = run; if (peak - run > dd) dd = peak - run; }); return dd; }
  function analysis(pool) {
    const el = document.querySelector("#opAnalysis"); if (!el) return;
    const L = pool.filter((t) => !t.kind).sort((a, b) => a.ct - b.ct);
    if (L.length < 30) { el.innerHTML = '<p class="muted">Servono almeno 30 operazioni per l\'analisi.</p>'; return; }
    const add = (a, t) => a + t.net, S = stats(pool), tot = L.reduce(add, 0);
    const prov = L.filter((t) => t.src === "video").length, real = L.length - prov;
    const payoff = S.avgW && S.avgL ? S.avgW / -S.avgL : null;
    const byNet = [...L].sort((a, b) => b.net - a.net), top3 = byNet.slice(0, 3).reduce(add, 0), noTop = S.net - top3;
    // periodi: lotto medio, perdita media, calo massimo
    const starts = [...new Set(pool.map((t) => periodStart(t.ct)))].sort((a, b) => a - b);
    const per = starts.map((st) => { const l = L.filter((t) => periodStart(t.ct) === st), x = stats(pool.filter((t) => periodStart(t.ct) === st)); const lots = l.filter((t) => t.vol > 0); return { st, n: l.length, net: x.net, lot: lots.length ? lots.reduce((a, t) => a + t.vol, 0) / lots.length : null, avgL: x.avgL, dd: maxDD(l), prov: l.filter((t) => t.src === "video").length }; });
    // giorni: tanti contro pochi trade
    const byDay = new Map(); L.forEach((t) => { const k = Math.floor(t.ct / 86400000), o = byDay.get(k) || { net: 0, n: 0 }; o.net += t.net; o.n++; byDay.set(k, o); });
    const days = [...byDay.entries()], ns = days.map((d) => d[1].n).sort((a, b) => a - b), med = ns[Math.floor(ns.length / 2)];
    const busy = days.filter((d) => d[1].n > med), calm = days.filter((d) => d[1].n <= med);
    const avgNet = (a) => (a.length ? a.reduce((q, d) => q + d[1].net, 0) / a.length : 0);
    const worstD = [...days].sort((a, b) => a[1].net - b[1].net)[0];
    // dopo una vincita / dopo una perdita
    let aw = 0, awn = 0, al = 0, aln = 0; for (let i = 1; i < L.length; i++) { if (L[i - 1].net > 0) { awn++; if (L[i].net > 0) aw++; } else if (L[i - 1].net < 0) { aln++; if (L[i].net > 0) al++; } }
    // posizioni tenute oltre 24 ore (solo dove l'apertura è vera)
    const held = L.filter((t) => t.src !== "video" && t.ct - t.ot > 86400000);
    // giorni della settimana e ore di chiusura
    const grp = (f, keys) => keys.map((k) => { const l = L.filter((t) => f(t) === k); return { k, n: l.length, net: l.reduce(add, 0), win: l.length ? l.filter((t) => t.net > 0).length / l.length : null }; }).filter((x) => x.n);
    const wd = grp((t) => new Date(t.ct).getUTCDay(), [1, 2, 3, 4, 5]), hr = grp((t) => new Date(t.ct).getUTCHours(), Array.from({ length: 24 }, (_, i) => i));
    const wdS = [...wd].sort((a, b) => a.net - b.net), hrS = hr.filter((x) => x.n >= 30).sort((a, b) => a.net - b.net);
    const dirs = ["buy", "sell"].map((d) => ({ d, ...(() => { const x = stats(pool.filter((t) => t.dir === d)); return { n: x.n, net: x.net, win: x.win }; })() }));
    // osservazioni
    const obs = [];
    if (payoff != null) obs.push(`<b>Vincite piccole, perdite più grandi.</b> Il payoff (vincita media / perdita media) è <b>${num(payoff)}</b>${payoff < 1.3 ? ": il risultato regge grazie alla percentuale di vinte, non alla dimensione delle vincite" : ""}. I 3 migliori trade valgono ${sg(top3)} su ${sg(S.net)}: senza di loro il totale sarebbe <b class="${cls(noTop)}">${sg(noTop)}</b>${noTop <= 0 ? " (cioè il risultato dipende da pochi trade)" : ""}. Il giorno peggiore (${dd2(worstD[0])}) ha fatto ${num(worstD[1].net)} con ${worstD[1].n} operazioni.`);
    const pl = per.filter((p) => p.lot && p.n >= 30);
    if (pl.length >= 2) { const a = pl[0], b = pl[pl.length - 1], g = b.lot / a.lot - 1; obs.push(`<b>Lotti e rischio.</b> Il lotto medio è passato da ${num(a.lot, 3)} a ${num(b.lot, 3)} (${g >= 0 ? "+" : ""}${Math.round(g * 100)}%), la perdita media da ${num(a.avgL || 0)} a ${num(b.avgL || 0)} e il calo massimo da ${num(a.dd)} a ${num(b.dd)}. ${g > 0.2 && b.dd > a.dd ? "L'esposizione è cresciuta insieme al calo massimo: i numeri non dicono che il lotto sia la causa, ma il rischio è salito." : "Non si vede un aumento netto dell'esposizione."}`); }
    obs.push(`<b>Quante operazioni al giorno.</b> ${busy.length ? `Nei giorni con più di ${med} operazioni la media è <b class="${cls(avgNet(busy))}">${sg(avgNet(busy))}</b> al giorno (${busy.length} giorni), negli altri <b class="${cls(avgNet(calm))}">${sg(avgNet(calm))}</b> (${calm.length} giorni).` : `Fai di solito ${med} operazioni al giorno, con poca differenza da un giorno all'altro.`}${wdS.length > 1 && wdS[0].net < 0 ? ` Giorno della settimana più debole: <b>${GIORNI[wdS[0].k]}</b> (${sg(wdS[0].net)} su ${wdS[0].n} operazioni).` : ""}${hrS.length && hrS[0].net < 0 ? ` Ora di chiusura più debole: <b>${hrS[0].k}:00</b> (${sg(hrS[0].net)} su ${hrS[0].n}).` : ""} Con pochi mesi di storico può essere solo rumore.`);
    const lim = [];
    if (prov) lim.push(`${prov} operazioni su ${L.length} sono provvisorie (da video): l'estratto mensile le sostituirà con i dati veri`);
    if (!L.some((t) => t.comm)) lim.push("le commissioni non risultano nei dati (zero)");
    lim.push("lo stop loss non è nei dati caricati, quindi l'R per operazione non si può calcolare");
    if (prov) lim.push("sulle righe da video l'orario di apertura non è vero: durate e ore di apertura non sono affidabili");
    el.innerHTML = '<p class="muted small" style="margin:0 0 8px">Su tutto lo storico caricato, non solo sul periodo scelto.</p><div class="statrow">'
      + box("Operazioni analizzate", L.length, "", "a_n") + box("Dati veri / provvisori", real + " / " + prov, "", "a_real") + box("Netto totale", sg(S.net), cls(S.net), "a_net")
      + box("Payoff", payoff == null ? "–" : num(payoff), "", "payoff") + box("Profit factor", S.pf == null ? "–" : S.pf === Infinity ? "∞" : num(S.pf), "", "pf") + box("Senza i 3 migliori", sg(noTop), cls(noTop), "notop")
      + box("Vinta dopo una vincita", awn ? pct(aw / awn) : "–", "", "afterwin") + box("Vinta dopo una perdita", aln ? pct(al / aln) : "–", "", "afterloss") + box("Tenute oltre 24 ore", held.length ? held.length + " (" + sg(held.reduce(add, 0)) + ")" : real ? "0" : "–", "", "held")
      + "</div>"
      + '<div class="ctl-label" style="margin-top:10px">Periodo per periodo (tocca una riga)</div>'
      + per.slice().reverse().map((p) => `<div class="sigrow" data-talk="periodo:${p.st}" role="button" tabindex="0"><div class="sr1"><b>${periodLabel(p.st)}</b><span class="when ${cls(p.net)}" style="font-weight:700">${sg(p.net)}</span></div><div class="sr2"><span>Operazioni <b>${p.n}</b></span><span>Lotto medio <b>${p.lot ? num(p.lot, 3) : "–"}</b></span><span>Perdita media <b>${p.avgL ? num(p.avgL) : "–"}</b></span><span>Calo massimo <b>${num(p.dd)}</b></span>${p.prov ? `<span>Provvisorie <b>${p.prov}</b></span>` : ""}</div></div>`).join("")
      + '<div class="ctl-label" style="margin-top:10px">BUY e SHORT</div><p class="small">' + dirs.filter((x) => x.n).map((x) => `<b class="dir ${x.d}">${x.d === "buy" ? "BUY" : "SHORT"}</b> ${sg(x.net)} (${x.n} operazioni, vinte ${pct(x.win)})`).join(" · ") + "</p>"
      + '<div class="ctl-label" style="margin-top:10px">Osservazioni sulle abitudini</div>' + obs.map((o, i) => `<p class="small"><b>${i + 1}.</b> ${o}</p>`).join("")
      + `<p class="muted small"><b>Limiti di questa analisi:</b> ${lim.join("; ")}. È una lettura dei tuoi risultati passati: non dice cosa fare sulle prossime operazioni.</p>`;
  }

  /* ---------- i giorni, riuniti: vale MT5 se per quel giorno c'è il rapporto, altrimenti il numero scritto nel giornale ---------- */
  function mergedDays() {
    const m = new Map();
    T.forEach((t) => { if (t.kind) return; const k = Math.floor(t.ct / D), o = m.get(k) || { day: k, res: 0, n: 0, mt5: true }; o.res += t.net; o.n++; m.set(k, o); });
    (window.GIO ? GIO.entries() : []).forEach((e) => {
      const k = GIO.day(e); let o = m.get(k);
      if (!o) { o = { day: k, res: e.res == null ? null : e.res, n: e.ops || 0, mt5: false }; m.set(k, o); }
      o.disc = e.disc; o.note = e.note; o.bal = e.bal; o.date = e.id; o.gio = true;
    });
    return [...m.values()].sort((a, b) => a.day - b.day);
  }
  const isWd = (day) => { const w = new Date(day * D).getUTCDay(); return w >= 1 && w <= 5; };
  const inPeriod = (day) => view.period === "all" || (day * D >= +view.period && day * D < nextStart(+view.period));
  const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;

  /* ---------- i sette numeri in più (le formule e i testi di spiegazione sono in parla.js) ---------- */
  function newStats(L, md) {
    const real = L.filter((t) => !t.kind).sort((a, b) => a.ct - b.ct), N = {};
    // 1) rendimento sul capitale
    N.ret = null;
    if (MOV.length && real.length) {
      const start = view.period === "all" ? Math.floor(real[0].ct / D) * D : +view.period, end = view.period === "all" ? Infinity : nextStart(+view.period);
      const before = T.filter((t) => t.ct < start).reduce((a, t) => a + t.net, 0);
      let base = MOV.filter((m) => m.ts < start).reduce((a, m) => a + (m.t === "w" ? -m.amt : m.amt), 0) + before, mode = "inizio";
      if (!(base > 0)) { base = MOV.filter((m) => m.t === "d" && m.ts < end).reduce((a, m) => a + m.amt, 0); mode = "versato"; }
      const net = stats(L).net;
      if (base > 0) N.ret = { v: net / base, base, mode, net };
    }
    // 2) regolarità dei giorni
    const rd = md.filter((o) => o.res != null).map((o) => o.res);
    N.reg = { k: rd.length, v: null, pos: rd.filter((x) => x > 0).length };
    if (rd.length >= 5) { const mean = avg(rd), sd = Math.sqrt(rd.reduce((a, x) => a + (x - mean) * (x - mean), 0) / (rd.length - 1)); N.reg.mean = mean; N.reg.sd = sd; if (sd > 0) N.reg.v = mean / sd; }
    // 3) durata: vinte contro perse
    const dl = real.filter((t) => t.src !== "video" && t.ot < t.ct), dw = dl.filter((t) => t.net > 0), dp = dl.filter((t) => t.net < 0), mins = (a) => avg(a.map((t) => (t.ct - t.ot) / 60000));
    N.dur = { nw: dw.length, nl: dp.length, w: null, l: null };
    if (dw.length >= 5 && dp.length >= 5) { N.dur.w = mins(dw); N.dur.l = mins(dp); }
    // 4) lotto dopo una perdita
    const lv = real.filter((t) => t.vol > 0), aL = [], aW = [];
    for (let i = 1; i < lv.length; i++) { if (lv[i - 1].net < 0) aL.push(lv[i]); else if (lv[i - 1].net > 0) aW.push(lv[i]); }
    N.lot = { nl: aL.length, nw: aW.length, v: null };
    if (aL.length >= 8 && aW.length >= 8) { N.lot.l = avg(aL.map((t) => t.vol)); N.lot.w = avg(aW.map((t) => t.vol)); N.lot.nl_net = avg(aL.map((t) => t.net)); N.lot.nw_net = avg(aW.map((t) => t.net)); N.lot.v = N.lot.l / N.lot.w; }
    // 5) distanza dal massimo e giorni per recuperare l'ultimo calo
    N.dist = null;
    if (real.length >= 2) {
      let run = 0, peak = 0, ddm = 0, from = 0, to = 0, pkT = real[0].ct, pkAt = 0;
      real.forEach((t) => { run += t.net; if (run > peak) { peak = run; pkT = t.ct; } if (peak - run > ddm) { ddm = peak - run; from = pkT; to = t.ct; pkAt = peak; } });
      let r2 = 0, recT = null; real.forEach((t) => { r2 += t.net; if (ddm > 0 && recT == null && t.ct > to && r2 >= pkAt - 1e-9) recT = t.ct; });
      N.dist = { dist: peak - run, peak, run, dd: ddm, from: ddm ? dd2(Math.floor(from / D)) : "", to: ddm ? dd2(Math.floor(to / D)) : "", rec: ddm > 0 && recT != null ? Math.max(0, Math.round((recT - to) / D)) : null };
    }
    // 6) disciplina e risultato (dal giornale)
    const dv = md.filter((o) => o.disc != null && o.res != null), hi = dv.filter((o) => o.disc >= 4), lo = dv.filter((o) => o.disc <= 3);
    N.disc = { nHi: hi.length, nLo: lo.length, hi: null, lo: null };
    if (hi.length >= 3 && lo.length >= 3) { N.disc.hi = avg(hi.map((o) => o.res)); N.disc.lo = avg(lo.map((o) => o.res)); }
    // 7) presenza sul mercato
    N.pres = null;
    if (md.length) {
      const brokerNow = Date.now() + 3600000;
      const s = view.period === "all" ? md[0].day * D : +view.period, e = view.period === "all" ? md[md.length - 1].day * D : Math.min(nextStart(+view.period) - D, brokerNow);
      const market = weekdaysBetween(s - D, e), active = md.filter((o) => isWd(o.day) && o.day * D >= s && o.day * D <= e).length;
      if (market > 0) N.pres = { market, active: Math.min(active, market) };
    }
    return N;
  }
  function newTiles(N) {
    const ok = (v) => v != null;
    return box("Rendimento sul capitale", N.ret ? (N.ret.v > 0 ? "+" : "") + num(N.ret.v * 100, 1) + "%" : "–", N.ret ? cls(N.ret.v) : "", "n_ret")
      + box("Regolarità dei giorni", ok(N.reg.v) ? num(N.reg.v) : "–", ok(N.reg.v) ? cls(N.reg.v) : "", "n_reg")
      + box("Durata: vinte / perse", ok(N.dur.w) ? fdur(N.dur.w) + " / " + fdur(N.dur.l) : "–", ok(N.dur.w) && N.dur.l > N.dur.w * 1.5 ? "r" : "", "n_dur")
      + box("Lotto dopo una perdita", ok(N.lot.v) ? "×" + num(N.lot.v) : "–", ok(N.lot.v) && N.lot.v > 1.3 ? "r" : "", "n_lot")
      + box("Sotto il massimo di", N.dist ? (N.dist.dist > 0.005 ? num(-N.dist.dist) : "al massimo") : "–", N.dist ? (N.dist.dist > 0.005 ? "r" : "g") : "", "n_dist")
      + box("Disciplina e risultato", ok(N.disc.hi) ? sg(N.disc.hi) + " / " + sg(N.disc.lo) : "–", "", "n_disc")
      + box("Presenza sul mercato", N.pres ? pct(N.pres.active / N.pres.market) : "–", "", "n_pres");
  }

  /* ---------- grafici nuovi ---------- */
  function distChart(id, vals) {
    const cv = document.querySelector(id); if (!cv) return; const k = setupCanvas(cv); if (!k) return; const { c, w, h } = k;
    if (vals.length < 5) { c.fillStyle = css("--muted"); c.font = "13px sans-serif"; c.fillText("Servono almeno 5 operazioni.", 8, 24); return; }
    const B = 20, lo = Math.min(...vals), hi = Math.max(...vals), bw0 = (hi - lo) / B || 1, cnt = new Array(B).fill(0), sum = new Array(B).fill(0);
    vals.forEach((v) => { const i = Math.min(B - 1, Math.floor((v - lo) / bw0)); cnt[i]++; sum[i] += v; });
    const mx = Math.max(...cnt), ml = 8, mr = 8, mt = 10, mb = 18, bw = (w - ml - mr) / B;
    cnt.forEach((n, i) => { const mid = lo + (i + 0.5) * bw0; c.fillStyle = mid >= 0 ? css("--green") : css("--red"); const bh = (n / mx) * (h - mt - mb); c.fillRect(ml + i * bw + 1, h - mb - bh, bw - 2, bh); });
    c.fillStyle = css("--muted"); c.font = "11px sans-serif"; c.textAlign = "left"; c.fillText(num(lo, 0), ml, h - 4); c.textAlign = "right"; c.fillText(num(hi, 0), w - mr, h - 4);
    if (lo < 0 && hi > 0) { const x = ml + ((0 - lo) / (hi - lo)) * (w - ml - mr); c.strokeStyle = css("--muted"); c.setLineDash([4, 4]); c.beginPath(); c.moveTo(x, mt); c.lineTo(x, h - mb); c.stroke(); c.setLineDash([]); c.textAlign = "center"; c.fillText("0", x, h - 4); }
    cv._hit = (x) => { const i = Math.floor((x - ml) / bw); if (i < 0 || i >= B || x > w - mr) return null; const a = lo + i * bw0; return `<b>Da ${sg(a)} a ${sg(a + bw0)}</b><br>${cnt[i]} ${cnt[i] === 1 ? "operazione" : "operazioni"} (${pct(cnt[i] / vals.length, 1)} del totale)` + (cnt[i] ? `<br>Insieme valgono <b class="${cls(sum[i])}">${sg(sum[i])}</b>` : ""); };
  }
  function gioCharts(md) {
    const E = window.GIO ? GIO.entries() : [], bal = E.filter((e) => e.bal != null);
    lineChart("#cvGioBal", bal.map((e) => ({ v: e.bal, t: ddy(GIO.day(e) * D), d: e.res != null ? `Risultato del giorno: <b class="${cls(e.res)}">${sg(e.res)}</b>` : "" })), { noZero: true, label: "Saldo" });
    const bn = document.querySelector("#gioBalNote");
    if (bn) bn.textContent = bal.length >= 2 ? `Da ${num(bal[0].bal)} (${ddy(GIO.day(bal[0]) * D)}) a ${num(bal[bal.length - 1].bal)} (${ddy(GIO.day(bal[bal.length - 1]) * D)}): ${sg(bal[bal.length - 1].bal - bal[0].bal)} in totale, compresi depositi e prelievi.` : bal.length === 1 ? "C'è un solo saldo: ne servono almeno due per vedere la linea." : "Scrivi il saldo di fine giornata nel giornale per vedere questa linea.";
    const rows = md.filter((o) => o.gio && o.res != null).slice(-40);
    barChart("#cvGioRes", rows.map((o) => ({ v: o.res, t: dd(o.day * D), d: (o.disc != null ? `Disciplina <b>${o.disc}/5</b>` : "Disciplina non indicata") + (o.mt5 ? " · risultato da MT5" : " · risultato dal giornale") + (o.note ? `<br>${esc(o.note)}` : "") })));
  }

  /* ---------- obiettivo del periodo ---------- */
  const GKEY = "xau_obiettivo";
  let GOAL = { amt: "" };
  try { GOAL = Object.assign(GOAL, JSON.parse(localStorage.getItem(GKEY) || "{}")); } catch (e) { /* valori di partenza */ }
  const saveGoal = () => { try { localStorage.setItem(GKEY, JSON.stringify(GOAL)); } catch (e) { /* senza: funziona uguale */ } };
  function goal(pool, md) {
    const out = document.querySelector("#opGoalOut"), txt = document.querySelector("#opGoalTxt"), note = document.querySelector("#opGoalNote"), inp = document.querySelector("#opGoalAmt"); if (!out) return;
    if (inp && document.activeElement !== inp) inp.value = GOAL.amt;
    const cur = curStart(), end = nextStart(cur), d0 = Math.floor(cur / D), d1 = Math.floor(end / D), target = XAUnum.val(GOAL.amt);
    const days = []; for (let d = d0; d < d1; d++) if (isWd(d)) days.push(d);
    const todayD = Math.floor((Date.now() + 3600000) / D), passed = days.filter((d) => d <= todayD).length, rem = days.filter((d) => d >= todayD).length;
    const byDay = new Map(); md.filter((o) => o.day >= d0 && o.day < d1).forEach((o) => byDay.set(o.day, o.res || 0));
    const adj = pool.filter((t) => t.kind === "adj" && periodStart(t.ct) === cur).reduce((a, t) => a + t.net, 0);
    const done = [...byDay.values()].reduce((a, v) => a + v, 0) + adj;
    const endTxt = dd2(d1 - 1) + "/" + new Date(end - D).getUTCFullYear();
    if (!(target > 0)) {
      P.set("G", null); out.innerHTML = "";
      txt.innerHTML = `Scrivi qui sopra l'obiettivo e ti dico a che punto sei nel periodo in corso (${periodLabel(cur)}): quanto hai fatto, quanto serve ogni giorno e che probabilità hai di arrivarci. Finora nel periodo: <b class="${cls(done)}">${sg(done)}</b>.`;
      goalChart("#cvOpGoal", days, byDay, adj, 0, todayD); if (note) note.textContent = ""; return;
    }
    const nets = dailySeries(pool, (t) => t.net, true); let prob = null;
    if (rem === 0) prob = done >= target ? 1 : 0;
    else if (nets.length >= 10) { const rand = rng(2468), R = 1500; let ok = 0; for (let r = 0; r < R; r++) { let c = done; for (let i = 0; i < rem; i++) c += nets[Math.floor(rand() * nets.length)]; if (c >= target) ok++; } prob = ok / R; }
    const pace = done >= target ? 0 : (target - done) / Math.max(1, rem), mine = passed ? done / passed : 0;
    P.set("G", { target, done, elapsed: passed, total: days.length, rem, pace, prob, end: endTxt });
    out.innerHTML = box("Obiettivo", num(target, 0), "", "g_target") + box("Raggiunto finora", pct(done / target), cls(done), "g_done") + box("Ritmo che serve", done >= target ? "fatto" : sg(pace) + " al giorno", done >= target ? "g" : "", "g_pace") + box("Il tuo ritmo", passed ? sg(mine) + " al giorno" : "–", cls(mine), "g_avg") + box("Probabilità di arrivarci", prob == null ? "–" : pct(prob), prob == null ? "" : prob >= 0.5 ? "g" : "r", "g_prob");
    let say;
    if (done >= target) say = `<b class="g">Obiettivo raggiunto</b>: hai fatto ${sg(done)} su ${num(target)}. Da qui in poi tutto è un di più: non serve rischiare di più per andare oltre.`;
    else if (rem === 0) say = `Mancano ${num(target - done)} e non ci sono più giorni di mercato nel periodo.`;
    else if (mine > 0 && pace > mine * 2) say = `Per arrivare a ${num(target)} servono ${sg(pace)} al giorno per ${rem} giorni di mercato, più del doppio del tuo ritmo finora (${sg(mine)}). Inseguire l'obiettivo alzando il rischio è il modo più rapido per perdere: valuta se abbassarlo.`;
    else say = `Hai fatto ${sg(done)} su ${num(target)} (${pct(done / target)}). Mancano ${num(target - done)} e ${rem} giorni di mercato (oggi compreso): servono ${sg(pace)} al giorno, il tuo ritmo finora è ${sg(mine)}.`;
    txt.innerHTML = say;
    goalChart("#cvOpGoal", days, byDay, adj, target, todayD);
    if (note) note.textContent = `Periodo in corso: ${periodLabel(cur)}. La linea piena è il tuo risultato cumulato (MT5 per i giorni col rapporto, giornale per gli altri); la tratteggiata è il percorso uniforme da zero all'obiettivo. La probabilità viene da 1.500 simulazioni dei tuoi giorni passati: non è una previsione.`;
  }
  function goalChart(id, days, byDay, adj, target, todayD) {
    const cv = document.querySelector(id); if (!cv) return; const k = setupCanvas(cv); if (!k) return; const { c, w, h } = k;
    const past = days.filter((d) => d <= todayD), lastPast = past.length ? past[past.length - 1] : null;
    if (!days.length || lastPast == null) { c.fillStyle = css("--muted"); c.font = "13px sans-serif"; c.fillText("Il periodo è appena iniziato.", 8, 24); return; }
    let run = 0; const cum = days.map((d) => { if (d > todayD) return null; run += byDay.get(d) || 0; if (d === lastPast) run += adj; return run; });
    const n = days.length, ideal = (i) => (target > 0 ? (target * (i + 1)) / n : 0);
    const ys = cum.filter((v) => v != null).concat([0, target > 0 ? target : 0]), lo0 = Math.min(...ys), hi0 = Math.max(...ys), span = hi0 - lo0 || 1, lo = lo0 - span * 0.08, hi = hi0 + span * 0.08;
    const ml = 8, mr = 50, mt = 10, mb = 18, X = (i) => ml + (n > 1 ? i / (n - 1) : 0) * (w - ml - mr), Y = (v) => mt + ((hi - v) / (hi - lo)) * (h - mt - mb);
    c.strokeStyle = css("--line"); c.fillStyle = css("--muted"); c.textAlign = "left"; c.lineWidth = 1;
    niceTicks(lo, hi, 4).forEach((t) => { c.beginPath(); c.moveTo(ml, Y(t)); c.lineTo(w - mr, Y(t)); c.stroke(); c.fillText(num(t, 0), w - mr + 5, Y(t) + 4); });
    if (target > 0) { c.strokeStyle = css("--accent"); c.setLineDash([5, 4]); c.lineWidth = 1.5; c.beginPath(); c.moveTo(X(0), Y(ideal(0))); c.lineTo(X(n - 1), Y(target)); c.stroke(); c.setLineDash([]); }
    const li = days.indexOf(lastPast), good = target > 0 ? cum[li] >= ideal(li) : cum[li] >= 0;
    c.strokeStyle = good ? css("--green") : css("--amber"); c.lineWidth = 2.4; c.beginPath(); cum.forEach((v, i) => { if (v == null) return; if (i === 0) c.moveTo(X(i), Y(v)); else c.lineTo(X(i), Y(v)); }); c.stroke();
    c.fillStyle = css("--muted"); c.textAlign = "left"; c.fillText(dd2(days[0]), ml, h - 4); c.textAlign = "right"; c.fillText(dd2(days[n - 1]), w - mr, h - 4);
    cv._hit = (x) => {
      if (x > w - mr + 4) return null; const i = Math.max(0, Math.min(n - 1, Math.round(((x - ml) / (w - ml - mr)) * (n - 1)))), d = days[i];
      if (d > todayD) return `<b>${dd2(d)}</b> (giorno futuro)` + (target > 0 ? `<br>Per essere in linea dovresti essere a <b>${sg(ideal(i))}</b>.` : "");
      const diff = target > 0 ? cum[i] - ideal(i) : null;
      return `<b>${dd2(d)}</b><br>Risultato del giorno: <b class="${cls(byDay.get(d) || 0)}">${sg(byDay.get(d) || 0)}</b><br>Totale finora: <b class="${cls(cum[i])}">${sg(cum[i])}</b>` + (target > 0 ? `<br>Percorso uniforme verso l'obiettivo: ${sg(ideal(i))}<br>Sei ${diff >= 0 ? "avanti di" : "indietro di"} <b class="${cls(diff)}">${num(Math.abs(diff))}</b>` : "");
    };
  }

  /* ---------- schermata ---------- */
  function fillSel(selector, html, value) { document.querySelectorAll(selector).forEach((s) => { s.innerHTML = html; if (value != null) s.value = value; }); }
  function render() {
    updateCount(); delPreview();
    const hasT = T.length > 0, hasG = !!(window.GIO && GIO.entries().length);
    const emp = document.querySelector("#opEmpty"); if (emp) emp.hidden = hasT;
    document.querySelectorAll(".card[data-need]").forEach((c) => { const n = c.dataset.need; c.hidden = !((hasT && n.includes("mt5")) || (hasG && n.includes("gio"))); });
    document.querySelectorAll(".tab").forEach((tab) => { const e = tab.querySelector(":scope > .tabempty"); if (e) e.hidden = !!tab.querySelector(":scope > .card[data-need]:not([hidden])"); });
    if (window.GIO) GIO.draw();
    const md = mergedDays();
    gioCharts(md);
    if (!hasT) { P.set("L", []); P.set("pool", []); P.set("S", stats([])); movements(); goal([], md); return; }
    const syms = [...new Set(T.map((t) => t.sym))];
    if (view.sym !== "all" && !syms.includes(view.sym)) view.sym = "all";
    const pool = view.sym === "all" ? T : T.filter((t) => t.sym === view.sym);
    const cur = curStart(), starts = allStarts(pool);
    if (view.period !== "all" && !starts.includes(+view.period)) view.period = String(cur);
    if (view.period === "all" && !view.touched) view.period = String(cur); // all'inizio: solo il periodo in corso (dal 9 in poi), non tutto lo storico
    const L = view.period === "all" ? pool : pool.filter((t) => periodStart(t.ct) === +view.period);
    fillSel(".selPeriod", starts.map((s) => `<option value="${s}">${periodLabel(s)}${s === cur ? " · in corso" : ""}</option>`).join("") + `<option value="all">Tutto lo storico</option>`, view.period);
    const nx = new Date(nextStart(cur)), pnTxt = view.period === String(cur) ? `Periodo in corso. Il ${nx.getUTCDate()} ${MESI[nx.getUTCMonth()]} ${nx.getUTCFullYear()} parte da solo il periodo successivo.` : view.period === "all" ? "Stai guardando tutto lo storico insieme: scegli un periodo per vedere un mese solo." : `Periodo passato. Quello in corso è ${periodLabel(cur)}.`;
    document.querySelectorAll(".perNote").forEach((p) => { p.textContent = pnTxt; });
    fillSel(".selSym", `<option value="all">Tutti i simboli</option>` + syms.map((s) => `<option ${s === view.sym ? "selected" : ""}>${esc(s)}</option>`).join(""), view.sym);
    document.querySelectorAll(".selSym").forEach((s) => { s.hidden = syms.length < 2; });
    const s = stats(L), mdP = md.filter((o) => inPeriod(o.day));
    P.set("S", s); P.set("L", L); P.set("pool", pool); P.set("per", view.period === "all" ? "tutto lo storico" : periodLabel(+view.period));
    const wdPer = MOV.filter((m) => m.t === "w" && (view.period === "all" || periodStart(m.ts) === +view.period)).reduce((a, m) => a + m.amt, 0);
    document.querySelector("#opStats").innerHTML = s.n
      ? box("Risultato netto", sg(s.net), cls(s.net), "net") + box("Dopo tasse (26%)", sg(afterTax(s.net)), cls(afterTax(s.net)), "tax") + box("Operazioni", s.n, "", "n") + box("Vinte", pct(s.win), "", "win") +
        box("Profit factor", s.pf == null ? "–" : s.pf === Infinity ? "∞" : num(s.pf), "", "pf") + box("Media vincita", sg(s.avgW || 0), "g", "avgW") + box("Media perdita", num(s.avgL || 0), "r", "avgL") +
        box("Migliore", sg(s.best), cls(s.best), "best") + box("Peggiore", num(s.worst), cls(s.worst), "worst") + box("Media a operazione", sg(s.exp), cls(s.exp), "exp") +
        box("Durata media", fdur(s.dur), "", "dur") + box("Commissioni + swap", num(s.cost), cls(s.cost), "cost") + (wdPer > 0 ? box("Prelevato nel periodo", num(wdPer, 2), "r", "wdraw") : "")
      : `<p class="muted">Nessuna operazione in questo periodo${view.period === String(cur) ? " (è appena iniziato o devi ancora caricare il rapporto di MT5)" : ""}.</p>`;
    document.querySelector("#opTaxNote").textContent = s.n ? (s.net > 0 ? `Tasse stimate: ${num(s.net - afterTax(s.net))} (26% del guadagno netto del periodo). ` : "Periodo in perdita: nessuna tassa stimata. ") + "È una stima indicativa: la tassazione vera dipende dalla tua situazione (per esempio dalla compensazione delle perdite)." : "";
    const N = newStats(L, mdP); P.set("N", N);
    document.querySelector("#opNew").innerHTML = s.n ? newTiles(N) : '<p class="muted">Nessuna operazione in questo periodo.</p>';
    document.querySelector("#opNewNote").textContent = s.n ? "Tocca ogni numero: ti dico da dove viene, come si calcola e perché conta. Dove vedi «–» mancano dati (per esempio i movimenti del conto o il giornale): tocca il numero e ti dico cosa serve." : "";
    extra(L);
    // curva
    let run = 0; const curve = L.map((t) => ({ v: (run += t.net), t: dd(t.ct) + " " + hm(t.ct), d: t.kind === "adj" ? "Swap del periodo (da totale del conto)" : `${t.dir === "buy" ? "BUY" : "SHORT"}${t.vol != null ? " " + num(t.vol) + " lotti" : ""} su ${esc(t.sym)}: <b class="${cls(t.net)}">${sg(t.net)}</b><br>Apertura ${num(t.op)} · chiusura ${num(t.cp)}${t.src === "video" ? "<br><span class=\"muted\">dato provvisorio da video</span>" : ""}` }));
    lineChart("#cvOpEq", curve);
    // calo dal massimo
    let r3 = 0, pk = 0; lineChart("#cvOpDD", L.filter((t) => !t.kind).map((t) => { r3 += t.net; if (r3 > pk) pk = r3; return { v: r3 - pk, t: dd(t.ct) + " " + hm(t.ct), d: `Punto più alto finora ${sg(pk)} · totale ${sg(r3)}` }; }), { label: "Sotto il massimo" });
    // per giorno
    const byDay = new Map(); L.forEach((t) => { const k = Math.floor(t.ct / 86400000), o = byDay.get(k) || { v: 0, n: 0, w: 0, b: -1e9, wo: 1e9 }; o.v += t.net; if (!t.kind) { o.n++; if (t.net > 0) o.w++; o.b = Math.max(o.b, t.net); o.wo = Math.min(o.wo, t.net); } byDay.set(k, o); });
    barChart("#cvOpDay", [...byDay.entries()].sort((a, b) => a[0] - b[0]).map(([k, o]) => ({ v: o.v, t: dd(k * 86400000), d: o.n ? `${o.n} operazioni · vinte ${pct(o.w / o.n)}<br>Migliore ${sg(o.b)} · peggiore ${num(o.wo)}` : "" })));
    distChart("#cvOpDist", L.filter((t) => !t.kind).map((t) => t.net));
    // giorno della settimana e ora
    const dstr = (l) => (l.length ? `${l.length} operazioni · vinte ${pct(l.filter((t) => t.net > 0).length / l.length)} · media ${sg(l.reduce((a, t) => a + t.net, 0) / l.length)}` : "nessuna operazione");
    const wd = [1, 2, 3, 4, 5].map((d) => { const l = L.filter((t) => !t.kind && new Date(t.ct).getUTCDay() === d); return { t: GIORNI[d], v: l.reduce((a, t) => a + t.net, 0), d: dstr(l) }; });
    barChart("#cvOpWd", wd);
    const hrs = Array.from({ length: 24 }, (_, hh) => { const l = L.filter((t) => !t.kind && new Date(t.ot).getUTCHours() === hh); return { t: String(hh) + ":00", v: l.reduce((a, t) => a + t.net, 0), d: dstr(l) }; });
    barChart("#cvOpHr", hrs);
    // buy vs short
    document.querySelector("#opDir").innerHTML = ["buy", "sell"].map((d) => {
      const x = stats(L.filter((t) => t.dir === d));
      return `<div class="sigrow" data-talk="dir:${d}" role="button" tabindex="0"><div class="sr1"><b class="dir ${d}">${d === "buy" ? "BUY" : "SHORT"}</b><span>${x.n} operazioni</span><span class="when ${cls(x.net)}">${x.n ? sg(x.net) : "–"}</span></div>${x.n ? `<div class="sr2"><span>Vinte <b>${pct(x.win)}</b></span><span>Media <b>${sg(x.exp)}</b></span><span>Durata <b>${fdur(x.dur)}</b></span></div>` : ""}</div>`;
    }).join("");
    // confronto periodi
    const cmp = view.allPer ? starts : starts.slice(0, 6); // di default solo gli ultimi 6 periodi: tutti insieme confondono
    document.querySelector("#opPeriods").innerHTML = cmp.map((st) => {
      const x = stats(pool.filter((t) => periodStart(t.ct) === st));
      return `<div class="sigrow" data-talk="periodo:${st}" role="button" tabindex="0"><div class="sr1"><b>${periodLabel(st)}</b><span class="when ${cls(x.net)}" style="font-weight:700">${sg(x.net)}</span></div><div class="sr2"><span>Dopo tasse <b>${sg(afterTax(x.net))}</b></span><span>Operazioni <b>${x.n}</b></span><span>Vinte <b>${pct(x.win)}</b></span><span>Profit factor <b>${x.pf == null ? "–" : x.pf === Infinity ? "∞" : num(x.pf)}</b></span></div></div>`;
    }).join("");
    analysis(pool);
    if (typeof window.opExtras === "function") window.opExtras(pool);
    projection(pool);
    movements();
    lotAdvice(pool);
    goal(pool, md);
    const mo = document.querySelector("#opPerMore");
    if (mo) { mo.hidden = starts.length <= 6; mo.textContent = view.allPer ? "Mostra solo gli ultimi 6 periodi" : `Mostra tutti i periodi (${starts.length})`; }
    barChart("#cvOpPer", [...cmp].reverse().map((st) => { const x = stats(pool.filter((t) => periodStart(t.ct) === st)); return { t: periodLabel(st), v: x.net, d: `${x.n} operazioni · vinte ${pct(x.win)}<br>Dopo tasse ${sg(afterTax(x.net))}` }; }));
    // elenco
    document.querySelector("#opList").innerHTML = [...L].reverse().slice(0, 60).map((t) => t.kind === "adj"
      ? `<div class="sigrow" data-talk="trade:${esc(t.id)}" role="button" tabindex="0"><div class="sr1"><b>Swap del periodo</b><span class="when">${dd(t.ct)}</span></div><div class="sr2"><span>Da totale del conto: finché non arriva l'estratto mensile</span></div><div class="sr3"><span class="pill ${t.net < 0 ? "red" : "green"}">${sg(t.net)}</span></div></div>`
      : `<div class="sigrow" data-talk="trade:${esc(t.id)}" role="button" tabindex="0"><div class="sr1"><b class="dir ${t.dir}">${t.dir === "buy" ? "BUY" : "SHORT"}</b><span>${esc(t.sym)}${t.vol != null ? " · " + num(t.vol) + " lotti" : ""}</span><span class="when">${dd(t.ct)} ${hm(t.ct)}</span></div>
       <div class="sr2"><span>Apertura <b>${num(t.op)}</b></span><span>Chiusura <b>${num(t.cp)}</b></span><span>Durata <b>${fdur((t.ct - t.ot) / 60000)}</b></span></div>
       <div class="sr3"><span class="pill ${t.net > 0 ? "green" : t.net < 0 ? "red" : ""}">${sg(t.net)}</span></div></div>`).join("") || '<p class="muted small">Nessuna operazione nel periodo scelto.</p>';
  }
  const dd = (ms) => { const d = new Date(ms); return `${d.getUTCDate()}/${d.getUTCMonth() + 1}`; };
  const hm = (ms) => { const d = new Date(ms); return String(d.getUTCHours()).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0"); };

  /* ---------- il tocco sulle righe: periodo, operazione, movimento, BUY/SHORT ---------- */
  P.dyn("periodo", (arg) => {
    const st = +arg; if (!isFinite(st)) return null;
    const pool = view.sym === "all" ? T : T.filter((t) => t.sym === view.sym), x = stats(pool.filter((t) => periodStart(t.ct) === st));
    const others = allStarts(pool).filter((s) => s !== st).map((s) => stats(pool.filter((t) => periodStart(t.ct) === s))).filter((q) => q.n);
    const am = others.length ? avg(others.map((q) => q.net)) : null;
    return {
      t: "Periodo " + periodLabel(st), v: sg(x.net), vl: "Risultato netto del periodo",
      cosa: "Tutti i numeri delle operazioni chiuse in questo periodo (dal 9 all'8 del mese dopo).", come: "Si ricalcolano le stesse statistiche del riquadro in alto, usando solo le operazioni chiuse in questo periodo: risultato netto, dopo tasse (26%), percentuale di vinte, profit factor.",
      dati: "Le operazioni che hai caricato dal rapporto di MT5.", perche: "Confrontare i periodi dice se stai migliorando o peggiorando, senza farti ingannare da un mese solo.",
      ex: x.n ? `${x.n} operazioni, vinte ${B(pct(x.win))}, profit factor ${B(x.pf == null ? "–" : x.pf === Infinity ? "∞" : num(x.pf))}, risultato ${B(sg(x.net), cls(x.net))}, dopo tasse ${B(sg(afterTax(x.net)), cls(x.net))}.` + (am != null ? ` La media degli altri ${others.length} periodi è ${B(sg(am), cls(am))}.` : "") : "Nessuna operazione in questo periodo.",
      actions: [{ label: "Guarda questo periodo nelle statistiche", primary: true, fn: () => { view.period = String(st); view.touched = true; render(); if (window.XAUnav) XAUnav.go("stat"); } }],
    };
  });
  P.dyn("trade", (id) => {
    const t = T.find((x) => String(x.id) === id); if (!t) return null;
    if (t.kind === "adj") return { t: "Swap del periodo", v: sg(t.net), vl: "Importo", cosa: "Una rettifica dello swap di un periodo, ricavata dal totale del conto.", come: "Quando l'estratto mensile completo non è ancora arrivato, lo swap di tutto il periodo si prende dal totale e si mette in una voce unica.", dati: "Righe provvisorie da video / totali del conto.", perche: "Così il risultato netto del periodo torna col conto anche prima dell'estratto vero." };
    const pn = stats(T.filter((x) => periodStart(x.ct) === periodStart(t.ct))).net, dur = (t.ct - t.ot) / 60000;
    return {
      t: `${t.dir === "buy" ? "BUY" : "SHORT"}${t.vol != null ? " " + num(t.vol) + " lotti" : ""} su ${esc(t.sym)}`, v: sg(t.net), vl: "Risultato netto di questa operazione",
      cosa: "Una singola operazione chiusa, letta dal rapporto di MT5.", come: `Risultato netto = profitto (${num(t.profit)}) + commissione (${num(t.comm)}) + swap (${num(t.swap)}) = <b>${sg(t.net)}</b>.`,
      dati: t.src === "video" ? "Riga provvisoria trascritta da video: l'orario di apertura non è quello vero e l'estratto mensile la sostituirà." : "Riga vera del rapporto di MT5.", perche: "Ogni operazione pesa sul risultato del periodo: vedere quanto aiuta a capire se contano più i colpi grossi o la regolarità.",
      ex: `Aperta il ${dd(t.ot)} alle ${hm(t.ot)} a ${num(t.op)}, chiusa il ${dd(t.ct)} alle ${hm(t.ct)} a ${num(t.cp)}` + (t.ot < t.ct ? `, durata ${B(fdur(dur))}` : "") + `. Nel suo periodo (${periodLabel(periodStart(t.ct))}) il risultato netto totale è ${B(sg(pn), cls(pn))}` + (pn ? `: questa operazione ne vale ${B(pct(Math.abs(t.net / pn)))} (in valore assoluto).` : "."),
    };
  });
  P.dyn("mov", (id) => {
    const m = MOV.find((x) => x.id === id); if (!m) return null; const e = capitalEst(), w = m.t === "w";
    return {
      t: (w ? "Prelievo" : "Deposito") + " del " + dmy(m.ts), v: (w ? "−" : "+") + num(m.amt), vl: "Importo", cosa: w ? "Soldi che hai tolto dal conto." : "Soldi che hai messo sul conto.",
      come: `Il capitale stimato = depositi − prelievi + risultato delle operazioni. Questo movimento ${w ? "toglie" : "aggiunge"} ${num(m.amt)} al capitale.`, dati: "Lo hai segnato tu, a mano, nella sezione Conto.", perche: "Il capitale serve a calcolare il rendimento in percentuale, il consiglio sul lotto e le prospettive.",
      ex: `Capitale stimato oggi: ${B(num(e.cap), e.cap >= 0 ? "g" : "r")} (depositi ${num(e.dep)} − prelievi ${num(e.wd)} + operazioni ${sg(e.net)}). Senza questo movimento sarebbe ${num(e.cap + (w ? m.amt : -m.amt))}.`,
      actions: [{ label: "Elimina questo movimento", fn: () => { if (!confirm("Elimino questo movimento?")) return; const prevM = MOV; MOV = MOV.filter((x) => x.id !== id); if (!saveMov()) { MOV = prevM; return movMsg(FULL, true); } movMsg("Movimento eliminato. Il capitale stimato è stato ricalcolato."); render(); } }],
    };
  });
  P.dyn("dir", (d) => {
    const L = (P.ctx.L || []).filter((t) => !t.kind), x = stats(L.filter((t) => t.dir === d)), lab = d === "buy" ? "BUY" : "SHORT";
    return {
      t: lab, v: x.n ? sg(x.net) : "–", vl: "Risultato netto", cosa: d === "buy" ? "Operazioni al rialzo: compri sperando che il prezzo salga." : "Operazioni al ribasso (SELL / SHORT): vendi sperando che il prezzo scenda.", come: "Si ricalcolano risultato totale, percentuale di vinte, media a operazione e durata solo per le operazioni di questo verso.",
      dati: "Le operazioni del periodo scelto.", perche: "Se un verso rende molto meno dell'altro, forse lo operi peggio o va contro il tuo metodo.",
      ex: x.n ? `${x.n} operazioni ${lab}: vinte ${B(pct(x.win))}, media ${B(sg(x.exp), cls(x.exp))}, durata media ${B(fdur(x.dur))}, totale ${B(sg(x.net), cls(x.net))}.` : "Nessuna operazione di questo verso nel periodo.",
    };
  });

  /* ---------- comandi ---------- */
  function horizonMonths() {
    if (view.horizon === "custom") { const el = document.querySelector("#opProjYears"), y = Math.max(1, Math.min(40, Math.round(+(el && el.value) || 10))); return y * 12; }
    return +view.horizon || 1;
  }
  function buildProjSeg() {
    const el = document.querySelector("#opProjSeg"); if (!el || typeof seg !== "function") return;
    seg(el, [{ label: "Mensile", value: "1" }, { label: "Trimestrale", value: "3" }, { label: "Annuale", value: "12" }, { label: "3 anni", value: "36" }, { label: "5 anni", value: "60" }, { label: "Scegli…", value: "custom" }], view.horizon || "1", (v) => { view.horizon = v; buildProjSeg(); render(); });
    const box = document.querySelector("#opProjYearsBox"); if (box) box.hidden = view.horizon !== "custom";
  }
  /* ---------- cancella le operazioni in un intervallo di date ----------
     Conta il giorno di chiusura (lo stesso che vedi nell'elenco), estremi compresi. Non tocca depositi e prelievi.
     Prima dice quante sono e chiede conferma; dopo dice quante righe ha cancellato (e riverifica nella memoria del telefono). */
  const ddy = (ms) => { const d = new Date(ms); return `${d.getUTCDate()}/${d.getUTCMonth() + 1}/${d.getUTCFullYear()}`; };
  const dayMs = (v) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ""); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; };
  function delSelection() { // { err } oppure { a, b, rows, ops, adj }: ops = operazioni vere, adj = voci di swap del periodo
    const fa = document.querySelector("#opDelFrom"), fb = document.querySelector("#opDelTo");
    const a = dayMs(fa && fa.value), b = dayMs(fb && fb.value);
    if (isNaN(a) || isNaN(b)) return { err: "Scegli le due date: «Dal» e «Al»." };
    if (a > b) return { err: "La data «Dal» è dopo la data «Al»: inverti le due date." };
    const rows = T.filter((t) => t.ct >= a && t.ct < b + 86400000);
    const adj = rows.filter((t) => t.kind === "adj").length;
    return { a, b, rows, ops: rows.length - adj, adj };
  }
  const delWhat = (s) => `${s.ops} ${s.ops === 1 ? "operazione" : "operazioni"}` + (s.adj ? ` (più ${s.adj} ${s.adj === 1 ? "voce" : "voci"} di swap del periodo)` : "");
  function delPreview() {
    const el = document.querySelector("#opDelPreview"); if (!el) return;
    const s = delSelection();
    el.textContent = s.err ? s.err : s.rows.length ? `Dal ${ddy(s.a)} al ${ddy(s.b)} ci sono ${delWhat(s)}.` : `Dal ${ddy(s.a)} al ${ddy(s.b)} non c'è nessuna operazione.`;
    el.style.color = s.err || !s.rows.length ? "var(--muted)" : "var(--ink)";
  }
  function delRange() {
    const out = document.querySelector("#opDelMsg"), say = (t, bad) => { out.textContent = t; out.style.color = bad ? "var(--red)" : "var(--green)"; };
    const s = delSelection();
    if (s.err) return say(s.err, true);
    if (!s.rows.length) return say(`Non ho cancellato niente (0 righe): dal ${ddy(s.a)} al ${ddy(s.b)} non c'è nessuna operazione.`, true);
    if (!confirm(`Cancello ${delWhat(s)} chiuse dal ${ddy(s.a)} al ${ddy(s.b)} (estremi compresi)? Non si può annullare.`)) return say("Annullato: non ho cancellato niente (0 righe).", false);
    const before = T.length, gone = new Set(s.rows);
    const prevT = T; T = T.filter((t) => !gone.has(t));
    if (!save()) { T = prevT; return say(FULL, true); }
    const removed = before - T.length;
    let stored = -1; try { stored = JSON.parse(localStorage.getItem(KEY) || "[]").length; } catch (e) { stored = -1; }
    if (stored !== T.length) { say(`Attenzione: le ho tolte dalla pagina (${removed} righe) ma il telefono non ha salvato la modifica: riprova prima di chiudere l'app.`, true); return render(); }
    say(`Cancellate ${removed} righe: ${delWhat(s)}, dal ${ddy(s.a)} al ${ddy(s.b)}. Restano ${T.filter((t) => !t.kind).length} operazioni salvate.`);
    document.querySelector("#opDelFrom").value = ""; document.querySelector("#opDelTo").value = "";
    render();
  }
  function init() {
    const f = document.querySelector("#opFile"); if (!f) return;
    const fbtn = document.querySelector("#opFileBtn"); if (fbtn) fbtn.onclick = () => f.click(); // pulsante vero (raggiungibile da tastiera) che apre la scelta del file
    buildProjSeg();
    const dFr = document.querySelector("#opDelFrom"), dTo = document.querySelector("#opDelTo"), dBt = document.querySelector("#opDelRange");
    if (dFr && dTo && dBt) { dFr.onchange = dTo.onchange = dFr.oninput = dTo.oninput = delPreview; dBt.onclick = delRange; }
    const md = document.querySelector("#movDate"); if (md) md.value = new Date().toISOString().slice(0, 10);
    const ma = document.querySelector("#movAdd"); if (ma) ma.onclick = addMovement;
    const yrs = document.querySelector("#opProjYears"); if (yrs) yrs.oninput = () => { if (yrs.value !== "" && (+yrs.value < 1 || +yrs.value > 40)) yrs.value = Math.max(1, Math.min(40, +yrs.value)); render(); };
    const capEl = document.querySelector("#opCap"), ddEl = document.querySelector("#opDdLim");
    if (capEl) { capEl.oninput = () => { LOT.cap = capEl.value; saveLot(); render(); }; capEl.onchange = () => { const m = document.querySelector("#opCapMsg"); if (m) m.textContent = XAUnum.euro(capEl.value).err; }; }
    if (ddEl) ddEl.onchange = () => { LOT.dd = ddEl.value; saveLot(); render(); };
    f.onchange = async () => {
      for (const file of f.files) { try { importText(decode(await file.arrayBuffer())); } catch (e) { msg("Non riesco a leggere il file: " + e.message, true); } }
      f.value = "";
    };
    document.querySelector("#opPasteBtn").onclick = () => { const b = document.querySelector("#opPasteBox"); b.hidden = !b.hidden; };
    document.querySelector("#opImport").onclick = () => { const t = document.querySelector("#opText").value; if (t.trim()) { importText(t); document.querySelector("#opText").value = ""; document.querySelector("#opPasteBox").hidden = true; } };
    document.querySelectorAll(".selPeriod").forEach((el) => { el.onchange = (e) => { view.period = e.target.value; view.touched = true; render(); }; });
    const pm = document.querySelector("#opPerMore"); if (pm) pm.onclick = () => { view.allPer = !view.allPer; render(); };
    document.querySelectorAll(".selSym").forEach((el) => { el.onchange = (e) => { view.sym = e.target.value; render(); }; });
    const ga = document.querySelector("#opGoalAmt"); if (ga) { ga.oninput = () => { GOAL.amt = ga.value; saveGoal(); render(); }; ga.onchange = () => { const m = document.querySelector("#opGoalMsg"); if (m) m.textContent = XAUnum.euro(ga.value).err; }; }
    document.querySelector("#opClear").onclick = () => { if (confirm("Cancello tutte le operazioni salvate su questo telefono?")) { const prevT = T; T = []; if (!save()) { T = prevT; return msg(FULL, true); } view = { period: "all", sym: "all", horizon: "1" }; const dm = document.querySelector("#opDelMsg"); if (dm) { dm.textContent = "Tutte le operazioni sono state cancellate da questo telefono. Il giornale, i depositi e i prelievi non sono stati toccati."; dm.style.color = "var(--green)"; } msg("Dati cancellati."); render(); } };
    document.querySelector("#opExport").onclick = () => {
      const f2 = (ms) => { const d = new Date(ms), z = (n) => String(n).padStart(2, "0"); return `${d.getUTCFullYear()}.${z(d.getUTCMonth() + 1)}.${z(d.getUTCDate())} ${z(d.getUTCHours())}:${z(d.getUTCMinutes())}:${z(d.getUTCSeconds())}`; };
      // stesso formato che l'importazione sa leggere: serve per portare i dati su un altro telefono senza duplicati
      const csv = "Orario;Posizione;Simbolo;Tipo;Volume;Prezzo;S / L;T / P;Orario;Prezzo;Commissione;Swap;Profitto;Origine\n" + T.map((t) => [f2(t.ot), String(t.id).split("#").pop(), t.sym, t.kind === "adj" ? "swap" : t.dir, t.vol, t.op, 0, 0, f2(t.ct), t.cp, t.comm, t.swap, t.profit, t.src || ""].join(";")).join("\n");
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "mie-operazioni.csv"; a.click();
    };
    window.addEventListener("resize", () => setTimeout(render, 50));
    render();
  }
  window.OP = { parseReport, periodStart, periodLabel, stats, importText, all: () => T, render, cur: curStart, next: nextStart };
  init();
})();
