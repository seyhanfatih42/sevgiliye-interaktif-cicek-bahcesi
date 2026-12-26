import json,random,os,urllib.request,concurrent.futures as cf
d=json.load(open('oi/cand.json'));random.seed(4);sel={}
for s,v in d['res'].items():
    v=[i for i in v if d['meta'][i]['rot'] in('0.0','')]
    random.shuffle(v); sel[s]=v[:190 if s in('rose','lily') else 130]
json.dump(sel,open('oi/sel.json','w')); ids=sorted({i for v in sel.values() for i in v}); print(len(ids))
def g(i):
    p=f'img/{i}.jpg'
    if os.path.exists(p): return 1
    try:
        b=urllib.request.urlopen(f'https://open-images-dataset.s3.amazonaws.com/train/{i}.jpg',timeout=30).read(); open(p,'wb').write(b); return 1
    except Exception as e: return 0
with cf.ThreadPoolExecutor(32) as ex: print(sum(ex.map(g,ids)))
