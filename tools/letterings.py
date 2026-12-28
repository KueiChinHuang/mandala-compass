# Makes the other lettering files in site/fonts/ from the Google Fonts originals: python letterings.py <folder>
import os,sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont as inst
from fontTools import subset
O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../site/fonts/')
def go(src,out,wght=None,uni=None,extras=True):
    f=TTFont(os.path.join(sys.argv[1],src))
    if wght: f=inst(f,wght if isinstance(wght,dict) else {'wght':wght},updateFontNames=False)
    o=subset.Options(); o.hinting=False; o.layout_features=['*'] if extras else o.layout_features; o.name_IDs=[0,1,2,3,4,5,6,13,14]; o.notdef_outline=True; o.glyph_names=False
    o.drop_tables+=['STAT','DSIG','gasp','meta']
    cm=set(f.getBestCmap()); s=subset.Subsetter(o); s.populate(unicodes={c for c in cm if uni is None or uni(c)}); s.subset(f)
    for r in f['name'].names:
        if r.nameID==6: r.string=out
        if r.nameID==4: r.string=out.replace('-',' ')
        if r.nameID==2: r.string=out.split('-')[1]
    f.save(O+out+'.ttf'); u=f['head'].unitsPerEm; h=f['hhea'];g=f['OS/2']
    import os; c=f.getBestCmap(); print(out,len(c),os.path.getsize(O+out+'.ttf'),u,h.ascent/u,h.descent/u,'x',g.sxHeight/u,'cap',g.sCapHeight/u,'missing',[x for x in 'éèœçŁźžőşİẹ…’“”–—•→✓½€' if ord(x) not in c])
latin=lambda c: not 0x900<=c<=0x97f and not 0xa8e0<=c<=0xa8ff and not 0x1cd0<=c<=0x1cff and c not in(0x25cc,0x200c,0x200d)
go('nunito_Nunito.ttf','Nunito-Regular',400);go('nunito_Nunito.ttf','Nunito-SemiBold',600)
go('lora_Lora.ttf','Lora-Regular',400);go('lora_Lora.ttf','Lora-SemiBold',600)
go('kalam_Kalam-Regular.ttf','Kalam-Regular',uni=latin);go('kalam_Kalam-Bold.ttf','Kalam-Bold',uni=latin)
import os
# Sets every name a font carries. Lora and Quicksand reserve their names, so changed copies need another one.
def rename(old,new):
    for w in ('Regular','SemiBold'):
        f=TTFont(O+f'{old}-{w}.ttf'); n=new.replace(' ','')
        f['name'].names=[r for r in f['name'].names if r.nameID not in(16,17,21,22,25)]
        for r in f['name'].names:
            v={1:new,2:w,3:f'{n}-{w}',4:f'{new} {w}',6:f'{n}-{w}'}.get(r.nameID)
            if v: r.string=v
        os.remove(O+f'{old}-{w}.ttf'); f.save(O+f'{n}-{w}.ttf')
# Letters that look small for their size are enlarged in the file itself, so every use of the font gets it.
def enlarge(name,by):
    for w in ('Regular','SemiBold'):
        p=O+f'{name}-{w}.ttf'; f=TTFont(p); f['head'].unitsPerEm=round(f['head'].unitsPerEm/by); f.save(p)
def pair(src,out,light,heavy,**axes):
    for w,v in (('Regular',light),('SemiBold',heavy)): go(src,f'{out}-{w}',{'wght':v,**axes},extras=False) # only what text uses by default
pair('quicksand.ttf','Quicksand',500,700)
pair('fraunces.ttf','Fraunces',400,600,opsz=14,SOFT=100,WONK=0)
pair('cormorant.ttf','CormorantGaramond',500,700)
pair('caveat.ttf','Caveat',400,700)
rename('Lora','Mandala Serif'); rename('Quicksand','Mandala Round'); rename('Fraunces','Fraunces'); rename('CormorantGaramond','Cormorant Garamond'); rename('Caveat','Caveat')
enlarge('CormorantGaramond',1.25); enlarge('Caveat',1.35)
