import json,os,sys,time,numpy as np,onnxruntime as ort
from PIL import Image
O=json.load(open('oi/order.json')); os.makedirs('cuti',exist_ok=True)
want=dict(a.split(':') for a in sys.argv[1].split()) if len(sys.argv)>1 else {}
o=ort.SessionOptions(); o.intra_op_num_threads=4
S=ort.InferenceSession('bin/isnet-general-use.onnx',o,providers=['CPUExecutionProvider'])
for s,ks in want.items():
    for k in ks.split(','):
        i=O[s][int(k)] if len(k)<6 else k
        n=f'cuti/{s}_{k}.png'
        if os.path.exists(n): continue
        t=time.time(); im=Image.open(f'img/{i}.jpg').convert('RGB')
        a=(np.asarray(im.resize((1024,1024),2),np.float32)/255-.5)
        m=S.run(None,{S.get_inputs()[0].name:a.transpose(2,0,1)[None].astype(np.float32)})[0][0,0]
        m=(m-m.min())/(np.ptp(m)+1e-6)
        im.putalpha(Image.fromarray((m*255).astype(np.uint8)).resize(im.size,1)); im.save(n); print(n,i,round(time.time()-t,1),flush=True)
