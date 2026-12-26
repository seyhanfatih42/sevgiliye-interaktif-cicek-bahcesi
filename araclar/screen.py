import json,os,sys,numpy as np,onnxruntime as ort
from PIL import Image
from scipy import ndimage as nd
from multiprocessing import Pool
S=None
def init():
    global S; o=ort.SessionOptions(); o.intra_op_num_threads=1; S=ort.InferenceSession('bin/u2netp.onnx',o,providers=['CPUExecutionProvider'])
def f(i):
    try: im=Image.open(f'img/{i}.jpg').convert('RGB')
    except Exception: return i,None
    a=np.asarray(im.resize((320,320),2),np.float32)/255; a=a/max(a.max(),1e-6); a=(a-[.485,.456,.406])/[.229,.224,.225]
    m=S.run(None,{S.get_inputs()[0].name:a.transpose(2,0,1)[None].astype(np.float32)})[0][0,0]
    m=(m-m.min())/(np.ptp(m)+1e-6); b=m>.5; area=b.mean(); edge=(b[0].mean()+b[-1].mean()+b[:,0].mean()+b[:,-1].mean())
    l,n=nd.label(b); big=max(nd.sum(b,l,range(1,n+1)))/max(b.sum(),1) if n else 0
    fuzzy=((m>.15)&(m<.85)).sum()/max(b.sum(),1)
    g=np.asarray(im.convert('L').resize((640,640)),np.float32); sh=np.abs(nd.laplace(g))[np.kron(b,np.ones((2,2),bool))].mean() if b.any() else 0
    return i,dict(area=float(area),edge=float(edge),big=float(big),fuzzy=float(fuzzy),sharp=float(sh),score=float(big-1.3*edge-1.2*fuzzy+min(area,.35)*1.5+min(sh,14)/40))
if __name__=='__main__':
    sel=json.load(open('oi/sel.json')); ids=sorted({i for v in sel.values() for i in v})
    with Pool(4,init) as p: r={i:x for i,x in p.imap_unordered(f,ids,8) if x}
    json.dump(r,open('oi/score.json','w'))
    os.makedirs('sheets',exist_ok=True)
    from PIL import ImageDraw
    for s,v in sel.items():
        v=sorted([i for i in v if i in r],key=lambda i:-r[i]['score'])[:20]
        W=Image.new('RGB',(5*230,4*200)); d=ImageDraw.Draw(W)
        for k,i in enumerate(v):
            t=Image.open(f'img/{i}.jpg').convert('RGB'); t.thumbnail((228,198)); W.paste(t,(k%5*230,k//5*200)); d.text((k%5*230+3,k//5*200+3),str(k),fill='yellow',stroke_width=2,stroke_fill='black')
        W.save(f'sheets/{s}.jpg',quality=80); r.setdefault('_o',{})[s]=v
    json.dump(r['_o'],open('oi/order.json','w'))
