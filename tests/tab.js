// The browser tab: its icons load, on a published page too.
const {chromium,BASE}=require('./setup.js');let bad=0;const ok=(n,v)=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n)};
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1366,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});await p.goto(BASE);
// drawn by the page itself, so its Content-Security-Policy has to allow them too
const icons=await p.evaluate(()=>Promise.all([...document.querySelectorAll('link[rel~=icon],link[rel=apple-touch-icon]')].map(async l=>{const i=new Image();i.src=l.href;try{await i.decode()}catch{return[l.rel,l.href,0]}return[l.rel,l.href.split('/').pop(),i.naturalWidth]})));
ok('icons '+JSON.stringify(icons),icons.length===3&&icons.every(i=>i[2]>0)&&icons.some(i=>i[0]==='apple-touch-icon'&&i[2]===180));
ok('no errors '+errs,!errs.length);
await b.close();console.log(bad?bad+' FAILED':'ALL OK')})().catch(e=>{console.log('FAIL',e);process.exit(1)});
