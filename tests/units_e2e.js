/* unità del vento: migrazione dei salvataggi e delle esportazioni in km/h, m/s nei campi, nessun km/h a schermo, richieste in nodi */
const {chromium}=require('playwright'),path=require('path');const file='file://'+path.resolve(process.argv[2]),out=path.resolve(process.argv[3]),lang=process.argv[4]||'it';
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
  let bad=0;const chk=(c,m)=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+m);};
  const p=await (await b.newContext({viewport:{width:1280,height:900}})).newPage(),urls=[];p.on('pageerror',e=>chk(false,e.message));
  const t0=Math.floor(Date.now()/86400000)*86400-2*86400;
  await p.route('https://*.open-meteo.com/**',r=>{const u=new URL(r.request().url());if(/geocoding/.test(u.host))return r.fulfill({json:{results:[{name:'Siena',latitude:43.3,longitude:11.3,elevation:320}]}});
    const vars=u.searchParams.get('hourly').split(',');if(vars.includes('wind_speed_10m'))urls.push(u.searchParams.get('wind_speed_unit'));
    const n=24*18,h={time:Array.from({length:n},(_,i)=>t0+i*3600)},v={wind_speed_10m:18,wind_gusts_10m:24.5,temperature_2m:15,dew_point_2m:5,precipitation:0,weather_code:1,visibility:20000,surface_pressure:1013,cloud_cover_low:0,wind_direction_10m:290,is_day:1};
    for(const k of vars){h[k]=Array(n).fill(v[k]??0.2);if(/ensemble/.test(u.host))for(let m=1;m<=39;m++)h[k+'_member'+String(m).padStart(2,'0')]=h[k];}
    r.fulfill({json:{elevation:306,utc_offset_seconds:0,hourly_units:{wind_speed_10m:'kn',wind_gusts_10m:'kn'},hourly:h}});});
  await p.goto(file);
  await p.evaluate(()=>localStorage.setItem('meteoOps.v2',JSON.stringify({limits:{shadow:{wind:50,rain:3}},custom:[{id:'cabcd1234',cat:'UAV',name:'Vecchio',limits:{wind:37,gust:46.3,tmax:40}}],settings:{},last:'shadow'})));
  await p.reload();const val=(a,k)=>p.inputValue(`#limits input[data-a="${a}"][data-k="${k}"]`);
  chk(await val('shadow','wind')==='27'&&await val('shadow','rain')==='3','limite salvato 50 km/h → 27 kt, pioggia invariata');
  chk(await val('cabcd1234','wind')==='20'&&await val('cabcd1234','gust')==='25','assetto salvato in km/h convertito');
  await p.evaluate(()=>{for(const d of document.querySelectorAll('details'))d.open=true;});
  await p.fill('#limits input[data-a="shadow"][data-k="wind"]','30');
  chk(/15\.4 m\/s/.test(await p.evaluate(()=>document.querySelector('#limits input[data-a="shadow"][data-k="wind"]').closest('td').innerText)),'m/s aggiornati mentre si scrive');
  await p.press('#limits input[data-a="shadow"][data-k="wind"]','Tab');await p.reload();
  chk(await val('shadow','wind')==='30'&&await val('cabcd1234','wind')==='20','nessuna doppia conversione dopo salvataggio e ricarica');
  await p.evaluate(()=>{for(const d of document.querySelectorAll('details'))d.open=true;});
  await p.fill('#exch',JSON.stringify({meteoOps:2,custom:[{name:'Da vecchio file',cat:'UAV',limits:{wind:74}}]}));await p.click('#btnImp');
  chk(/km\/h/.test(await p.innerText('#exMsg')),'importazione vecchia: avviso di conversione');
  await p.fill('#exch',JSON.stringify({meteoOps:3,windUnit:'kt',custom:[{name:'Da nuovo file',cat:'UAV',limits:{wind:41}}]}));await p.click('#btnImp');
  const w=await p.evaluate(()=>JSON.parse(localStorage.getItem('meteoOps.v2')).custom.map(c=>c.limits.wind));chk(w.join()==='20,40,41','importazioni: vecchia convertita, nuova invariata: '+w);
  await p.click('#btnAddAsset');await p.fill('#na_wind','12,5');chk(/6\.4 m\/s/.test(await p.innerText('#ms_wind')),'modulo: m/s accanto ai nodi');
  await p.selectOption('#naFrom','bramor');chk(/12\.0 m\/s/.test(await p.innerText('#ms_wind')),'modello Bramor: 12,0 m/s');
  await p.screenshot({path:path.join(out,`units_form_${lang}.png`)});await p.click('#btnAddAsset');
  await p.fill('#loc','Siena');await p.selectOption('#asset','nh90');await p.click('#btnRun');await p.waitForSelector('#results',{state:'visible'});await p.waitForTimeout(400);
  chk(urls.length===2&&urls.every(u=>u==='kn'),'richieste in nodi: '+urls);
  chk(/18\.0 kt \(9\.3 m\/s\)/.test(await p.innerText('#hourly'))&&/24\.5 kt \(12\.6 m\/s\)/.test(await p.innerText('#hourly')),'tabella oraria in kt (m/s)');
  const lines=(await p.evaluate(()=>{document.getElementById('exMsg').textContent='';return document.body.innerText;})).split('\n').filter(l=>/km\/h/.test(l)&&!/nella fonte|in the source/.test(l));
  chk(!lines.length,'nessun km/h a schermo, salvo le citazioni delle fonti '+lines.join('|').slice(0,300));
  await p.screenshot({path:path.join(out,`units_full_${lang}.png`),fullPage:true});
  const [d]=await Promise.all([p.waitForEvent('download'),p.click('#btnPdf')]);await d.saveAs(path.join(out,`units_${lang}.pdf`));
  await b.close();console.log(bad?`${bad} FAIL`:'tutto ok');process.exit(bad?1:0);
})();
