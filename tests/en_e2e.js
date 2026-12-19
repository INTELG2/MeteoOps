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
  const fails=[];const chk=(c,m)=>{if(!c){fails.push(m);console.log('FAIL:',m);}else console.log('ok  :',m);};
  const IT=/\b(il|lo|la|gli|del|della|dei|delle|che|con|una|uno|nel|nella|sono|dati|valore|valori|limite|limiti|vento|pioggia|nuvol\w*|assetto|assetti|finestra|finestre|scheda|nessun\w*|oppure|quando|più|già|può|deve|questo|questa|nome|salva\w*|elimina\w*|esporta\w*|importa\w*|aggiung\w*|cerca\w*|apri|scarica\w*|premi|usa|scegli|tocca|rete|errore|prova|scrivi|inserisci\w*|costruttore|fonte|fonti|previsione|previsioni|esito|metodo|avvertenze|probabilità|membri|luogo|località|inizio|durata|prudente|affidabilità|assente|presente|libera|sereno|temporale|neve|nebbia|rovesci|gelata|ore|ora|marginale|verde|giallo|rosso)\b|[àèéìòù]/gi;
  const seen=new Set();
  const scan=async(page,label)=>{
    const t=await page.evaluate(()=>{const out=[];document.querySelectorAll('body *').forEach(e=>{if(e.closest('script,style'))return;
      for(const n of e.childNodes)if(n.nodeType===3&&n.textContent.trim())out.push(n.textContent.trim());
      ['placeholder','title','aria-label','value'].forEach(a=>{if(e.hasAttribute&&e.hasAttribute(a)&&e.tagName!=='OPTION'&&!(e.tagName==='INPUT'&&a==='value'))out.push(e.getAttribute(a));});});return out;});
    const bad=[];for(const s of t){const m=s.match(IT);if(m&&!seen.has(s)){seen.add(s);bad.push(s.slice(0,120)+'  <'+[...new Set(m)].join(',')+'>');}}
    chk(bad.length===0,'testo visibile senza italiano ['+label+']'+(bad.length?'\n   '+bad.join('\n   '):''));
  };
  const RAVEN="The AeroVironment Zephyr Raven X is a small unmanned aerial vehicle. The Raven can operate in winds up to 20 knots and gusts of 25 knots. It operates in temperatures from −20 °C to +49 °C.";
  const wiki=async(p,mode)=>{await p.route('https://*.wikipedia.org/**',r=>{const u=new URL(r.request().url());
    if(mode==='down'){r.abort();return;}
    const q=u.searchParams.get('srsearch')||'',titles=u.searchParams.get('titles')||'';
    if(u.searchParams.get('list')==='search'){const hits=/raven/i.test(q)&&u.hostname.startsWith('en')?[{title:'AeroVironment Zephyr Raven X'}]:(/foo/i.test(q)&&u.hostname.startsWith('en')?[{title:'Foo 3'}]:[]);r.fulfill({json:{batchcomplete:'',query:{search:hits}}});return;}
    r.fulfill({json:{query:{pages:{'7':{pageid:7,title:titles,extract:/raven/i.test(titles)?RAVEN:'The Foo 3 is an aircraft. It has a range of 10 km.'}}}}});});};
  // --- avvio e analisi
  let page=await open(390,844);await wiki(page);
  chk(await page.evaluate(()=>document.documentElement.lang)==='en','html lang=en');
  chk(!(await page.isVisible('#jsBanner')),'banner di avvio nascosto');
  await scan(page,'avvio');
  await page.fill('#loc','Florence');await page.click('#btnRun');
  await page.waitForSelector('#results',{state:'visible',timeout:15000});await page.waitForTimeout(400);
  chk(/language=en/.test(calls.find(c=>c.startsWith('geo'))||''),'geocoding richiesto con language=en');
  const verd=await page.innerText('#results');chk(/Outcome/.test(verd)&&/(GREEN|YELLOW|RED)/.test(verd),'esito in inglese: '+verd.slice(0,70).replace(/\n/g,' | '));
  await scan(page,'risultati');
  // dettagli aperti
  await page.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));await page.waitForTimeout(200);
  await scan(page,'limiti e metodo');
  // sintesi
  const sum=await page.evaluate(()=>window.__meteoOps.summary());
  chk(!(sum.match(IT)),'sintesi senza italiano: '+(sum.match(IT)||[]).join(',')+' | '+sum.slice(0,80).replace(/\n/g,' '));
  console.log(sum);
  // orizzonte oltre i dati + finestra
  await page.selectOption('#hor','168');await page.click('#btnRun');await page.waitForTimeout(900);await scan(page,'168 h');
  // asset
  await page.click('#btnAddAsset');await scan(page,'form assetto');
  await page.click('#naSave');chk(/Enter the asset name/.test(await page.innerText('#naMsg')||''),'salvataggio senza nome: messaggio in inglese');
  await page.click('#naLook');chk(/at least 3 characters/.test(await page.innerText('#naLookMsg')),'ricerca senza nome: messaggio');
  await page.fill('#naName','Zephyr Raven X');await page.click('#naLook');await page.waitForSelector('#naApply',{timeout:8000});await scan(page,'proposte');
  chk(/Proposals found/.test(await page.innerText('#naProps')),'proposte in inglese');
  await page.click('#naApply');
  const v=await page.evaluate(()=>['wind','gust','tmin','tmax'].map(k=>document.getElementById('na_'+k).value).join('|'));
  chk(v==='20|25|-20|49','valori convertiti: '+v);
  chk(/From Wikipedia \(en\)/.test(await page.inputValue('#naNote')),'nota "From Wikipedia"');
  await page.click('#naSave');await page.waitForTimeout(300);await scan(page,'dopo il salvataggio');
  await page.click('#btnAddAsset');await page.fill('#naName','Zzzzqq');await page.click('#naLook');
  await page.waitForFunction(()=>/No page found/.test(document.getElementById('naLookMsg').textContent),null,{timeout:8000});chk(true,'nessuna pagina: messaggio in inglese');
  await page.fill('#naName','Foo 3');await page.click('#naLook');await page.waitForSelector('#naProps p');
  chk(/No numerical weather limits/.test(await page.innerText('#naProps')),'pagina senza limiti: messaggio in inglese');
  // esporta/importa
  await page.click('#btnExp');await page.waitForTimeout(200);chk(/Text (copied|ready)/.test(await page.innerText('#exMsg')),'esporta: '+(await page.innerText('#exMsg')));
  await page.fill('#exch','nonsense');await page.click('#btnImp');chk(/not valid JSON/.test(await page.innerText('#exMsg')),'importa testo non valido: '+(await page.innerText('#exMsg')));
  // PDF
  const [dl]=await Promise.all([page.waitForEvent('download',{timeout:10000}),page.evaluate(()=>{navigator.canShare=undefined;document.getElementById('btnPdf').click();})]);
  await dl.saveAs(path.join(outDir,'report_en.pdf'));chk(/^MeteoOps_.*\.pdf$/.test(dl.suggestedFilename()),'PDF scaricato: '+dl.suggestedFilename());
  await scan(page,'dopo il PDF');
  // eliminazione e limiti
  await page.evaluate(()=>{document.querySelectorAll('details').forEach(d=>d.open=true);});
  chk((await page.$$('button[data-del]')).length>=1,'pulsante Delete presente');
  chk(/Delete/.test(await page.innerText('button[data-del]')),'pulsante "Delete"');
  // rete assente
  chk(errors.length===0,'nessun errore di pagina/console (flusso normale): '+errors.join(' || '));
  await page.close();errors.length=0;
  const p2=await open(390,844);await wiki(p2,'down');await p2.click('#btnAddAsset');await p2.fill('#naName','Zephyr Raven X');await p2.click('#naLook');
  await p2.waitForFunction(()=>/failed/.test(document.getElementById('naLookMsg').textContent),null,{timeout:12000});chk(true,'rete assente: '+(await p2.innerText('#naLookMsg')));await scan(p2,'rete assente');
  // errori di analisi
  await p2.fill('#loc','');await p2.click('#btnRun');await p2.waitForTimeout(300);chk(/Enter a location/.test(await p2.innerText('#msg')),'località vuota: '+(await p2.innerText('#msg')));
  chk(errors.every(e=>/ERR_FAILED/.test(e)),'solo gli errori di rete attesi (richieste Wikipedia bloccate): '+errors.join(' || '));
  await browser.close();
  console.log(fails.length?('\nEN: '+fails.length+' FALLITI'):'\nEN: tutti i controlli superati');process.exit(fails.length?1:0);
})();
