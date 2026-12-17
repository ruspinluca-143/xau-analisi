/* Click "parlanti": toccando una statistica, una riga o il pulsante ⓘ di un riquadro si apre una scheda che dice
   COSA misura, COME si calcola, DA QUALI DATI viene, PERCHÉ conta, come leggerla e, con i TUOI numeri, un esempio fatto davvero.
   Qui c'è la parte comune (la scheda, il tocco, l'elenco dei testi). I numeri li passa trades.js / giornale.js / analisi.js
   dentro Parla.ctx (una fotografia dei dati correnti, riempita a ogni disegno). Ogni id usato da box() o da data-talk
   deve avere il suo testo qui sotto: lo controlla un test. */
(function () {
  const REG = {}, DYN = {};
  const zero = (x, d) => (Math.abs(x) < 0.5 * Math.pow(10, -d) ? 0 : Number(x)); // un valore che a video diventa «0,00» è zero: niente «-0,00» né «+0,00»
  const num = (x, d = 2) => (x == null || isNaN(x) ? "–" : zero(x, d).toLocaleString("it-IT", { minimumFractionDigits: d, maximumFractionDigits: d }));
  const sg = (x, d = 2) => (zero(x, d) > 0 ? "+" : "") + num(x, d);
  const pc = (x, d = 0) => (x == null || isNaN(x) ? "–" : num(x * 100, d) + "%");
  const cl = (x) => (x > 0 ? "g" : x < 0 ? "r" : "");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const B = (txt, k) => `<b class="${k || ""}">${txt}</b>`;
  const dmy = (ms) => { const d = new Date(ms); return `${d.getUTCDate()}/${d.getUTCMonth() + 1}/${d.getUTCFullYear()}`; };
  const fd = (m) => (m == null ? "–" : m >= 180 ? num(m / 60, 1) + " ore" : Math.round(m) + " min");
  const P = { ctx: {}, num, sg, pc, cl, esc, B, dmy, fd };
  window.Parla = P;

  /* ---------- il pezzo di schermata: la tessera di una statistica ---------- */
  P.box = function (label, value, cls, id) {
    if (!id) return `<div class="stat"><span>${label}</span><b class="${cls || ""}">${value}</b></div>`;
    return `<div class="stat talk" data-talk="${esc(id)}" role="button" tabindex="0" aria-label="${esc(label)}: tocca per sapere da dove viene"><span>${label}</span><b class="${cls || ""}">${value}</b></div>`;
  };
  P.set = (k, v) => { P.ctx[k] = v; };
  P.reg = (id, def) => { REG[id] = def; };
  P.dyn = (prefix, fn) => { DYN[prefix] = fn; };
  P.has = (id) => !!REG[id];
  P.ids = () => Object.keys(REG);

  /* ---------- la scheda ---------- */
  let sheet = null, lastFocus = null;
  function build() {
    if (sheet) return;
    sheet = document.createElement("div"); sheet.className = "sheet"; sheet.id = "talkSheet"; sheet.hidden = true;
    sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-modal", "true"); sheet.setAttribute("aria-labelledby", "talkTitle");
    sheet.innerHTML = '<div class="sheet-card"><div class="sheet-head"><h3 id="talkTitle"></h3><button class="round" id="talkClose" type="button" title="Chiudi" aria-label="Chiudi la spiegazione">✕</button></div><div id="talkBody"></div></div>';
    document.body.appendChild(sheet);
    sheet.addEventListener("click", (e) => { if (e.target === sheet) shut(); });
    sheet.querySelector("#talkClose").onclick = shut;
  }
  function shut() { if (!sheet || sheet.hidden) return; sheet.hidden = true; if (!document.querySelector(".sheet:not([hidden])")) document.body.style.overflow = ""; if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) { /* senza */ } } }
  const val = (f, c, v) => (typeof f === "function" ? f(c, v) : f);
  function show(def, el) {
    build();
    const c = P.ctx, vEl = el && el.classList && el.classList.contains("stat") ? el.querySelector("b") : null, v = def.v != null ? def.v : vEl ? vEl.textContent : ""; // il valore in cima è quello della tessera toccata
    let h = "";
    if (v && !/^\s*$/.test(v)) h += `<div class="tk-val"><span>${esc(def.vl || "Il tuo valore")}</span><b class="${vEl ? vEl.className : ""}">${esc(v)}</b></div>`;
    const part = (lab, x) => { const s = val(x, c, v); return s ? `<div class="tk"><div class="ctl-label">${lab}</div><p>${s}</p></div>` : ""; };
    h += part("Che cos'è", def.cosa) + part("Come si calcola", def.come) + part("Da quali dati viene", def.dati) + part("Perché conta", def.perche) + part("Come leggerlo", def.leggi);
    let ex = ""; try { ex = val(def.ex, c, v) || ""; } catch (e) { ex = ""; }
    if (ex) h += `<div class="tk tk-ex"><div class="ctl-label">Con i tuoi numeri</div><p>${ex}</p></div>`;
    if (def.actions && def.actions.length) h += '<div class="row gap tk-act">' + def.actions.map((a, i) => `<button class="btn${a.primary ? " primary" : ""}" type="button" data-act="${i}">${esc(a.label)}</button>`).join("") + "</div>";
    sheet.querySelector("#talkTitle").textContent = def.t;
    const body = sheet.querySelector("#talkBody"); body.innerHTML = h;
    (def.actions || []).forEach((a, i) => { const bt = body.querySelector(`[data-act="${i}"]`); if (bt) bt.onclick = () => { shut(); try { a.fn(); } catch (e) { console.error("parla", e); } }; });
    lastFocus = document.activeElement; sheet.hidden = false; document.body.style.overflow = "hidden"; sheet.querySelector(".sheet-card").scrollTop = 0; sheet.querySelector("#talkClose").focus();
  }
  P.show = show;
  P.open = function (id, el) {
    let def = REG[id];
    if (!def) { const i = id.indexOf(":"), fn = i > 0 ? DYN[id.slice(0, i)] : null; def = fn ? fn(id.slice(i + 1), P.ctx) : null; }
    if (!def) def = { t: "Spiegazione non ancora scritta", cosa: "Per questo elemento non c'è ancora una spiegazione." };
    show(def, el);
  };
  P.close = shut;
  document.addEventListener("click", (e) => {
    const el = e.target.closest && e.target.closest("[data-talk]:not(.card)"); if (!el) return; // il riquadro stesso non è un tocco: si apre dal suo pulsante ⓘ
    const inner = e.target.closest("button,input,select,textarea,label,a"); if (inner && inner !== el) return; // un pulsante dentro la riga fa il suo lavoro
    e.preventDefault(); P.open(el.dataset.talk, el);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && sheet && !sheet.hidden) { shut(); return; }
    if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches(".stat.talk, .sigrow[data-talk]")) { e.preventDefault(); P.open(e.target.dataset.talk, e.target); }
  });
  /* il pulsante ⓘ in alto a destra di ogni riquadro che ha data-talk: spiega cosa mostra il riquadro */
  P.cards = function () {
    document.querySelectorAll(".card[data-talk]").forEach((card) => {
      if (card.querySelector(":scope > .cardwhy")) return;
      const b = document.createElement("button"); b.type = "button"; b.className = "cardwhy"; b.dataset.talk = card.dataset.talk; b.textContent = "ⓘ";
      b.setAttribute("aria-label", "Cosa mostra questo riquadro e da dove vengono i numeri"); b.title = "Cosa mostra, da dove vengono i dati";
      card.appendChild(b);
    });
  };

  /* ---------- piccoli aiuti per gli esempi ---------- */
  const agg = (c) => {
    const L = (c.L || []).filter((t) => !t.kind), w = L.filter((t) => t.net > 0), l = L.filter((t) => t.net < 0);
    const gw = w.reduce((a, t) => a + t.net, 0), gl = -l.reduce((a, t) => a + t.net, 0), net = L.reduce((a, t) => a + t.net, 0);
    return { L, n: L.length, w, l, z: L.length - w.length - l.length, gw, gl, net };
  };
  const per = (c) => esc(c.per || "il periodo scelto");
  const need = (txt) => `<span class="muted">${txt}</span>`;
  const R = (id, t, cosa, come, dati, perche, leggi, ex) => { REG[id] = { t, cosa, come, dati, perche, leggi, ex }; };
  const DATI_MT5 = "Le operazioni chiuse che hai caricato dal rapporto di MetaTrader 5 (Cronologia → Rapporto). Conta il giorno di chiusura, con l'orario del server del tuo broker.";
  const DATI_GIO = "Il risultato di ogni giorno: se hai caricato il rapporto di MT5 vale quello (somma delle operazioni chiuse quel giorno); i giorni senza rapporto valgono il numero che hai scritto nel giornale.";

  /* ================= statistiche del periodo (riquadro in alto) ================= */
  R("net", "Risultato netto", "Quanto hai guadagnato (o perso) in totale nel periodo scelto, già al netto di commissioni e swap.",
    "Somma, operazione per operazione, di: profitto + commissione + swap. Se hai caricato la rettifica dello swap del periodo (da totale del conto) viene aggiunta.",
    DATI_MT5, "È il numero che conta davvero. Tutti gli altri servono a capire come ci sei arrivato e se è un risultato solido o fortunato.",
    "Positivo = hai guadagnato, negativo = hai perso. Confrontalo con i periodi passati nel riquadro «Confronto tra periodi».",
    (c) => { const a = agg(c); if (!a.n) return ""; const adj = (c.S ? c.S.net : a.net) - a.net; return `${a.n} operazioni: ${a.w.length} vinte per ${B(sg(a.gw), "g")} e ${a.l.length} perse per ${B("−" + num(a.gl), "r")}. ${num(a.gw)} − ${num(a.gl)} = ${B(sg(a.gw - a.gl), cl(a.gw - a.gl))}` + (Math.abs(adj) > 0.005 ? `, più la rettifica dello swap del periodo ${sg(adj)} = ${B(sg(c.S.net), cl(c.S.net))}` : "") + "."; });
  R("tax", "Dopo tasse (26%)", "Una stima di quanto ti resterebbe del risultato netto dopo le tasse.",
    "Se il netto è positivo: netto × (1 − 0,26). Se il netto è negativo o zero non c'è tassa stimata e il numero resta uguale.",
    "Il risultato netto del periodo e l'aliquota del 26% (quella tipica sui guadagni da trading per un privato in Italia).",
    "Ti fa capire quanto puoi davvero spendere o prelevare e quanto tenere da parte.",
    "È una stima indicativa, non consulenza fiscale: la tassazione vera dipende dalla tua situazione (per esempio dalla compensazione delle perdite). Fai verificare i numeri a chi ti segue.",
    (c) => { const n = c.S ? c.S.net : null; if (n == null) return ""; return n > 0 ? `${sg(n)} × 0,74 = ${B(sg(n * 0.74), "g")}. Tasse stimate: ${num(n * 0.26)}.` : `Il periodo è in perdita (${sg(n)}): nessuna tassa stimata, il valore resta ${sg(n)}.`; });
  R("n", "Operazioni", "Quante operazioni chiuse ci sono nel periodo.", "Conta le righe del rapporto chiuse nel periodo (le voci di swap del periodo non contano come operazioni).",
    DATI_MT5, "Con poche operazioni (meno di 30) tutte le altre percentuali sono molto instabili: un paio di colpi di fortuna cambiano il quadro.", "Più operazioni = statistiche più affidabili. Sotto le 30 prendile come un'indicazione, non come una verità.",
    (c) => { const a = agg(c); return a.n ? `${a.n} operazioni: ${a.w.length} vinte, ${a.l.length} perse${a.z ? `, ${a.z} in pareggio` : ""}.` : ""; });
  R("win", "Vinte (percentuale)", "In quante operazioni su cento hai chiuso in guadagno.", "Operazioni con risultato netto maggiore di zero ÷ operazioni totali.",
    DATI_MT5, "Dice quanto spesso hai ragione, ma non quanto guadagni quando hai ragione o perdi quando hai torto.",
    "Da sola non dice se guadagni: con vincite piccole e perdite grandi puoi vincere il 70% delle volte e perdere comunque soldi. Leggila insieme a profit factor e payoff.",
    (c) => { const a = agg(c); return a.n ? `${a.w.length} vinte ÷ ${a.n} operazioni = ${B(pc(a.w.length / a.n, 1))}.` : ""; });
  R("pf", "Profit factor", "Quanti euro guadagni, in tutto, per ogni euro che perdi.", "Somma di tutte le vincite ÷ somma (in positivo) di tutte le perdite.",
    DATI_MT5, "È uno dei modi più usati per capire se un metodo regge: tiene conto sia di quante volte vinci sia di quanto.",
    "Sotto 1 = perdi. Tra 1 e 1,3 = fragile (bastano poche perdite per azzerare). Tra 1,3 e 2 = buono. Oltre 2 = ottimo, ma controlla che non dipenda da pochissimi colpi fortunati.",
    (c) => { const a = agg(c); if (!a.n) return ""; return a.gl > 0 ? `${num(a.gw)} guadagnati ÷ ${num(a.gl)} persi = ${B(num(a.gw / a.gl))}: per ogni euro perso ne hai guadagnati ${num(a.gw / a.gl)}.` : "Non hai nessuna perdita nel periodo: il profit factor è infinito (∞) e non misura niente di utile."; });
  R("avgW", "Media vincita", "Quanto guadagni in media quando un'operazione va bene.", "Somma delle operazioni vinte ÷ numero di operazioni vinte.", DATI_MT5,
    "Insieme alla media perdita dice se le vincite sono più grandi o più piccole delle perdite.", "Confrontala con la media perdita: se è più piccola, per andare in positivo ti serve una percentuale di vinte alta.",
    (c) => { const a = agg(c); return a.w.length ? `${num(a.gw)} ÷ ${a.w.length} vinte = ${B(sg(a.gw / a.w.length), "g")}.` : ""; });
  R("avgL", "Media perdita", "Quanto perdi in media quando un'operazione va male.", "Somma delle operazioni perse ÷ numero di operazioni perse.", DATI_MT5,
    "È la misura del tuo \"rischio medio\" per operazione: serve a capire se le perdite sono sotto controllo.", "Se è molto più grande della media vincita stai lasciando correre le perdite o chiudendo troppo presto le vincite.",
    (c) => { const a = agg(c); return a.l.length ? `−${num(a.gl)} ÷ ${a.l.length} perse = ${B(num(-a.gl / a.l.length), "r")}.` : ""; });
  R("best", "Migliore", "L'operazione che ha reso di più nel periodo.", "Il risultato netto più alto tra tutte le operazioni del periodo.", DATI_MT5,
    "Se una sola operazione pesa tanto sul totale, il risultato dipende dalla fortuna di un colpo.", "Confrontala con il risultato netto: se la migliore vale metà del totale, togli-la col pensiero e guarda cosa resta.",
    (c) => { const a = agg(c); if (!a.n) return ""; const m = a.L.reduce((x, t) => (t.net > x.net ? t : x)); return `È un ${m.dir === "buy" ? "BUY" : "SHORT"} chiuso il ${dmy(m.ct)}: ${B(sg(m.net), "g")}, cioè il ${a.net > 0 ? pc(m.net / a.net) : "–"} del netto del periodo.`; });
  R("worst", "Peggiore", "L'operazione che ha perso di più nel periodo.", "Il risultato netto più basso tra tutte le operazioni del periodo.", DATI_MT5,
    "È il tuo \"incidente\" del periodo: se è molto più grande della perdita media, un'operazione fuori controllo ti ha mangiato le vincite di diverse altre.", "Una peggiore 3-4 volte più grande della perdita media è un campanello d'allarme sul controllo delle perdite.",
    (c) => { const a = agg(c); if (!a.n) return ""; const m = a.L.reduce((x, t) => (t.net < x.net ? t : x)); const al = a.l.length ? a.gl / a.l.length : 0; return `È un ${m.dir === "buy" ? "BUY" : "SHORT"} chiuso il ${dmy(m.ct)}: ${B(num(m.net), cl(m.net))}` + (al && m.net < 0 ? `, cioè ${num(-m.net / al, 1)} volte la perdita media (${num(al)}).` : "."); });
  R("exp", "Media a operazione", "Quanto ti rende in media ogni operazione (aspettativa).", "Somma dei risultati netti ÷ numero di operazioni.", DATI_MT5,
    "È il numero che dice se il tuo metodo, ripetuto tante volte, ha un vantaggio: se è positivo ogni operazione, in media, ti lascia qualcosa in tasca.",
    "Deve restare positiva anche dopo commissioni e swap (qui sono già dentro).",
    (c) => { const a = agg(c); return a.n ? `${sg(a.net)} ÷ ${a.n} operazioni = ${B(sg(a.net / a.n), cl(a.net))} a operazione.` : ""; });
  R("dur", "Durata media", "Per quanto tempo, in media, tieni aperta un'operazione.", "Per ogni operazione: orario di chiusura − orario di apertura; poi la media.",
    "Gli orari di apertura e chiusura del rapporto di MT5. Le righe provvisorie «da video» non hanno l'apertura vera e non contano.", "Dice che tipo di operatore sei (velocissimo o più paziente) e aiuta a confrontare vinte e perse (vedi «Durata: vinte contro perse»).",
    "Non è buona o cattiva in sé: conta se è coerente con il tuo metodo.",
    (c) => { const a = agg(c), d = a.L.filter((t) => t.ot < t.ct); return d.length ? `${d.length} operazioni con orari veri, durata media ${B(fd(d.reduce((s, t) => s + (t.ct - t.ot) / 60000, 0) / d.length))}.` : need("Nessuna operazione con orario di apertura vero."); });
  R("cost", "Commissioni + swap", "Quanto ti costano le commissioni e lo swap (il costo di tenere aperto di notte).", "Somma, per ogni operazione, di commissione + swap (più la rettifica swap del periodo). Se è negativo è un costo.",
    DATI_MT5, "Sono già dentro il risultato netto: qui vedi quanto pesano. Un costo alto rispetto al guadagno significa che il mercato ti lascia poco.", "Confrontalo con il risultato netto: se mangia più del 20-30% del lordo, vale la pena capire come ridurlo.",
    (c) => { const a = agg(c), cs = a.L.reduce((s, t) => s + t.comm + t.swap, 0), adj = c.S ? c.S.cost - cs : 0; return a.n ? `Commissioni + swap delle operazioni: ${sg(cs)}` + (Math.abs(adj) > 0.005 ? `, rettifica swap ${sg(adj)}` : "") + ` = ${B(sg(c.S ? c.S.cost : cs), cl(c.S ? c.S.cost : cs))}.` : ""; });
  R("wdraw", "Prelevato nel periodo", "I soldi che hai tolto dal conto nel periodo.", "Somma dei prelievi che hai segnato tu nel riquadro «Depositi e prelievi» con data dentro il periodo.", "Solo i movimenti che hai scritto a mano (sezione Conto).",
    "Non cambia il risultato delle operazioni, ma cambia il capitale rimasto sul conto.", "Compare solo se hai segnato prelievi in quel periodo.");

  /* ================= i numeri in più ================= */
  R("n_ret", "Rendimento sul capitale", "Di quanto per cento è cresciuto (o calato) il tuo capitale nel periodo.",
    "Risultato netto del periodo ÷ capitale di partenza. Capitale di partenza = depositi − prelievi fatti prima dell'inizio del periodo + risultato delle operazioni chiuse prima. Se all'inizio non risulta (per esempio hai versato i soldi dopo), uso i depositi totali versati fino alla fine del periodo.",
    "Il risultato netto del periodo (rapporto MT5) e i depositi e prelievi che hai segnato nella sezione Conto. Senza movimenti segnati il numero non si può calcolare.",
    "Gli euro da soli non dicono se è tanto o poco: +300 su 1.000 è un'altra storia rispetto a +300 su 20.000. La percentuale ti permette di confrontare periodi con capitali diversi.",
    "Un rendimento mensile stabile sopra il 3-5% è già molto ambizioso: se vedi numeri enormi controlla di aver segnato tutti i depositi.",
    (c) => { const r = c.N && c.N.ret; if (!r) return need("Non c'è nessun deposito o prelievo segnato: vai in <b>Conto → Depositi e prelievi</b> e segna i soldi che hai messo sul conto."); return `${sg(r.net)} ÷ ${num(r.base)} (${r.mode === "inizio" ? "capitale a inizio periodo" : "depositi versati fino a fine periodo"}) = ${B((r.v > 0 ? "+" : "") + num(r.v * 100, 1) + "%", cl(r.v))}.`; });
  R("n_reg", "Regolarità dei giorni", "Quanto sono costanti i tuoi risultati da un giorno all'altro. Un numero alto = guadagni tutti i giorni più o meno uguale; basso = pochi giorni grossi e tanti giorni a vuoto o in perdita.",
    "Media del risultato giornaliero ÷ deviazione standard (quanto i giorni si discostano dalla media). È la stessa idea dell'indice di Sharpe, applicata ai tuoi giorni.", DATI_GIO + " Servono almeno 5 giorni con un risultato.",
    "Due periodi con lo stesso guadagno possono essere molto diversi: uno guadagnato un po' ogni giorno (stabile, più facile da ripetere) o in un solo giorno fortunato (instabile).",
    "Sotto 0 = in media perdi. Da 0 a 0,2 = molto irregolare. Da 0,2 a 0,5 = discreta. Oltre 0,5 = molto regolare.",
    (c) => { const r = c.N && c.N.reg; if (!r) return ""; if (r.v == null) return need(`Servono almeno 5 giorni con un risultato (e non tutti uguali): adesso ne hai ${r.k}.`); return `${r.k} giorni, media ${B(sg(r.mean), cl(r.mean))} al giorno, deviazione standard ${num(r.sd)}: ${num(r.mean)} ÷ ${num(r.sd)} = ${B(num(r.v))}. Giorni in positivo: ${r.pos} su ${r.k}.`; });
  R("n_dur", "Durata: vinte contro perse", "Quanto tieni aperte, in media, le operazioni che poi vincono e quelle che poi perdono.",
    "Media della durata (chiusura − apertura) delle sole operazioni vinte, e media di quella delle sole operazioni perse.", "Orari di apertura e chiusura veri del rapporto di MT5 (le righe «da video» non contano). Servono almeno 5 operazioni vinte e 5 perse.",
    "È uno degli errori più comuni: chiudere presto le vincite per paura di perderle e tenere aperte le perdite sperando che tornino. Si vede proprio qui.",
    "Se le perse durano molto più delle vinte (rapporto sopra 1,5) tendi a tenere le perdenti troppo a lungo. Se sono simili, la gestione è coerente.",
    (c) => { const r = c.N && c.N.dur; if (!r) return ""; if (r.w == null) return need(`Servono almeno 5 operazioni vinte e 5 perse con orari veri: adesso ${r.nw} vinte e ${r.nl} perse.`); return `${r.nw} vinte durano in media ${B(fd(r.w))}, ${r.nl} perse ${B(fd(r.l))}: le perse restano aperte ${B(num(r.l / r.w, 1) + " volte")} rispetto alle vinte.`; });
  R("n_lot", "Lotto dopo una perdita", "Come cambia la dimensione dell'operazione subito dopo una perdita rispetto a subito dopo una vincita.",
    "Lotto medio delle operazioni che vengono subito dopo una perdita ÷ lotto medio di quelle che vengono subito dopo una vincita (in ordine di chiusura).", "Dimensione (lotti) e risultato di ogni operazione del rapporto di MT5. Servono almeno 8 operazioni dopo una perdita e 8 dopo una vincita.",
    "Aumentare il lotto dopo una perdita per «rifarsi» è la strada più rapida per bruciare il conto. Questo numero ti dice se lo fai.",
    "Intorno a ×1,0 = stesso lotto sempre (ottimo). Sopra ×1,3 = tendi ad aumentare dopo le perdite. Sotto ×0,8 = dopo una perdita diventi più prudente.",
    (c) => { const r = c.N && c.N.lot; if (!r) return ""; if (r.v == null) return need(`Servono almeno 8 operazioni dopo una perdita e 8 dopo una vincita: adesso ${r.nl} e ${r.nw}.`); return `Dopo una perdita il lotto medio è ${B(num(r.l, 3))} (${r.nl} operazioni), dopo una vincita ${B(num(r.w, 3))} (${r.nw} operazioni): ${num(r.l, 3)} ÷ ${num(r.w, 3)} = ${B("×" + num(r.v))}. Risultato medio delle operazioni dopo una perdita: ${B(sg(r.nl_net), cl(r.nl_net))}, dopo una vincita: ${B(sg(r.nw_net), cl(r.nw_net))}.`; });
  R("n_dist", "Sotto il massimo di", "Di quanto sei sotto il punto più alto che il tuo conto ha raggiunto nel periodo.",
    "Si segue il risultato cumulato operazione per operazione. Distanza = punto più alto raggiunto − punto attuale. Se sei proprio al massimo, la distanza è zero.", DATI_MT5,
    "Il calo massimo (nel riquadro «Serie, giorni e dimensioni») è la discesa peggiore del passato; questo è dove sei adesso. Ti dice se stai uscendo da una brutta fase o se ci sei dentro.",
    "«Al massimo» = sei sui livelli più alti del periodo. Un numero rosso grosso rispetto al calo massimo = sei in piena discesa.",
    (c) => { const r = c.N && c.N.dist; if (!r) return need("Servono almeno due operazioni."); let h = `Punto più alto: ${sg(r.peak)}, punto attuale: ${sg(r.run)}` + (r.dist > 0.005 ? ` → sei sotto di ${B(num(r.dist), "r")}.` : ` → sei ${B("al massimo", "g")}.`); if (r.dd > 0) h += ` Il calo peggiore del periodo è stato ${num(r.dd)} (dal ${r.from} al ${r.to}); ` + (r.rec == null ? "il punto di partenza di quel calo <b>non è ancora stato recuperato</b>." : `è stato recuperato in ${B(r.rec + (r.rec === 1 ? " giorno" : " giorni"))}.`); return h; });
  R("n_disc", "Disciplina e risultato", "Confronta quanto guadagni nei giorni in cui hai rispettato le tue regole (voto 4-5) con gli altri giorni (voto 1-3).",
    "Media del risultato dei giorni con disciplina 4-5, contro media di quelli con disciplina 1-3. Il voto lo dai tu ogni sera nel giornale.", DATI_GIO + " Serve il voto di disciplina nel giornale per almeno 3 giorni di ogni gruppo.",
    "È la prova più concreta che rispettare le regole conviene (o no): se i giorni «disciplinati» rendono molto di più, sai già cosa fare per guadagnare di più.",
    "Il primo numero (giorni 4-5) dovrebbe essere più alto del secondo. Se è il contrario, o le tue regole non funzionano, o stai dando i voti a caso.",
    (c) => { const r = c.N && c.N.disc; if (!r) return ""; if (r.hi == null) return need(`Servono almeno 3 giorni con voto 4-5 e 3 con voto 1-3: adesso ${r.nHi} e ${r.nLo}. Inserisci il voto ogni sera nella sezione Giorno.`); return `${r.nHi} giorni con voto 4-5: media ${B(sg(r.hi), cl(r.hi))} al giorno. ${r.nLo} giorni con voto 1-3: media ${B(sg(r.lo), cl(r.lo))} al giorno. Differenza ${B(sg(r.hi - r.lo), cl(r.hi - r.lo))} per giorno.`; });
  R("n_pres", "Presenza sul mercato", "In quanti giorni di mercato (dal lunedì al venerdì) hai operato o scritto qualcosa nel giornale.", "Giorni di mercato con almeno un'operazione o una voce nel giornale ÷ tutti i giorni di mercato del periodo (fino a oggi, se il periodo è in corso).",
    "Le date delle operazioni (rapporto MT5) e le date del giornale.", "Dice se sei costante o se operi a ondate. Non è meglio operare tutti i giorni: serve a vedere il tuo ritmo vero e se salti giorni per scelta o per caso.",
    "Non c'è un valore giusto: confrontalo con quello che ti eri proposto. Un 100% con tanti giorni in perdita può essere peggio di un 60% con giorni scelti bene.",
    (c) => { const r = c.N && c.N.pres; if (!r) return need("Nessun giorno nel periodo."); return `${r.active} giorni con attività su ${r.market} giorni di mercato = ${B(pc(r.active / r.market))}. Giorni senza operare: ${B(String(r.market - r.active))}.`; });

  /* ================= analisi dei risultati (tutto lo storico) ================= */
  const seq = (c) => { const L = (c.pool || []).filter((t) => !t.kind).sort((a, b) => a.ct - b.ct); let aw = 0, awn = 0, al = 0, aln = 0; for (let i = 1; i < L.length; i++) { if (L[i - 1].net > 0) { awn++; if (L[i].net > 0) aw++; } else if (L[i - 1].net < 0) { aln++; if (L[i].net > 0) al++; } } return { aw, awn, al, aln, n: L.length }; };
  const STO = "Tutto lo storico caricato (non solo il periodo scelto).";
  R("a_n", "Operazioni analizzate", "Quante operazioni entrano in questa analisi.", "Conta le operazioni chiuse di tutto lo storico caricato.", STO, "L'analisi ha senso solo con un numero decente di operazioni (almeno 30): sotto, tutto può essere caso.", "Più sono, più i numeri sono affidabili.", (c) => `${seq(c).n} operazioni in tutto lo storico caricato.`);
  R("a_real", "Dati veri / provvisori", "Quante righe vengono dal rapporto vero di MT5 e quante sono provvisorie, trascritte da video.", "Conta le righe con origine «video» (provvisorie) e le altre (vere).", "Il campo «origine» delle righe caricate.",
    "Le righe da video hanno orario di apertura non vero e possono avere piccoli errori: l'estratto mensile le sostituisce.", "Meno provvisorie ci sono, più i numeri su durate e ore di apertura sono affidabili.",
    (c) => { const L = (c.pool || []).filter((t) => !t.kind), pv = L.filter((t) => t.src === "video").length; return `${L.length - pv} vere e ${pv} provvisorie su ${L.length}.`; });
  R("a_net", "Netto totale", "Il risultato netto di tutto lo storico caricato.", "Somma di profitto + commissione + swap di tutte le operazioni (più le rettifiche swap).", STO, "È il risultato complessivo, mentre il riquadro in alto mostra solo il periodo scelto.", "", (c) => { const s = (c.pool || []).reduce((a, t) => a + t.net, 0); return `Somma di tutte le operazioni: ${B(sg(s), cl(s))}.`; });
  R("payoff", "Payoff", "Quanto è grande una vincita media rispetto a una perdita media.", "Media vincita ÷ media perdita (senza segno).", STO,
    "Insieme alla percentuale di vinte decide se guadagni: con payoff sotto 1 devi vincere più della metà delle volte per andare in positivo.", "Sopra 1 = le vincite sono più grandi delle perdite (ottimo). Sotto 1 = ti serve una percentuale di vinte alta.",
    (c) => { const L = (c.pool || []).filter((t) => !t.kind), w = L.filter((t) => t.net > 0), l = L.filter((t) => t.net < 0); if (!w.length || !l.length) return ""; const aw = w.reduce((a, t) => a + t.net, 0) / w.length, al = -l.reduce((a, t) => a + t.net, 0) / l.length; return `${num(aw)} (vincita media) ÷ ${num(al)} (perdita media) = ${B(num(aw / al))}. Per andare in pareggio ti serve vincere almeno il ${pc(1 / (1 + aw / al))} delle volte.`; });
  R("notop", "Senza i 3 migliori", "Cosa resterebbe del tuo risultato se togliessi le tre migliori operazioni.", "Netto totale − somma delle tre operazioni con il risultato più alto.", STO,
    "Se il risultato sparisce senza 3 colpi fortunati, il metodo non è ancora provato: dipende da pochi eventi.", "Positivo anche senza i migliori = risultato solido. Negativo = dipende da pochi trade.",
    (c) => { const L = (c.pool || []).filter((t) => !t.kind).sort((a, b) => b.net - a.net); if (L.length < 4) return ""; const tot = L.reduce((a, t) => a + t.net, 0), t3 = L.slice(0, 3).reduce((a, t) => a + t.net, 0); return `Netto ${sg(tot)} − le tre migliori (${sg(t3)}) = ${B(sg(tot - t3), cl(tot - t3))}.`; });
  R("afterwin", "Vinta dopo una vincita", "Quanto spesso, dopo un'operazione vinta, anche la successiva chiude in guadagno.", "Operazioni vinte che seguono una vinta ÷ operazioni che seguono una vinta (in ordine di chiusura).", STO,
    "Se dopo una vincita vinci più spesso che dopo una perdita (o viceversa) il tuo umore potrebbe influenzare le decisioni.", "Confrontala con la percentuale di vinte generale: se è molto più alta o più bassa, c'è un effetto «serie».",
    (c) => { const s = seq(c); return s.awn ? `${s.aw} vinte su ${s.awn} operazioni che seguivano una vinta = ${B(pc(s.aw / s.awn, 1))}.` : ""; });
  R("afterloss", "Vinta dopo una perdita", "Quanto spesso, dopo un'operazione persa, quella successiva chiude in guadagno.", "Operazioni vinte che seguono una persa ÷ operazioni che seguono una persa.", STO,
    "Se è molto più bassa del normale, dopo una perdita operi peggio (rabbia, fretta, voglia di rifarsi).", "Sotto la tua percentuale generale di vinte = dopo una perdita rendi peggio. Fermarti dopo una perdita potrebbe aiutarti.",
    (c) => { const s = seq(c); return s.aln ? `${s.al} vinte su ${s.aln} operazioni che seguivano una persa = ${B(pc(s.al / s.aln, 1))}.` : ""; });
  R("held", "Tenute oltre 24 ore", "Le operazioni che sono rimaste aperte più di un giorno intero.", "Operazioni con (chiusura − apertura) maggiore di 24 ore. Si contano solo righe con apertura vera.", STO,
    "Tenere aperto di notte costa swap e ti espone a movimenti improvvisi mentre non guardi il mercato.", "Il numero è quante sono; tra parentesi il loro risultato totale.",
    (c) => { const h = (c.pool || []).filter((t) => !t.kind && t.src !== "video" && t.ct - t.ot > 86400000); return h.length ? `${h.length} operazioni oltre le 24 ore, risultato totale ${B(sg(h.reduce((a, t) => a + t.net, 0)))}.` : "Nessuna operazione è rimasta aperta oltre le 24 ore."; });

  /* ================= serie, giorni, dimensioni ================= */
  const XD = "Le operazioni chiuse nel periodo scelto, raggruppate per giorno di chiusura.";
  R("x_dd", "Calo massimo", "La discesa più grande dal punto più alto del tuo risultato cumulato, nel periodo.", "Si segue il risultato cumulato operazione per operazione e si misura il massimo distacco tra un picco e il punto più basso che viene dopo.", XD,
    "È la misura del dolore massimo che hai dovuto sopportare: serve a capire quanto capitale ti serve per reggere il tuo stile senza andare nel panico.", "Confrontalo con il capitale: un calo del 10% è gestibile, del 30% è pesante, oltre il 50% è quasi sempre fatale.",
    (c) => { const x = c.X; return x && x.dd ? `Il calo più forte è stato ${B(num(-x.dd), "r")} dal ${x.from} al ${x.to}.` : "Nessun calo nel periodo."; });
  R("x_bw", "Serie vinte (max)", "La serie più lunga di operazioni vinte di fila.", "Si scorrono le operazioni in ordine di chiusura e si conta la serie più lunga con risultato positivo.", XD, "Le serie positive danno fiducia (a volte troppa): dopo una serie lunga è facile esagerare con il lotto.", "Più è alta, più il tuo metodo ha avuto fasi favorevoli.", (c) => (c.X ? `Il massimo è ${B(String(c.X.bw))} vinte di fila.` : ""));
  R("x_bl", "Serie perse (max)", "La serie più lunga di operazioni perse di fila.", "Si scorrono le operazioni in ordine di chiusura e si conta la serie più lunga con risultato negativo.", XD, "Dice quante perdite di fila devi essere pronto a sopportare senza cambiare metodo e senza aumentare il lotto.", "Se hai avuto 6 perse di fila, anche con un buon metodo può capitare di nuovo: il tuo lotto deve reggerlo.", (c) => (c.X ? `Il massimo è ${B(String(c.X.bl))} perse di fila.` : ""));
  R("x_days", "Giorni operativi", "In quanti giorni diversi hai chiuso almeno un'operazione.", "Conta i giorni distinti di chiusura delle operazioni del periodo.", XD, "È la base per le medie al giorno e per capire quanto spesso operi.", "", (c) => (c.X ? `${B(String(c.X.nDays))} giorni con almeno un'operazione chiusa.` : ""));
  R("x_pos", "Giorni in positivo", "Su cento giorni in cui hai operato, quanti li hai chiusi in guadagno.", "Giorni con risultato giornaliero maggiore di zero ÷ giorni operativi.", XD, "Ti dice quanto sei costante: puoi guadagnare tanto in pochi giorni e perdere nella maggior parte degli altri.", "Sopra il 55% è un buon segno di costanza; sotto il 45% il risultato dipende da pochi giorni fortunati.", (c) => (c.X ? `${c.X.pos} giorni in positivo su ${c.X.nDays} = ${B(pc(c.X.pos / c.X.nDays))}.` : ""));
  R("x_opsday", "Operazioni al giorno", "Quante operazioni fai, in media, nei giorni in cui operi.", "Operazioni totali ÷ giorni operativi.", XD, "Troppe operazioni al giorno spesso significano fretta e overtrading: più operazioni = più costi e più errori.", "Confrontalo con quello che ti eri prefissato.", (c) => (c.X ? `${c.X.n} operazioni ÷ ${c.X.nDays} giorni = ${B(num(c.X.n / c.X.nDays, 1))} al giorno.` : ""));
  R("x_avgday", "Media al giorno", "Il risultato medio per ogni giorno in cui hai operato.", "Risultato netto del periodo ÷ giorni operativi.", XD, "Ti dà una misura quotidiana di quanto rendi: utile per capire quanto serve per raggiungere un obiettivo.", "", (c) => (c.X ? `${sg(c.X.net)} ÷ ${c.X.nDays} giorni = ${B(sg(c.X.net / c.X.nDays), cl(c.X.net))} al giorno.` : ""));
  R("x_best", "Giorno migliore", "Il giorno in cui hai guadagnato di più, e quanto.", "Si somma il risultato di tutte le operazioni chiuse in ogni giorno e si prende il più alto.", XD, "Se un solo giorno pesa moltissimo sul totale, il periodo è andato bene per un colpo di fortuna.", "", (c) => (c.X && c.X.best ? `Il ${B(c.X.best[0])} hai chiuso ${B(sg(c.X.best[1]), "g")}, cioè il ${c.X.net > 0 ? pc(c.X.best[1] / c.X.net) : "–"} del netto del periodo.` : ""));
  R("x_worst", "Giorno peggiore", "Il giorno in cui hai perso di più, e quanto.", "Si somma il risultato di tutte le operazioni chiuse in ogni giorno e si prende il più basso.", XD, "Un giorno disastroso mostra cosa succede quando il rischio sfugge di mano: è il tuo test di stress reale.", "Confrontalo con il capitale: perdere in un giorno più del 5% è un segnale di rischio troppo alto.", (c) => (c.X && c.X.worst ? `Il ${B(c.X.worst[0])} hai chiuso ${B(num(c.X.worst[1]), cl(c.X.worst[1]))}.` : ""));

  R("x_size", "Risultati per dimensione dell'operazione", "Come vanno le operazioni piccole, medie e grandi (in lotti): quante sono, quanto hanno reso, quante vinte e il risultato medio.", "Le operazioni del periodo si dividono in tre gruppi in base ai lotti (fino a 0,02 · da 0,03 a 0,04 · da 0,05 in su) e per ogni gruppo si ricalcolano risultato totale, percentuale di vinte e media.", XD,
    "Se le operazioni grandi rendono peggio di quelle piccole, forse aumenti il lotto proprio quando sei meno lucido: un segnale utile per decidere che lotto usare.", "Confronta la media a operazione tra i gruppi: con pochi dati (meno di 20 per gruppo) la differenza può essere solo caso.",
    (c) => { const L = (c.L || []).filter((t) => !t.kind && t.vol != null), g = [["fino a 0,02 lotti", (v) => v <= 0.02], ["0,03 – 0,04 lotti", (v) => v > 0.02 && v < 0.05], ["0,05 lotti o più", (v) => v >= 0.05]]; return g.map(([n, f]) => { const l = L.filter((t) => f(t.vol)); return l.length ? `${n}: ${l.length} operazioni, media ${B(sg(l.reduce((a, t) => a + t.net, 0) / l.length), cl(l.reduce((a, t) => a + t.net, 0)))}` : ""; }).filter(Boolean).join("<br>"); });

  /* ================= obiettivo del periodo ================= */
  R("g_target", "Obiettivo del periodo", "Il guadagno netto che ti sei dato per il periodo in corso.", "È il numero che scrivi tu nel campo qui sopra.", "Solo quello che hai scritto: resta salvato sul telefono.", "Un obiettivo scritto ti dà un metro: capisci a che punto sei e se il ritmo è quello giusto.", "Meglio un obiettivo realistico (vicino a quello che hai fatto nei periodi migliori) che uno enorme.", (c) => (c.G ? `Obiettivo: ${B(num(c.G.target))} netti entro il ${c.G.end}.` : ""));
  R("g_done", "Raggiunto finora", "Quanto del tuo obiettivo hai già fatto nel periodo in corso.", "Risultato netto del periodo in corso ÷ obiettivo. Il risultato vale quello di MT5 per i giorni con rapporto e quello del giornale per gli altri.", DATI_GIO,
    "Dice a che punto sei: tanto più sei avanti, tanto meno rischio serve per arrivare in fondo.", "Confrontalo con la quota di giorni già passati: se hai fatto il 60% ma è passato il 30% del periodo sei in anticipo.", (c) => { const g = c.G; return g ? `${sg(g.done)} ÷ ${num(g.target)} = ${B(pc(g.done / g.target))}. Giorni di mercato passati: ${g.elapsed} su ${g.total} (${pc(g.elapsed / g.total)}).` : ""; });
  R("g_pace", "Ritmo che serve", "Quanto devi guadagnare in media ogni giorno di mercato rimasto per arrivare all'obiettivo.", "(Obiettivo − già fatto) ÷ giorni di mercato rimasti, oggi compreso.", "L'obiettivo, il risultato finora e il calendario (lunedì-venerdì) fino alla fine del periodo (l'8 del mese dopo).",
    "Se il ritmo che serve è molto più alto di quello che hai tenuto finora, rincorrere l'obiettivo ti spingerà a rischiare troppo.", "Confrontalo con «Il tuo ritmo» qui accanto: se è più del doppio, l'obiettivo è difficile da raggiungere senza alzare il rischio.",
    (c) => { const g = c.G; if (!g) return ""; return g.done >= g.target ? `Hai già raggiunto l'obiettivo (${sg(g.done)} su ${num(g.target)}).` : `(${num(g.target)} − ${sg(g.done)}) ÷ ${g.rem} giorni di mercato rimasti = ${B(sg(g.pace), "g")} al giorno.`; });
  R("g_avg", "Il tuo ritmo", "Quanto hai guadagnato in media ogni giorno di mercato da inizio periodo.", "Risultato netto del periodo ÷ giorni di mercato passati (anche quelli in cui non hai operato).", DATI_GIO,
    "È il confronto onesto con il ritmo che serve: dice se vai abbastanza veloce.", "Se è sotto al ritmo che serve, a questa velocità non arrivi all'obiettivo.", (c) => { const g = c.G; return g && g.elapsed ? `${sg(g.done)} ÷ ${g.elapsed} giorni di mercato passati = ${B(sg(g.done / g.elapsed), cl(g.done))} al giorno.` : ""; });
  R("g_prob", "Probabilità di arrivarci", "La probabilità, in base a come hai operato finora, di chiudere il periodo a quota obiettivo o più.", "Simulazione: 1.500 volte rimescolo a caso i tuoi giorni di mercato passati per riempire i giorni che mancano, e conto quante volte il totale raggiunge l'obiettivo.",
    "I risultati giornalieri delle operazioni di MT5 (ogni giorno di mercato, anche senza operazioni) e quello che hai già fatto nel periodo.", "Trasforma «ce la farò?» in un numero. Se la probabilità è bassa, o abbassi l'obiettivo o accetti più rischio (e ti conviene non farlo).",
    "Non è una previsione: assume che i prossimi giorni somiglino ai passati. Con pochi mesi di storico è molto indicativa, non sicura.", (c) => { const g = c.G; return g && g.prob != null ? `Su 1.500 simulazioni, ${B(String(Math.round(g.prob * 1500)))} chiudono a ${num(g.target)} o più = ${B(pc(g.prob))}.` : need("Servono almeno 10 giorni di mercato con operazioni per fare la simulazione."); });

  /* ================= giornale ================= */
  R("j_days", "Giorni inseriti", "Quanti giorni hai scritto nel giornale in questo periodo.", "Conta le voci del giornale con data dentro il periodo in corso.", "Solo i giorni che hai scritto tu nella sezione Giorno.", "Più giorni scrivi, più le statistiche sul giornale (disciplina, regolarità) diventano affidabili.", "L'abitudine conta più della perfezione: meglio 5 minuti ogni sera che un resoconto lungo una volta al mese.",
    (c) => (c.J ? `${B(String(c.J.inPeriod))} giorni inseriti nel periodo in corso, ${c.J.total} in tutto.` : ""));
  R("j_streak", "Giorni di fila", "Da quanti giorni di mercato consecutivi hai inserito i numeri.", "Si parte dall'ultimo giorno di mercato (oggi o ieri) e si contano all'indietro i giorni di mercato (lunedì-venerdì) con una voce nel giornale, fermandosi al primo buco.", "Le date del giornale. Sabato e domenica non interrompono la serie.", "Una serie aiuta a creare l'abitudine. Se la serie si spezza, ricominciare è facile.", "", (c) => (c.J ? `Serie attuale: ${B(String(c.J.streak))} giorni di mercato. La più lunga: ${c.J.best}.` : ""));
  R("j_disc", "Disciplina media", "La media dei voti (da 1 a 5) che ti sei dato per aver rispettato le regole.", "Somma dei voti di disciplina ÷ numero di giorni con un voto, nel periodo in corso.", "I voti che dai tu nel giornale.", "Rispettare le regole è la cosa più utile che puoi fare: qui lo misuri.", "Sotto 3 = spesso hai infranto le regole. Sopra 4 = sei molto disciplinato.", (c) => (c.J && c.J.discN ? `${c.J.discN} voti nel periodo, media ${B(num(c.J.disc, 1))} su 5.` : need("Non hai ancora dato nessun voto di disciplina nel periodo.")));
  R("j_bal", "Ultimo saldo", "Il saldo del conto che hai scritto l'ultima volta nel giornale.", "È il numero che hai scritto tu nel campo «Saldo del conto a fine giornata».", "Il giornale.", "Il saldo è il controllo finale: se la somma di tutti i risultati non torna col saldo, manca qualche deposito, prelievo o costo.", "Si confronta con il capitale stimato nella sezione Conto.", (c) => (c.J && c.J.bal ? `Il ${B(c.J.bal.date)} hai scritto un saldo di ${B(num(c.J.bal.v))}.` : need("Non hai ancora scritto nessun saldo.")));

  /* ================= conto, fisco, lotto, E se… ================= */
  const MV = "I movimenti che hai segnato tu nel riquadro «Depositi e prelievi» (restano solo su questo telefono).";
  R("m_dep", "Depositi", "I soldi che hai messo sul conto.", "Somma di tutti i depositi che hai segnato.", MV, "Il capitale non è solo il risultato delle operazioni: dipende da quanto hai versato.", "Non segnare il credito o bonus del broker: non è capitale tuo.", (c) => (c.cap ? `${B(num(c.cap.dep))} versati in tutto.` : ""));
  R("m_wd", "Prelievi", "I soldi che hai tolto dal conto.", "Somma di tutti i prelievi che hai segnato.", MV, "Senza i prelievi il capitale stimato sarebbe sbagliato.", "", (c) => (c.cap ? `${B(num(c.cap.wd), "r")} prelevati in tutto.` : ""));
  R("m_res", "Risultato delle operazioni", "Quanto hanno reso, in tutto, le operazioni caricate.", "Somma del risultato netto di tutte le operazioni (di tutti i periodi).", "Il rapporto di MT5.", "Serve per stimare il capitale di oggi.", "", (c) => (c.cap ? `${B(sg(c.cap.net), cl(c.cap.net))} su tutto lo storico caricato.` : ""));
  R("m_cap", "Capitale stimato oggi", "Una stima dei soldi tuoi che dovresti avere ora sul conto.", "Depositi − prelievi + risultato netto di tutte le operazioni.", MV + " Più il risultato delle operazioni.", "Lo usano il consiglio sul lotto e le prospettive. Se si discosta dal saldo che vedi in MT5, manca qualche movimento o costo.", "Confrontalo con il saldo vero del conto: se sono molto diversi, controlla depositi e prelievi.", (c) => (c.cap ? `${num(c.cap.dep)} depositi − ${num(c.cap.wd)} prelievi + ${sg(c.cap.net)} operazioni = ${B(num(c.cap.cap), c.cap.cap >= 0 ? "g" : "r")}.` : ""));
  const TX = "Il risultato netto di ogni periodo (dal 9 all'8 del mese dopo) e l'aliquota stimata del 26%.";
  R("t_net", "Risultato netto totale", "Il risultato di tutti i periodi sommati.", "Somma del risultato netto di ogni periodo.", TX, "Base del conto fiscale.", "", (c) => (c.tax ? `Somma dei periodi: ${B(sg(c.tax.totP), cl(c.tax.totP))}.` : ""));
  R("t_acc", "Da accantonare (26% per periodo)", "Quanto dovresti tenere da parte per le tasse, se le calcoli periodo per periodo.", "Per ogni periodo in guadagno: 26% del netto. I periodi in perdita non danno tasse (qui non si compensano).", TX, "Ti dice quanto del guadagno non è davvero tuo: meglio non spenderlo.", "È una stima prudente: la compensazione delle perdite può ridurre le tasse vere. Fai verificare i numeri a chi ti segue.", (c) => (c.tax ? `26% dei periodi in guadagno = ${B(num(c.tax.taxP), "r")}.` : ""));
  R("t_after", "Dopo tasse", "Quanto resta dopo l'accantonamento.", "Risultato netto totale − da accantonare.", TX, "Quello che puoi davvero considerare guadagno.", "", (c) => (c.tax ? `${sg(c.tax.totP)} − ${num(c.tax.taxP)} = ${B(sg(c.tax.totP - c.tax.taxP), cl(c.tax.totP - c.tax.taxP))}.` : ""));
  R("lot_rec", "Lotto consigliato", "Il lotto massimo coerente con i soldi che hai e con come hai operato davvero.", "Si simula 1.200 volte un periodo di 21 giorni di mercato rimescolando i tuoi giorni passati, per ogni 0,01 lotti. Il lotto è il più grande per cui (a) il calo massimo (95% dei casi) resta dentro il limite che hai scelto e (b) la peggiore operazione vista non supera il 5% del capitale.",
    "I risultati delle tue operazioni rapportati a 0,01 lotti, il capitale (scritto da te o calcolato da depositi e prelievi) e il calo massimo accettato.", "È il collegamento tra quanto rischi e quanto puoi permetterti di perdere: lotti troppo grandi per il tuo capitale sono la causa più comune di conti azzerati.",
    "Non è un consiglio finanziario: se spesso tieni aperte posizioni senza stop, la perdita vera può essere più grande. Controlla anche il margine richiesto dal broker.", (c) => (c.lot ? `Capitale ${num(c.lot.cap, 0)}, calo accettato ${pc(c.lot.ddPct)}: limite sul calo ${num(c.lot.ddPct * c.lot.cap, 0)}, limite per singola operazione ${num(0.05 * c.lot.cap, 0)} → lotto massimo coerente ${B(num(c.lot.rec, 2))}. Pesa di più: ${c.lot.bind}.` : ""));
  const WI = "Le tue operazioni passate, rifatte con la regola che scegli qui sopra.";
  R("w_net", "Netto reale", "Il risultato vero dello storico, senza nessuna regola.", "Somma del risultato netto di tutte le operazioni.", WI, "Serve da riferimento per vedere la differenza.", "");
  R("w_rule", "Netto con la regola", "Il risultato che avresti ottenuto se avessi seguito la regola scelta.", "Si tolgono (o si ricalcolano) le operazioni che la regola avrebbe evitato o cambiato e si rifà la somma.", WI, "Ti fa vedere quanto costa un'abitudine (un giorno, un'ora, troppe operazioni, un lotto troppo grande).", "Guardando il passato togliere le parti andate male dà sempre un numero migliore: serve a capire dove si perde, non a prevedere.");
  R("w_diff", "Differenza", "Quanto cambierebbe il tuo risultato con la regola.", "Netto con la regola − netto reale.", WI, "È il valore, in euro, della regola.", "Se è piccolo o negativo la regola non serve; se è grande merita una prova nelle prossime settimane.");
  R("w_ops", "Operazioni (con la regola)", "Quante operazioni resterebbero con la regola.", "Conta le operazioni che sopravvivono al filtro.", WI, "Se la regola taglia troppo, il risultato non è più confrontabile.", "");
  R("w_win", "Vinte (con la regola)", "La percentuale di vinte con la regola, accanto a quella di prima.", "Operazioni vinte ÷ operazioni rimaste, prima e dopo la regola.", WI, "Mostra se la regola migliora anche la qualità delle operazioni.", "");
  R("w_dd", "Calo massimo (con la regola)", "Il calo massimo con la regola, accanto a quello reale.", "La discesa peggiore dal punto più alto, sul risultato cumulato rifatto con la regola.", WI, "Una regola utile riduce anche il dolore massimo, non solo aumenta il guadagno.", "");
  R("w_pf", "Profit factor (con la regola)", "Il profit factor con la regola, accanto a quello reale.", "Vincite totali ÷ perdite totali con la regola.", WI, "Misura la qualità del risultato con la regola.", "");
  R("w_tax", "Dopo tasse (con la regola)", "Il risultato con la regola dopo la stima del 26%.", "Se positivo: × 0,74.", WI, "Il guadagno che ti resterebbe davvero.", "");

  /* ================= riquadri (il pulsante ⓘ) ================= */
  const C = (id, t, cosa, come, dati, leggi) => { REG["card:" + id] = { t, cosa, come, dati, perche: "", leggi, vl: "", v: "" }; };
  C("upload", "Le mie operazioni (MetaTrader 5)", "Il punto da cui entrano le operazioni: carichi il rapporto di MT5 e l'app lo legge.", "Per ogni riga chiusa (BUY o SELL) l'app prende simbolo, verso, lotti, orari, prezzi e profitto/commissione/swap; il netto è la somma. Le righe già caricate non si duplicano.", "Il file che scegli (HTML o CSV) o il testo che incolli. Restano solo su questo telefono: non vanno mai sul sito.", "Il numero sotto i pulsanti è riletto dalla memoria del telefono, non dalla pagina: è quello che è davvero salvato.");
  C("giorno", "Il mio giorno", "Il giornale: ogni giorno scrivi pochi numeri e un voto, e l'app li usa per statistiche e grafici.", "Salva una voce per ogni data: se scrivi di nuovo lo stesso giorno, la voce si aggiorna. Se lasci vuoto il risultato ma scrivi il saldo, il risultato si calcola dalla differenza con il saldo precedente (tenendo conto di depositi e prelievi).", "Quello che scrivi tu nei campi. Restano su questo telefono (e nella copia di sicurezza).", "Per ogni giorno con rapporto MT5 caricato, l'app ti mostra anche il risultato di MT5, così puoi confrontare.");
  C("giorni", "Giornate inserite", "L'elenco di tutti i giorni che hai scritto, dal più recente.", "Ogni riga mostra data, risultato, saldo, operazioni, disciplina. I giorni con rapporto MT5 mostrano anche il risultato di MT5.", "Il giornale.", "Tocca una riga per vedere i dettagli, modificarla o eliminarla.");
  C("periodo", "Periodo e simbolo", "I controlli per scegliere quale periodo guardare (dal 9 all'8 del mese dopo) e i numeri principali di quel periodo.", "Il menu elenca tutti i periodi, dal più recente; l'ultimo è «Tutto lo storico». Ogni mese il 9 parte da solo il periodo nuovo.", "Le operazioni caricate dal rapporto di MT5.", "Tocca un numero per sapere da dove viene e come si calcola.");
  C("nuovi", "I tuoi numeri in più", "Sette misure più personali, pensate per leggere il tuo modo di operare (non solo quanto guadagni).", "Ognuna usa un calcolo diverso: tocca il numero per vedere formula, dati e il tuo esempio.", "Operazioni di MT5, giornale, depositi e prelievi (a seconda del numero).", "I numeri con «–» mancano di dati: toccali e ti dico cosa serve.");
  C("analisi", "Analisi dei risultati", "Numeri e osservazioni sulle tue abitudini: payoff, serie, comportamento dopo vincite e perdite, periodo per periodo.", "Calcola su tutto lo storico caricato (non solo il periodo scelto) e confronta i periodi tra loro.", "Tutte le operazioni caricate.", "Solo analisi dei risultati passati: non dice cosa fare sulle prossime operazioni.");
  C("extra", "Serie, giorni e dimensioni", "Calo massimo, serie di vinte e perse, giorni migliori e peggiori e risultati per dimensione di lotto.", "Si scorrono le operazioni in ordine di chiusura e si raggruppano per giorno e per lotto.", "Le operazioni del periodo scelto.", "Tocca ogni numero per la spiegazione.");
  C("dir", "BUY e SHORT", "Come vanno le operazioni al rialzo (BUY) e quelle al ribasso (SHORT).", "Per ciascun verso: numero, risultato totale, percentuale di vinte, media e durata.", "Le operazioni del periodo scelto.", "Se un verso rende molto meno dell'altro, forse lo opera peggio o va contro il tuo metodo.");
  C("confronto", "Confronto tra periodi", "Un periodo dopo l'altro: risultato, tasse, operazioni, vinte, profit factor.", "Per ogni periodo (9-8) si ricalcolano le stesse statistiche. Di default si vedono gli ultimi 6.", "Tutte le operazioni caricate.", "Tocca un periodo per il dettaglio e per aprirlo nelle statistiche.");
  C("eq", "Andamento del periodo", "La curva del tuo risultato cumulato, operazione dopo operazione.", "Per ogni operazione chiusa: somma di tutti i risultati fino a quel momento.", "Le operazioni del periodo scelto.", "Sale = guadagni, scende = perdi. Tocca un punto per vedere l'operazione.");
  C("dd", "Calo dal massimo", "Quanto sei sotto il tuo punto più alto, in ogni momento del periodo.", "Per ogni operazione: risultato cumulato − massimo raggiunto fino a quel momento. Zero = sei al massimo; più è negativo, più sei sceso.", "Le operazioni del periodo scelto.", "Una curva che resta a lungo sotto zero = fase lunga di recupero. Tocca un punto per i dettagli.");
  C("daygraph", "Risultato per giorno", "Una barra per ogni giorno: verde se hai guadagnato, rossa se hai perso.", "Somma dei risultati netti delle operazioni chiuse in quel giorno.", "Le operazioni del periodo scelto.", "Tocca una barra per vedere operazioni, vinte, migliore e peggiore del giorno.");
  C("dist", "Distribuzione dei risultati", "Quante operazioni sono finite in ogni fascia di risultato (da grosse perdite a grosse vincite).", "Si divide l'intervallo tra la perdita peggiore e la vincita migliore in 20 fasce e si conta quante operazioni cadono in ciascuna.", "Le operazioni del periodo scelto.", "Un buon metodo ha le barre rosse corte e poche, le verdi più lunghe. Una coda rossa lunga = poche perdite enormi.");
  C("wdhr", "Per giorno della settimana e per ora", "Dove guadagni e dove perdi in base al giorno della settimana e all'ora di apertura.", "Si sommano i risultati delle operazioni raggruppate per giorno (ora di chiusura) e per ora (apertura).", "Le operazioni del periodo scelto; orario del server del broker.", "Con pochi dati un giorno o un'ora «cattivi» possono essere solo caso. Tocca una barra per i dettagli.");
  C("heat", "Mappa giorno × ora", "Quando guadagni e quando perdi: una casella per ogni giorno della settimana e ora di apertura.", "Ogni casella somma il risultato delle operazioni aperte in quel giorno e quell'ora. Il colore dice il segno, l'intensità quanto pesa.", "Tutte le operazioni caricate (orario del broker).", "Tocca una casella per i dettagli. Poche operazioni = può essere caso.");
  C("perchart", "Periodi a confronto", "Una barra per ogni periodo: il risultato di ciascuno.", "Somma del risultato netto di ogni periodo (dal 9 all'8).", "Tutte le operazioni caricate (gli ultimi 6 periodi, o tutti).", "Tocca una barra per il dettaglio del periodo.");
  C("gbal", "Il mio saldo", "Il saldo del tuo conto giorno per giorno, come l'hai scritto nel giornale.", "Una linea che unisce i saldi di fine giornata che hai scritto.", "Il campo «Saldo del conto» del giornale.", "Se la linea sale e scende molto più di quanto ti aspetti, controlla se mancano depositi o prelievi.");
  C("gres", "Giornale: risultato e disciplina", "Il risultato di ogni giorno che hai inserito, con il voto di disciplina nel dettaglio.", "Una barra per giorno: risultato di MT5 (se c'è) o quello scritto nel giornale.", "Il giornale e il rapporto di MT5.", "Tocca una barra per vedere il voto e la nota di quel giorno.");
  C("goal", "Obiettivo del periodo", "Il guadagno che vuoi raggiungere entro l'8 del mese dopo, con quanto hai fatto e quanto serve.", "Confronta il risultato finora con una retta ideale che sale in modo uniforme da zero fino all'obiettivo.", "Il periodo in corso, il tuo obiettivo, le operazioni (e il giornale).", "Sopra la linea tratteggiata = sei in anticipo; sotto = sei in ritardo. Tocca il grafico per i dettagli di ogni giorno.");
  C("proj", "Prospettive (stime, non previsioni)", "Una stima di come potrebbe andare il periodo (o i prossimi mesi o anni) se continui come hai fatto finora.", "1.500 simulazioni: rimescolo i tuoi giorni di mercato passati per riempire i giorni che mancano. La fascia verde raccoglie l'80% dei casi, la linea è il caso mediano.", "I risultati giornalieri delle tue operazioni.", "Non è una previsione: con pochi mesi di storico è solo indicativa. Tocca il grafico per i numeri in ogni punto.");
  C("lot", "Che lotto usare", "Un lotto coerente con i soldi che hai e con come hai operato.", "Vedi la spiegazione del numero «Lotto consigliato».", "Risultati passati, capitale, calo accettato.", "Cambia capitale o calo massimo accettato per vedere come cambia il lotto.");
  C("whatif", "E se… (cosa sarebbe cambiato)", "Rifà la tua storia con una regola diversa e mostra la differenza.", "Filtri e ricalcoli le operazioni (escludi un giorno, un'ora, tagli le operazioni oltre un tot, fermi la giornata dopo una perdita, lotto fisso).", "Tutte le operazioni caricate.", "Serve a capire dove si perde, non a prevedere.");
  C("mov", "Depositi e prelievi", "I soldi che metti e che togli dal conto, segnati a mano.", "Aggiungi tipo, data e importo. Il capitale stimato è depositi − prelievi + risultato delle operazioni.", "Solo quello che scrivi tu, salvato su questo telefono.", "Tocca una riga per vedere come entra nel capitale.");
  C("fisc", "Riepilogo fiscale", "Una stima delle tasse da accantonare, per anno e per periodo.", "26% sul guadagno netto positivo di ogni periodo; per anno si compensano le perdite tra periodi.", "Tutte le operazioni caricate.", "È una stima, non consulenza fiscale.");
  C("list", "Ultime operazioni", "Le ultime 60 operazioni del periodo scelto, dalla più recente.", "Ogni riga mostra verso, lotti, orari, prezzi, durata e risultato netto.", "Il rapporto di MT5.", "Tocca una riga per vedere come si calcola il suo risultato. Qui puoi anche esportare, cancellare un intervallo di date o tutti i dati.");
  C("bk", "Copia di sicurezza", "Un file con tutti i tuoi dati (operazioni, giornale, depositi e prelievi, impostazioni).", "Salva scarica un file; Ripristina lo rilegge UNENDO i dati senza cancellare né sovrascrivere quelli presenti.", "Solo i dati di questo telefono.", "Salvane una ogni tanto e tienila fuori dal telefono (cloud o email).");
  P.cards(); // i pulsanti ⓘ dei riquadri (la pagina è già tutta qui: gli script sono in fondo)
})();
