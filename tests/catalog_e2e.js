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
  const LG=process.argv[4]||'it';const en=LG==='en';
  const fails=[];const chk=(c,m)=>{if(!c){fails.push(m);console.log('FAIL:',m);}else console.log('ok  :',m);};
  const IT=/\b(il|lo|la|gli|del|della|dei|delle|che|con|una|uno|nel|nella|sono|dati|valore|valori|limite|limiti|vento|pioggia|assetto|assetti|finestra|nessun\w*|oppure|quando|più|già|può|deve|nome|salva\w*|elimina\w*|premi|errore|previsione|esito|metodo|probabilità|luogo|località|costruttore|indicazione|indiretta|selezionalo|alternativo|velivolo|diverso|trasferibili|varianti|scheda|produce|catalogo)\b|[àèéìòù]/gi;
  let wikiCalls=0;
  const page=await open(390,844);
  await page.route('https://*.wikipedia.org/**',r=>{wikiCalls++;r.fulfill({json:{query:{search:[]}}});});
  const opt=await page.$$eval('#asset optgroup',g=>g.map(x=>[x.label,[...x.querySelectorAll('option')].map(o=>o.textContent)]));
  const uav=opt.find(g=>/UAV/.test(g[0]));chk(uav&&uav[1].includes('JUMP 20'),'JUMP 20 è nel menu, gruppo UAV: '+(uav&&uav[1].join(' | ')));
  await page.selectOption('#asset',{label:'JUMP 20'});
  // tabella dei limiti
  await page.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));await page.waitForTimeout(200);
  const row=await page.evaluate(()=>{const r=[...document.querySelectorAll('#limits tbody tr')].find(x=>x.cells[0].textContent.trim()==='JUMP 20');if(!r)return null;
    const o={};r.querySelectorAll('input[data-k]').forEach(i=>{const t=i.parentNode.querySelector('.tier');o[i.dataset.k]=[i.value,t?t.textContent.trim():''];});return o;});
  chk(row&&row.da.join()==='5180,A','quota densità 5180 m, livello A: '+JSON.stringify(row&&row.da));
  chk(row&&row.wind.join()==='20,C','vento 20 kt, livello C (condizione dimostrata): '+JSON.stringify(row&&row.wind));
  chk(row&&row.gust.join()==='20,‡','raffica 20 kt, livello D (‡): '+JSON.stringify(row&&row.gust));
  chk(row&&row.tmin[0]===''&&row.tmax[0]==='','temperature non pubblicate: campi vuoti, nessun valore inventato');
  // fonti
  const src=await page.evaluate(()=>{const it=[...document.querySelectorAll('#limSrc .srcitem')].find(x=>x.querySelector('b').textContent==='JUMP 20');return it?{t:it.innerText,links:[...it.querySelectorAll('a')].map(a=>a.href),tiers:[...it.querySelectorAll('.tier')].map(x=>x.textContent.trim())}:null;});
  chk(src&&src.links.length===5&&src.links.every(h=>/^https:\/\/(www\.)?avinc\.com\//.test(h)),'5 fonti AeroVironment con collegamento: '+(src&&src.links.length));
  chk(src&&src.t.includes(en?'Manufacturer: AeroVironment':'Costruttore: AeroVironment'),'costruttore indicato');
  chk(src&&/JUMP 20-X/.test(src.t),'la nota cita i velivoli fratelli');
  if(en){const bad=(src.t.match(IT)||[]);chk(bad.length===0,'fonti e nota in inglese: '+bad.join(','));}
  // modulo nuovo assetto: nomi alternativi e fratelli
  await page.click('#btnAddAsset');
  const web=async n=>{await page.fill('#naName',n);return page.innerText('#naWeb');};
  let t=await web('Jump-20');chk(new RegExp(en?'Already present: JUMP 20':'Già presente: JUMP 20').test(t),'«Jump-20» riconosciuto come JUMP 20: '+t.slice(0,60));
  t=await web('VTOL JUMP 20');chk(/\(.*(alternative|alternativo)/.test(t),'«VTOL JUMP 20»: nome alternativo');
  t=await web('JUMP 20-X');chk(new RegExp(en?'different aircraft':'velivolo diverso').test(t),'«JUMP 20-X»: avviso velivolo diverso');
  const lk=await page.$$eval('#naWeb a',a=>a.map(x=>x.textContent));chk(lk.includes('JUMP 20-X')&&lk.includes('JUMP20X')&&lk.includes('JUMP 20 X'),'varianti di ricerca per il fratello: '+lk.join(' | '));
  t=await web('Puma3');const lk2=await page.$$eval('#naWeb a',a=>a.map(x=>x.textContent));chk(['Puma3','Puma 3','Puma-3'].every(v=>lk2.includes(v)),'varianti di ricerca per un nome nuovo: '+lk2.join(' | '));
  const q=await page.$$eval('#naWeb a',a=>a.map(x=>decodeURIComponent(x.href)));chk(q.every(h=>/^https:\/\/duckduckgo\.com\/\?q=/.test(h)),'collegamenti di ricerca validi');
  await page.fill('#naName','jump20');await page.click('#naLook');await page.waitForTimeout(400);
  chk(wikiCalls===0&&new RegExp(en?'Already in the catalogue':'Già nel catalogo').test(await page.innerText('#naLookMsg')),'la ricerca online non parte per un mezzo già in catalogo (richieste Wikipedia: '+wikiCalls+')');
  await page.fill('#naName','JUMP20');await page.fill('#na_wind','30');await page.click('#naSave');
  chk(new RegExp(en?'already exists as “JUMP 20”':'Esiste già come «JUMP 20»').test(await page.innerText('#naMsg')),'salvataggio bloccato come duplicato: '+(await page.innerText('#naMsg')));
  await page.fill('#naName','JUMP 20-X');await page.fill('#na_wind','30');await page.click('#naSave');await page.waitForTimeout(300);
  chk((await page.$$eval('#asset option',o=>o.map(x=>x.textContent))).some(x=>x.startsWith('JUMP 20-X')),'il fratello può essere aggiunto come mezzo a sé');
  // modifica, persistenza e ripristino
  await page.evaluate(()=>document.querySelectorAll('details').forEach(d=>d.open=true));
  await page.fill('#limits input[data-a="jump20"][data-k="wind"]','30');await page.dispatchEvent('#limits input[data-a="jump20"][data-k="wind"]','change');
  let tw=await page.evaluate(()=>document.querySelector('#limits input[data-a="jump20"][data-k="wind"]').parentNode.querySelector('.tier').textContent.trim());chk(tw==='U','dopo la modifica il livello diventa U');
  await page.reload();await page.waitForTimeout(300);
  const after=await page.evaluate(()=>{const i=document.querySelector('#limits input[data-a="jump20"][data-k="wind"]');return [i.value,i.parentNode.querySelector('.tier').textContent.trim()];});chk(after.join()==='30,U','la modifica persiste dopo il ricaricamento');
  await page.evaluate(()=>{document.getElementById('btnReset').click();});await page.waitForTimeout(300);
  const rst=await page.evaluate(()=>{const i=document.querySelector('#limits input[data-a="jump20"][data-k="wind"]');return [i.value,i.parentNode.querySelector('.tier').textContent.trim()];});chk(rst.join()==='20,C','«Ripristina» riporta il valore del catalogo (20, C)');
  chk((await page.$$eval('#asset option',o=>o.map(x=>x.textContent))).some(x=>x.startsWith('JUMP 20-X')),'«Ripristina» non cancella gli assetti aggiunti');
  // analisi e PDF
  await page.selectOption('#asset',{label:'JUMP 20'});await page.click('#btnRun');await page.waitForSelector('#results',{state:'visible',timeout:15000});await page.waitForTimeout(400);
  chk(/JUMP 20/.test(await page.innerText('#results')),'analisi eseguita sul JUMP 20');
  await page.evaluate(()=>{navigator.canShare=undefined;});
  const [dl]=await Promise.all([page.waitForEvent('download',{timeout:10000}),page.click('#btnPdf')]);
  const pp=path.join(outDir,'report_jump20_'+LG+'.pdf');await dl.saveAs(pp);
  const txt=require('child_process').execFileSync('pdftotext',['-layout',pp,'-'],{encoding:'utf8'});
  chk(/5180/.test(txt)&&/20 kt \(10\.3 m\/s\)/.test(txt)&&!/km\/h/.test(txt),'il PDF riporta i limiti del JUMP 20');
  chk(new RegExp(en?'indirect indication':'indicazione indiretta').test(txt),'il PDF spiega il livello C');
  if(en)chk(!(txt.match(IT)||[]).length,'PDF senza italiano: '+(txt.match(IT)||[]).join(','));
  chk(errors.every(e=>/ERR_FAILED|Failed to load/.test(e)),'nessun errore di pagina: '+errors.join(' || '));
  await browser.close();
  console.log(fails.length?`\nCATALOGO ${LG}: ${fails.length} FALLITI`:`\nCATALOGO ${LG}: tutti i controlli superati`);process.exit(fails.length?1:0);
})();
