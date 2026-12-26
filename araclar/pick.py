import re,sys,csv,collections,json
sp={'rose':['06m11','0fpjlj9','0bqzm_','0dlk0vw'],'peony':['027lt5','043nrcb','059__59','09f4n0'],'tulip':['0k362'],'lily':['0jqgx','0d8dtw'],'ranunculus':['02tgr5'],'lavender':['09dj50'],'dahlia':['0hzlg'],'cosmos':['08b9f0','01tl0v'],'lotus':['03_mtn','03_mn6'],'camellia':['0k35l','02wv8sl'],'hydrangea':['0k3b9'],'marigold':['01y03f','0dx4k5','0jpy5'],'sunflower':['03h54r','0ftb8'],'daisy':['02qvnf','01fpbm'],'gerbera':['04cckt','02p43p3'],'anemone':['0k9xk'],'orchid':['03cv61z'],'jasmine':['0p83l'],'gardenia':['034v6m'],'magnolia':['0b1lz'],'blossom':['01wh_8'],'hibiscus':['01h5yp'],'poppy':['015fyw'],'fern':['0hkmy','02m16_'],'waterlily':['0hqvc','03h45kd'],'frangipani':['03zdh1'],'zinnia':['01y0qz'],'butterfly':['01knvc','02hx38','01qlmc'],'aster':['0k370'],'carnation':['0k9y1']}
m={'/m/'+c:s for s,l in sp.items() for c in l}
out=collections.defaultdict(set)
for line in open('labels.csv'):
    p=line.rstrip().split(',')
    if p[2] in m and p[3][0]=='1': out[m[p[2]]].add(p[0])
allid=set().union(*out.values()); meta={}
for r in csv.reader(open('boxable.csv')):
    if r[0] in allid: meta[r[0]]=dict(url=r[3],lic=r[4],author=r[6],title=r[7],rot=r[11])
res={s:[i for i in sorted(v) if i in meta] for s,v in out.items()}
json.dump(dict(res=res,meta=meta),open('cand.json','w'))
print({s:(len(out[s]),len(res[s])) for s in res}); print(collections.Counter(x['lic'] for x in meta.values()),collections.Counter(x['rot'] for x in meta.values()))
