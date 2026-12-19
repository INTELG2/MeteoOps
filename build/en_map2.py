# -*- coding: utf-8 -*-
# Traduzione IT -> EN, parte 2: formattazione, rete, analisi, esito, finestre, tabella oraria, limiti, sintesi, metodo
M("A:'costruttore o documento ufficiale',B:'stampa tecnica o aggregatore che riporta dati del costruttore',C:'indicazione indiretta (fonte non ufficiale o condizione dimostrata, non limite pubblicato), usata solo per essere più prudenti',D:'non verificato',U:'modificato da te'",
  "A:'manufacturer or official document',B:'trade press or aggregator reporting manufacturer data',C:'indirect indication (unofficial source or demonstrated condition, not a published limit), used only to be more conservative',D:'unverified',U:'modified by you'")
M("if(c===0)return 'sereno';if(c<=3)return 'nuvoloso';if(c===45||c===48)return 'nebbia';if(c>=51&&c<=57)return c>=56?'pioviggine gelata':'pioviggine';",
  "if(c===0)return 'clear';if(c<=3)return 'cloudy';if(c===45||c===48)return 'fog';if(c>=51&&c<=57)return c>=56?'freezing drizzle':'drizzle';")
M("if(c>=61&&c<=67)return c>=66?'pioggia gelata':'pioggia';if(c>=71&&c<=77)return 'neve';if(c>=80&&c<=82)return 'rovesci';if(c===85||c===86)return 'rovesci di neve';if(c===95)return 'temporale';if(c===96||c===99)return 'temporale + grandine';return 'cod. '+c;}",
  "if(c>=61&&c<=67)return c>=66?'freezing rain':'rain';if(c>=71&&c<=77)return 'snow';if(c>=80&&c<=82)return 'showers';if(c===85||c===86)return 'snow showers';if(c===95)return 'thunderstorm';if(c===96||c===99)return 'thunderstorm + hail';return 'code '+c;}")
M("return v?'presente':'assente';","return v?'present':'absent';")
M("if(f.kind==='flag')return 'assente';","if(f.kind==='flag')return 'absent';")
M("'libera'","'clear'")
M("const SL=['VERDE – GO','GIALLO – MARGINALE','ROSSO – NO GO'];","const SL=['GREEN – GO','YELLOW – MARGINAL','RED – NO GO'];")
M("const STXT=['GO','MARGINALE','NO GO'];","const STXT=['GO','MARGINAL','NO GO'];")
M("'Timeout: il servizio meteo non risponde'","'Timeout: the weather service is not responding'")
M("&language=it&format=json","&language=en&format=json")
M("'Località non trovata. Prova con le coordinate o con l’MGRS.'","'Location not found. Try coordinates or MGRS.'")
M("'umidità del suolo non disponibile: il controllo di trafficabilità usa solo le piogge'","'soil moisture not available: the trafficability check uses rainfall only'")
M("ensInfo=`${model}, ${ens.members.length} membri`","ensInfo=`${model}, ${ens.members.length} members`")
M("ensInfo='ensemble non disponibile ('+e.message+')'","ensInfo='ensemble not available ('+e.message+')'")
M("ensInfo='ensemble non disponibile';","ensInfo='ensemble not available';")
M("ensInfo='ensemble non configurato'","ensInfo='ensemble not configured'")
M("'Inserire una località o delle coordinate.'","'Enter a location or coordinates.'")
M("'Inserire la data/ora di inizio (UTC).'","'Enter the start date/time (UTC).'")
M("'Ricerca località…'","'Looking up location…'")
M("'Scarico previsioni e ensemble…'","'Downloading forecasts and ensemble…'")
M("'Nota: '+d.notes","'Note: '+d.notes")
M("Se leggi “Failed to fetch”, un firewall, una VPN o un’estensione sta bloccando il collegamento ai server meteo.","If you read “Failed to fetch”, a firewall, a VPN or an extension is blocking the connection to the weather servers.")
M('<h2>2. Esito</h2><div class="verdict sn"><div class="big">Finestra fuori dai dati scaricati</div><p>Premi “Analizza” per scaricare i dati della nuova finestra (previsioni disponibili fino al ${fmtZ(w?w.last:0)}).</p></div>',
  '<h2>2. Outcome</h2><div class="verdict sn"><div class="big">Window outside the downloaded data</div><p>Press “Analyze” to download the data for the new window (forecasts available until ${fmtZ(w?w.last:0)}).</p></div>')
