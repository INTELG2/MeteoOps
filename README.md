# Meteo Ops

Single-file web app that compares **weather forecasts** (deterministic model and ensemble) with the **operating limits of each asset** (Unmanned Aerial Vehicles – UAV, helicopters, airdrop, ground manoeuvre) and returns a GO / MARGINAL / NO GO outcome for a chosen window. English and Italian versions. No server, no account, no tracking.

> ## ⚠️ Disclaimer – read first
> **Beta software, provided "as is", without warranty of any kind** (see [LICENSE](LICENSE)).
> - It is **decision support only**. It does **not** replace the official meteorological service, the manufacturer's manuals, applicable regulations or the judgement of the operator.
> - It must **not be the sole basis for decisions affecting the safety of people or equipment.**
> - Forecasts are model output, not observations, and can be wrong. Ensemble probabilities depend on the chosen model.
> - **Many limits are not verified.** Each limit carries a reliability level (see below); level **‡ (D)** means "generic, not verified on a manufacturer source". Always check the limits against the official documentation of your aircraft or equipment.
> - The authors accept no liability for any use of this software or of its data.

## Use it

- **Online:** if the repository owner has enabled GitHub Pages, open the site's address (works on iPhone and Android). The start page `index.html` offers English and Italian.
- **Offline / local:** download this repository and open `meteo_ops_en.html` (English) or `meteo_ops.html` (Italian) in a browser. An internet connection is needed to download forecasts.

Type a place name, coordinates (decimal, degrees-minutes-seconds) or an MGRS grid reference, choose the asset, the window start and the duration, then press **Analyze**. The outcome is RED / YELLOW / GREEN with the limiting factors, a window finder, an hourly table, a PDF report and a short text summary for briefings. You can add your own assets and edit any limit; they are stored **only in your browser**.

