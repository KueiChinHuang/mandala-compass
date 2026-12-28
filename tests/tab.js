// The browser tab: its icons load, and it says the sheet's title.
const {chromium,BASE}=require('./setup.js');let bad=0;const ok=(n,v)=>{if(!v)bad++;console.log(v?'ok  ':'FAIL',n)};
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1366,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});await p.goto(BASE);
// drawn by the page itself, so its Content-Security-Policy has to allow them too
const icons=await p.evaluate(()=>Promise.all([...document.querySelectorAll('link[rel~=icon],link[rel=apple-touch-icon]')].map(async l=>{const i=new Image();i.src=l.href;try{await i.decode()}catch{return[l.rel,l.href,0]}return[l.rel,l.href.split('/').pop(),i.naturalWidth]})));
ok('icons '+JSON.stringify(icons),icons.length===3&&icons.every(i=>i[2]>0)&&icons.some(i=>i[0]==='apple-touch-icon'&&i[2]===180));
const says=async(n,want)=>{const t=await p.title();ok(n+': '+t,t===want)};const APP='Mandala Compass';
await says('untouched',APP);await p.click('#title');await p.keyboard.type('My Year');await says('typing','My Year – '+APP);
await p.waitForTimeout(1300);await p.keyboard.type(' 慢慢來 🌱');await says('typing more','My Year 慢慢來 🌱 – '+APP);await p.click('#undo');await says('undo','My Year – '+APP);await p.click('#redo');await says('redo','My Year 慢慢來 🌱 – '+APP);
await p.fill('#title','   ');await says('only spaces',APP);
const S=JSON.stringify({...require('./sample.js'),title:'From a file <b>&'});await p.setInputFiles('#file',{name:'x.json',mimeType:'application/json',buffer:Buffer.from(S)});await p.waitForTimeout(300);if(await p.isVisible('#ask-yes'))await p.click('#ask-yes');await p.waitForTimeout(300);await says('opened file','From a file <b>& – '+APP);
await p.setViewportSize({width:360,height:740});await p.waitForTimeout(200);await p.fill('#title','On a phone');await says('phone','On a phone – '+APP);await p.setViewportSize({width:1366,height:900});await p.waitForTimeout(200);
await p.click('#clear-open');await p.click('#clear-everything');await says('cleared',APP);
ok('no errors '+errs,!errs.length);
await b.close();console.log(bad?bad+' FAILED':'ALL OK')})().catch(e=>{console.log('FAIL',e);process.exit(1)});
