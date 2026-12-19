// Esito ROSSO con previsione principale verde: spiegazione, parametri che pesano sull'ensemble, avviso di discordanza.
// uso: node ens_e2e.js <html> <outDir> [it|en]
const {chromium}=require('playwright');const path=require('path');
const file='file://'+path.resolve(process.argv[2]);const outDir=process.argv[3];const lang=process.argv[4]||'it';
const now=Math.floor(Date.now()/1000),day0=Math.floor(now/86400)*86400;
function base(days){const t0=day0-2*86400,n=(days+2)*24,time=[];for(let i=0;i<n;i++)time.push(t0+i*3600);return {time,n};}
const calmDet={temperature_2m:()=>15,dew_point_2m:()=>8,precipitation:()=>0,weather_code:()=>1,surface_pressure:()=>1013,cloud_cover_low:()=>10,visibility:()=>24000,wind_speed_10m:()=>8,wind_direction_10m:()=>200,wind_gusts_10m:()=>12,cape:()=>100,freezing_level_height:()=>3200,is_day:()=>1};
function det(days,vars){const {time,n}=base(days),h={time};for(const v of vars)if(calmDet[v])h[v]=Array.from({length:n},()=>calmDet[v]());return {latitude:43.8,longitude:11.3,elevation:56,utc_offset_seconds:0,timezone:'GMT',timezone_abbreviation:'GMT',hourly_units:{wind_speed_10m:'km/h',wind_gusts_10m:'km/h'},hourly:h};}
function ens(days,vars,storm){
  const {time,n}=base(days),h={time};
  for(const v of vars){h[v]=Array.from({length:n},()=>calmDet[v]?calmDet[v]():0);
    for(let m=1;m<=40;m++){const k=String(m).padStart(2,'0'),hot=storm&&m<=30;
      h[v+'_member'+k]=Array.from({length:n},()=>v==='wind_gusts_10m'?(hot?50+m%5:12):v==='wind_speed_10m'?(hot?30:8):calmDet[v]());}}
  return {latitude:43.8,longitude:11.3,hourly_units:{wind_speed_10m:'km/h',wind_gusts_10m:'km/h'},hourly:h};
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
  const fails=[],errors=[];const chk=(c,m)=>{if(!c)fails.push(m);console.log((c?'ok   ':'FAIL ')+m);};
  async function run(storm){
    const ctx=await browser.newContext({viewport:{width:390,height:844}});const page=await ctx.newPage();
    page.on('pageerror',e=>errors.push('pageerror: '+e.message));
    await page.route('https://geocoding-api.open-meteo.com/**',r=>r.fulfill({json:{results:[{name:'Firenze',latitude:43.77925,longitude:11.24626,country:'Italia',admin1:'Toscana',elevation:50}]}}));
    await page.route('https://api.open-meteo.com/**',r=>{const u=new URL(r.request().url());r.fulfill({json:det(+u.searchParams.get('forecast_days'),(u.searchParams.get('hourly')||'').split(','))});});
    await page.route('https://ensemble-api.open-meteo.com/**',r=>{const u=new URL(r.request().url());r.fulfill({json:ens(+u.searchParams.get('forecast_days'),(u.searchParams.get('hourly')||'').split(','),storm)});});
    await page.goto(file);await page.fill('#loc','Firenze');await page.selectOption('#asset','jump20');
    await page.click('#btnRun');await page.waitForSelector('#results',{state:'visible',timeout:15000});await page.waitForTimeout(400);
    const card=await page.innerText('#vCard'),mat=await page.innerText('#matrixWrap').catch(()=>''),sum=await page.evaluate(()=>window.__meteoOps.summary());
    const note=await page.evaluate(()=>[...document.querySelectorAll('.card')].map(c=>c.innerText).join('\n'));
    return {page,card,sum,note,big:await page.innerText('#vCard .big')};
  }
  const T=lang==='en'?{red:/RED/,main:/main forecast is GREEN/i,why:/Outcome RED – NO GO even though the main forecast is GREEN – GO/,drv:/Parameters driving the ensemble/,med:/median/,warn:/Strong disagreement/,cell:/members: median/,noens:/without the ensemble/,sumWhy:/Outcome RED – NO GO even though/}
                       :{red:/ROSSO/,main:/previsione principale è VERDE/,why:/Esito ROSSO – NO GO anche se la previsione principale è VERDE – GO/,drv:/Parametri che pesano sull’ensemble/,med:/mediana/,warn:/Forte discordanza/,cell:/membri: mediana/,noens:/senza ensemble/,sumWhy:/Esito ROSSO – NO GO anche se/};
  // --- ensemble discordante
  let r=await run(true);
  console.log(r.card.slice(0,1400));
  chk(T.red.test(r.big),'esito finale rosso');
  chk(T.why.test(r.card),'spiega perché rosso con previsione principale verde');
  chk(T.drv.test(r.card)&&T.med.test(r.card),'elenca i parametri che pesano con mediana dei membri');
  chk(/Gust|Raffic/i.test((r.card.match(new RegExp(T.drv.source+'[\\s\\S]{0,300}'))||[''])[0]),'il parametro citato è la raffica');
  chk(T.warn.test(r.card),'avviso di forte discordanza');
  chk(T.cell.test(r.card),'cella P(superamento) con mediana/p90 dei membri');
  chk(T.noens.test(r.note),'nota della matrice: solo previsione principale');
  chk(T.sumWhy.test(r.sum)&&T.drv.test(r.sum),'sintesi per il briefing con spiegazione e parametri');
  {const [dl]=await Promise.all([r.page.waitForEvent('download',{timeout:10000}),r.page.click('#btnPdf')]);const pp=path.join(outDir,`ens_storm_${lang}.pdf`);await dl.saveAs(pp);
   const txt=require('child_process').execFileSync('pdftotext',['-layout',pp,'-']).toString().replace(/\s+/g,' ');
   chk(T.sumWhy.test(txt)&&/Ensemble – (Raffica|Gust)/.test(txt)&&T.med.test(txt),'PDF: spiegazione dell’esito e parametri che pesano');}
  await r.page.screenshot({path:path.join(outDir,`ens_storm_${lang}.png`),fullPage:true});await r.page.context().close();
  // --- ensemble tranquillo: nessun messaggio
  r=await run(false);
  chk(!T.warn.test(r.card)&&!T.why.test(r.card)&&!T.drv.test(r.card)&&!T.cell.test(r.card),'controllo: ensemble calmo → nessuna spiegazione né avviso');
  chk(/VERDE|GREEN/.test(r.big),'controllo: esito verde');
  await r.page.context().close();
  chk(errors.length===0,'nessun errore JS '+errors.join(' | '));
  await browser.close();console.log(fails.length?'FALLITI '+fails.length:'TUTTO OK');process.exit(fails.length?1:0);
})();
