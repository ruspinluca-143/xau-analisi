# Manuale d'uso — XAU Analisi

Questo manuale spiega come si usa l'app. Si aggiorna a ogni modifica: la sezione "Novità" in alto dice cosa è cambiato e quando. Ultimo aggiornamento: 17/12/2026.

## Novità (ultime modifiche)

- **17/12/2026** — **Due piccoli ritocchi dopo una prova a tappeto.** Ho provato l'app con oltre centomila controlli automatici (numeri, date, copie di sicurezza, server, tutte e cinque le sezioni con dati di ogni tipo): nell'uso normale nessun errore. Ho sistemato due cose rare. (1) Un importo **vicinissimo a zero** (per esempio −0,003) ora si scrive **0,00** e non più «−0,00» (si vedeva nelle Previsioni, nello «scenario prudente», e in «Regolarità dei giorni»). (2) Se la memoria del telefono contiene voci **rovinate** (l'app non le scrive mai da sola: può succedere solo se la memoria viene toccata dall'esterno), l'app le **ignora** invece di dare un errore nel contatore delle operazioni o di scrivere «NaN» nel Conto. I tuoi dati non cambiano e non serve fare nulla.
- **17/12/2026** — **Avviso di copia dopo 7 giorni, suggerimento «Home» e date controllate.** L'app ti ricorda la **copia di sicurezza dopo 7 giorni** (prima 14): se usi l'app solo dal browser, l'iPhone può cancellare i dati dei siti non aperti per circa una settimana. Se l'app non è sulla schermata Home compare un **consiglio** per aggiungerla (Condividi → Aggiungi alla schermata Home), con il pulsante **Ho capito** per toglierlo. Quando carichi un rapporto di MT5, le righe con una **data impossibile** (per esempio mese 25, o 31 febbraio) vengono **scartate** e l'app dice quante: prima finivano in un mese sbagliato senza avviso.
- **17/12/2026** — **Copia di sicurezza più sicura, salvataggi onesti, pulsanti da tastiera.** **Ripristina da copia** ora controlla ogni voce del file (numeri veri, date sensate, testi corti): quello che non torna viene **scartato** e l'app dice quante voci ha scartato; un file alterato non può più rompere le liste. Le operazioni tornano sempre in ordine di data. Se la memoria del telefono è piena a metà ripristino, **non resta niente a metà**: i tuoi dati restano com'erano e l'app lo dice. Anche quando importi operazioni, scrivi un movimento, cancelli per date o elimini: se il telefono non riesce a salvare, l'app lo scrive in rosso («Memoria piena o bloccata: la modifica NON è stata salvata») invece di dire «Letto: N operazioni» in verde. **Carica file** e **Ripristina da copia** sono ora veri pulsanti: si raggiungono e si usano anche da tastiera o con la lettura dello schermo. Dietro le quinte il server chiude le connessioni lente, rifiuta richieste storte e non mostra più dettagli tecnici negli errori.
- **17/12/2026** — **Gli importi con il punto delle migliaia ora si leggono giusti.** Nel giornale (risultato, saldo), in depositi e prelievi, nel capitale e nell'obiettivo puoi scrivere **1250**, **1250,50**, **1.250,50** o **1 250,50**: l'app capisce. Se scrivi una cosa **ambigua** come **7.250** o **7,250** (può essere 7250 oppure 7,25) l'app **non indovina**: ti dice «non è chiaro» e non salva finché non scrivi **7250** (senza punto) oppure **7,25** (con la virgola). Prima «7.250» veniva letto come 7,25 senza avvisare, e «1.250,50» nei movimenti come 1,25. Se scrivi lettere o altri segni dice «Non capisco…». In più il server non risponde più alle richieste che l'app non usa (prova dei messaggi, preferenze, dati dei segnali): da fuori restano solo il controllo ogni minuto, uno stato minimo del promemoria delle 7:00 (solo orari, senza testi) e il controllo di salute. Per te non cambia nulla: i dati restano sul telefono.
- **16/12/2026** — **Riquadri e campi in ordine.** In tutte le sezioni (Giorno, Statistiche, Grafici, Previsioni, Conto) i campi da compilare (data, risultato, saldo, importo, lotto, intervallo di date…) stanno **uno sotto l'altro**, tutti larghi uguale e allineati a sinistra, e non escono più dal riquadro, nemmeno su un telefono stretto o con il testo ingrandito. I riquadri dei numeri sono una griglia ordinata: stessa larghezza anche l'ultimo (quattro numeri fanno un quadrato 2×2) e la riga dei depositi e prelievi va a capo invece di uscire dal bordo. Il voto di disciplina è largo come i campi.
- **16/12/2026** — **L'app ora ha cinque sezioni** (barra in basso): **Giorno · Statistiche · Grafici · Previsioni · Conto**. In **Giorno** scrivi ogni sera i tuoi numeri (risultato, saldo, operazioni, un voto di disciplina, una nota) e carichi il rapporto di MT5. **Statistiche** ha 7 numeri nuovi, più personali ("I tuoi numeri in più"). **Grafici** ha 4 grafici nuovi (calo dal massimo, distribuzione dei risultati, il mio saldo, risultato e disciplina). **Previsioni** ha il nuovo **Obiettivo del periodo**. **Conto** raccoglie depositi e prelievi, riepilogo fiscale, ultime operazioni e copia di sicurezza. E soprattutto **ogni numero è "parlante"**: toccalo e ti dico da dove viene, come si calcola, da quali dati e perché conta, con i tuoi numeri; il pulsante **ⓘ** di ogni riquadro spiega cosa mostra; le righe (operazioni, periodi, giorni, movimenti) si possono toccare per i dettagli.
- **16/12/2026** — **L'app funziona anche senza rete** (come Finanze). Apri il sito una volta con la rete: l'app si salva sul telefono e da quel momento si apre subito anche senza connessione (in aereo, senza campo, con il sito addormentato). Le operazioni stanno già sul telefono, quindi statistiche, grafici e manuale si vedono lo stesso. Con la rete l'app si aggiorna da sola in sottofondo: la versione nuova si vede alla riapertura successiva.
- **16/12/2026** — **Telegram: spenti i messaggi dei segnali.** Il server non cerca più segnali e non manda più avvisi, esiti, riepilogo serale né **notizie rosse**. Resta **solo il promemoria delle 7:00** ("Buongiorno - carica l'email di Vantage"), che serve per tenere aggiornate le Operazioni. Non serve fare nulla sul telefono.
- **16/12/2026** — **L'app ha solo Operazioni e statistiche.** Tolta tutta la parte dei segnali: non ci sono più le schermate **Oggi, Grafico, Time Machine e Avvisi**, il prezzo dell'oro, la ricerca di uno strumento, le "Opportunità", il calendario delle notizie, i segnali automatici e il diario dei segnali. È sparito anche il riquadro "Tu contro la regola dell'app" (confrontava le tue operazioni con la regola dei segnali). Resta tutto il resto di Operazioni: caricamento dei rapporti di MT5, periodi dal 9 all'8, statistiche, grafici, prospettive, depositi e prelievi, lotto, "E se…", mappa giorno × ora, riepilogo fiscale, cancellazione per date e copia di sicurezza. I tuoi dati non sono toccati. I vecchi dati dei segnali che avevi nel browser (diario, archivio) restano lì ma non si vedono più e non finiscono più nella copia di sicurezza.
- **10/12/2026** — **Operazioni: i periodi nascono da soli e si vede solo quello in corso.** I periodi vanno **dal 9 all'8 del mese dopo** (per esempio **9 dic – 8 gen 2027**). L'app legge il calendario: il periodo in corso c'è sempre, anche se non hai ancora operazioni, e il 9 di ogni mese ne parte uno nuovo senza che tu faccia nulla; i mesi senza operazioni compaiono lo stesso (a zero), così non ci sono buchi. Quando apri Operazioni vedi **solo il periodo in corso**: per guardare un mese passato lo scegli dal menu, e **Tutto lo storico** è l'ultima voce del menu. Il confronto tra periodi mostra gli ultimi 6, con il pulsante **Mostra tutti i periodi**.
- **03/12/2026** — **Operazioni: cancella un intervallo di date.** In "Ultime operazioni" scegli **Dal** e **Al** (estremi compresi): l'app dice quante operazioni ci sono nell'intervallo, chiede conferma e, dopo, scrive **quante righe ha cancellato** e quante operazioni restano. Non tocca depositi e prelievi.

