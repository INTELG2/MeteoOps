const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync(process.argv[2],'utf8');
const src=html.match(/<script id="core">([\s\S]*?)<\/script>/)[1];
const sandbox={module:{exports:{}},console};vm.createContext(sandbox);vm.runInContext(src,sandbox);
const C=sandbox.module.exports;
let pass=0;const t=(name,fn)=>{try{fn();pass++;console.log('ok  ',name);}catch(e){console.log('FAIL',name,'\n    ',e.message);process.exitCode=1;}};
const hav=(a,b,c,d)=>{const R=6371008.8,r=Math.PI/180,dl=(c-a)*r,dn=(d-b)*r;const x=Math.sin(dl/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(x));};

/* ---- coordinate ---- */
t('UTM: 45N 9E -> E 500000, N 4982950',()=>{const u=C.latLonToUTM(45,9);assert.strictEqual(u.zone,32);assert(Math.abs(u.E-500000)<0.01);assert(Math.abs(u.N-4982950.4)<0.5,u.N);});
t('UTM: Torre Eiffel 31U 448251 5411932',()=>{const u=C.latLonToUTM(48.858222,2.2945);assert.strictEqual(u.zone,31);assert(Math.abs(u.E-448251)<6,u.E);assert(Math.abs(u.N-5411932)<6,u.N);});
t('MGRS: Torre Eiffel',()=>{const m=C.latLonToMGRS(48.858222,2.2945);assert(m.startsWith('31UDQ'),m);console.log('     ',m);});
t('MGRS round trip, 20000 punti casuali',()=>{
  let max=0,seed=12345;const rnd=()=>{seed=(seed*1664525+1013904223)%4294967296;return seed/4294967296;};
  for(let i=0;i<20000;i++){
    const lat=-79.9+rnd()*163.8,lon=-179.99+rnd()*359.98;
    const m=C.latLonToMGRS(lat,lon,5);const r=C.parseMGRS(m);
    assert(r,'parse '+m);const d=hav(lat,lon,r.lat,r.lon);max=Math.max(max,d);
    assert(d<2.5,`${lat},${lon} ${m} -> ${r.lat},${r.lon} d=${d}`);
  }
  console.log('      errore massimo (m):',max.toFixed(2));
});
t('MGRS: eccezioni Norvegia/Svalbard e bordi di banda',()=>{
  for(const [lat,lon] of [[60.2,5.3],[62,7],[78.2,15.6],[75,5],[73,35],[-0.001,0.5],[0.001,0.5],[-45.9999,100],[71.9999,12],[72.0001,12],[-79.99,30],[83.9,60]]){
    const m=C.latLonToMGRS(lat,lon,5);const r=C.parseMGRS(m);assert(r,m);assert(hav(lat,lon,r.lat,r.lon)<2.5,`${lat},${lon} ${m}`);}
});
t('MGRS: formati con spazi, minuscole, precisione ridotta',()=>{
  const a=C.parseMGRS('32T QP 81222 48506'),b=C.parseMGRS('32tqp8122248506'),c=C.parseMGRS('32TQP8148');
  assert(a&&b&&c);assert(hav(a.lat,a.lon,b.lat,b.lon)<0.01);assert(hav(a.lat,a.lon,c.lat,c.lon)<1500);
  console.log('      32TQP8122248506 ->',a.lat.toFixed(5),a.lon.toFixed(5));
});
t('MGRS: input non validi',()=>{for(const s of ['Firenze','32TQP812','99TQP1111','32IQP1111','43.7695, 11.2558','']) assert.strictEqual(C.parseMGRS(s),null,s);});
t('Coordinate: decimali, virgola decimale, DMS, gradi e minuti, emisferi, ordine',()=>{
  const eq=(s,la,lo)=>{const r=C.parseLatLon(s);assert(r,'null per '+s);assert(Math.abs(r.lat-la)<1e-4&&Math.abs(r.lon-lo)<1e-4,`${s} -> ${r.lat},${r.lon}`);};
  eq('43.7695, 11.2558',43.7695,11.2558);eq('43,7695 11,2558',43.7695,11.2558);eq('43.7695 11.2558',43.7695,11.2558);
  eq('-33.86, 151.2',-33.86,151.2);eq('43°46\'10"N 11°15\'20"E',43+46/60+10/3600,11+15/60+20/3600);
  eq('N 43 46.17 E 11 15.35',43+46.17/60,11+15.35/60);eq('11.2558E 43.7695N',43.7695,11.2558);eq('34.05 S 18.4 E',-34.05,18.4);eq('40.7 N 74.0 W',40.7,-74);
});
t('Coordinate: input non validi',()=>{for(const s of ['Firenze','91, 10','10, 181','12.5','Roma 41.9 12.5','']) assert.strictEqual(C.parseLatLon(s),null,s);});