### How the outcome is computed
- **Hourly rule:** RED if a limit is exceeded; YELLOW if a value is within 25% of the limit (50% for rain in ground manoeuvre); otherwise GREEN. The matrix, the "hours ≥ yellow / red" columns and the hourly table use the **main forecast only**.
- **Final outcome:** RED if the main forecast is RED or the probability of exceeding a limit is ≥ 50%; YELLOW if the main forecast is YELLOW, or the probability is ≥ 20%, or the probability of "at least marginal" is ≥ 50%. The probability is the share of ensemble members that exceed a limit in the window.
- When the final outcome is stricter than the main forecast, the app says so and lists the parameters driving the ensemble (median and 90th percentile of the members' peak, next to the main forecast value).

### Reliability levels of the limits
| Level | Meaning |
|---|---|
| **A** | Manufacturer or official document |
| **B** | Trade press reporting manufacturer data |
| **C** | Indirect indication (unofficial source, or a condition demonstrated by the manufacturer, adopted only to be conservative) |
| **‡ (D)** | Unverified or generic value |
| **U** | Set by the user |

## Data sources, terms and privacy
- **Weather data:** [Open-Meteo](https://open-meteo.com/) (forecast, ensemble and geocoding APIs). Data are under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (Creative Commons Attribution 4.0 – attribution is shown in the app). The free API is for **non-commercial use only** (under 10,000 calls per day); commercial use needs a paid Open-Meteo plan. Check [their terms](https://open-meteo.com/en/terms) for your use. Geocoding is based on GeoNames.
- **Asset limits:** taken from manufacturer and trade sources, each with its link, retrieval date and level (see `db/assets_db.json`). The database holds short findings and links, not copied datasheets.
- **Optional online lookup:** when you ask the app to look up a new asset it queries Wikipedia and offers search links; you review and enter the values yourself.
- **Wind units:** knots (kt) everywhere, with metres per second (m/s) alongside. Forecasts are requested in knots and converted if the service answers in another unit; limits saved or exported by earlier versions (km/h) are converted automatically.
- **Privacy:** the place and the coordinates you enter (rounded to 0.1° by default) are sent to Open-Meteo to get the forecast. There is no analytics and no server of our own. Custom assets, limits and settings stay in your browser (local storage).

## Limits database
`db/assets_db.json` is the master database. It is validated and embedded into `meteo_ops.html` (it is part of the file; nothing to load). Records follow a standard process:
1. **Identify** all name variants, and list sibling aircraft that must **not** be merged (another version = another record).
2. **Manufacturer:** current and original (acquisitions), official site.
3. **Primary sources:** product page, datasheets (all versions), official manuals, manufacturer press releases (demonstrated conditions).
4. **Sector sources:** trade press, only to identify and confirm manufacturer data; never to invent limits.
5. **Compile:** for each parameter record value, raw citation, basis (published / demonstrated / assumed / generic), level A–D and source. If no source reports it, the field stays generic (D) or empty.
6. **Check:** unit conversion rounded down, retrieval date, automatic schema validation.

Contributions that add or correct an asset are welcome if they follow the process and cite a source.

## Develop and test
Requirements: Python 3 and Node.js 18+. The end-to-end tests also need `npm install` (Playwright) and a Chrome/Chromium (set `CHROME_PATH` if it is not `/usr/bin/google-chrome`).

```bash
# after editing db/assets_db.json or meteo_ops.html (Italian = source of truth)
python3 build/make_catalog.py   # validates the database and embeds it in meteo_ops.html
python3 build/build_en.py       # regenerates meteo_ops_en.html from the Italian file
npm run test:unit               # fast tests of the calculation core
npm run test:e2e                # browser tests with simulated data
```
`meteo_ops_en.html` is **generated**: edit the Italian file and the translation maps in `build/en_map*.py`; the build fails if a mapped string no longer exists.

## Status and known limitations
- Beta. Tested with simulated data and a manual check on live Open-Meteo data for one location and day; not tested broadly, and not on every browser or phone.
- On 13 November 2026 an ensemble result was seen that was far stronger than the main forecast (gust 75% probability against a main forecast well below the limit). It could not be reproduced later and its cause is unknown. A later live check showed the ensemble matching the main forecast. The app now shows the members' peaks next to the main forecast so a user can judge such a case. If you see a "Strong disagreement" warning, check the ensemble data before trusting the NO GO.
- Limits are only as good as their source level (see above).

## Licence
[MIT](LICENSE) for the code. Weather data © Open-Meteo, CC BY 4.0, and the national weather services behind it. Manufacturer names and product names belong to their owners and are used only to identify equipment.

---

# Meteo Ops (italiano)

App web in un solo file che confronta le **previsioni meteo** (modello e ensemble) con i **limiti operativi degli assetti** (droni, elicotteri, aviolancio, manovra terrestre) e restituisce VERDE / GIALLO / ROSSO per una finestra scelta. Nessun server, nessun account.

> ## ⚠️ Avvertenza – leggere prima
> **Software beta, fornito «così com'è», senza alcuna garanzia.** È solo **supporto decisionale**: non sostituisce il servizio meteorologico ufficiale, i manuali del costruttore, le norme applicabili né il giudizio dell'operatore, e **non va usato come unica base per decisioni che riguardano la sicurezza di persone o mezzi.** Le previsioni sono output di modelli e possono essere errate. **Molti limiti non sono verificati** (livello ‡): controllali sempre sulla documentazione ufficiale del tuo mezzo. Gli autori non rispondono di alcun uso del software o dei suoi dati.

**Uso:** apri `index.html` (o il sito GitHub Pages) e scegli la lingua, oppure apri `meteo_ops.html` in un browser. Inserisci località, coordinate o MGRS, scegli l'assetto, l'inizio e la durata, poi premi **Analizza**. Puoi aggiungere assetti e modificare i limiti: restano **solo nel tuo browser**.

**Unità del vento:** nodi (kt), con i metri al secondo (m/s) accanto. I limiti salvati o esportati dalle versioni precedenti (km/h) sono convertiti automaticamente.

**Dati:** meteo da [Open-Meteo](https://open-meteo.com/) (licenza CC BY 4.0, API gratuita solo per uso **non commerciale**; per uso commerciale serve un piano a pagamento). La località e le coordinate (arrotondate a 0,1°) sono inviate a Open-Meteo per ottenere la previsione. I limiti hanno fonte, data e livello A–D (vedi tabella sopra) in `db/assets_db.json`.

**Licenza:** MIT.