## 1. Cos'è e a cosa serve

**XAU Analisi** è un'app di sola analisi **delle tue operazioni** di MetaTrader 5 sull'oro: carichi il rapporto del broker e vedi risultati, statistiche, grafici e stime, periodo per periodo.

- **Non apre mai ordini** e non è collegata a nessun broker: l'operatività resta solo tua, su MetaTrader 5.
- **Non è una previsione e non è consulenza.** Mostra cosa è successo nelle tue operazioni passate.
- **I tuoi dati restano sul telefono.** Non vanno mai sul server.

## 2. Prima di cominciare

### Aprire e installare
- L'indirizzo è https://xau-analisi.onrender.com. Aprilo dal telefono e usa "Aggiungi a schermata Home" del browser: diventa un'icona come un'app.
- L'app ha cinque sezioni, nella barra in basso: **Giorno** (inserisci i numeri e carichi il rapporto), **Statistiche**, **Grafici**, **Previsioni** e **Conto**. L'app si riapre sull'ultima sezione che avevi aperto. Il pulsante **?** in alto apre questo manuale.

### Senza rete
- **Funziona anche offline.** Basta aver aperto l'app almeno una volta con la rete (meglio dopo "Aggiungi a schermata Home"): la copia resta sul telefono e si apre subito, senza aspettare il server.
- Offline vedi tutto: periodi, statistiche, grafici, manuale, e puoi anche **incollare o caricare un rapporto di MT5** (resta sul telefono). Non serve la rete per nulla, perché i dati non vanno mai sul server.
- Con la rete l'app controlla da sola se c'è una versione nuova e la scarica in sottofondo: la vedi alla riapertura.

