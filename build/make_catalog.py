# -*- coding: utf-8 -*-
"""Valida db/assets_db.json e inserisce il catalogo compatto in meteo_ops.html (blocco <script id="catalog">)."""
import json,re,sys,math,unicodedata,os
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')+os.sep
DB=ROOT+'db/assets_db.json';HTML=ROOT+'meteo_ops.html'
LIMS=['wind','gust','rain','vis','ceil','tmin','tmax','da','p24','soil']
CATS=['UAV','ELI','LANCIO','TERRA']
BASIS_TIER={'published':{'A','B'},'demonstrated':{'C'},'assumed':{'D'},'generic':{'D'}}
def key(s):
    s=unicodedata.normalize('NFKD',s);s=''.join(c for c in s if not unicodedata.combining(c)).lower()
    return re.sub(r'[^a-z0-9]+','',re.sub(r'[®™©]','',s))
db=json.load(open(DB,encoding='utf-8'))
html=open(HTML,encoding='utf-8').read()
default_ids=set(re.findall(r"\['(?:UAV|ELI|LANCIO)','(\w+)',",html))|{'offroad'}
err=[];ids=set();keys={}
for a in db['assets']:
    p=a.get('id','?')
    def bad(m):err.append(f'{p}: {m}')
    if not re.fullmatch(r'[a-z][a-z0-9]{2,20}',a.get('id','')):bad('id non valido')
    if re.fullmatch(r'c[a-z0-9]{4,24}',a.get('id','')):bad('id confondibile con un asset dell\'utente (inizia con c + 4-24 caratteri)')
    if a.get('id') in ids or a.get('id') in default_ids:bad('id duplicato')
    ids.add(a.get('id'))
    if a.get('cat') not in CATS:bad('categoria')
    if not a.get('name') or not (isinstance(a.get('maker'),dict) and a['maker'].get('it') and a['maker'].get('en')):bad('nome o costruttore (it/en) mancanti')
    al=a.get('aliases',[])
    if key(a['name']) not in {key(x) for x in al}:bad('il nome deve comparire tra gli alias')
    for x in al+[a['name']]+[n['name'] for n in a.get('not_same_as',[])]:
        k=key(x);o=keys.get(k)
        if o and o!=(p,x) and not (o[0]==p and x in al+[a['name']] and o[1] in al+[a['name']]):bad(f'nome/alias ambiguo «{x}» (già usato da {o[0]})')
        keys.setdefault(k,(p,x))
    for n in a.get('not_same_as',[]):
        if key(n['name']) in {key(x) for x in al}:bad(f'il fratello «{n["name"]}» è anche tra gli alias')
    src={s['id']:s for s in a.get('sources',[])}
    if len(src)!=len(a.get('sources',[])):bad('id fonte duplicati')
    for s in src.values():
        if not (isinstance(s.get('label'),dict) and s['label'].get('it') and s['label'].get('en')):bad(f'etichetta it/en mancante {s["id"]}')
        if s['t'] not in 'ABCD' or not s['url'].startswith('https://') or not re.fullmatch(r'\d{4}-\d\d-\d\d',s.get('retrieved','')):bad(f'fonte non valida {s["id"]}')
    for k,x in a.get('limits',{}).items():
        if k not in LIMS:bad(f'campo sconosciuto {k}');continue
        v=x.get('v')
        if not isinstance(v,(int,float)) or isinstance(v,bool) or not math.isfinite(v):bad(f'{k}: valore non numerico')
        if x.get('t') not in BASIS_TIER.get(x.get('basis'),set()):bad(f'{k}: livello {x.get("t")} incoerente con la base {x.get("basis")}')
        if x['t'] in 'ABC' and not x.get('src'):bad(f'{k}: livello {x["t"]} senza fonte')
        for r in x.get('src',[]):
            if r not in src:bad(f'{k}: fonte {r} inesistente')
        if 'ft' in x and v!=math.floor(x['ft']*0.3048/10)*10:bad(f'{k}: {x["ft"]} ft non corrisponde a {v} m (arrotondamento per difetto a 10 m)')
        if 'kt' in x and v!=x['kt']:bad(f'{k}: {x["kt"]} kt non corrisponde a {v} (vento e raffica sono in nodi)')
    for k in a.get('not_published',[]):
        if k in a.get('limits',{}):bad(f'{k}: dichiarato non pubblicato ma presente')
    n=a.get('note',{})
    if not n.get('it') or not n.get('en'):bad('note it/en')
if err:
    print('\n'.join(err));sys.exit(1)
cat=[]
for a in db['assets']:
    cat.append({'id':a['id'],'cat':a['cat'],'name':a['name'],'maker':a['maker'],'aliases':a['aliases'],'notSame':[n['name'] for n in a.get('not_same_as',[])],
      'src':[{'t':s['t'],'label':s['label'],'url':s['url']} for s in a['sources']],
      'lim':{k:[x['v'],x['t']] for k,x in a['limits'].items()},'note':a['note']})
js=json.dumps(cat,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
new,n=re.subn(r'(<script type="application/json" id="catalog">).*?(</script>)',lambda m:m.group(1)+js+m.group(2),html,count=1,flags=re.S)
if n!=1:sys.exit('blocco catalog non trovato')
open(HTML,'w',encoding='utf-8').write(new)
print(f'catalogo: {len(cat)} record, {len(js)} byte inseriti')