/* ---- valutazione ---- */
const A=C.defaultAssets();const get=id=>A.find(a=>a.id===id);
const H=(o)=>Object.assign({t:0,temp:15,td:5,pr:0,code:1,ps:1013.25,cl:10,vis:20000,wind:5,dir:180,gust:8,cape:0,frz:3000,soil:null,p24:0},o);
t('Shadow: verde / giallo / rosso sul vento (limite 20 kt)',()=>{
  const a=get('shadow');assert.strictEqual(C.evalHour(a,H({wind:11,gust:13})).status,0);
  assert.strictEqual(C.evalHour(a,H({wind:16,gust:19})).status,1);   // > 75% del limite
  assert.strictEqual(C.evalHour(a,H({wind:20.5,gust:22})).status,2);
});
t('Raffica: limite = 1,3 × vento medio, rosso se superato anche con vento medio basso',()=>{
  const a=get('shadow');assert.strictEqual(a.gust,26);const ev=C.evalHour(a,H({wind:5,gust:32}));assert.strictEqual(ev.status,2);assert(ev.checks.find(c=>c.id==='gust'&&c.status===2));
});
t('Pioggia: giallo oltre il 75% del limite, rosso oltre il limite (UAV 2 mm/h)',()=>{
  const a=get('shadow');assert.strictEqual(C.evalHour(a,H({pr:1.6})).status,1);assert.strictEqual(C.evalHour(a,H({pr:2.1})).status,2);
});
t('Temporale: rosso per aerei, giallo per manovra terrestre',()=>{
  assert.strictEqual(C.evalHour(get('nh90'),H({code:95})).status,2);assert.strictEqual(C.evalHour(get('offroad'),H({code:95})).status,1);
});
t('Pioggia che gela: rosso per gli aviolanci',()=>{assert.strictEqual(C.evalHour(get('lpers'),H({code:66})).status,2);});
t('Visibilità e base nubi',()=>{
  const a=get('nh90');assert.strictEqual(C.evalHour(a,H({vis:1000})).status,2);assert.strictEqual(C.evalHour(a,H({vis:2000})).status,1);
  assert.strictEqual(C.evalHour(a,H({cl:90,temp:10,td:9.5})).status,2); // base ~62 m
  assert.strictEqual(C.evalHour(a,H({cl:20,temp:10,td:9.5})).status,0); // nuvolosità bassa < 50%: nessun vincolo
});
t('Manovra terrestre: temperatura, pioggia 24 h, suolo (valori originali: -10/40 °C, 10 mm/h)',()=>{
  const a=get('offroad');assert.strictEqual(C.evalHour(a,H({temp:41})).status,2);assert.strictEqual(C.evalHour(a,H({temp:-11})).status,2);assert.strictEqual(C.evalHour(a,H({temp:37})).status,1);
  assert.strictEqual(C.evalHour(a,H({pr:6})).status,1);assert.strictEqual(C.evalHour(a,H({pr:11})).status,2);
  assert.strictEqual(C.evalHour(a,H({p24:50})).status,2);assert.strictEqual(C.evalHour(a,H({soil:0.40})).status,1);assert.strictEqual(C.evalHour(a,H({soil:0.5})).status,2);
});
t('Dati mancanti: stato nullo, non verde',()=>{const e=C.evalHour(get('shadow'),{t:0});assert.strictEqual(e.status,null);});
t('Quota densità: ISA al livello del mare = 0 m; +15 °C ≈ +549 m',()=>{
  assert(Math.abs(C.densityAlt({ps:1013.25,temp:15}))<1);assert(Math.abs(C.densityAlt({ps:1013.25,temp:30})-548.6)<2);
});
t('Umidità relativa',()=>{assert(Math.abs(C.rh({temp:20,td:20})-100)<0.01);assert(C.rh({temp:20,td:10})>50&&C.rh({temp:20,td:10})<53);});
t('Finestra: peggiore delle ore, fattore limitante con orario',()=>{
  const a=get('shadow');const hrs=[H({t:0,wind:5}),H({t:3600,wind:11}),H({t:7200,wind:22,gust:24}),H({t:10800,wind:6})];
  const w=C.evalWindow(a,hrs,0,3);assert.strictEqual(w.status,2);assert.strictEqual(w.factors[0].id,'wind');assert.strictEqual(w.factors[0].tExt,7200);assert.strictEqual(w.factors[0].n2,1);
  const w2=C.evalWindow(a,hrs,0,1);assert.strictEqual(w2.status,0);
});

