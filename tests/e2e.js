const {chromium}=require('playwright');
const path=require('path');
const file='file://'+path.resolve(process.argv[2]);
const outDir=process.argv[3];

const now=Math.floor(Date.now()/1000),day0=Math.floor(now/86400)*86400;
function series(days,fn){const t0=day0-2*86400,n=(days+2)*24,time=[];for(let i=0;i<n;i++)time.push(t0+i*3600);return {time,n,t0};}
function det(days,vars){
  const {time,n,t0}=series(days);const h={time};
  const startW=Math.ceil(now/3600)*3600;                      // inizio finestra di default
  const rel=i=>(t0+i*3600-startW)/3600;                       // ore dall'inizio finestra
  const f={
    temperature_2m:i=>14+6*Math.sin((rel(i)-8)/24*2*Math.PI),dew_point_2m:i=>8+2*Math.sin(rel(i)/12),
    precipitation:i=>(rel(i)>=20&&rel(i)<=24)?3.2:((rel(i)>=2&&rel(i)<=3)?1.7:0),weather_code:i=>rel(i)===25?95:(rel(i)>=20&&rel(i)<=24?63:2),
    surface_pressure:i=>1005,cloud_cover_low:i=>(rel(i)>=20&&rel(i)<=26)?95:20,visibility:i=>(rel(i)>=20&&rel(i)<=24)?3500:24000,
    wind_speed_10m:i=>12+8*Math.sin(rel(i)/6)+((rel(i)>=30&&rel(i)<=36)?28:0),wind_direction_10m:i=>(200+rel(i)*3+720)%360,
    wind_gusts_10m:i=>1.4*(12+8*Math.sin(rel(i)/6)+((rel(i)>=30&&rel(i)<=36)?28:0)),cape:i=>300,freezing_level_height:i=>3200,is_day:i=>1
  };
  for(const v of vars){if(f[v])h[v]=Array.from({length:n},(_,i)=>f[v](i));else if(v.startsWith('soil_moisture'))h[v]=Array.from({length:n},(_,i)=>0.30);}
  return {latitude:43.8,longitude:11.3,elevation:56,utc_offset_seconds:3600,timezone:'Europe/Rome',timezone_abbreviation:'GMT+1',hourly_units:{wind_speed_10m:'km/h',wind_gusts_10m:'km/h'},hourly:h};
}
function ens(days,vars,members=40){
  const base=det(days,vars),h={time:base.hourly.time};let seed=7;const rnd=()=>{seed=(seed*1664525+1013904223)%4294967296;return seed/4294967296;};
  for(const v of vars){
    h[v]=base.hourly[v];
    for(let m=1;m<=members;m++){const k=String(m).padStart(2,'0'),off=(rnd()-0.5);
      h[v+'_member'+k]=base.hourly[v].map(x=>{if(v==='wind_speed_10m'||v==='wind_gusts_10m')return Math.max(0,x*(1+off*0.7));if(v==='precipitation')return Math.max(0,x*(1+off));if(v==='weather_code')return x;if(v==='visibility')return x*(1+off*0.3);return x+off*3;});}
  }
  return {latitude:43.8,longitude:11.3,hourly_units:{wind_speed_10m:'km/h',wind_gusts_10m:'km/h'},hourly:h};
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
  const errors=[],calls=[];
  async function open(w,h,mode){
    const ctx=await browser.newContext({viewport:{width:w,height:h},colorScheme:mode||'light'});
    const page=await ctx.newPage();
    page.on('pageerror',e=>errors.push('pageerror: '+e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push('console: '+m.text());});
    await page.route('https://geocoding-api.open-meteo.com/**',r=>{calls.push('geo '+r.request().url());r.fulfill({json:{results:[{name:'Firenze',latitude:43.77925,longitude:11.24626,country:'Italia',admin1:'Toscana',elevation:50},{name:'Florence',latitude:34.79981,longitude:-87.67725,country:'Stati Uniti',admin1:'Alabama',elevation:177}]}});});
    await page.route('https://api.open-meteo.com/**',r=>{
      const u=new URL(r.request().url());calls.push('forecast '+u.search.slice(0,160));
      const vars=(u.searchParams.get('hourly')||'').split(',');
      if(vars.includes('soil_moisture_3_9cm')&&!vars.includes('temperature_2m')&&u.searchParams.get('x')==='1'){}
      if(vars[0]==='soil_moisture_3_to_9cm'&&process.env.SOIL_FAIL){r.fulfill({status:400,json:{error:true,reason:'Cannot initialize ForecastVariable from invalid String value soil_moisture_3_to_9cm'}});return;}
      r.fulfill({json:det(+u.searchParams.get('forecast_days'),vars)});
    });
    await page.route('https://ensemble-api.open-meteo.com/**',r=>{
      const u=new URL(r.request().url());calls.push('ens '+u.search.slice(0,200));
      if(process.env.ENS_FAIL){r.fulfill({status:400,json:{error:true,reason:'Cannot initialize EnsembleModel from invalid String value '+u.searchParams.get('models')}});return;}
      r.fulfill({json:ens(+u.searchParams.get('forecast_days'),(u.searchParams.get('hourly')||'').split(','))});
    });
    await page.goto(file);return page;
  }
  // ---------- desktop ----------
  let page=await open(1180,1000);
  await page.fill('#loc','Firenze');
  await page.click('#btnRun');
  await page.waitForSelector('#results',{state:'visible',timeout:15000});
  await page.waitForTimeout(300);
  const verdict=await page.innerText('#vCard');
  console.log('--- ESITO (Shadow, 6 h dall\'ora successiva) ---\n'+verdict.slice(0,900));
  console.log('geoList visibile:',await page.isVisible('#geoList'),'opzioni:',await page.locator('#geoList option').count());
  // asset elicottero, durata 24 h
  await page.selectOption('#asset','nh90');await page.selectOption('#dur','24');
  await page.waitForTimeout(200);
  console.log('--- NH90 24 h ---\n'+(await page.innerText('#vCard')).slice(0,700));
  console.log('--- finestre ---\n'+await page.innerText('#wins'));
  await page.screenshot({path:path.join(outDir,'desktop.png'),fullPage:true});
  // sintesi
  const sum=await page.evaluate(()=>window.__meteoOps.summary());console.log('--- SINTESI ---\n'+sum);
  // modifica limite → riclassifica
  await page.selectOption('#asset','shadow');await page.selectOption('#dur','6');
  await page.click('summary:has-text("Limiti operativi")');
  const before=await page.innerText('#vCard .big');
  await page.fill('input[data-a="shadow"][data-k="wind"]','200');await page.dispatchEvent('input[data-a="shadow"][data-k="wind"]','change');
  await page.fill('input[data-a="shadow"][data-k="gust"]','260');await page.dispatchEvent('input[data-a="shadow"][data-k="gust"]','change');
  await page.fill('input[data-a="shadow"][data-k="rain"]','50');await page.dispatchEvent('input[data-a="shadow"][data-k="rain"]','change');
  const after=await page.innerText('#vCard .big');console.log('Shadow prima/dopo aver alzato i limiti:',before,'/',after);
  // persistenza limiti
  await page.reload();const v=await page.inputValue('input[data-a="shadow"][data-k="wind"]');console.log('limite persistito dopo reload:',v);
  await page.click('summary:has-text("Limiti operativi")');await page.click('#btnReset');console.log('dopo ripristino:',await page.inputValue('input[data-a="shadow"][data-k="wind"]'));
  // coordinate e MGRS: niente geocoding
  const g0=calls.filter(c=>c.startsWith('geo')).length;
  await page.fill('#loc','43.7695, 11.2558');await page.click('#btnRun');await page.waitForTimeout(800);
  console.log('coordinate: chiamate geocoding aggiuntive =',calls.filter(c=>c.startsWith('geo')).length-g0,'| coordinate inviate:',calls.filter(c=>c.startsWith('forecast')).slice(-1)[0].match(/latitude=[^&]*&longitude=[^&]*/)[0]);
  await page.fill('#loc','32TQP8122248506');await page.click('#btnRun');await page.waitForTimeout(800);
  console.log('MGRS: coordinate inviate:',calls.filter(c=>c.startsWith('forecast')).slice(-1)[0].match(/latitude=[^&]*&longitude=[^&]*/)[0]);
  await page.click('summary:has-text("Impostazioni")');await page.selectOption('#prec','0');await page.click('#btnRun');await page.waitForTimeout(800);
  console.log('precisione esatta:',calls.filter(c=>c.startsWith('forecast')).slice(-1)[0].match(/latitude=[^&]*&longitude=[^&]*/)[0]);
  // località inesistente
  await page.fill('#loc','Firenze');await page.close();

  // ---------- assetti aggiunti dall'utente ----------
  const fails=[];const chk=(c,m)=>{if(!c)fails.push(m);console.log((c?'ok   ':'FAIL ')+m);};
  {
    const ctx0=await browser.newContext({viewport:{width:390,height:844}});
    page=await ctx0.newPage();page.on('pageerror',e=>errors.push('pageerror: '+e.message));
    await page.route('https://**/*',r=>r.abort());
    await page.goto(file);
    chk((await page.$$eval('#asset option',o=>o.length))===18,'menu: 18 assetti predefiniti');
    chk(!(await page.isVisible('#jsBanner')),'avviso nascosto quando il programma parte');
    await page.click('#btnAddAsset');
    chk(await page.isVisible('#addForm'),'modulo di aggiunta visibile');
    // validazione
    await page.click('#naSave');chk(/nome/i.test(await page.innerText('#naMsg')),'errore: nome mancante');
    await page.fill('#naName','UAV Prova X');await page.click('#naSave');chk(/almeno un limite/i.test(await page.innerText('#naMsg')),'errore: nessun limite');
    await page.fill('#na_wind','abc');await page.click('#naSave');chk(/non numerico/i.test(await page.innerText('#naMsg')),'errore: valore non numerico');
    await page.fill('#na_wind','-3');await page.click('#naSave');chk(/non valido/i.test(await page.innerText('#naMsg')),'errore: vento negativo');
    await page.fill('#na_wind','');await page.fill('#na_tmin','30');await page.fill('#na_tmax','10');await page.click('#naSave');chk(/inferiore/i.test(await page.innerText('#naMsg')),'errore: tmin >= tmax');
    await page.fill('#naName','nh90');await page.fill('#na_tmin','');await page.fill('#na_tmax','');await page.fill('#na_wind','10');await page.click('#naSave');chk(/già un assetto/i.test(await page.innerText('#naMsg')),'errore: nome già usato (anche con maiuscole diverse da "NH90")');
    // modello di partenza + virgola decimale
    await page.fill('#naName','UAV Prova X');
    await page.selectOption('#naFrom','bramor');
    chk((await page.inputValue('#na_wind'))==='23.3'&&(await page.inputValue('#na_tmin'))==='-25','il modello di partenza copia i limiti del Bramor');
    await page.fill('#na_wind','30,5');await page.fill('#na_gust','45');
    await page.click('#naSave');
    chk(!(await page.isVisible('#addForm')),'modulo chiuso dopo il salvataggio');
    chk((await page.$$eval('#asset option',o=>o.length))===19,'menu: 19 voci dopo l\'aggiunta');
    chk((await page.$eval('#asset',s=>s.options[s.selectedIndex].textContent))==='UAV Prova X (tuo)','il nuovo assetto è selezionato e marcato "(tuo)"');
    chk((await page.$eval('#asset',s=>s.options[s.selectedIndex].parentNode.label))==='UAV','il nuovo assetto sta nel gruppo UAV');
    const stored=JSON.parse(await page.evaluate(()=>localStorage.getItem('meteoOps.v2')));
    chk(stored.custom.length===1&&stored.custom[0].limits.wind===30.5&&stored.custom[0].limits.tmin===-25&&stored.custom[0].limits.gust===45,'localStorage contiene l\'assetto con i valori numerici');
    chk(!/Bramor/.test(stored.custom[0].name)&&/copiati da «Bramor/.test(stored.custom[0].note),'nota automatica con il modello di partenza');
    // analisi con l'assetto nuovo
    await ctx0.close();
  }
  {
    page=await open(390,844);
    await page.click('#btnAddAsset');await page.fill('#naName','UAV Prova X');await page.selectOption('#naFrom','bramor');await page.fill('#na_wind','30,5');await page.fill('#na_gust','45');await page.click('#naSave');
    await page.click('#btnRun');await page.waitForSelector('#results',{state:'visible',timeout:15000});await page.waitForTimeout(300);
    chk(/UAV Prova X/.test(await page.innerText('#vCard')),'l\'esito mostra l\'assetto nuovo');
    chk((await page.$$eval('#matrixWrap .lab',l=>l.map(x=>x.textContent))).includes('UAV Prova X'),'la matrice include l\'assetto nuovo');
    chk(/aggiunto dall'utente/.test(await page.evaluate(()=>window.__meteoOps.summary())),'la sintesi avverte che i limiti non sono verificati');
    chk(/\bU\b/.test(await page.innerText('#vCard')),'il marcatore U compare nei limiti dell\'esito');
    // persistenza
    await page.reload();
    chk((await page.$$eval('#asset option',o=>o.length))===19,'dopo il ricaricamento il menu ha ancora 19 voci (assetto "standing")');
    chk((await page.$eval('#asset',s=>s.options[s.selectedIndex].textContent))==='UAV Prova X (tuo)','dopo il ricaricamento resta selezionato l\'ultimo assetto');
    // modifica nella tabella: limite e nome
    await page.evaluate(()=>{for(const d of document.querySelectorAll('details'))d.open=true;});
    await page.fill('input[data-nm]','UAV Prova Y');await page.press('input[data-nm]','Tab');
    chk((await page.$eval('#asset',s=>s.options[s.selectedIndex].textContent))==='UAV Prova Y (tuo)','rinomina dalla tabella aggiorna il menu');
    await page.fill('input[data-k="rain"][data-a^="c"]','4');await page.press('input[data-k="rain"][data-a^="c"]','Tab');
    chk(JSON.parse(await page.evaluate(()=>localStorage.getItem('meteoOps.v2'))).custom[0].limits.rain===4,'modifica di un limite salvata');
    chk(!(await page.$eval('input[data-k="p24"][data-a^="c"]',i=>i.disabled)),'i campi p24/suolo non sono bloccati per gli assetti aggiunti');
    // esporta / importa
    await page.click('#btnExp');
    const txt=await page.inputValue('#exch');const ex=JSON.parse(txt);
    chk(ex.custom.length===1&&ex.custom[0].name==='UAV Prova Y'&&!('id' in ex.custom[0]),'esportazione: un assetto, senza id');
    chk(ex.windUnit==='kt'&&ex.custom[0].limits.wind===30.5,'esportazione in nodi, con unità dichiarata');
    // il ripristino conserva gli assetti aggiunti
    await page.click('#btnReset');
    chk((await page.$$eval('#asset option',o=>o.length))===19,'«Ripristina» non cancella gli assetti aggiunti');
    // eliminazione in due passaggi
    await page.click('button[data-del]');chk((await page.$$eval('#asset option',o=>o.length))===19,'primo clic su Elimina: non cancella ancora');
    await page.click('button[data-del]');
    chk((await page.$$eval('#asset option',o=>o.length))===18,'secondo clic: assetto eliminato dal menu');
    chk(JSON.parse(await page.evaluate(()=>localStorage.getItem('meteoOps.v2'))).custom.length===0,'eliminato anche da localStorage');
    // importazione del testo esportato, e di dati ostili
    await page.fill('#exch',txt);await page.click('#btnImp');
    chk((await page.$$eval('#asset option',o=>o.length))===19,'importazione ripristina l\'assetto');
    await page.click('#btnImp');chk(/saltati 1/.test(await page.innerText('#exMsg')),'importazione ripetuta: duplicato saltato');
    await page.fill('#exch',JSON.stringify({custom:[{name:'<img src=x onerror=window.__pwn=1>',cat:'UAV',limits:{wind:20}},{name:'ok2',cat:'XX',limits:{wind:1}},{name:'ok3',cat:'ELI',limits:{wind:'12'}},{name:'ok4',cat:'ELI',limits:{wind:1e12}},{name:'ok5',cat:'TERRA',limits:{rain:5,evil:1}}]}));
    await page.click('#btnImp');
    chk(/Importati 2, saltati 3/.test(await page.innerText('#exMsg')),'importazione ostile: accettati solo i dati validi');
    await page.evaluate(()=>{for(const d of document.querySelectorAll('details'))d.open=true;});
    await page.waitForTimeout(100);
    chk(!(await page.evaluate(()=>window.__pwn)),'nome con HTML non viene eseguito');
    chk((await page.$$eval('#limits tr',r=>r.length))>=20,'la tabella limiti include gli assetti importati');
    await page.fill('#exch','non è json');await page.click('#btnImp');chk(/JSON/.test(await page.innerText('#exMsg')),'importazione di testo non valido: messaggio chiaro');
    await page.close();
  }
  {   // memoria del browser non disponibile: l'app deve dirlo
    const c=await browser.newContext({viewport:{width:390,height:844}});page=await c.newPage();
    await page.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw new Error('storage bloccato');}});});
    page.on('pageerror',e=>errors.push('pageerror(storage): '+e.message));
    await page.goto(file);
    chk((await page.$$eval('#asset option',o=>o.length))===18,'senza localStorage il menu è comunque popolato');
    await page.click('#btnAddAsset');await page.fill('#naName','Solo sessione');await page.fill('#na_wind','10');await page.click('#naSave');
    chk(/non permette di salvarlo/.test(await page.innerText('#msg')),'senza localStorage l\'app avverte che l\'assetto non verrà salvato');
    await c.close();
  }
  {   // JavaScript spento (come in un'anteprima): l'avviso deve restare visibile
    const c=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});page=await c.newPage();
    await page.goto(file);
    chk(await page.isVisible('#jsBanner'),'senza JavaScript compare l\'avviso');
    chk((await page.$$eval('#asset option',o=>o.length))===0,'(il menu è vuoto, come sull\'iPhone)');
    await page.screenshot({path:path.join(outDir,'nojs.png')});
    await c.close();
  }
  {   // errore dentro un blocco di avvio: il resto deve funzionare e l'errore deve vedersi
    const c=await browser.newContext({viewport:{width:390,height:844}});page=await c.newPage();
    await page.addInitScript(()=>{const o=document.createElement.bind(document);document.createElement=function(t){if(String(t).toLowerCase()==='optgroup')throw new Error('prova-errore');return o(t);};});
    await page.route('https://**/*',r=>r.abort());
    await page.goto(file);
    chk(await page.isVisible('#jsBanner')&&/menu asset: prova-errore/.test(await page.innerText('#jsBanner')),'un errore di avvio compare nell\'avviso con il dettaglio');
    chk(await page.evaluate(()=>{try{document.getElementById('btnAddAsset').click();return document.getElementById('addForm').style.display==='block';}catch(e){return false;}}),'il resto dell\'app resta attivo dopo l\'errore');
    await c.close();
  }
  console.log(fails.length?('\nASSETTI PROPRI: '+fails.length+' FALLITI'):'\nASSETTI PROPRI: tutti i controlli superati');
  if(fails.length)process.exitCode=1;
  // ---------- PDF ----------
  {
    page=await open(1180,900);
    chk(!(await page.isVisible('#btnPdf')),'il pulsante PDF compare solo dopo l\'analisi');
    await page.click('#btnRun');await page.waitForSelector('#results',{state:'visible',timeout:15000});await page.waitForTimeout(300);
    const [dl]=await Promise.all([page.waitForEvent('download',{timeout:10000}),page.click('#btnPdf')]);
    const pdfPath=path.join(outDir,'report_desktop.pdf');await dl.saveAs(pdfPath);
    chk(/^MeteoOps_.*\.pdf$/.test(dl.suggestedFilename()),'download del PDF con nome sensato: '+dl.suggestedFilename());
    chk(await page.isVisible('#pdfLink a'),'collegamento di riserva visibile sotto i pulsanti');
    // condivisione (iOS): si simula navigator.share
    await page.addInitScript(()=>{window.__shared=null;navigator.canShare=()=>true;navigator.share=async d=>{window.__shared={n:d.files[0].name,t:d.files[0].type,s:d.files[0].size};};});
    await page.reload();await page.click('#btnRun');await page.waitForSelector('#results',{state:'visible',timeout:15000});await page.waitForTimeout(300);
    await page.click('#btnPdf');await page.waitForTimeout(300);
    const sh=await page.evaluate(()=>window.__shared);
    chk(sh&&sh.t==='application/pdf'&&sh.s>3000,'con la condivisione disponibile il PDF passa da navigator.share: '+JSON.stringify(sh));
    // asset aggiunto + finestra lunga: il PDF deve restare valido
    await page.selectOption('#hor','168');await page.click('#btnRun');await page.waitForTimeout(800);
    const [dl2]=await Promise.all([page.waitForEvent('download',{timeout:10000}),page.evaluate(()=>{navigator.canShare=undefined;document.getElementById('btnPdf').click();})]);
    await dl2.saveAs(path.join(outDir,'report_72h.pdf'));
    await page.close();
  }
  // ---------- ricerca online dei limiti (Wikipedia simulata) ----------
  {
    const RAVEN="The AeroVironment RQ-11 Raven is a small unmanned aerial vehicle. The Raven can operate in winds up to 20 knots and gusts of 25 knots. It operates in temperatures from −20 °C to +49 °C. Maximum speed is 81 km/h. The aircraft can fly in light rain up to 5 mm/h. <img src=x onerror=window.__pwn2=1> A wind tunnel test reached 60 knots.";
    const NOTHING="The Foo 3 is an aircraft. It has a range of 10 km and a service ceiling of 4500 m.";
    const wiki=async(p,mode)=>{
      await p.route('https://*.wikipedia.org/**',r=>{
        const u=new URL(r.request().url());
        if(mode==='down'){r.abort();return;}
        const q=u.searchParams.get('srsearch')||'',titles=u.searchParams.get('titles')||'';
        if(u.searchParams.get('list')==='search'){
          const hits=/raven/i.test(q)&&u.hostname.startsWith('en')?[{title:'AeroVironment RQ-11 Raven'}]:(/foo/i.test(q)&&u.hostname.startsWith('en')?[{title:'Foo 3'}]:[]);
          r.fulfill({json:{batchcomplete:'',query:{search:hits}}});return;}
        r.fulfill({json:{query:{pages:{'7':{pageid:7,title:titles,extract:/raven/i.test(titles)?RAVEN:NOTHING}}}}});
      });
    };
    page=await open(390,844);await wiki(page);
    await page.click('#btnRun');await page.waitForSelector('#results',{state:'visible',timeout:15000});
    await page.click('#btnAddAsset');
    await page.click('#naLook');chk(/almeno 3 caratteri/.test(await page.innerText('#naLookMsg')),'ricerca senza nome: messaggio');
    await page.fill('#naName','Zephyr Raven X');
    chk(/duckduckgo\.com\/\?q=Zephyr/.test(await page.getAttribute('#naWeb a','href')),'compare il collegamento alla ricerca web della scheda tecnica');
    await page.click('#naLook');await page.waitForSelector('#naApply',{timeout:8000});
    chk((await page.$$eval('#naHits option',o=>o.map(x=>x.textContent))).join()==='AeroVironment RQ-11 Raven (en)','trovata la pagina Wikipedia attesa');
    chk((await page.$$('#naProps input[data-p]')).length===5,'cinque proposte: vento, raffica, T min, T max, pioggia');
    chk(!(await page.evaluate(()=>window.__pwn2)),'il testo della pagina non viene eseguito come HTML');
    // deseleziona la pioggia
    await page.uncheck('#naProps input[data-p]:nth-of-type(1) >> nth=4');
    await page.click('#naApply');
    const v=await page.evaluate(()=>['wind','gust','tmin','tmax','rain'].map(k=>document.getElementById('na_'+k).value).join('|'));
    chk(v==='20|25|-20|49|','valori convertiti e inseriti (20 kn→20, 25 kn→25, −20/+49 °C), pioggia esclusa: '+v);
    chk(/Da Wikipedia \(en\)/.test(await page.inputValue('#naNote')),'la nota riporta la fonte Wikipedia');
    await page.evaluate(()=>document.getElementById('addForm').scrollIntoView());await page.screenshot({path:path.join(outDir,'lookup_mobile.png')});
    await page.fill('#naName','Zephyr Raven X');await page.click('#naSave');
    const st=JSON.parse(await page.evaluate(()=>localStorage.getItem('meteoOps.v2'))).custom[0];
    chk(st.limits.wind===20&&st.limits.gust===25&&st.limits.tmin===-20&&st.limits.tmax===49&&st.limits.rain===undefined,'assetto salvato con i valori proposti e confermati');
    // nessuna pagina / pagina senza limiti / rete assente
    await page.click('#btnAddAsset');await page.fill('#naName','Zzzzqq');await page.click('#naLook');await page.waitForFunction(()=>/Nessuna pagina/.test(document.getElementById('naLookMsg').textContent));
    chk(true,'nessuna pagina trovata: messaggio');
    await page.fill('#naName','Foo 3');await page.click('#naLook');await page.waitForSelector('#naProps p');
    chk(/non ho trovato limiti meteo/.test(await page.innerText('#naProps')),'pagina senza limiti meteo: messaggio onesto, nessuna proposta inventata');
    await page.close();
    page=await open(390,844);await wiki(page,'down');
    await page.click('#btnRun');await page.waitForSelector('#results',{state:'visible',timeout:15000});
    await page.click('#btnAddAsset');await page.fill('#naName','Zephyr Raven X');await page.click('#naLook');
    await page.waitForFunction(()=>/non riuscita/.test(document.getElementById('naLookMsg').textContent),null,{timeout:12000});
    chk(!(await page.$eval('#naLook',b=>b.disabled)),'rete assente: errore chiaro e pulsante di nuovo attivo');
    await page.close();
  }
  // ---------- ensemble non disponibile ----------
  process.env.ENS_FAIL='1';
  page=await open(1180,900);await page.click('#btnRun');await page.waitForSelector('#results',{state:'visible'});await page.waitForTimeout(300);
  console.log('--- ENSEMBLE KO ---\n'+(await page.innerText('#vCard')).slice(0,520));
  delete process.env.ENS_FAIL;await page.close();
  // ---------- suolo non disponibile ----------
  process.env.SOIL_FAIL='1';
  page=await open(1180,900);await page.selectOption('#asset','offroad');await page.click('#btnRun');await page.waitForSelector('#results',{state:'visible'});await page.waitForTimeout(300);
  console.log('--- SUOLO KO: messaggio ---\n'+await page.innerText('#msg'));
  console.log((await page.innerText('#vCard')).slice(0,600));
  delete process.env.SOIL_FAIL;await page.close();
  // ---------- errore di rete ----------
  page=await open(1180,900);
  await page.route('https://geocoding-api.open-meteo.com/**',r=>r.abort());
  await page.fill('#loc','Atlantide');await page.click('#btnRun');await page.waitForTimeout(600);console.log('--- RETE KO ---\n'+await page.innerText('#msg'));
  await page.close();
  // ---------- mobile + tema scuro ----------
  page=await open(390,844,'dark');await page.click('#btnRun');await page.waitForSelector('#results',{state:'visible'});await page.waitForTimeout(400);
  await page.screenshot({path:path.join(outDir,'mobile_dark.png'),fullPage:false});
  await page.evaluate(()=>document.getElementById('matrixWrap').scrollIntoView());await page.screenshot({path:path.join(outDir,'mobile_matrix.png')});
  await browser.close();
  console.log('\nERRORI JS/console:',errors.length?errors:'nessuno');
  console.log('chiamate di rete (campione):\n'+calls.slice(0,4).join('\n'));
})().catch(e=>{console.error('E2E FALLITO',e);process.exit(1);});
