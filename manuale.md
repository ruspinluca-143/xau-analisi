# Manuale d'uso — XAU Analisi

Questo manuale spiega come si usa l'app. Si aggiorna a ogni modifica: la sezione "Novità" in alto dice cosa è cambiato e quando. Ultimo aggiornamento: 16/12/2026.

## Novità (ultime modifiche)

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
- C'è una sola schermata, **Operazioni**. Il pulsante **?** in alto apre questo manuale.

### Senza rete
- **Funziona anche offline.** Basta aver aperto l'app almeno una volta con la rete (meglio dopo "Aggiungi a schermata Home"): la copia resta sul telefono e si apre subito, senza aspettare il server.
- Offline vedi tutto: periodi, statistiche, grafici, manuale, e puoi anche **incollare o caricare un rapporto di MT5** (resta sul telefono). Non serve la rete per nulla, perché i dati non vanno mai sul server.
- Con la rete l'app controlla da sola se c'è una versione nuova e la scarica in sottofondo: la vedi alla riapertura.

### Dopo una novità
- **Chiudi e riapri l'app due volte** per caricare la versione nuova.

### Toccare i grafici e i riquadri
- Ogni riquadro si chiude e si apre **toccando il suo titolo**; resta chiuso anche dopo aver chiuso l'app.
- **Toccando un grafico** compaiono i dettagli del punto toccato (valori, date, numero di casi).

## 3. Operazioni

A cosa serve: caricare le tue operazioni di MetaTrader 5, vedere come stai andando e capire dove sbagli. I dati restano **solo sul telefono**.

### Le mie operazioni (MetaTrader 5)
- **Caricare:** incolla il testo dell'email di Vantage (Monthly o Daily Statement, tabella Deals) con **Incolla testo → Importa**, oppure **Carica file** (CSV o HTML). Le operazioni già salvate non si duplicano.
- Il contatore dice quante operazioni sono salvate su questo telefono.
- **Periodi dal 9 all'8 del mese dopo**, per data di chiusura (per esempio 9 dic – 8 gen 2027). Si creano da soli leggendo il calendario: il 9 di ogni mese parte il periodo nuovo. All'apertura vedi **solo il periodo in corso**; col menu in alto scegli un periodo passato o **Tutto lo storico** (ultima voce). Sotto il menu una riga dice dove sei e quando parte il periodo successivo. I dati provvisori ricavati da video vengono sostituiti dall'estratto mensile.
- Le statistiche mostrano: risultato netto, **dopo tasse (26%)**, operazioni, percentuale di vinte, profit factor, media di vincita e perdita, migliore e peggiore, durata, commissioni e swap.

### Analisi dei risultati
- Numeri chiave, periodo per periodo (lotto medio, perdita media, calo massimo), BUY contro SHORT e osservazioni sulle abitudini: payoff, quanto pesano i tre trade migliori, lotti e rischio, operazioni al giorno, giorno e ora più deboli. Segnala sempre i limiti dei dati.

### Serie, giorni e dimensioni
- Calo massimo, serie di vittorie e sconfitte, giorni in positivo, giorno migliore e peggiore, risultati per dimensione delle operazioni.

### Andamento del periodo, Risultato per giorno
- Curva del periodo e barre per giorno. Tocca per i dettagli.

### BUY e SHORT
- Confronto tra le due direzioni.

### Per giorno della settimana, Per ora di apertura
- Dove guadagni e dove perdi per giorno e per ora (orario del tuo broker).

### Prospettive (stime, non previsioni)
- Stime mensili, trimestrali, annuali, a 3 e 5 anni o a scelta (da 1 a 40) rimescolando i tuoi giorni di mercato. Mostra anche lo scenario prudente senza vantaggio. È un esercizio, non un obiettivo.

### Depositi e prelievi
- Segna a mano i soldi che metti e tiri fuori: il capitale si ricalcola da solo e lo usano il consiglio sul lotto e le prospettive. Il credito o bonus del broker non è capitale.

### Che lotto usare
- Un consiglio di dimensione in base al capitale, al calo massimo che accetti e a come operi davvero (una singola operazione non oltre il 5% del capitale). È solo analisi: non è un ordine.

### Confronto tra periodi
- Barre e righe dei periodi (dal 9 all'8), con risultato e dopo tasse. Si vedono gli **ultimi 6 periodi**, compreso quello in corso e quelli senza operazioni (a zero); **Mostra tutti i periodi** li apre tutti, **Mostra solo gli ultimi 6 periodi** li richiude.

### Ultime operazioni
- Le ultime 60 operazioni, con **Esporta CSV** e **Cancella dati**.
- **Cancella un intervallo di date:** scegli **Dal** e **Al** (il giorno di chiusura delle operazioni, estremi compresi). Sotto compare quante operazioni ci sono nell'intervallo; **Cancella queste operazioni** chiede conferma e poi scrive **quante righe sono state cancellate** e quante operazioni restano salvate. Se nell'intervallo c'è una voce "Swap del periodo" viene cancellata con le altre e te lo dice. Non tocca depositi e prelievi. Non si può annullare: prima usa **Esporta CSV** o **Salva copia di sicurezza**. Attenzione: un **Ripristina da copia** fatto dopo rimette le operazioni cancellate (il ripristino unisce).
- **Copia di sicurezza:** **Salva copia di sicurezza** scarica un file con operazioni, depositi e prelievi e impostazioni. **Ripristina da copia** lo rilegge **unendo** i dati: non cancella e non sovrascrive quelli già presenti. Tieni il file fuori dal telefono (cloud, email).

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

- **Sul telefono:** operazioni, depositi e prelievi, impostazioni, stato dei riquadri chiusi. Non vanno mai sul server.
- **Sul server:** nessun dato personale. Il server non ha password: non metterci mai dati sensibili.
- **Chiavi:** non scriverle mai in file o in chat; si mettono solo come variabili sul server.

## 6. Problemi comuni

- **Non vedo le novità:** chiudi e riapri l'app due volte.
- **Offline non si apre:** apri il sito una volta con la rete (serve a salvare la copia) e riprova; se hai cancellato i dati del browser, la copia va rifatta. In ogni caso le operazioni salvate si ritrovano con la copia di sicurezza.
- **Non vedo più i segnali:** sono stati tolti il 16/12/2026 (vedi Novità).
- **Ho perso le operazioni:** i dati stanno sul telefono; se cancelli i dati del browser spariscono. Salva ogni tanto la **copia di sicurezza** (Operazioni, in fondo) e tienila fuori dal telefono: con **Ripristina da copia** ritrovi tutto. L'app te lo ricorda se la copia manca o ha più di 14 giorni.

## 7. Glossario

- **Calo massimo (drawdown):** la discesa più grande dal punto più alto del conto.
- **Lotto:** la dimensione di un'operazione; 1 lotto di oro sono 100 once.
- **Payoff:** vincita media divisa per perdita media.
- **Profit factor:** somma delle vincite divisa per somma delle perdite; sopra 1 si guadagna.
- **Swap:** costo o ricavo per tenere aperta una posizione di notte.
