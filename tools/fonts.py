# Makes the DM Sans and Noto files in site/fonts/ from the Google Fonts originals: python fonts.py a|tc|sc|jp|kr <folder>
import os,sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont as inst
from fontTools import subset
D=os.path.join(sys.argv[2],''); O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../site/fonts/')
def enc(name):
    s=set()
    for a in range(0x81,0xff):
        for b in range(0x40,0xff):
            try: s.add((ord(bytes([a,b]).decode(name)),a))
            except Exception: pass
    return s
def go(src,out,axes,uni=None,wt=None,feat='*'):
    f=TTFont(D+src)
    if 'fvar' in f: f=inst(f,{k:v for k,v in axes.items() if k in {a.axisTag for a in f['fvar'].axes}})
    o=subset.Options(); o.hinting=False; o.layout_features=[feat] if feat=='*' else feat; o.name_IDs=[0,1,2,3,4,5,6,13,14]; o.notdef_outline=True; o.glyph_names=False
    o.drop_tables+=['STAT','DSIG','vhea','vmtx','VORG','BASE','MATH','gasp','meta']
    s=subset.Subsetter(o); cm=set(f.getBestCmap()); s.populate(unicodes=cm if uni is None else cm&uni); s.subset(f)
    f.save(O+out); print(out,len(f.getBestCmap()),flush=True)
j=sys.argv[1]
W={'wght':400,'wdth':100}
cjk=['ccmp','locl','liga','ljmo','vjmo','tjmo','kern']
if j=='a':
    go('dm.ttf','DMSans-Regular.ttf',{'opsz':14,'wght':400}); go('dm.ttf','DMSans-SemiBold.ttf',{'opsz':14,'wght':600})
    go('ns.ttf','NotoSans.ttf',W); go('em.ttf','NotoEmoji.ttf',W)
    go('ar.ttf','NotoSansArabic.ttf',W); go('he.ttf','NotoSansHebrew.ttf',W); go('hi.ttf','NotoSansDevanagari.ttf',W); go('th.ttf','NotoSansThai.ttf',W)
    go('s1.ttf','NotoSansSymbols.ttf',W); go('s2.ttf','NotoSansSymbols2.ttf',W); go('ma.ttf','NotoSansMath.ttf',W)
if j=='tc':
    c={u for u,a in enc('big5') if a<0xc9}|set(range(0x20,0x7f))|set(range(0x3000,0x3130))|set(range(0xff00,0xfff0))|set(range(0x2010,0x2030))
    go('tc.ttf','NotoSansTC-common.ttf',W,c,feat=cjk); go('tc.ttf','NotoSansTC.ttf',W,feat=cjk)
if j=='sc': go('sc.ttf','NotoSansSC.ttf',W,feat=cjk)
if j=='jp': go('jp.ttf','NotoSansJP.ttf',W,feat=cjk)
if j=='kr': go('kr.ttf','NotoSansKR.ttf',W,feat=cjk)
