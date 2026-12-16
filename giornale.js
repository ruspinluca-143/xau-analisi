/* Il giornale: ogni giorno scrivi pochi numeri (risultato, saldo, operazioni, un voto di disciplina, una nota).
   Servono alle statistiche e ai grafici sui giorni senza rapporto di MT5, e a misurare se rispettare le regole conviene.
   I dati restano SOLO su questo telefono (localStorage, chiave xau_giornale_v1) e sono nella copia di sicurezza. */
(function () {
  const P = window.Parla, { num, sg, pc, cl, esc, B } = P;
  const KEY = "xau_giornale_v1", MKEY = "xau_movimenti_v1", D = 86400000;
  const $ = (s) => document.querySelector(s);
  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  let E = [], formDisc = null, showAll = false;
  try { const v = JSON.parse(localStorage.getItem(KEY) || "[]"); E = Array.isArray(v) ? v.filter((e) => e && ISO.test(e.id)) : []; } catch (e) { E = []; }
  const pad = (n) => String(n).padStart(2, "0");
  const dayMs = (iso) => Date.parse(iso + "T00:00:00Z");
  const isoOf = (ms) => new Date(ms).toISOString().slice(0, 10);
  const today = () => { const d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
  const dmy = (iso) => iso.slice(8) + "/" + iso.slice(5, 7) + "/" + iso.slice(0, 4);
  const isMarket = (day) => { const w = new Date(day * D).getUTCDay(); return w >= 1 && w <= 5; };
  const sorted = () => E.slice().sort((a, b) => (a.id < b.id ? -1 : 1));
  const get = (iso) => E.find((e) => e.id === iso) || null;
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(E)); return JSON.parse(localStorage.getItem(KEY) || "[]").length === E.length; } catch (e) { return false; } };
  const movs = () => { try { const v = JSON.parse(localStorage.getItem(MKEY) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const mt5 = (iso) => { // risultato di MT5 in quel giorno (solo operazioni vere), oppure null
    const T = window.OP ? window.OP.all() : [], k = Math.floor(dayMs(iso) / D), l = T.filter((t) => !t.kind && Math.floor(t.ct / D) === k);
    return l.length ? { n: l.length, net: l.reduce((a, t) => a + t.net, 0) } : null;
  };
  const amt = (s) => { const t = String(s == null ? "" : s).replace(/[\s€]/g, "").replace(/−/g, "-").replace(",", "."); if (t === "") return null; const v = Number(t); return isFinite(v) ? v : NaN; };
  const msg = (t, bad) => { const el = $("#gioMsg"); if (el) { el.textContent = t; el.style.color = bad ? "var(--red)" : "var(--green)"; } };
  const render = () => { if (window.OP && OP.render) OP.render(); else draw(); };

  /* ---------- risultato calcolato dal saldo: saldo di oggi − saldo precedente − (depositi − prelievi in mezzo) ---------- */
  function fromBalance(iso, bal) {
    const prev = sorted().filter((e) => e.id < iso && e.bal != null).pop(); if (!prev) return null;
    const a = dayMs(prev.id), b = dayMs(iso) + D; // movimenti dopo il giorno precedente, fino a quello di oggi compreso
    const mv = movs().filter((m) => m.ts >= a + D && m.ts < b).reduce((s, m) => s + (m.t === "w" ? -m.amt : m.amt), 0);
    return { res: Math.round((bal - prev.bal - mv) * 100) / 100, prev: prev.id, mv };
  }

  /* ---------- salvataggio ---------- */
  function save() {
    const date = $("#gioDate").value, res = amt($("#gioRes").value), bal = amt($("#gioBal").value), opsRaw = String($("#gioOps").value || "").trim(), note = String($("#gioNote").value || "").trim().slice(0, 200);
    if (!ISO.test(date) || isNaN(dayMs(date))) return msg("Scegli la data del giorno.", true);
    if (dayMs(date) > dayMs(today()) + D) return msg("La data è nel futuro: scegli un giorno già passato (o oggi).", true);
    if (isNaN(res) || isNaN(bal)) return msg("Nel risultato e nel saldo scrivi solo numeri (per esempio 35 oppure -20,5).", true);
    if (res != null && Math.abs(res) > 1e7 || bal != null && Math.abs(bal) > 1e9) return msg("Quel numero è troppo grande: ricontrolla.", true);
    const ops = opsRaw === "" ? null : Number(opsRaw);
    if (ops != null && (!Number.isInteger(ops) || ops < 0 || ops > 999)) return msg("Le operazioni sono un numero intero da 0 a 999.", true);
    if (res == null && bal == null && ops == null && formDisc == null && !note) return msg("Non hai scritto niente: inserisci almeno un numero, un voto o una nota.", true);
    let r = res, auto = false, extra = "";
    if (r == null && bal != null) {
      const f = fromBalance(date, bal);
      if (f) { r = f.res; auto = true; extra = ` Risultato calcolato dal saldo: ${num(bal)} − ${num(E.find((e) => e.id === f.prev).bal)} (saldo del ${dmy(f.prev)})` + (f.mv ? ` ${f.mv > 0 ? "−" : "+"} ${num(Math.abs(f.mv))} di depositi/prelievi` : "") + ` = ${sg(r)}.`; }
      else extra = " Non ho un saldo precedente: il risultato del giorno resta vuoto (scrivilo tu se lo vuoi nelle statistiche).";
    }
    const entry = { id: date, date, res: r, resAuto: auto || undefined, bal, ops, disc: formDisc, note, ts: Date.now() };
    const i = E.findIndex((e) => e.id === date), was = i >= 0;
    if (was) E[i] = entry; else E.push(entry);
    if (!persist()) { if (was) E[i] = entry; return msg("Il telefono non è riuscito a salvare (memoria piena o bloccata): riprova.", true); }
    msg(`${was ? "Aggiornato" : "Salvato"} il giorno ${dmy(date)}.` + (r != null ? ` Risultato ${sg(r)}.` : "") + (bal != null ? ` Saldo ${num(bal)}.` : "") + extra + ` In tutto ${E.length} ${E.length === 1 ? "giorno inserito" : "giorni inseriti"}.`);
    loadDate(true); render();
  }

  /* ---------- il modulo ---------- */
  function setDisc(v) {
    formDisc = v;
    const el = $("#gioDisc"); if (!el) return;
    seg(el, [1, 2, 3, 4, 5].map((n) => ({ label: String(n), value: n })), formDisc, (n) => setDisc(formDisc === n ? null : n));
    const t = $("#gioDiscTxt"); if (t) t.textContent = formDisc == null ? "Tocca un voto: 1 = ho fatto di testa mia, 5 = ho rispettato tutte le mie regole. Tocca ancora per toglierlo." : ["", "1 – Ho fatto di testa mia, ignorando le regole.", "2 – Ho rispettato poche regole.", "3 – A metà: alcune sì, alcune no.", "4 – Quasi tutte rispettate.", "5 – Ho rispettato tutte le mie regole."][formDisc];
  }
  function loadDate(keepMsg) {
    const date = $("#gioDate").value, e = get(date), m = ISO.test(date) ? mt5(date) : null, st = $("#gioStatus"), hint = $("#gioHint");
    $("#gioRes").value = e && e.res != null && !e.resAuto ? String(e.res).replace(".", ",") : "";
    $("#gioBal").value = e && e.bal != null ? String(e.bal).replace(".", ",") : "";
    $("#gioOps").value = e && e.ops != null ? String(e.ops) : "";
    $("#gioNote").value = e ? e.note || "" : "";
    setDisc(e ? e.disc : null);
    if (st) st.textContent = e ? `Questo giorno è già nel giornale: se salvi lo aggiorni.${e.resAuto ? " (Il risultato era stato calcolato dal saldo: lascialo vuoto per ricalcolarlo.)" : ""}` : ISO.test(date) ? "Giorno nuovo: non c'è ancora nulla scritto." : "";
    if (hint) {
      if (m) { hint.hidden = false; hint.innerHTML = `Dal rapporto di MT5, il ${dmy(date)}: <b class="${cl(m.net)}">${sg(m.net)}</b> con ${m.n} ${m.n === 1 ? "operazione" : "operazioni"}. <button class="btn" type="button" id="gioUse" style="height:30px;padding:0 12px;font-size:12px">Usa questi numeri</button>`; const u = $("#gioUse"); if (u) u.onclick = () => { $("#gioRes").value = String(Math.round(m.net * 100) / 100).replace(".", ","); $("#gioOps").value = String(m.n); msg("Ho copiato risultato e operazioni dal rapporto di MT5: ricontrolla e premi «Salva il giorno»."); }; }
      else hint.hidden = true;
    }
    if (!keepMsg) msg("");
  }
  function clearForm() { $("#gioDate").value = today(); loadDate(false); }

  /* ---------- elenco e riepilogo ---------- */
  function streaks() {
    const have = new Set(E.map((e) => Math.floor(dayMs(e.id) / D)));
    const prevM = (d) => { do { d--; } while (!isMarket(d)); return d; };
    let cur = Math.floor(dayMs(today()) / D); while (!isMarket(cur)) cur--;
    if (!have.has(cur)) cur = prevM(cur); // oggi non è ancora finito: la serie non si spezza finché non passa il giorno
    let n = 0; for (let d = cur; have.has(d); d = prevM(d)) n++;
    let best = 0, run = 0; [...have].filter(isMarket).sort((a, b) => a - b).forEach((d) => { run = have.has(prevM(d)) ? run + 1 : 1; if (run > best) best = run; });
    return { cur: n, best };
  }
  function summary() {
    const cur = window.OP && OP.cur ? OP.cur() : -1e15, nxt = window.OP && OP.next ? OP.next(cur) : 1e15;
    const inP = E.filter((e) => dayMs(e.id) >= cur && dayMs(e.id) < nxt), dv = inP.filter((e) => e.disc != null), st = streaks();
    const lastBal = sorted().filter((e) => e.bal != null).pop();
    const J = { total: E.length, inPeriod: inP.length, streak: st.cur, best: st.best, discN: dv.length, disc: dv.length ? dv.reduce((a, e) => a + e.disc, 0) / dv.length : null, bal: lastBal ? { date: dmy(lastBal.id), v: lastBal.bal } : null };
    P.set("J", J); return J;
  }
  function draw() {
    const J = summary(), box = P.box;
    const st = $("#gioStats"); if (st) st.innerHTML = box("Giorni nel periodo", String(J.inPeriod), "", "j_days") + box("Giorni di fila", String(J.streak), J.streak >= 3 ? "g" : "", "j_streak") + box("Disciplina media", J.discN ? num(J.disc, 1) + " / 5" : "–", J.discN ? (J.disc >= 4 ? "g" : J.disc < 3 ? "r" : "") : "", "j_disc") + box("Ultimo saldo", J.bal ? num(J.bal.v, 2) : "–", "", "j_bal");
    const ls = $("#gioList"); if (!ls) return;
    const all = sorted().reverse(), rows = showAll ? all : all.slice(0, 31);
    ls.innerHTML = rows.map((e) => {
      const m = mt5(e.id), res = m ? m.net : e.res, d = m && e.res != null && !e.resAuto ? e.res - m.net : null;
      return `<div class="sigrow" data-talk="giorno:${esc(e.id)}" role="button" tabindex="0"><div class="sr1"><b>${dmy(e.id)}</b>${res != null ? `<span class="when ${cl(res)}" style="font-weight:700">${sg(res)}</span>` : '<span class="when">solo note</span>'}</div>`
        + `<div class="sr2">${e.bal != null ? `<span>Saldo <b>${num(e.bal)}</b></span>` : ""}${e.ops != null || m ? `<span>Operazioni <b>${m ? m.n : e.ops}</b></span>` : ""}${e.disc != null ? `<span>Disciplina <b>${e.disc}/5</b></span>` : ""}${m ? `<span>Da MT5${d != null && Math.abs(d) > 0.5 ? ` · tu avevi scritto <b>${sg(e.res)}</b>` : ""}</span>` : e.resAuto ? "<span>Calcolato dal saldo</span>" : ""}</div>${e.note ? `<div class="small muted" style="margin:2px 0 0">${esc(e.note)}</div>` : ""}</div>`;
    }).join("") || '<p class="muted small">Non hai ancora scritto nessun giorno: usa il modulo qui sopra.</p>';
    const more = $("#gioMore"); if (more) { more.hidden = all.length <= 31; more.textContent = showAll ? "Mostra solo gli ultimi 31 giorni" : `Mostra tutti (${all.length})`; }
    const card = $("#gioListCard"); if (card) card.hidden = !all.length;
  }

  /* ---------- il tocco su una riga dell'elenco: spiega e permette di modificare / eliminare ---------- */
  P.dyn("giorno", (iso) => {
    const e = get(iso); if (!e) return null; const m = mt5(iso);
    const row = (l, v) => (v == null || v === "" ? "" : `${l}: ${v}<br>`);
    return {
      t: "Giorno " + dmy(iso), v: m ? sg(m.net) : e.res != null ? sg(e.res) : "", vl: m ? "Risultato da MT5" : "Risultato del giorno",
      cosa: "La voce del giornale di questo giorno, scritta da te.",
      come: e.resAuto ? "Il risultato non l'hai scritto: è stato calcolato come saldo di questo giorno − saldo precedente − (depositi − prelievi nel mezzo)." : "I numeri sono quelli che hai scritto tu nel modulo.",
      dati: m ? "Il giornale e il rapporto di MT5 (che ha operazioni chiuse in questo giorno: il suo risultato è quello che entra nelle statistiche)." : "Solo il giornale (per questo giorno non c'è un rapporto di MT5).",
      perche: "I giorni scritti servono a misurare regolarità, presenza sul mercato e il legame tra disciplina e risultato.",
      leggi: m && e.res != null && !e.resAuto && Math.abs(e.res - m.net) > 0.5 ? "Il risultato scritto e quello di MT5 non coincidono: nelle statistiche vale MT5, che è il dato del broker." : "",
      ex: row("Risultato scritto", e.res != null ? B(sg(e.res), cl(e.res)) + (e.resAuto ? " (calcolato dal saldo)" : "") : null) + row("Risultato da MT5", m ? B(sg(m.net), cl(m.net)) + ` su ${m.n} operazioni` : null) + row("Saldo a fine giornata", e.bal != null ? B(num(e.bal)) : null) + row("Operazioni scritte", e.ops != null ? B(String(e.ops)) : null) + row("Disciplina", e.disc != null ? B(e.disc + " su 5") : null) + row("Nota", e.note ? esc(e.note) : null),
      actions: [
        { label: "Modifica questo giorno", primary: true, fn: () => { $("#gioDate").value = iso; loadDate(false); if (window.XAUnav) XAUnav.go("giorno"); const c = $("#gioCard"); if (c && c.scrollIntoView) c.scrollIntoView({ behavior: "smooth", block: "start" }); } },
        { label: "Elimina", fn: () => { if (!confirm(`Elimino il giorno ${dmy(iso)} dal giornale? Non si può annullare.`)) return; const i = E.findIndex((x) => x.id === iso); if (i < 0) return; const rem = E.splice(i, 1)[0]; if (!persist()) { E.splice(i, 0, rem); return msg("Non sono riuscito a cancellare: riprova.", true); } msg(`Giorno ${dmy(iso)} eliminato dal giornale. Restano ${E.length} giorni.`); if ($("#gioDate").value === iso) loadDate(true); render(); } },
      ],
    };
  });

  /* ---------- avvio ---------- */
  function init() {
    if (!$("#gioCard")) return;
    $("#gioDate").value = today(); $("#gioDate").max = isoOf(dayMs(today()) + D);
    $("#gioDate").onchange = $("#gioDate").oninput = () => loadDate(false);
    $("#gioSave").onclick = save; $("#gioClear").onclick = clearForm;
    ["gioRes", "gioBal", "gioOps", "gioNote"].forEach((id) => { $("#" + id).addEventListener("keydown", (ev) => { if (ev.key === "Enter") { ev.preventDefault(); save(); } }); });
    const mo = $("#gioMore"); if (mo) mo.onclick = () => { showAll = !showAll; draw(); };
    loadDate(false); draw();
  }
  window.GIO = {
    entries: sorted, get, draw, today, mt5,
    day: (e) => Math.floor(dayMs(e.id) / D), // numero del giorno (millisecondi / 86.400.000), come nelle operazioni
  };
  init();
})();