### Dopo una novità
- **Chiudi e riapri l'app due volte** per caricare la versione nuova.

### Toccare i numeri, i grafici e i riquadri
- **Ogni numero (statistica) è "parlante":** toccalo e si apre una scheda con **cos'è**, **come si calcola**, **da quali dati viene**, **perché conta**, **come leggerlo** e un **esempio fatto con i tuoi numeri**. Se vedi «–» mancano dei dati: toccalo e ti dico cosa serve.
- Il pulsante **ⓘ** in alto a destra di ogni riquadro spiega cosa mostra il riquadro e da dove vengono i dati.
- Anche le **righe** si possono toccare: un'operazione (come si calcola il suo risultato), un periodo (con il pulsante per guardarlo nelle statistiche), un giorno del giornale (con **Modifica** ed **Elimina**), un deposito o prelievo, BUY e SHORT.
- Ogni riquadro con un titolo si chiude e si apre **toccando il suo titolo**; resta chiuso anche dopo aver chiuso l'app.
- **Toccando un grafico** compaiono i dettagli del punto toccato (valori, date, numero di casi).

## 3. Operazioni

A cosa serve: scrivere i tuoi numeri ogni giorno, caricare le tue operazioni di MetaTrader 5, vedere come stai andando e capire dove sbagli. I dati restano **solo sul telefono**. Le sezioni sono cinque: **Giorno** (inserisci), **Statistiche**, **Grafici**, **Previsioni**, **Conto**.

