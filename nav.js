/* Le sezioni dell'app: Giorno · Statistiche · Grafici · Previsioni · Conto (barra in basso).
   Ricorda l'ultima sezione aperta. Ogni elemento con data-go="nome" porta alla sezione. */
(function () {
  const SEZ = { giorno: ["tab-giorno", "Giorno"], stat: ["tab-stat", "Statistiche"], graf: ["tab-graf", "Grafici"], prev: ["tab-prev", "Previsioni"], conto: ["tab-conto", "Conto"] };
  const KEY = "xau_sezione";
  const nav = document.getElementById("nav"), title = document.getElementById("appTitle");
  function go(name, quiet) {
    if (!SEZ[name]) name = "giorno";
    document.querySelectorAll(".tab").forEach((t) => t.classList.toggle("on", t.id === SEZ[name][0]));
    if (nav) nav.querySelectorAll("button[data-go]").forEach((b) => { const on = b.dataset.go === name; b.classList.toggle("on", on); if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
    if (title) title.textContent = SEZ[name][1];
    document.body.dataset.tab = name;
    try { localStorage.setItem(KEY, name); } catch (e) { /* senza: funziona uguale */ }
    if (!quiet) window.scrollTo(0, 0);
    setTimeout(() => window.dispatchEvent(new Event("resize")), 30); // i grafici della sezione appena aperta si disegnano alla loro larghezza
  }
  document.addEventListener("click", (e) => { const b = e.target.closest && e.target.closest("[data-go]"); if (b) { e.preventDefault(); go(b.dataset.go); } });
  window.XAUnav = { go };
  let first = "giorno"; try { first = localStorage.getItem(KEY) || "giorno"; } catch (e) { first = "giorno"; }
  go(first, true);
})();