M("<h2>2. Esito – ${esc(a.name)}</h2>","<h2>2. Outcome – ${esc(a.name)}</h2>")
M("'Dati insufficienti'","'Insufficient data'")
M("</b> · finestra ${fmtZ(w.t0)}","</b> · window ${fmtZ(w.t0)}")
M("previsione principale: <b>${SL[ev.status]}</b>","main forecast: <b>${SL[ev.status]}</b>")
M("probabilità di superare almeno un limite nella finestra: <b>","probability of exceeding at least one limit in the window: <b>")
M("' <span class=\"small\">(fascia estesa dall’analisi)</span>'","' <span class=\"small\">(band extended by the analysis)</span>'")
M("; almeno marginale: ${Math.round(pr.pYellowPlus*100)}%","; at least marginal: ${Math.round(pr.pYellowPlus*100)}%")
M("ensemble con soli ${pr.n} membri validi: probabilità non calcolata","ensemble with only ${pr.n} valid members: probability not calculated")
M("'probabilità non calcolata (ensemble non disponibile)'","'probability not calculated (ensemble not available)'")
M("'Fattori limitanti'","'Limiting factors'")
M("'Parametri più vicini al limite'","'Parameters closest to the limit'")
M("<th>Parametro</th><th>Valore estremo</th><th>Limite</th><th>Quando</th><th>Ore ≥ giallo / rosso</th><th>P(superamento)</th>","<th>Parameter</th><th>Extreme value</th><th>Limit</th><th>When</th><th>Hours ≥ yellow / red</th><th>P(exceedance)</th>")
M("${f.n1} / ${f.n2} su ${ev.perHour.length}","${f.n1} / ${f.n2} of ${ev.perHour.length}")
M("Nessun parametro valutabile: dati meteo assenti per la finestra.","No parameter can be evaluated: weather data missing for the window.")
M("Quota del punto di previsione (${Math.round(d.det.elevation)} m) diversa dalla quota della località (${Math.round(d.loc.elev)} m): in terreno complesso i valori possono differire dalle condizioni locali.",
  "Elevation of the forecast point (${Math.round(d.det.elevation)} m) differs from the elevation of the location (${Math.round(d.loc.elev)} m): in complex terrain the values may differ from local conditions.")
M("Coordinate interrogate: ","Coordinates queried: ")
M("' (arrotondate)'","' (rounded)'")
M(" · quota modello "," · model elevation ")
M("'n.d.'","'n/a'")
M(">n.d.</span>",">n/a</span>")
M(" · fuso del luogo "," · local time zone ")
M(" · dati scaricati "," · data downloaded ")
M(" h di finestra utile"," h of usable window")
M('<div class="small">Nessuna.</div>','<div class="small">None.</div>')
M("<div><b>Finestre interamente VERDI</b> (durata ≥ ${w.dur} h) nelle prossime ${w.hor} h:</div>","<div><b>Windows entirely GREEN</b> (duration ≥ ${w.dur} h) in the next ${w.hor} h:</div>")
M("<b>Finestre VERDI o GIALLE</b> (nessun NO GO):","<b>GREEN or YELLOW windows</b> (no NO GO):")
M("Calcolate sulla previsione principale (senza ensemble).","Computed on the main forecast (without ensemble).")
M("<th>Ora Z</th><th>T °C</th><th>Vento</th><th>Raffica</th><th>Pioggia mm/h</th><th>24 h mm</th><th>Vis. km</th><th>Base nubi m</th><th>Tempo</th><th>Isoterma 0° m</th><th>Quota densità m</th><th>Stato</th>",
  "<th>Time Z</th><th>T °C</th><th>Wind</th><th>Gust</th><th>Rain mm/h</th><th>24 h mm</th><th>Vis. km</th><th>Cloud base m</th><th>Weather</th><th>0° isotherm m</th><th>Density alt. m</th><th>Status</th>")
M("Tempo, vento e raffica sono valori di modello. La base nubi è una stima (125 m per °C di scarto T − Td, solo se la nuvolosità bassa è ≥ 50%).",
  "Weather, wind and gust are model values. The cloud base is an estimate (125 m per °C of T − Td spread, only if low cloud cover is ≥ 50%).")
M("[['wind','Vento medio kt'],['gust','Raffica kt'],['rain','Pioggia mm/h'],['vis','Visib. min m'],['ceil','Base nubi min m'],['tmin','T min °C'],['tmax','T max °C'],['da','Quota densità max m'],['p24','Pioggia 24 h max mm'],['soil','Suolo max m³/m³']]",
  "[['wind','Mean wind kt'],['gust','Gust kt'],['rain','Rain mm/h'],['vis','Vis. min m'],['ceil','Cloud base min m'],['tmin','T min °C'],['tmax','T max °C'],['da','Density alt. max m'],['p24','Rain 24 h max mm'],['soil','Soil max m³/m³']]")