### Il mio giorno
- **Il giornale:** ogni sera scrivi i numeri della giornata (bastano due minuti, tutto è facoltativo): **data**, **risultato del giorno (€)**, **saldo del conto a fine giornata (€)**, **operazioni fatte**, **disciplina** (un voto da 1 a 5: quanto hai rispettato le tue regole) e una **nota**. **Salva il giorno** crea la voce; se scrivi di nuovo lo stesso giorno, la voce si aggiorna.
- Se lasci vuoto il risultato ma scrivi il saldo, il **risultato si calcola da solo**: saldo di oggi − saldo precedente − (depositi − prelievi nel mezzo). Per farlo serve il saldo di un giorno precedente.
- Se per quel giorno hai già caricato il rapporto di MT5, sopra al pulsante compare il risultato di MT5 con **Usa questi numeri**. **Nelle statistiche, per i giorni col rapporto vale sempre MT5** (è il dato del broker); il tuo risultato scritto serve per i giorni senza rapporto.
- **Come scrivere gli importi** (risultato, saldo, depositi e prelievi, capitale, obiettivo): vanno bene **1250**, **1250,50** (virgola per i decimali), **1.250,50** (punto per le migliaia) e **1 250,50**; anche il segno **-** per le perdite. Un numero come **7.250** o **7,250** è ambiguo (7250 o 7,25?): l'app te lo dice e aspetta che tu scriva **7250** oppure **7,25**. Non indovina mai al posto tuo.
- Il giornale resta solo sul telefono ed è nella **copia di sicurezza**.

### Giornate inserite
- L'elenco dei giorni scritti, dal più recente, con quattro numeri in alto: giorni inseriti nel periodo, **giorni di fila** (giorni di mercato consecutivi, sabato e domenica non spezzano la serie), disciplina media e ultimo saldo. Tocca una riga per vedere i dettagli, **modificarla** o **eliminarla**.

### Le mie operazioni (MetaTrader 5)
- **Caricare:** incolla il testo dell'email di Vantage (Monthly o Daily Statement, tabella Deals) con **Incolla testo → Importa**, oppure **Carica file** (CSV o HTML). Le operazioni già salvate non si duplicano. Le righe con una data impossibile vengono scartate e te lo dico.
- Il contatore dice quante operazioni sono salvate su questo telefono.
- **Periodi dal 9 all'8 del mese dopo**, per data di chiusura (per esempio 9 dic – 8 gen 2027). Si creano da soli leggendo il calendario: il 9 di ogni mese parte il periodo nuovo. All'apertura vedi **solo il periodo in corso**; col menu in alto scegli un periodo passato o **Tutto lo storico** (ultima voce). Sotto il menu una riga dice dove sei e quando parte il periodo successivo. I dati provvisori ricavati da video vengono sostituiti dall'estratto mensile.
- Le statistiche (sezione **Statistiche**) mostrano: risultato netto, **dopo tasse (26%)**, operazioni, percentuale di vinte, profit factor, media di vincita e perdita, migliore e peggiore, media a operazione, durata, commissioni e swap. I menu in alto scelgono il periodo (e il simbolo, se ce ne sono più di uno).

### I tuoi numeri in più
- Sette misure personali: **Rendimento sul capitale** (risultato del periodo in percentuale del capitale: serve aver segnato i depositi), **Regolarità dei giorni** (media ÷ variabilità dei risultati giornalieri), **Durata: vinte / perse** (quanto tieni aperte le vincenti e le perdenti), **Lotto dopo una perdita** (come cambia il lotto dopo una perdita rispetto a dopo una vincita), **Sotto il massimo di** (quanto sei sotto il punto più alto del periodo), **Disciplina e risultato** (guadagno medio nei giorni con voto 4-5 contro i giorni 1-3, dal giornale), **Presenza sul mercato** (giorni con attività su giorni di mercato). Toccali per formula, dati ed esempio.

### Analisi dei risultati
- Su tutto lo storico caricato: numeri chiave, periodo per periodo (lotto medio, perdita media, calo massimo; tocca una riga per il dettaglio), BUY contro SHORT e osservazioni sulle abitudini: payoff, quanto pesano i tre trade migliori, lotti e rischio, operazioni al giorno, giorno e ora più deboli. Segnala sempre i limiti dei dati.

### Serie, giorni e dimensioni
- Calo massimo, serie di vittorie e sconfitte, giorni in positivo, giorno migliore e peggiore, risultati per dimensione delle operazioni.

### Andamento del periodo, Risultato per giorno
- Sezione **Grafici**. Curva del periodo e barre per giorno. Tocca per i dettagli.

### Calo dal massimo
- Quanto sei sotto il tuo punto più alto in ogni momento del periodo (zero = sei al massimo). Una curva che resta a lungo sotto zero è una fase lunga di recupero.