/* ---- ensemble ---- */
t('Ensemble: parsing chiavi _memberNN e probabilità',()=>{
  const n=24,time=[...Array(n)].map((_,i)=>i*3600),hourly={time};
  hourly.wind_speed_10m=Array(n).fill(10);hourly.wind_gusts_10m=Array(n).fill(12);hourly.temperature_2m=Array(n).fill(15);
  for(let m=1;m<=40;m++){const k=String(m).padStart(2,'0');hourly['wind_speed_10m_member'+k]=Array(n).fill(m<=12?50:10);hourly['wind_gusts_10m_member'+k]=Array(n).fill(m<=12?60:12);hourly['temperature_2m_member'+k]=Array(n).fill(15);}
  const ens=C.parseEnsemble({hourly});assert.strictEqual(ens.members.length,41);
  const det=C.parseForecast({hourly:{time,temperature_2m:hourly.temperature_2m,wind_speed_10m:Array(n).fill(10),wind_gusts_10m:Array(n).fill(12),dew_point_2m:Array(n).fill(5),precipitation:Array(n).fill(0),weather_code:Array(n).fill(1),visibility:Array(n).fill(20000),cloud_cover_low:Array(n).fill(0),surface_pressure:Array(n).fill(1013)}});
  const p=C.probability(get('shadow'),det,2,8,ens);assert.strictEqual(p.n,41);assert(Math.abs(p.pRed-12/41)<1e-9,p.pRed);assert(p.pById.wind>0.29);
  assert.strictEqual(C.combine(0,p),1);                 // P(rosso)=29% -> almeno giallo
  assert.strictEqual(C.combine(0,{n:40,pRed:0.5,pYellowPlus:0.6}),2);assert.strictEqual(C.combine(0,{n:5,pRed:0.9,pYellowPlus:1}),0);assert.strictEqual(C.combine(null,p),null);
});
t('Ensemble: estremi dei membri (mediana e coda) per parametro',()=>{
  assert.strictEqual(C.quantile([1,2,3,4,5],0.5),3);assert.strictEqual(C.quantile([10,20],0.5),15);assert.strictEqual(C.quantile([],0.5),null);
  const n=24,time=[...Array(n)].map((_,i)=>i*3600),hourly={time,wind_gusts_10m:Array(n).fill(12),wind_speed_10m:Array(n).fill(8),visibility:Array(n).fill(20000)};
  for(let m=1;m<=40;m++){const k=String(m).padStart(2,'0');hourly['wind_gusts_10m_member'+k]=Array(n).fill(m<=30?50:12).map((x,i)=>i===5?x+m%3:x);hourly['wind_speed_10m_member'+k]=Array(n).fill(8);hourly['visibility_member'+k]=Array(n).fill(m<=8?800:20000);}
  const ens=C.parseEnsemble({hourly});
  const det=C.parseForecast({hourly:{time,wind_gusts_10m:Array(n).fill(12),wind_speed_10m:Array(n).fill(8),visibility:Array(n).fill(20000)}});
  const p=C.probability(get('shadow'),det,2,8,ens);
  assert(p.ext&&p.ext.gust&&p.ext.vis,'ext presente');
  assert.strictEqual(p.ext.gust.kind,'max');assert(p.ext.gust.p50>=50&&p.ext.gust.p50<=52,p.ext.gust.p50);assert(p.ext.gust.tail>=p.ext.gust.p50);   // massimo: coda = 90° percentile
  assert.strictEqual(p.ext.vis.kind,'min');assert(p.ext.vis.tail<=p.ext.vis.p50);assert.strictEqual(p.ext.vis.p50,20000);assert.strictEqual(p.ext.vis.tail,800);    // minimo: coda = 10° percentile
  assert(p.pById.gust>0.7&&p.pById.gust<0.8);assert.strictEqual(p.ext.gust.n,p.n);
});
t('Ensemble: membri con dati insufficienti sono scartati',()=>{
  const time=[0,3600,7200],hourly={time,wind_speed_10m_member01:[10,10,10],wind_speed_10m_member02:[null,null,null]};
  const ens=C.parseEnsemble({hourly});const det=C.parseForecast({hourly:{time,wind_speed_10m:[5,5,5]}});
  const p=C.probability(get('shadow'),det,0,2,ens);assert.strictEqual(p.n,1);
});
t('Pioggia 24 h cumulata (finestra mobile)',()=>{
  const time=[...Array(30)].map((_,i)=>i*3600);const det=C.parseForecast({hourly:{time,precipitation:Array(30).fill(1)}});
  assert.strictEqual(det.hours[0].p24,1);assert.strictEqual(det.hours[23].p24,24);assert.strictEqual(det.hours[29].p24,24);
});
t('Lessico probabilistico',()=>{
  const l=p=>C.lexicon(p).label;assert.strictEqual(l(0.05),'Very Unlikely');assert.strictEqual(l(0.2),'Unlikely');assert.strictEqual(l(0.4),'Roughly Even');assert.strictEqual(l(0.6),'Likely');assert.strictEqual(l(0.75),'Very Likely');assert.strictEqual(l(0.95),'Almost Certain');
});
t('Ricerca finestre',()=>{
  const s=[0,0,1,2,0,0,0,null,0,0];const t=s.map((_,i)=>i*3600);
  const g=C.findWindows(s,t,3,0);assert.strictEqual(JSON.stringify(g.map(x=>[x.i0,x.i1])),'[[4,6]]');
  const y=C.findWindows(s,t,3,1);assert.strictEqual(JSON.stringify(y.map(x=>[x.i0,x.i1])),'[[0,2],[4,6]]');
});
const KT=1.852;
t('Limiti con fonte: ogni riferimento esiste, ogni limite A/B/C ha una fonte, gli id sono unici',()=>{
  const ids=new Set(A.map(a=>a.id));assert.strictEqual(ids.size,A.length);assert.strictEqual(A.length,17);
  for(const a of A){
    for(const r of a.src)assert(C.REFS[r],'riferimento mancante '+r+' in '+a.id);
    for(const k of C.LIMIT_FIELDS){const tr=C.tier(a,k);
      if(a[k]==null)assert.strictEqual(tr,null);
      else{assert('ABCDU'.includes(tr));if('ABC'.includes(tr))assert(a.src.length>0,a.id+'.'+k+' senza fonte');}}
  }
  for(const [id,r] of Object.entries(C.REFS)){assert('ABC'.includes(r.t));assert(/^https:\/\//.test(r.url),id);}
});
t('Conversioni dai nodi e dai m/s: mai sopra il valore della fonte (arrotondamento per difetto)',()=>{
  const le=(id,k,kt)=>assert(get(id)[k]===kt,id+' '+k+' '+get(id)[k]+' vs '+kt);
  le('lpers','wind',13);le('lpers','gust',13);le('lmat','wind',13);le('lmatq','wind',17);le('lcds','wind',20);
  le('scaneagle','wind',30);le('scaneagle','gust',40);le('ch47','wind',45);
  assert(C.ktToMs(get('bramor').wind)<=12&&C.ktToMs(get('bramor').wind)>11.9);assert.strictEqual(get('strix').wind,13.4);assert(13.4*KT<=25);
});
t('Limiti ridotti rispetto all\'app originale (in kt: Bramor 29,7→23,3, Strix 21,6→13,4, ScanEagle 35,1→30, CH47 48,6→45) e niente raffica oltre il vento massimo per Bramor e Strix',()=>{
  assert(get('bramor').wind<29&&get('strix').wind<21&&get('scaneagle').wind<35&&get('ch47').wind<48);
  assert(get('bramor').gust<=get('bramor').wind&&get('strix').gust<=get('strix').wind);
});
t('Temperature dei costruttori: NH90 −40/+50, ScanEagle −20/+45, Bramor −25/+50; livello e fonte',()=>{
  assert.deepStrictEqual([get('nh90').tmin,get('nh90').tmax],[-40,50]);assert.deepStrictEqual([get('scaneagle').tmin,get('scaneagle').tmax],[-20,45]);assert.deepStrictEqual([get('bramor').tmin,get('bramor').tmax],[-25,50]);
  assert.strictEqual(C.tier(get('nh90'),'tmin'),'A');assert.strictEqual(C.tier(get('bramor'),'wind'),'B');assert.strictEqual(C.tier(get('ch47'),'wind'),'C');
});
t('Valori senza fonte restano non verificati (D): Shadow, Raven, Sixton, Falco, A129, AW249',()=>{
  for(const id of ['shadow','raven','sixton','falco','a129','aw249'])for(const k of ['wind','rain','gust']){assert.strictEqual(C.tier(get(id),k),'D',id+'.'+k);}
  assert.strictEqual(C.tier(get('shadow'),'tmin'),null);
});
t('Aviolancio personale: la raffica pesa come il vento (13 kt, raffiche incluse)',()=>{
  const a=get('lpers');assert.strictEqual(C.evalHour(a,H({wind:5,gust:14})).status,2);assert.strictEqual(C.evalHour(a,H({wind:5,gust:8})).status,0);
});

/* ---- unità del vento ---- */
t('Vento in nodi: km/h, m/s e mph dichiarati in hourly_units sono convertiti, anche per i membri; nodi e altre grandezze invariati',()=>{
  const time=[0,3600],mk=(u,v)=>({hourly_units:{wind_speed_10m:u,wind_gusts_10m:u,wind_speed_10m_member01:u},hourly:{time,wind_speed_10m:[v,null],wind_gusts_10m:[v,v],wind_speed_10m_member01:[v,v],temperature_2m:[18.52,18.52]}});
  for(const [u,v] of [['kn',20],['km/h',37.04],['m/s',20*1852/3600],['mp/h',37.04/1.609344]]){
    const d=C.parseForecast(mk(u,v)),e=C.parseEnsemble(mk(u,v));
    assert(Math.abs(d.hours[0].wind-20)<1e-9&&Math.abs(d.hours[0].gust-20)<1e-9,u+' '+d.hours[0].wind);assert.strictEqual(d.hours[1].wind,null);assert.strictEqual(d.hours[0].temp,18.52);
    for(const m of e.members)if(m.wind)assert(Math.abs(m.wind[0]-20)<1e-9,u);
  }
  assert.throws(()=>C.parseForecast(mk('Bft',5)),/Bft/);
  assert(Math.abs(C.ktToMs(20)-10.2889)<1e-3);
  assert.strictEqual(JSON.stringify(C.kmhLimitsToKt({wind:37,gust:null,rain:37})),'{"wind":20,"gust":null,"rain":37}');
});

/* ---- estrazione limiti da testo ---- */
t('Estrazione: vento e raffica distinti nella stessa frase, nodi invariati, temperatura da intervallo con meno Unicode',()=>{
  const r=C.extractLimits('The Raven can operate in winds up to 20 knots and gusts of 25 knots. It operates in temperatures from −20 °C to +49 °C. The aircraft can fly in light rain up to 5 mm/h.');
  const g=k=>r.filter(x=>x.k===k).map(x=>x.v);
  assert.strictEqual(JSON.stringify(g('wind')),'[20]');assert.strictEqual(JSON.stringify(g('gust')),'[25]');assert.strictEqual(JSON.stringify(g('tmin')),'[-20]');assert.strictEqual(JSON.stringify(g('tmax')),'[49]');assert.strictEqual(JSON.stringify(g('rain')),'[5]');
});
t('Estrazione: velocità del velivolo, galleria del vento e frasi senza limiti non producono proposte',()=>{
  assert.strictEqual(C.extractLimits('Maximum speed is 81 km/h. A wind tunnel test reached 60 knots. The airspeed was 120 kt in winds.').length,0);
  assert.strictEqual(C.extractLimits('The aircraft has a range of 10 km and a service ceiling of 4500 m.').length,0);
  assert.strictEqual(C.extractLimits('').length,0);
});
t('Estrazione: m/s, mph e gradi Fahrenheit; preselezione del valore più restrittivo',()=>{
  const r=C.extractLimits('Il velivolo può operare con vento fino a 15 m/s. Operations are limited to winds below 15 mph. The system operates from -4 °F to 122 °F. It can operate down to -10 °C.');
  assert.strictEqual(JSON.stringify(r.filter(x=>x.k==='wind').map(x=>x.v)),'[29.1,13]');
  assert.strictEqual(JSON.stringify(r.filter(x=>x.k==='wind'&&x.sel).map(x=>x.v)),'[13]');
  assert.strictEqual(JSON.stringify(r.filter(x=>x.k==='tmin'&&x.sel).map(x=>x.v)),'[-10]');
  assert.strictEqual(JSON.stringify(r.filter(x=>x.k==='tmax').map(x=>x.v)),'[50]');
});
/* ---- PDF ---- */
const pdfSrc=html.match(/<script id="pdf">([\s\S]*?)<\/script>/)[1];
const psb={module:{exports:{}},console};vm.createContext(psb);vm.runInContext(pdfSrc,psb);const P=psb.module.exports;
t('PDF: codifica Windows-1252, larghezze Helvetica note e struttura (xref, stream, pagine)',()=>{
  assert.strictEqual(P.enc('àèé °·–’«»‡ ≥ → ✓ 🙂'),'\xe0\xe8\xe9 \xb0\xb7\x96\x92\xab\xbb\x87 >= -> v ?');
  assert(Math.abs(P.width('Hello',10,false)-22.78)<0.01);
  const d=P.Doc({title:'Prova – èà',footer:'pie'});
  for(let i=0;i<120;i++)d.text('riga '+i+' (con parentesi) e \\ backslash',{size:9});
  const u=d.build();const s=Array.from(u,c=>String.fromCharCode(c)).join('');
  assert(s.startsWith('%PDF-1.4')&&s.trimEnd().endsWith('%%EOF'));
  const n=+s.match(/\/Count (\d+)/)[1];assert(n>=2,'più pagine');
  const xr=+s.match(/startxref\n(\d+)/)[1];assert(s.slice(xr,xr+4)==='xref');
  const total=+s.match(/xref\n0 (\d+)/)[1];const offs=[...s.slice(xr).matchAll(/(\d{10}) 00000 n /g)].map(m=>+m[1]);
  assert.strictEqual(offs.length,total-1);
  offs.forEach((o,i)=>assert(s.slice(o).startsWith(`${i+1} 0 obj`),'offset oggetto '+(i+1)));
  for(const m of s.matchAll(/\/Length (\d+)>>\nstream\n/g)){const a=m.index+m[0].length;assert.strictEqual(s.slice(a+(+m[1]),a+(+m[1])+10),'\nendstream');}
});

/* ---- nomi, alias, catalogo ---- */
const cat=JSON.parse(html.match(/<script type="application\/json" id="catalog">([\s\S]*?)<\/script>/)[1]);
const L=v=>v&&typeof v==='object'?v.it:v;
const base=C.defaultAssets().concat(cat.map(c=>({id:c.id,cat:c.cat,name:c.name,aliases:c.aliases,notSame:c.notSame})));
t('nameKey: grafie equivalenti e marchi',()=>{
  for(const n of ['JUMP 20','JUMP-20','Jump20','JUMP® 20','jump  20','Jump_20'])assert.strictEqual(C.nameKey(n),'jump20',n);
  assert.strictEqual(C.nameKey('Élan™ X-1'),'elanx1');assert.strictEqual(C.nameKey(null),'');
});
t('nameVariants: spazio, trattino, unito; senza doppioni',()=>{
  assert.strictEqual(JSON.stringify(C.nameVariants('JUMP® 20')),JSON.stringify(['JUMP 20','JUMP-20','JUMP20']));
  assert.strictEqual(JSON.stringify(C.nameVariants('Jump20')),JSON.stringify(['Jump20','Jump 20','Jump-20']));
  assert.strictEqual(C.nameVariants('A').length,0);
  const long=C.nameVariants('Foo Bar Baz Qux 3');assert(long.length<=2,'nome lungo: poche varianti');
  for(const n of ['RQ-11 Raven','AW249','MQ-9B SkyGuardian'])assert(new Set(C.nameVariants(n).map(x=>x.toLowerCase())).size===C.nameVariants(n).length,n);
});
t('findAsset: JUMP 20 in tutte le grafie, ma non il JUMP 20-X né T-20 (velivoli diversi)',()=>{
  for(const n of ['JUMP 20','jump-20','JUMP20','Jump® 20','VTOL JUMP 20','AV JUMP 20','Arcturus JUMP 20']){const f=C.findAsset(n,base);assert(f&&f.asset.id==='jump20'&&f.via!=='sibling',n);}
  for(const n of ['JUMP 20-X','jump20x','T-20','T20']){const f=C.findAsset(n,base);assert(f&&f.via==='sibling'&&f.asset.id==='jump20',n);}
  assert.strictEqual(C.findAsset('JUMP2',base),null,'JUMP2 non esiste');
  assert.strictEqual(C.findAsset('JUMP 200',base),null);
});
t('findAsset: alias dei mezzi di serie',()=>{
  const id=n=>{const f=C.findAsset(n,base);return f&&f.asset.id;};
  assert.strictEqual(id('RQ-11 Raven'),'raven');assert.strictEqual(id('Shadow 200'),'shadow');assert.strictEqual(id('CH-47F'),'ch47');
  assert.strictEqual(id('UH-60 Black Hawk'),'uh60');assert.strictEqual(id('NH-90'),'nh90');assert.strictEqual(id('Scan Eagle'),'scaneagle');
  assert.strictEqual(id('RQ-7B Shadow 200'),'shadow');assert.strictEqual(id('Puma 3 AE'),null);
});
t('alias: nessun nome o alias ambiguo tra assetti diversi',()=>{
  const seen=new Map();
  for(const a of base)for(const n of [a.name].concat(a.aliases||[])){const k=C.nameKey(n);if(seen.has(k))assert.strictEqual(seen.get(k),a.id,`«${n}» è usato da ${seen.get(k)} e ${a.id}`);seen.set(k,a.id);}
  for(const a of base)for(const n of a.notSame||[])assert(!seen.has(C.nameKey(n))||seen.get(C.nameKey(n))===undefined,`fratello «${n}» è anche un alias`);
});
t('catalogo: coerenza di livelli, fonti e unità (JUMP 20)',()=>{
  const j=cat.find(c=>c.id==='jump20');assert(j);
  assert.strictEqual(j.lim.da[0],5180);assert.strictEqual(j.lim.da[1],'A');assert(17000*0.3048>=5180&&17000*0.3048<5190);
  assert.strictEqual(j.lim.wind[0],20);assert.strictEqual(j.lim.wind[1],'C');
  assert.strictEqual(j.lim.gust[1],'D');assert(!('tmin' in j.lim)&&!('tmax' in j.lim),'temperature non pubblicate: nessun valore inventato');
  for(const [k,[v,tt]] of Object.entries(j.lim)){assert(C.LIMIT_FIELDS.includes(k));assert(Number.isFinite(v));assert('ABCD'.includes(tt));}
  assert(j.src.every(r=>/^https:\/\//.test(r.url)&&r.label.it&&r.label.en));assert(j.note.it&&j.note.en&&j.maker.it&&j.maker.en);
});

console.log(`\n${pass} test superati`);