M('aria-label="Nome dell\'assetto"','aria-label="Asset name"')
M('>Elimina</button>','>Delete</button>')
M("b.textContent='Conferma?'","b.textContent='Confirm?'")
M("b.textContent='Elimina'","b.textContent='Delete'")
M("${nc} assetto/i aggiunto/i da te (massimo ${MAX_CUSTOM}). Si rinominano e si modificano nella tabella qui sopra; sono salvati solo in questo browser su questo dispositivo: esportali di tanto in tanto.",
  "${nc} asset(s) added by you (maximum ${MAX_CUSTOM}). Rename and edit them in the table above; they are saved only in this browser on this device: export them from time to time.")
M("'Nessun assetto aggiunto. Usa «＋ Aggiungi assetto» sotto il menu «Asset operativo» nella sezione Missione.'",
  "'No asset added yet. Use “＋ Add asset” under the “Operational asset” menu in the Mission section.'")
# sintesi
M("VALUTAZIONE METEO – ${a.name}","WEATHER ASSESSMENT – ${a.name}")
M("Luogo: ${d.loc.name}","Location: ${d.loc.name}")
M(", coordinate arrotondate",", rounded coordinates")
M("Finestra: ${fmtZ(w.t0)}","Window: ${fmtZ(w.t0)}")
M("Esito: ${fin===null?'dati insufficienti':SL[fin]}","Outcome: ${fin===null?'insufficient data':SL[fin]}")
M("Probabilità di superamento dei limiti: ${Math.round(pr.pRed*100)}%","Probability of exceeding the limits: ${Math.round(pr.pRed*100)}%")
M("'Probabilità di superamento dei limiti: non calcolata'","'Probability of exceeding the limits: not calculated'")
M("'Fattori limitanti:':'Nessun parametro oltre i limiti nella previsione principale.'","'Limiting factors:':'No parameter beyond the limits in the main forecast.'")
M(r"""(limite ${fmtLim(x)}${t==='D'?', non verificato':t==='U'?', impostato dall\'utente':t==='C'?', indicazione indiretta':''}) alle ${fmtZ(x.tExt)}""",
  r"""(limit ${fmtLim(x)}${t==='D'?', unverified':t==='U'?', set by the user':t==='C'?', indirect indication':''}) at ${fmtZ(x.tExt)}""")
M("Attenzione: ${unv.length} limiti di ${a.name} non sono verificati su fonti del costruttore (vedi tabella dei limiti).","Warning: ${unv.length} limits of ${a.name} are not verified against manufacturer sources (see the limits table).")
M("Attenzione: ${a.name} è un assetto aggiunto dall'utente; i suoi limiti non sono stati verificati dall'app.","Warning: ${a.name} is an asset added by the user; its limits have not been verified by the app.")
M("Fonte: Open-Meteo, modello numerico; scaricato ${fmtZ(d.fetchedAt)}. Supporto decisionale: non sostituisce il servizio meteorologico ufficiale.","Source: Open-Meteo, numerical model; downloaded ${fmtZ(d.fetchedAt)}. Decision support: it does not replace the official meteorological service.")
M("'Sintesi copiata negli appunti.'","'Summary copied to the clipboard.'")
M("'Copia non riuscita: seleziona e copia manualmente.'","'Copy failed: select and copy manually.'")
# metodo
M("<li><b>Dati</b>: previsione oraria di un modello numerico (Open-Meteo) per il punto scelto: vento medio e raffica a 10 m, precipitazione, visibilità, temperatura, punto di rugiada, pressione, nuvolosità bassa, codice meteo (temporali, precipitazioni che gelano). Sono previsioni di modello, non osservazioni: non sostituiscono METAR/TAF né il servizio meteorologico militare.</li>",
  "<li><b>Data</b>: hourly forecast from a numerical model (Open-Meteo) for the chosen point: mean wind and gust at 10 m, precipitation, visibility, temperature, dew point, pressure, low cloud cover, weather code (thunderstorms, freezing precipitation). These are model forecasts, not observations: they do not replace METAR/TAF or the military meteorological service.</li>")
M("<li><b>Valutazione oraria</b>: ogni parametro è confrontato con il limite dell'asset. <b>ROSSO</b> se il limite è superato; <b>GIALLO</b> se il valore è entro il 25% del limite (50% per la pioggia della manovra terrestre, come nell'app originale); <b>VERDE</b> negli altri casi. L'esito della finestra è il peggiore delle ore comprese (inizio e fine inclusi).</li>",
  "<li><b>Hourly assessment</b>: each parameter is compared with the asset’s limit. <b>RED</b> if the limit is exceeded; <b>YELLOW</b> if the value is within 25% of the limit (50% for rain in the ground maneuver, as in the original app); <b>GREEN</b> otherwise. The window outcome is the worst of the hours included (start and end included).</li>")
