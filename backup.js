/* Copia di sicurezza dei dati che stanno solo sul telefono (operazioni, depositi e prelievi, impostazioni).
   "Salva copia" scarica un file; "Ripristina da copia" lo rilegge UNENDO i dati (non cancella e non sovrascrive quelli già presenti). */
(function () {
  const $ = (s) => document.querySelector(s);
  const ARR = ["xau_trades_v1", "xau_movimenti_v1", "xau_giornale_v1"];  // elenchi di elementi con "id" (il giornale ha come id la data)
  const OBJ = [];                                                          // oggetti indicizzati per "id" (nessuno dal 16/12/2026: tolto l'archivio dei segnali)
  const SET = ["xau_lotto", "xau_whatif", "xau_collapsed_v3", "xau_obiettivo"]; // impostazioni: si ripristinano solo se mancano
  const KEYS = ARR.concat(OBJ, SET);
  const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const note = (t, bad) => { const n = $("#bkNote"); if (n) { n.textContent = t; n.className = "small" + (bad ? " r" : ""); } };
  function warn() {
    const w = $("#bkWarn"); if (!w) return;
    const n = read("xau_trades_v1", []).length + read("xau_giornale_v1", []).length, ts = Number(localStorage.getItem("xau_backup_ts")) || 0, days = ts ? Math.floor((Date.now() - ts) / 86400000) : null;
    if (n < 1 || (ts && days < 7)) { w.hidden = true; return; } // dopo 7 giorni: iPhone può cancellare i dati dei siti non usati, meglio avere una copia fresca
    w.hidden = false;
    w.textContent = ts ? "L'ultima copia di sicurezza è di " + days + " giorni fa: salvane una nuova (sezione Conto → Copia di sicurezza)." : "Non hai ancora una copia di sicurezza dei tuoi dati: salvala (sezione Conto → Copia di sicurezza). Se cancelli i dati del browser li perdi.";
  }
  /* suggerimento: l'app sulla schermata Home è protetta meglio dalla pulizia automatica di Safari */
  function home() {
    const h = $("#bkHome"); if (!h) return;
    const inst = (typeof matchMedia === "function" && matchMedia("(display-mode: standalone)").matches) || (typeof navigator !== "undefined" && navigator.standalone === true);
    let visto = false; try { visto = localStorage.getItem("xau_home_ok") === "1"; } catch (e) { /* senza: lo mostro */ }
    const n = read("xau_trades_v1", []).length + read("xau_giornale_v1", []).length;
    h.hidden = inst || visto || n < 1;
  }
  function save() {
    const data = {};
    KEYS.forEach((k) => { const v = localStorage.getItem(k); if (v != null) data[k] = v; });
    const obj = { app: "xau-analisi", versione: 1, salvato: new Date().toISOString(), dati: data };
    const blob = new Blob([JSON.stringify(obj)], { type: "application/json" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "xau-copia-" + new Date().toISOString().slice(0, 10) + ".json"; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    try { localStorage.setItem("xau_backup_ts", String(Date.now())); } catch (e) { /* senza: la copia è stata scaricata lo stesso */ }
    const t = read("xau_trades_v1", []).length, g = read("xau_giornale_v1", []).length;
    note("Copia salvata (" + t + " operazioni, " + g + " giorni del giornale). Tienila fuori dal telefono: nel cloud o via email.");
    warn();
  }
  /* ---------- controllo dei dati letti da una copia ----------
     Ogni voce viene verificata e convertita campo per campo (numeri veri, date ragionevoli, testi corti, nessun HTML che si conservi):
     quello che non torna si scarta e si conta. Un file alterato non può rompere le liste né farci entrare testo strano. */
  const nn = (x) => { const n = typeof x === "number" ? x : typeof x === "string" && x.trim() !== "" ? Number(x) : NaN; return Number.isFinite(n) ? n : NaN; };
  const tx = (x, max) => (typeof x === "string" || typeof x === "number" ? String(x).slice(0, max) : "");
  const MS_MIN = Date.UTC(2000, 0, 1), MS_MAX = Date.UTC(2100, 0, 1);
  const okNum = (x, lim) => Math.abs(x) <= lim; // falso anche per NaN
  const ID = /^[\w#|.:\- ]{1,80}$/; // gli id veri sono lettere, cifre e # | . : - _ (mai < > " ' &)
  const CLEAN = {
    xau_trades_v1(x) {
      const id = tx(x.id, 80), ct = nn(x.ct), ot = x.ot == null ? ct : nn(x.ot), adj = x.kind === "adj", dir = x.dir === "buy" || x.dir === "sell" ? x.dir : null;
      if (!ID.test(id) || !(ct >= MS_MIN && ct <= MS_MAX) || !(ot >= MS_MIN && ot <= MS_MAX) || (!adj && !dir)) return null;
      const o = { id, sym: tx(x.sym, 20).toUpperCase().replace(/[^A-Z0-9._#-]/g, ""), dir, vol: null, ot, ct, op: null, cp: null };
      if (x.vol != null) { o.vol = nn(x.vol); if (!(o.vol >= 0 && o.vol <= 1000)) return null; }
      for (const k of ["op", "cp"]) if (x[k] != null) { o[k] = nn(x[k]); if (!okNum(o[k], 1e9)) return null; }
      for (const k of ["comm", "swap", "profit", "net"]) { o[k] = nn(x[k]); if (!okNum(o[k], 1e9)) return null; }
      if (adj) o.kind = "adj";
      if (x.src === "video") o.src = "video";
      return o;
    },
    xau_movimenti_v1(x) {
      const id = tx(x.id, 80), ts = nn(x.ts), amt = nn(x.amt);
      if (!ID.test(id) || !(ts >= MS_MIN && ts <= MS_MAX) || !(amt > 0 && amt <= 1e9) || (x.t !== "d" && x.t !== "w")) return null;
      return { id, t: x.t, ts, amt: Math.round(amt * 100) / 100 };
    },
    xau_giornale_v1(x) {
      const id = tx(x.id, 10), t = Date.parse(id + "T00:00:00Z");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(id) || !(t >= MS_MIN && t <= MS_MAX) || new Date(t).toISOString().slice(0, 10) !== id) return null;
      const res = x.res == null ? null : nn(x.res), bal = x.bal == null ? null : nn(x.bal), ops = x.ops == null ? null : nn(x.ops), disc = x.disc == null ? null : nn(x.disc), ts = nn(x.ts);
      if ((res != null && !okNum(res, 1e7)) || (bal != null && !okNum(bal, 1e9))) return null;
      if (ops != null && !(Number.isInteger(ops) && ops >= 0 && ops <= 999)) return null;
      if (disc != null && !(Number.isInteger(disc) && disc >= 1 && disc <= 5)) return null;
      const o = { id, date: id, res, bal, ops, disc, note: tx(x.note, 200), ts: Number.isFinite(ts) ? ts : Date.now() };
      if (x.resAuto === true) o.resAuto = true;
      return o;
    },
  };
  const SORT = { xau_trades_v1: (a, b) => a.ct - b.ct, xau_movimenti_v1: (a, b) => a.ts - b.ts, xau_giornale_v1: (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0) };
  function cleanSet(text) { // impostazioni: solo un oggetto piatto di testi corti, numeri e vero/falso
    let o; try { o = JSON.parse(text); } catch (e) { return null; }
    if (!o || typeof o !== "object" || Array.isArray(o)) return null;
    const out = {};
    Object.keys(o).slice(0, 60).forEach((k) => { const v = o[k], kk = k.slice(0, 40); if (typeof v === "string") out[kk] = v.slice(0, 60); else if (typeof v === "number" && Number.isFinite(v)) out[kk] = v; else if (typeof v === "boolean") out[kk] = v; });
    return JSON.stringify(out);
  }
  async function restore(file) {
    if (file.size > 20e6) return note("Il file è troppo grande per essere una copia di questa app.", true);
    let obj;
    try { obj = JSON.parse(await file.text()); } catch (e) { return note("Il file non è una copia valida.", true); }
    if (!obj || obj.app !== "xau-analisi" || !obj.dati || typeof obj.dati !== "object") return note("Il file non è una copia di sicurezza di questa app.", true);
    let added = 0, addedG = 0, scartate = 0;
    const next = {}; // si prepara tutto prima, poi si scrive: se qualcosa non va non resta un ripristino a metà
    try {
      ARR.forEach((k) => {
        if (obj.dati[k] == null) return;
        const inc = JSON.parse(obj.dati[k]);
        if (!Array.isArray(inc)) return;
        const cur0 = read(k, []), cur = (Array.isArray(cur0) ? cur0 : []).filter((x) => x && typeof x === "object"), ids = new Set(cur.map((x) => x.id));
        inc.slice(0, 200000).forEach((x) => {
          const c = x && typeof x === "object" ? CLEAN[k](x) : null;
          if (!c) { scartate++; return; }
          if (ids.has(c.id)) return;
          cur.push(c); ids.add(c.id);
          if (k === "xau_trades_v1") added++;
          if (k === "xau_giornale_v1") addedG++;
        });
        cur.sort(SORT[k]);
        next[k] = JSON.stringify(cur);
      });
      SET.forEach((k) => { if (obj.dati[k] != null && localStorage.getItem(k) == null) { const s = cleanSet(obj.dati[k]); if (s) next[k] = s; } });
    } catch (e) { return note("Non riesco a leggere la copia: il file è danneggiato.", true); }
    const old = {};
    try { Object.keys(next).forEach((k) => { old[k] = localStorage.getItem(k); localStorage.setItem(k, next[k]); }); }
    catch (e) { // memoria piena: rimetto com'era
      Object.keys(old).forEach((k) => { try { if (old[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, old[k]); } catch (e2) { /* niente */ } });
      return note("Memoria piena o bloccata: il ripristino NON è stato fatto e i tuoi dati sono rimasti com'erano.", true);
    }
    note("Ripristino fatto: " + added + " operazioni e " + addedG + " giorni del giornale aggiunti." + (scartate ? " " + scartate + " voci non valide sono state scartate." : "") + " Ricarico la pagina…");
    setTimeout(() => location.reload(), scartate ? 2500 : 900);
  }
  const b = $("#bkSave"), f = $("#bkFile");
  if (b) b.onclick = save;
  const ho = $("#bkHomeOk"); if (ho) ho.onclick = () => { try { localStorage.setItem("xau_home_ok", "1"); } catch (e) { /* senza: tornerà a comparire */ } home(); };
  home();
  const fb = $("#bkFileBtn"); if (fb && f) fb.onclick = () => f.click(); // pulsante vero (raggiungibile da tastiera) che apre la scelta del file
  if (f) f.onchange = () => { if (f.files[0]) restore(f.files[0]); f.value = ""; };
  warn();
  setInterval(warn, 60000);
})();
