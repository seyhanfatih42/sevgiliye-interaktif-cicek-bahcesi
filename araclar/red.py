import json,random,urllib.request,os,colorsys,numpy as np,concurrent.futures as cf
from PIL import Image,ImageDraw
import csv
d=json.load(open('oi/cand.json')); random.seed(9)
ids=[i for i in d['res']['rose'] if d['meta'][i]['rot'] in('0.0','')]; random.shuffle(ids); ids=ids[:1500]
def g(i):
    p=f'img/{i}.jpg'
    try:
        if not os.path.exists(p): open(p,'wb').write(urllib.request.urlopen(f'https://open-images-dataset.s3.amazonaws.com/train/{i}.jpg',timeout=30).read())
        a=np.asarray(Image.open(p).convert('RGB').resize((48,48)),np.float32)/255
        c=a[14:34,14:34].reshape(-1,3); e=np.concatenate([a[:4].reshape(-1,3),a[-4:].reshape(-1,3),a[:,:4].reshape(-1,3),a[:,-4:].reshape(-1,3)])
        red=lambda x:((x[:,0]>.3)&(x[:,1]<x[:,0]*.38)&(x[:,2]<x[:,0]*.45)).mean()
        return red(c)-1.5*red(e),i
    except Exception: return -9,i
with cf.ThreadPoolExecutor(24) as ex: r=sorted(ex.map(g,ids),reverse=True)[:40]
W=Image.new('RGB',(8*230,5*200)); dr=ImageDraw.Draw(W)
for k,(s,i) in enumerate(r):
    t=Image.open(f'img/{i}.jpg').convert('RGB'); t.thumbnail((228,198)); W.paste(t,(k%8*230,k//8*200)); dr.text((k%8*230+3,k//8*200+3),str(k),fill='yellow',stroke_width=2,stroke_fill='black')
W.save('sheets/red.jpg'); json.dump([i for _,i in r],open('oi/red.json','w'))