M("<li><b>Probabilità</b>: la stessa valutazione è ripetuta su ciascun membro dell'ensemble (previsioni perturbate). La probabilità è la quota di membri che supera almeno un limite nella finestra, non una fascia fissa. Le fasce lessicali “Unlikely 15–29%”, “Likely 55–69%”, “Very Likely 70–85%” sono quelle dell'app originale; le altre sono un'estensione da confermare con la vostra scala.</li>",
  "<li><b>Probability</b>: the same assessment is repeated on each ensemble member (perturbed forecasts). The probability is the share of members that exceed at least one limit in the window, not a fixed band. The verbal bands “Unlikely 15–29%”, “Likely 55–69%”, “Very Likely 70–85%” are those of the original app; the others are an extension to be confirmed against your own scale.</li>")
M("<li><b>Esito finale</b>: ROSSO se la previsione principale è rossa o P(superamento) ≥ 50%; GIALLO se è gialla, oppure P(superamento) ≥ 20%, oppure P(almeno marginale) ≥ 50%; altrimenti VERDE.</li>",
  "<li><b>Final outcome</b>: RED if the main forecast is red or P(exceedance) ≥ 50%; YELLOW if it is yellow, or P(exceedance) ≥ 20%, or P(at least marginal) ≥ 50%; otherwise GREEN.</li>")
M("<li><b>Parametri aggiunti</b> rispetto all'app originale: raffiche, visibilità, base nubi stimata, temporali, precipitazioni che gelano, brinamento possibile, pioggia cumulata 24 h e umidità del suolo (manovra terrestre), quota densità. I relativi limiti sono generici e non validati (‡).</li>",
  "<li><b>Parameters added</b> compared with the original app: gusts, visibility, estimated cloud base, thunderstorms, freezing precipitation, possible icing, 24 h cumulative rain and soil moisture (ground maneuver), density altitude. Their limits are generic and not validated (‡).</li>")
M("<li><b>Limiti degli asset</b>: ricercati su schede dei costruttori, manuali ufficiali e stampa tecnica (livelli A, B, C nella tabella dei limiti, con link). Dove non esiste un dato pubblico il valore resta quello dell'app originale o generico e porta il marcatore ‡. Rispetto all'app originale sono stati ridotti i limiti di Bramor C4EYE (23,3 kt), Strix-C (13,4 kt), ScanEagle (30 kt) e CH-47 (45 kt) e l'aviolancio di materiale è stato diviso in tre casi. I limiti dei costruttori sono valori di progetto o di certificazione: la decisione operativa spetta a chi ha il manuale e la responsabilità dell'impiego.</li>",
  "<li><b>Asset limits</b>: researched in manufacturer datasheets, official manuals and trade press (levels A, B, C in the limits table, with links). Where no public figure exists the value stays that of the original app or generic and carries the ‡ marker. Compared with the original app, the limits of Bramor C4EYE (23.3 kt), Strix-C (13.4 kt), ScanEagle (30 kt) and CH-47 (45 kt) were lowered and cargo airdrop was split into three cases. Manufacturer limits are design or certification values: the operational decision rests with whoever holds the manual and is responsible for the employment.</li>")
M("<li><b>OPSEC</b>: località e coordinate sono inviate a server esterni (Open-Meteo, GeoNames). Per impostazione predefinita le coordinate sono arrotondate a 0,1°; non inserire posizioni sensibili se la rete o la normativa non lo consentono.</li>",
  "<li><b>OPSEC</b>: location and coordinates are sent to external servers (Open-Meteo, GeoNames); if you use the online lookup for a new asset, its name is sent to Wikipedia. By default coordinates are rounded to 0.1°; do not enter sensitive positions if the network or regulations do not allow it.</li>")
M("' (tuo)'","' (yours)'")
M("Orizzonte oltre i dati scaricati: premi “Analizza”.","Horizon beyond the downloaded data: press “Analyze”.")
M("safe('caricamento',load)","safe('loading',load)")
M("safe('menu asset',buildAssetSelect)","safe('asset menu',buildAssetSelect)")
M("safe('tabella limiti',renderLimits)","safe('limits table',renderLimits)")
M("safe('form assetto',buildAddForm)","safe('asset form',buildAddForm)")
