# Lists which characters each font has, in site/fonts/coverage.json. Run it after changing a font.
import json,os
from fontTools.ttLib import TTFont
o={}
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../site/fonts/')
b='0123456789abcdefghijklmnopqrstuvwxyz'
def r(n):
    s=''
    while True:
        s=b[n%36]+s; n//=36
        if not n: return s
for f in sorted(os.listdir(D)):
    if not f.endswith('.ttf'): continue
    cs=sorted(TTFont(D+f).getBestCmap()); R=[];p=0
    i=0
    while i<len(cs):
        j=i
        while j+1<len(cs) and cs[j+1]==cs[j]+1: j+=1
        R.append(r(cs[i]-p)+('.'+r(j-i) if j>i else '')); p=cs[j]; i=j+1
    o[f[:-4]]=','.join(R)
json.dump(o,open(D+'coverage.json','w'),indent=0); print(os.path.getsize(D+'coverage.json'))
