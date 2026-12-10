/* Le mie operazioni (MetaTrader 5): importo il rapporto, statistiche e grafici per periodo (dal 9 al 8 del mese dopo).
   I dati restano SOLO nel browser di questo telefono (localStorage): non vanno mai sul server. */
(function () {
  const KEY = "xau_trades_v1", START_DAY = 9;
  const MESI = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];
  const GIORNI = ["Dom", "Lun", "Mar", "Mer", "Gio", "Ven", "Sab"];
  let T = [], view = { period: "all", sym: "all", horizon: "1" };
  try { T = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { T = []; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(T)); } catch (e) { msg("Memoria piena: non riesco a salvare.", true); } };
  const TAX = 0.26, afterTax = (v) => (v > 0 ? v * (1 - TAX) : v); // stima: 26% sul guadagno netto positivo
  const num = (x, d = 2) => (x == null || isNaN(x) ? "–" : (Number(x) + 0).toLocaleString("it-IT", { minimumFractionDigits: d, maximumFractionDigits: d }));
  const sg = (x) => (x > 0 ? "+" : "") + num(x);
  const cls = (x) => (x > 0 ? "g" : x < 0 ? "r" : "");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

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
    let m = String(s).trim().match(/^(\d{4})[.\-/](\d{1,2})[.\-/](\d{1,2})[ T]+(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if (m) return Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0));
    m = String(s).trim().match(/^(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{4})[ T]+(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if (m) return Date.UTC(+m[3], m[2] - 1, +m[1], +m[4], +m[5], +(m[6] || 0));
    return NaN;
  }
  function parseReport(text) {
    const rows = toRows(text), out = [];
    let hi = -1, hdr = null;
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
      if (isNaN(ct)) continue;
      const cm = comm != null ? parseNum(c[comm]) || 0 : 0, sw = swp != null ? parseNum(c[swp]) || 0 : 0;
      const sy = String(c[sym] || "").toUpperCase();
      const id = (pos != null && c[pos] ? sy + "#" + c[pos] : sy + "|" + ot + "|" + ct + "|" + dir + "|" + (vol != null ? c[vol] : ""));
      out.push({ id, sym: sy, dir, vol: vol != null ? parseNum(c[vol]) : null, ot: isNaN(ot) ? ct : ot, ct, op, cp, comm: cm, swap: sw, profit, net: profit + cm + sw, src: prov ? "video" : undefined });
    }
    return { trades: out, error: out.length ? "" : "Ho trovato le colonne ma nessuna operazione chiusa." };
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
    const have = new Map(T.map((t) => [t.id, t])); let nuove = 0;
    r.trades.forEach((t) => { if (!have.has(t.id)) { nuove++; have.set(t.id, t); } }); // le operazioni già salvate non si toccano
    T = [...have.values()].sort((a, b) => a.ct - b.ct); save();
    msg(`Letto: ${r.trades.length} operazioni, di cui ${nuove} nuove (le altre c'erano già).` + (tolte ? ` Sostituite ${tolte} righe provvisorie con i dati veri.` : ""));
    render();
  }
  /* contatore: quante operazioni sono davvero salvate in questo browser (riletto dalla memoria, non da quello che è in pagina) */
  let persisted = null;
  function updateCount() {
    const el = document.querySelector("#opCount"); if (!el) return;
    let stored = [];
    try { stored = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { el.textContent = "Memoria del browser non leggibile."; el.style.color = "var(--red)"; return; }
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
  function lineChart(id, pts) {
    const cv = document.querySelector(id); if (!cv) return; const k = setupCanvas(cv); if (!k) return; const { c, w, h } = k;
    if (pts.length < 2) { c.fillStyle = css("--muted"); c.font = "13px sans-serif"; c.fillText("Servono almeno due operazioni.", 8, 24); return; }
    const ml = 8, mr = 50, mt = 10, mb = 18, ys = pts.map((p) => p.v).concat([0]), span = Math.max(...ys) - Math.min(...ys) || 1;
    const lo = Math.min(...ys) - span * 0.08, hi = Math.max(...ys) + span * 0.08;
    const X = (i) => ml + (i / (pts.length - 1)) * (w - ml - mr), Y = (v) => mt + ((hi - v) / (hi - lo)) * (h - mt - mb);
    c.strokeStyle = css("--line"); c.fillStyle = css("--muted"); c.textAlign = "left"; c.lineWidth = 1;
    niceTicks(lo, hi, 4).forEach((t) => { c.beginPath(); c.moveTo(ml, Y(t)); c.lineTo(w - mr, Y(t)); c.stroke(); c.fillText(num(t, 0), w - mr + 5, Y(t) + 4); });
    const last = pts[pts.length - 1].v; c.strokeStyle = last >= 0 ? css("--green") : css("--red"); c.lineWidth = 2.4; c.beginPath();
    pts.forEach((p, i) => (i ? c.lineTo(X(i), Y(p.v)) : c.moveTo(X(i), Y(p.v)))); c.stroke();
    c.fillStyle = css("--muted"); c.textAlign = "left"; c.fillText(pts[0].t, ml, h - 4); c.textAlign = "right"; c.fillText(pts[pts.length - 1].t, w - mr, h - 4);
    cv._hit = (x) => { if (x > w - mr + 4) return null; const i = Math.max(0, Math.min(pts.length - 1, Math.round(((x - ml) / (w - ml - mr)) * (pts.length - 1)))), p = pts[i]; return `<b>${p.t}</b><br>Totale: <b class="${cls(p.v)}">${sg(p.v)}</b>` + (p.d ? "<br>" + p.d : ""); };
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
    const box = (a, b, k) => `<div class="stat"><span>${a}</span><b class="${k || ""}">${b}</b></div>`;
    const sizes = [["fino a 0,02 lotti", (v) => v != null && v <= 0.02], ["0,03 – 0,04 lotti", (v) => v != null && v > 0.02 && v < 0.05], ["0,05 lotti o più", (v) => v != null && v >= 0.05]];
    el.innerHTML = '<div class="statrow">'
      + box("Calo massimo", num(-dd, 2), dd ? "r" : "") + box("Serie vinte (max)", bw) + box("Serie perse (max)", bl)
      + box("Giorni operativi", byDay.size) + box("Giorni in positivo", pct(pos / byDay.size)) + box("Operazioni al giorno", num(L.length / byDay.size, 1))
      + box("Media al giorno", sg(run / byDay.size), cls(run)) + box("Giorno migliore", `${dd2(best[0])} ${sg(best[1].net)}`, "g") + box("Giorno peggiore", `${dd2(worst[0])} ${num(worst[1].net)}`, worst[1].net < 0 ? "r" : "")
      + "</div>" + (dd ? `<p class="muted small">Il calo massimo è la discesa più grande dal punto più alto del conto, dal ${dd2(Math.floor(ddFrom / 86400000))} al ${dd2(Math.floor(ddTo / 86400000))}.</p>` : "")
      + "<div class=\"ctl-label\" style=\"margin-top:8px\">Per dimensione dell'operazione</div>"
      + sizes.map(([name, f]) => { const x = stats(L.filter((t) => f(t.vol))); return x.n ? `<div class="sigrow"><div class="sr1"><b>${name}</b><span class="when ${cls(x.net)}" style="font-weight:700">${sg(x.net)}</span></div><div class="sr2"><span>Operazioni <b>${x.n}</b></span><span>Vinte <b>${pct(x.win)}</b></span><span>Media <b>${sg(x.exp)}</b></span></div></div>` : ""; }).join("");
  }
  const dd2 = (day) => { const d = new Date(day * 86400000); return `${d.getUTCDate()}/${d.getUTCMonth() + 1}`; };


  /* ---------- conto: depositi e prelievi segnati a mano; il capitale si ricalcola da solo ---------- */
  const MKEY = "xau_movimenti_v1";
  let MOV = [];
  try { MOV = JSON.parse(localStorage.getItem(MKEY) || "[]"); } catch (e) { MOV = []; }
  const saveMov = () => { try { localStorage.setItem(MKEY, JSON.stringify(MOV)); } catch (e) { msg("Memoria piena: non riesco a salvare.", true); } };
  const dmy = (ms) => { const d = new Date(ms); return `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}`; };
  function capitalEst() {
    const dep = MOV.filter((m) => m.t === "d").reduce((a, m) => a + m.amt, 0), wd = MOV.filter((m) => m.t === "w").reduce((a, m) => a + m.amt, 0);
    const net = T.reduce((a, t) => a + t.net, 0);
    return { dep, wd, net, cap: dep - wd + net, has: MOV.length > 0 };
  }
  function movements() {
    const st = document.querySelector("#movStats"), ls = document.querySelector("#movList"); if (!st) return;
    const e = capitalEst(), box = (a, b, k) => `<div class="stat"><span>${a}</span><b class="${k || ""}">${b}</b></div>`;
    st.innerHTML = e.has
      ? box("Depositi", num(e.dep, 2)) + box("Prelievi", num(e.wd, 2), e.wd ? "r" : "") + box("Risultato delle operazioni", sg(e.net), cls(e.net)) + box("Capitale stimato oggi", num(e.cap, 2), e.cap >= 0 ? "g" : "r")
      : '<p class="muted small">Segna qui i soldi che metti sul conto (deposito) e quelli che tiri fuori (prelievo): il capitale si calcola da solo e lo usano il consiglio sul lotto e le prospettive. Il credito o bonus del broker non è capitale: non segnarlo.</p>';
    ls.innerHTML = [...MOV].sort((a, b) => b.ts - a.ts).map((m) => `<div class="sigrow"><div class="sr1"><b>${m.t === "w" ? "Prelievo" : "Deposito"}</b><span>${dmy(m.ts)}</span><span class="when ${m.t === "w" ? "r" : "g"}" style="font-weight:700">${m.t === "w" ? "−" : "+"}${num(m.amt, 2)}</span><button class="btn" data-del="${m.id}" style="margin-left:8px;height:30px;padding:0 10px;font-size:12px">Elimina</button></div></div>`).join("");
    ls.querySelectorAll("[data-del]").forEach((b) => (b.onclick = () => { if (confirm("Elimino questo movimento?")) { MOV = MOV.filter((m) => m.id !== b.dataset.del); saveMov(); render(); } }));
  }
  function addMovement() {
    const t = document.querySelector("#movType").value, d = document.querySelector("#movDate").value, a = parseFloat(String(document.querySelector("#movAmt").value).replace(",", "."));
    if (!(a > 0)) return msg("Scrivi l'importo in euro (maggiore di zero).", true);
    if (!d) return msg("Scegli la data.", true);
    MOV.push({ id: String(Date.now()) + Math.floor(Math.random() * 1000), t, ts: Date.parse(d + "T12:00:00Z"), amt: Math.round(a * 100) / 100 });
    saveMov(); document.querySelector("#movAmt").value = "";
    msg(`${t === "w" ? "Prelievo" : "Deposito"} di ${num(a, 2)} segnato. Statistiche, capitale e consiglio sul lotto sono aggiornati.`);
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
    const capManual = parseFloat(String(LOT.cap).replace(",", ".")), est = capitalEst();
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
    el.innerHTML = `<div class="stat" style="margin-bottom:10px"><span>Lotto consigliato</span><b class="g">${lf(rec)}</b></div>`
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
    const box = (a, b, k) => `<div class="stat"><span>${a}</span><b class="${k || ""}">${b}</b></div>`;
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
    el.innerHTML = '<div class="statrow">'
      + box("Operazioni analizzate", L.length) + box("Dati veri / provvisori", real + " / " + prov) + box("Netto totale", sg(S.net), cls(S.net))
      + box("Payoff", payoff == null ? "–" : num(payoff)) + box("Profit factor", S.pf == null ? "–" : S.pf === Infinity ? "∞" : num(S.pf)) + box("Senza i 3 migliori", sg(noTop), cls(noTop))
      + box("Vinta dopo una vincita", awn ? pct(aw / awn) : "–") + box("Vinta dopo una perdita", aln ? pct(al / aln) : "–") + box("Tenute oltre 24 ore", held.length ? held.length + " (" + sg(held.reduce(add, 0)) + ")" : real ? "0" : "–")
      + "</div>"
      + '<div class="ctl-label" style="margin-top:10px">Periodo per periodo</div>'
      + per.slice().reverse().map((p) => `<div class="sigrow"><div class="sr1"><b>${periodLabel(p.st)}</b><span class="when ${cls(p.net)}" style="font-weight:700">${sg(p.net)}</span></div><div class="sr2"><span>Operazioni <b>${p.n}</b></span><span>Lotto medio <b>${p.lot ? num(p.lot, 3) : "–"}</b></span><span>Perdita media <b>${p.avgL ? num(p.avgL) : "–"}</b></span><span>Calo massimo <b>${num(p.dd)}</b></span>${p.prov ? `<span>Provvisorie <b>${p.prov}</b></span>` : ""}</div></div>`).join("")
      + '<div class="ctl-label" style="margin-top:10px">BUY e SHORT</div><p class="small">' + dirs.filter((x) => x.n).map((x) => `<b class="dir ${x.d}">${x.d === "buy" ? "BUY" : "SHORT"}</b> ${sg(x.net)} (${x.n} operazioni, vinte ${pct(x.win)})`).join(" · ") + "</p>"
      + '<div class="ctl-label" style="margin-top:10px">Osservazioni sulle abitudini</div>' + obs.map((o, i) => `<p class="small"><b>${i + 1}.</b> ${o}</p>`).join("")
      + `<p class="muted small"><b>Limiti di questa analisi:</b> ${lim.join("; ")}. È una lettura dei tuoi risultati passati: non dice cosa fare sulle prossime operazioni.</p>`;
  }

  /* ---------- schermata ---------- */
  function render() {
    updateCount(); delPreview();
    if (!document.querySelector("#opData")) return;
    const syms = [...new Set(T.map((t) => t.sym))];
    if (view.sym !== "all" && !syms.includes(view.sym)) view.sym = "all";
    const pool = view.sym === "all" ? T : T.filter((t) => t.sym === view.sym);
    const cur = curStart(), starts = allStarts(pool);
    if (view.period !== "all" && !starts.includes(+view.period)) view.period = String(cur);
    if (view.period === "all" && !view.touched) view.period = String(cur); // all'inizio: solo il periodo in corso (dal 9 in poi), non tutto lo storico
    const L = view.period === "all" ? pool : pool.filter((t) => periodStart(t.ct) === +view.period);
    document.querySelector("#opEmpty").hidden = T.length > 0;
    document.querySelector("#opData").hidden = T.length === 0;
    if (!T.length) return;
    document.querySelector("#opPeriod").innerHTML = starts.map((s) => `<option value="${s}" ${String(s) === view.period ? "selected" : ""}>${periodLabel(s)}${s === cur ? " · in corso" : ""}</option>`).join("") + `<option value="all">Tutto lo storico</option>`;
    document.querySelector("#opPeriod").value = view.period;
    const pn = document.querySelector("#opPeriodNote");
    if (pn) { const nx = new Date(nextStart(cur)); pn.textContent = view.period === String(cur) ? `Periodo in corso. Il ${nx.getUTCDate()} ${MESI[nx.getUTCMonth()]} ${nx.getUTCFullYear()} parte da solo il periodo successivo.` : view.period === "all" ? "Stai guardando tutto lo storico insieme: scegli un periodo per vedere un mese solo." : `Periodo passato. Quello in corso è ${periodLabel(cur)}.`; }
    document.querySelector("#opSym").innerHTML = `<option value="all">Tutti i simboli</option>` + syms.map((s) => `<option ${s === view.sym ? "selected" : ""}>${esc(s)}</option>`).join("");
    document.querySelector("#opSym").hidden = syms.length < 2;
    const s = stats(L);
    const wdPer = MOV.filter((m) => m.t === "w" && (view.period === "all" || periodStart(m.ts) === +view.period)).reduce((a, m) => a + m.amt, 0);
    const box = (a, b, k) => `<div class="stat"><span>${a}</span><b class="${k || ""}">${b}</b></div>`;
    document.querySelector("#opStats").innerHTML = s.n
      ? box("Risultato netto", sg(s.net), cls(s.net)) + box("Dopo tasse (26%)", sg(afterTax(s.net)), cls(afterTax(s.net))) + box("Operazioni", s.n) + box("Vinte", pct(s.win)) +
        box("Profit factor", s.pf == null ? "–" : s.pf === Infinity ? "∞" : num(s.pf)) + box("Media vincita", sg(s.avgW || 0), "g") + box("Media perdita", num(s.avgL || 0), "r") +
        box("Migliore", sg(s.best), cls(s.best)) + box("Peggiore", num(s.worst), cls(s.worst)) + box("Media a operazione", sg(s.exp), cls(s.exp)) +
        box("Durata media", fdur(s.dur)) + box("Commissioni + swap", num(s.cost), cls(s.cost)) + (wdPer > 0 ? box("Prelevato nel periodo", num(wdPer, 2), "r") : "")
      : `<p class="muted">Nessuna operazione in questo periodo${view.period === String(cur) ? " (è appena iniziato o devi ancora caricare il rapporto di MT5)" : ""}.</p>`;
    document.querySelector("#opTaxNote").textContent = s.n ? (s.net > 0 ? `Tasse stimate: ${num(s.net - afterTax(s.net))} (26% del guadagno netto del periodo). ` : "Periodo in perdita: nessuna tassa stimata. ") + "È una stima indicativa: la tassazione vera dipende dalla tua situazione (per esempio dalla compensazione delle perdite)." : "";
    extra(L);
    // curva
    let run = 0; const curve = L.map((t) => ({ v: (run += t.net), t: dd(t.ct) + " " + hm(t.ct), d: t.kind === "adj" ? "Swap del periodo (da totale del conto)" : `${t.dir === "buy" ? "BUY" : "SHORT"}${t.vol != null ? " " + num(t.vol) + " lotti" : ""} su ${esc(t.sym)}: <b class="${cls(t.net)}">${sg(t.net)}</b><br>Apertura ${num(t.op)} · chiusura ${num(t.cp)}${t.src === "video" ? "<br><span class=\"muted\">dato provvisorio da video</span>" : ""}` }));
    lineChart("#cvOpEq", curve);
    // per giorno
    const byDay = new Map(); L.forEach((t) => { const k = Math.floor(t.ct / 86400000), o = byDay.get(k) || { v: 0, n: 0, w: 0, b: -1e9, wo: 1e9 }; o.v += t.net; if (!t.kind) { o.n++; if (t.net > 0) o.w++; o.b = Math.max(o.b, t.net); o.wo = Math.min(o.wo, t.net); } byDay.set(k, o); });
    barChart("#cvOpDay", [...byDay.entries()].sort((a, b) => a[0] - b[0]).map(([k, o]) => ({ v: o.v, t: dd(k * 86400000), d: o.n ? `${o.n} operazioni · vinte ${pct(o.w / o.n)}<br>Migliore ${sg(o.b)} · peggiore ${num(o.wo)}` : "" })));
    // giorno della settimana e ora
    const dstr = (l) => (l.length ? `${l.length} operazioni · vinte ${pct(l.filter((t) => t.net > 0).length / l.length)} · media ${sg(l.reduce((a, t) => a + t.net, 0) / l.length)}` : "nessuna operazione");
    const wd = [1, 2, 3, 4, 5].map((d) => { const l = L.filter((t) => !t.kind && new Date(t.ct).getUTCDay() === d); return { t: GIORNI[d], v: l.reduce((a, t) => a + t.net, 0), d: dstr(l) }; });
    barChart("#cvOpWd", wd);
    const hrs = Array.from({ length: 24 }, (_, hh) => { const l = L.filter((t) => !t.kind && new Date(t.ot).getUTCHours() === hh); return { t: String(hh) + ":00", v: l.reduce((a, t) => a + t.net, 0), d: dstr(l) }; });
    barChart("#cvOpHr", hrs);
    // buy vs short
    document.querySelector("#opDir").innerHTML = ["buy", "sell"].map((d) => {
      const x = stats(L.filter((t) => t.dir === d));
      return `<div class="sigrow"><div class="sr1"><b class="dir ${d}">${d === "buy" ? "BUY" : "SHORT"}</b><span>${x.n} operazioni</span><span class="when ${cls(x.net)}">${x.n ? sg(x.net) : "–"}</span></div>${x.n ? `<div class="sr2"><span>Vinte <b>${pct(x.win)}</b></span><span>Media <b>${sg(x.exp)}</b></span><span>Durata <b>${fdur(x.dur)}</b></span></div>` : ""}</div>`;
    }).join("");
    // confronto periodi
    const cmp = view.allPer ? starts : starts.slice(0, 6); // di default solo gli ultimi 6 periodi: tutti insieme confondono
    document.querySelector("#opPeriods").innerHTML = cmp.map((st) => {
      const x = stats(pool.filter((t) => periodStart(t.ct) === st));
      return `<div class="sigrow"><div class="sr1"><b>${periodLabel(st)}</b><span class="when ${cls(x.net)}" style="font-weight:700">${sg(x.net)}</span></div><div class="sr2"><span>Dopo tasse <b>${sg(afterTax(x.net))}</b></span><span>Operazioni <b>${x.n}</b></span><span>Vinte <b>${pct(x.win)}</b></span><span>Profit factor <b>${x.pf == null ? "–" : x.pf === Infinity ? "∞" : num(x.pf)}</b></span></div></div>`;
    }).join("");
    analysis(pool);
    if (typeof window.opExtras === "function") window.opExtras(pool);
    projection(pool);
    movements();
    lotAdvice(pool);
    const mo = document.querySelector("#opPerMore");
    if (mo) { mo.hidden = starts.length <= 6; mo.textContent = view.allPer ? "Mostra solo gli ultimi 6 periodi" : `Mostra tutti i periodi (${starts.length})`; }
    barChart("#cvOpPer", [...cmp].reverse().map((st) => { const x = stats(pool.filter((t) => periodStart(t.ct) === st)); return { t: periodLabel(st), v: x.net, d: `${x.n} operazioni · vinte ${pct(x.win)}<br>Dopo tasse ${sg(afterTax(x.net))}` }; }));
    // elenco
    document.querySelector("#opList").innerHTML = [...L].reverse().slice(0, 60).map((t) => t.kind === "adj"
      ? `<div class="sigrow"><div class="sr1"><b>Swap del periodo</b><span class="when">${dd(t.ct)}</span></div><div class="sr2"><span>Da totale del conto: finché non arriva l'estratto mensile</span></div><div class="sr3"><span class="pill ${t.net < 0 ? "red" : "green"}">${sg(t.net)}</span></div></div>`
      : `<div class="sigrow"><div class="sr1"><b class="dir ${t.dir}">${t.dir === "buy" ? "BUY" : "SHORT"}</b><span>${esc(t.sym)}${t.vol != null ? " · " + num(t.vol) + " lotti" : ""}</span><span class="when">${dd(t.ct)} ${hm(t.ct)}</span></div>
       <div class="sr2"><span>Apertura <b>${num(t.op)}</b></span><span>Chiusura <b>${num(t.cp)}</b></span><span>Durata <b>${fdur((t.ct - t.ot) / 60000)}</b></span></div>
       <div class="sr3"><span class="pill ${t.net > 0 ? "green" : t.net < 0 ? "red" : ""}">${sg(t.net)}</span></div></div>`).join("") || '<p class="muted small">Nessuna operazione nel periodo scelto.</p>';
  }
  const dd = (ms) => { const d = new Date(ms); return `${d.getUTCDate()}/${d.getUTCMonth() + 1}`; };
  const hm = (ms) => { const d = new Date(ms); return String(d.getUTCHours()).padStart(2, "0") + ":" + String(d.getUTCMinutes()).padStart(2, "0"); };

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
    T = T.filter((t) => !gone.has(t)); save();
    const removed = before - T.length;
    let stored = -1; try { stored = JSON.parse(localStorage.getItem(KEY) || "[]").length; } catch (e) { stored = -1; }
    if (stored !== T.length) { say(`Attenzione: le ho tolte dalla pagina (${removed} righe) ma il telefono non ha salvato la modifica: riprova prima di chiudere l'app.`, true); return render(); }
    say(`Cancellate ${removed} righe: ${delWhat(s)}, dal ${ddy(s.a)} al ${ddy(s.b)}. Restano ${T.filter((t) => !t.kind).length} operazioni salvate.`);
    document.querySelector("#opDelFrom").value = ""; document.querySelector("#opDelTo").value = "";
    render();
  }
  function init() {
    const f = document.querySelector("#opFile"); if (!f) return;
    buildProjSeg();
    const dFr = document.querySelector("#opDelFrom"), dTo = document.querySelector("#opDelTo"), dBt = document.querySelector("#opDelRange");
    if (dFr && dTo && dBt) { dFr.onchange = dTo.onchange = dFr.oninput = dTo.oninput = delPreview; dBt.onclick = delRange; }
    const md = document.querySelector("#movDate"); if (md) md.value = new Date().toISOString().slice(0, 10);
    const ma = document.querySelector("#movAdd"); if (ma) ma.onclick = addMovement;
    const yrs = document.querySelector("#opProjYears"); if (yrs) yrs.oninput = () => { if (yrs.value !== "" && (+yrs.value < 1 || +yrs.value > 40)) yrs.value = Math.max(1, Math.min(40, +yrs.value)); render(); };
    const capEl = document.querySelector("#opCap"), ddEl = document.querySelector("#opDdLim");
    if (capEl) capEl.oninput = () => { LOT.cap = capEl.value; saveLot(); render(); };
    if (ddEl) ddEl.onchange = () => { LOT.dd = ddEl.value; saveLot(); render(); };
    f.onchange = async () => {
      for (const file of f.files) { try { importText(decode(await file.arrayBuffer())); } catch (e) { msg("Non riesco a leggere il file: " + e.message, true); } }
      f.value = "";
    };
    document.querySelector("#opPasteBtn").onclick = () => { const b = document.querySelector("#opPasteBox"); b.hidden = !b.hidden; };
    document.querySelector("#opImport").onclick = () => { const t = document.querySelector("#opText").value; if (t.trim()) { importText(t); document.querySelector("#opText").value = ""; document.querySelector("#opPasteBox").hidden = true; } };
    document.querySelector("#opPeriod").onchange = (e) => { view.period = e.target.value; view.touched = true; render(); };
    const pm = document.querySelector("#opPerMore"); if (pm) pm.onclick = () => { view.allPer = !view.allPer; render(); };
    document.querySelector("#opSym").onchange = (e) => { view.sym = e.target.value; render(); };
    document.querySelector("#opClear").onclick = () => { if (confirm("Cancello tutte le operazioni salvate su questo telefono?")) { T = []; save(); view = { period: "all", sym: "all", horizon: "1" }; msg("Dati cancellati."); render(); } };
    document.querySelector("#opExport").onclick = () => {
      const f2 = (ms) => { const d = new Date(ms), z = (n) => String(n).padStart(2, "0"); return `${d.getUTCFullYear()}.${z(d.getUTCMonth() + 1)}.${z(d.getUTCDate())} ${z(d.getUTCHours())}:${z(d.getUTCMinutes())}:${z(d.getUTCSeconds())}`; };
      // stesso formato che l'importazione sa leggere: serve per portare i dati su un altro telefono senza duplicati
      const csv = "Orario;Posizione;Simbolo;Tipo;Volume;Prezzo;S / L;T / P;Orario;Prezzo;Commissione;Swap;Profitto;Origine\n" + T.map((t) => [f2(t.ot), String(t.id).split("#").pop(), t.sym, t.kind === "adj" ? "swap" : t.dir, t.vol, t.op, 0, 0, f2(t.ct), t.cp, t.comm, t.swap, t.profit, t.src || ""].join(";")).join("\n");
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "mie-operazioni.csv"; a.click();
    };
    new MutationObserver(() => { if (document.body.dataset.tab === "op") setTimeout(render, 160); }).observe(document.body, { attributes: true, attributeFilter: ["data-tab"] });
    window.addEventListener("resize", () => setTimeout(render, 50));
    render();
  }
  window.OP = { parseReport, periodStart, periodLabel, stats, importText, all: () => T };
  init();
})();