### Distribuzione dei risultati
- Quante operazioni sono finite in ogni fascia di risultato, dalle perdite grosse alle vincite grosse. Un buon metodo ha poche barre rosse lunghe.

### Periodi a confronto
- Una barra per ogni periodo (gli ultimi 6, o tutti): il risultato di ciascuno. Il dettaglio per righe è in **Confronto tra periodi** (sezione Statistiche).

### Il mio saldo
- La linea del saldo del conto giorno per giorno, come l'hai scritto nel giornale.

### Giornale: risultato e disciplina
- Una barra per giorno scritto (le ultime 40): risultato di MT5 o del giornale; toccando vedi il voto di disciplina e la nota.

### BUY e SHORT
- Confronto tra le due direzioni.

### Per giorno della settimana, Per ora di apertura
- Dove guadagni e dove perdi per giorno e per ora (orario del tuo broker).

### Obiettivo del periodo
- Sezione **Previsioni**. Scrivi quanto vuoi guadagnare, netto, nel periodo in corso: l'app mostra a che punto sei, **quanto serve ogni giorno** di mercato rimasto, il **tuo ritmo** finora e la **probabilità di arrivarci** (1.500 simulazioni dei tuoi giorni passati: non è una previsione). Il grafico confronta il tuo cumulato con il percorso uniforme verso l'obiettivo. Il risultato finora usa MT5 per i giorni col rapporto e il giornale per gli altri, quindi può differire un po' dal risultato netto delle Statistiche (che usa solo MT5).

### Prospettive (stime, non previsioni)
- Stime mensili, trimestrali, annuali, a 3 e 5 anni o a scelta (da 1 a 40) rimescolando i tuoi giorni di mercato. Mostra anche lo scenario prudente senza vantaggio. È un esercizio, non un obiettivo.

### Depositi e prelievi
- Sezione **Conto**. Segna a mano i soldi che metti e tiri fuori: il capitale si ricalcola da solo e lo usano il consiglio sul lotto e le prospettive. Il credito o bonus del broker non è capitale.

### Che lotto usare
- Un consiglio di dimensione in base al capitale, al calo massimo che accetti e a come operi davvero (una singola operazione non oltre il 5% del capitale). È solo analisi: non è un ordine.

