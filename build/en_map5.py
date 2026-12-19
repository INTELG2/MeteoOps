# -*- coding: utf-8 -*-
# Traduzione IT -> EN, parte 5: spiegazione dell'esito finale vs previsione principale, parametri che pesano sull'ensemble
M("% dei membri; picco dei membri nella finestra: mediana ","% of members; member peak in the window: median ")
M("'90° percentile':'10° percentile'","'90th percentile':'10th percentile'")
M("; previsione principale ${fmtC(","; main forecast ${fmtC(")
M("`Esito ${SL[fin]} anche se la previsione principale è ${SL[ev.status]}: l’esito finale tiene conto dell’ensemble (${fin===2?'ROSSO se la probabilità di superare un limite è ≥ 50%':'GIALLO se la probabilità è ≥ 20% o almeno marginale ≥ 50%'}).`",
  "`Outcome ${SL[fin]} even though the main forecast is ${SL[ev.status]}: the final outcome also accounts for the ensemble (${fin===2?'RED if the probability of exceeding a limit is ≥ 50%':'YELLOW if the probability is ≥ 20% or at-least-marginal ≥ 50%'}).`")
M("</b> La matrice qui sotto mostra solo la previsione principale.","</b> The matrix below shows the main forecast only.")
M("'Parametri che pesano sull’ensemble:<br>'","'Parameters driving the ensemble:<br>'")
M("'Parametri che pesano sull’ensemble:'","'Parameters driving the ensemble:'")
M("<b>Forte discordanza</b>: nessun limite è superato nella previsione principale, ma almeno metà dei membri dell’ensemble ne supera uno. Confronta i picchi dei membri con la previsione principale: se sono molto distanti, controlla i dati dell’ensemble (modello scelto nelle Impostazioni) prima di fidarti del NO GO.",
  "<b>Strong disagreement</b>: no limit is exceeded in the main forecast, but at least half of the ensemble members exceed one. Compare the member peaks with the main forecast: if they are far apart, check the ensemble data (model chosen in Settings) before trusting the NO GO.")
M("membri: mediana ","members: median ")
M('<p class="small"><b>Versione beta, fornita «così com\'è», senza alcuna garanzia.</b> Supporto decisionale basato su previsioni di modello e su limiti spesso non verificati (livello ‡): non sostituisce il servizio meteorologico ufficiale né il giudizio dell\'operatore e non va usato come unica base per decisioni che riguardano la sicurezza di persone o mezzi. Codice rilasciato con licenza MIT.</p>','<p class="small"><b>Beta version, provided “as is”, without any warranty.</b> Decision support based on model forecasts and on limits that are often unverified (level ‡): it does not replace the official weather service or the operator’s judgement and must not be the sole basis for decisions affecting the safety of people or equipment. Code released under the MIT licence.</p>')
M("<li><b>Unità del vento</b>: nodi (kt) per previsioni, limiti e calcoli, con il valore in metri al secondo (m/s) accanto. I dati sono richiesti al servizio meteo già in nodi; se arrivano in un’altra unità sono convertiti.</li>",
  "<li><b>Wind units</b>: knots (kt) for forecasts, limits and calculations, with the value in metres per second (m/s) alongside. Data are requested from the weather service in knots; if they arrive in another unit they are converted.</li>")
M("' Vento convertito da km/h a kt.'","' Wind converted from km/h to kt.'")
M("unità del vento non riconosciuta: ","unrecognized wind unit: ")