### Confronto tra periodi
- Barre e righe dei periodi (dal 9 all'8), con risultato e dopo tasse. Si vedono gli **ultimi 6 periodi**, compreso quello in corso e quelli senza operazioni (a zero); **Mostra tutti i periodi** li apre tutti, **Mostra solo gli ultimi 6 periodi** li richiude.

### Ultime operazioni
- Le ultime 60 operazioni del periodo scelto (tocca una riga per vedere come si calcola il suo risultato), con **Esporta CSV** e **Cancella dati** (cancella solo le operazioni: giornale, depositi e prelievi restano).
- **Cancella un intervallo di date:** scegli **Dal** e **Al** (il giorno di chiusura delle operazioni, estremi compresi). Sotto compare quante operazioni ci sono nell'intervallo; **Cancella queste operazioni** chiede conferma e poi scrive **quante righe sono state cancellate** e quante operazioni restano salvate. Se nell'intervallo c'è una voce "Swap del periodo" viene cancellata con le altre e te lo dice. Non tocca depositi e prelievi. Non si può annullare: prima usa **Esporta CSV** o **Salva copia di sicurezza**. Attenzione: un **Ripristina da copia** fatto dopo rimette le operazioni cancellate (il ripristino unisce).

### Copia di sicurezza
- Sezione **Conto**. **Salva copia di sicurezza** scarica un file con operazioni, **giornale**, depositi e prelievi e impostazioni. **Ripristina da copia** lo rilegge **unendo** i dati: non cancella e non sovrascrive quelli già presenti, controlla ogni voce e scarta quelle non valide (te lo dice). Tieni il file fuori dal telefono (cloud, email). Funziona anche se sul telefono non c'è ancora nessuna operazione.

### E se… (cosa sarebbe cambiato)
- Rifà la tua storia con una regola diversa: escludere un giorno o un'ora, massimo di operazioni al giorno, fermarti dopo una perdita nel giorno, lotto fisso. Mostra la differenza. Serve a capire **dove** si perde, non a prevedere: con pochi dati un giorno "cattivo" può essere solo caso.

### Mappa giorno × ora
- Una griglia: ogni casella è un giorno e un'ora di apertura, verde = guadagno, rosso = perdita. Tocca una casella per i dettagli.

### Riepilogo fiscale
- Risultato per anno e per periodo, tasse stimate al 26% e quanto tenere da parte. **Scarica il riepilogo (CSV)**. È una stima: non è consulenza fiscale.

## 4. Segnali e messaggi Telegram

- **Dal 16/12/2026 l'app non mostra né gestisce più i segnali** (Oggi, Grafico, Time Machine, Avvisi, calendario delle notizie, segnali automatici).
- **Telegram (dal 16/12/2026):** il server non manda più segnali, esiti, riepilogo serale né notizie rosse. Resta **un solo messaggio al giorno, alle 7:00**: "Buongiorno - carica l'email di Vantage" (apri l'email di Vantage, copia il testo, in Operazioni usa Incolla testo → Importa). Per non riceverlo più basta disattivare il controllo automatico del server (guida di gestione).

## 5. Dati e privacy

- **Sul telefono:** operazioni, giornale, depositi e prelievi, obiettivo, impostazioni, stato dei riquadri chiusi e ultima sezione aperta. Non vanno mai sul server.
- **Sul server:** nessun dato personale. Il server non ha password: non metterci mai dati sensibili. Da fuori risponde solo a tre richieste (dal 17/12/2026): il controllo ogni minuto, lo stato del promemoria delle 7:00 (orari, senza testi) e il controllo di salute.
- **Chiavi:** non scriverle mai in file o in chat; si mettono solo come variabili sul server.

## 6. Problemi comuni

- **Non vedo le novità:** chiudi e riapri l'app due volte.
- **Offline non si apre:** apri il sito una volta con la rete (serve a salvare la copia) e riprova; se hai cancellato i dati del browser, la copia va rifatta. In ogni caso le operazioni salvate si ritrovano con la copia di sicurezza.
- **Mi dice che un importo «non è chiaro»:** hai scritto un numero come 7.250 (o 7,250) che può voler dire 7250 oppure 7,25. Riscrivilo senza punto (**7250**) oppure con la virgola (**7,25**).
- **Dice «Memoria piena o bloccata»:** il telefono non è riuscito a salvare e la modifica NON c'è. Salva una copia di sicurezza (sezione Conto), libera spazio (cancella foto o app che non usi, non la copia!) e riprova; in navigazione privata il browser blocca spesso la memoria.
- **Non vedo più i segnali:** sono stati tolti il 16/12/2026 (vedi Novità).
- **Ho perso le operazioni:** i dati stanno sul telefono; se cancelli i dati del browser spariscono. Salva ogni tanto la **copia di sicurezza** (sezione Conto) e tienila fuori dal telefono: con **Ripristina da copia** ritrovi tutto. L'app te lo ricorda se la copia manca o ha più di 7 giorni. Metti l'app sulla **schermata Home** (Condividi → Aggiungi alla schermata Home): è protetta meglio dalla pulizia automatica dell'iPhone.

## 7. Glossario

- **Calo massimo (drawdown):** la discesa più grande dal punto più alto del conto.
- **Disciplina:** il voto da 1 a 5 che ti dai ogni sera per aver rispettato le tue regole.
- **Giornale:** i numeri che scrivi ogni giorno nella sezione Giorno.
- **Lotto:** la dimensione di un'operazione; 1 lotto di oro sono 100 once.
- **Payoff:** vincita media divisa per perdita media.
- **Regolarità:** media dei risultati giornalieri divisa per quanto variano da un giorno all'altro; più è alta, più i guadagni sono costanti.
- **Profit factor:** somma delle vincite divisa per somma delle perdite; sopra 1 si guadagna.
- **Swap:** costo o ricavo per tenere aperta una posizione di notte.
