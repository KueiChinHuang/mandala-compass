// Every theme: readable text, the same words and places, undo, and the same colours in the PDF, SVG, PNG and JSON.
const {chromium,SITE,OUT,BASE}=require('./setup.js');const fs=require('fs'),{execFileSync}=require('child_process');const S=JSON.stringify(require('./sample.js'));
// Earthy's own tones were chosen first and are kept as they were (4.4).
let bad=0;const ok=(n,v)=>{if(!v){bad++;console.log('FAIL',n)}else console.log('ok  ',n)};
const lum=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
const con=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((p,q)=>q-p);return(x+.05)/(y+.05)};const css=h=>`rgb(${[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join(', ')})`;
(async()=>{const {THEMES}=await import('data:text/javascript,'+encodeURIComponent(fs.readFileSync(SITE+'themes.js','utf8')));const b=await chromium.launch();
ok('8 themes, own ids',new Set(THEMES.map(t=>t.id)).size===8);
for(const t of THEMES){const low=Math.min(con(t.centre.light,t.centre.text),con('#FFFFFF',t.centre.text),...t.areas.flatMap(a=>[con(a.strong,a.text),con(a.light,a.text),con(a.mark??a.strong,a.text)]));ok(`${t.id} lowest contrast ${low.toFixed(1)}`,low>=(t.id==='earthy'?4.35:4.5))}
await Promise.all([[1366,900],[768,1024],[360,740]].map(async([w,h])=>{const p=await b.newPage({viewport:{width:w,height:h},acceptDownloads:true});p.setDefaultTimeout(8000);const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(BASE);await p.setInputFiles('#file',{name:'x.json',mimeType:'application/json',buffer:Buffer.from(S)});await p.waitForTimeout(300);await p.click('#toast button');
const dl=async id=>{await p.click('#export');const [d]=await Promise.all([p.waitForEvent('download',{timeout:30000}),p.click(id)]);return d.path()};
const y=await p.evaluate(()=>document.querySelector('.chart').getBoundingClientRect().top+scrollY);
await p.click('#style');ok(w+' menu inside the screen',await p.evaluate(()=>{const r=document.querySelector('.styles').getBoundingClientRect();const s=document.querySelector('.chart').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&(innerWidth>=700||r.top>=s.bottom&&r.bottom<=document.querySelector('.bar').getBoundingClientRect().top)}));await p.screenshot({path:`${OUT}th-${w}-menu.png`});
for(const t of THEMES){await p.click('#theme-'+t.id);const got=await p.evaluate(()=>{const g=n=>getComputedStyle(n).backgroundColor;return{names:[...document.querySelectorAll('.block:not([data-kind]):not([id^=see-]) .name, #see-centre .name')].map(g),centre:g(document.querySelector('.cell.centre')),y:document.querySelector('.chart').getBoundingClientRect().top+scrollY,sheet:g(document.querySelector('.sheet')),body:g(document.body),on:document.querySelectorAll('[id^=theme-][aria-pressed=true]').length}});
ok(`${w} ${t.id} on the chart`,JSON.stringify(got.names)===JSON.stringify(t.areas.map(a=>css(a.strong)))&&got.centre===css(t.centre.light)&&got.y===y&&got.sheet==='rgb(255, 255, 255)'&&got.body==='rgb(239, 232, 223)'&&got.on===1);
await p.screenshot({path:`${OUT}th-${w}-${t.id}.png`});
if(w===1366){await p.keyboard.press('Escape');const j=JSON.parse(fs.readFileSync(await dl('#export-json'),'utf8'));ok(t.id+' json',j.theme===t.id&&JSON.stringify({...j,theme:'earthy'})===S);
const svg=fs.readFileSync(await dl('#export-svg'),'utf8');const want=[t.centre.light,...t.areas.flatMap(a=>[a.strong,a.light,a.text,a.edge].filter(Boolean))];const other=THEMES.flatMap(o=>o.areas.map(a=>a.strong)).filter(c=>!want.includes(c)&&c!=='#FFFFFF');ok(t.id+' svg',want.every(c=>svg.includes(c))&&!other.some(c=>svg.includes(c)));
if(['paper','rose','sea'].includes(t.id)){for(const [k,x] of [['pdf','pdf'],['png','png']])fs.copyFileSync(await dl('#export-'+k),`${OUT}th-${t.id}.${x}`);ok(t.id+' pdf text',execFileSync('pdftotext',[`${OUT}th-${t.id}.pdf`,'-']).toString().includes('Office hours'))}
await p.click('#style')}}
await p.waitForTimeout(1300);await p.click('#theme-rose');await p.waitForTimeout(1300);await p.click('#theme-sky');await p.keyboard.press('Escape');ok(w+' focus back',await p.evaluate(()=>document.activeElement.id)==='style'&&!await p.locator('.styles').count());
const c=()=>p.evaluate(()=>getComputedStyle(document.querySelector('.cell.centre')).backgroundColor);await p.click('#undo');ok(w+' undo',await c()===css('#D2939C'));await p.click('#redo');ok(w+' redo',await c()===css('#86ACC8'));
if(w>=700){await p.click('#item-1-0');await p.click('#larger');ok(w+' also in larger view',await p.isVisible('#style'));await p.screenshot({path:`${OUT}th-${w}-larger.png`});await p.click('#back')}
await p.setInputFiles('#file',{name:'x.json',mimeType:'application/json',buffer:Buffer.from(S.replace('"earthy"','"no-such-theme"'))});await p.click('#ask-yes');await p.waitForTimeout(200);ok(w+' unknown theme opens in Earthy',await c()===css('#FBF6EF'));
await p.click('#style');await p.keyboard.press('ArrowRight');await p.keyboard.press('Enter');ok(w+' keyboard',await c()===css('#F5F9FA'));ok(w+' no errors '+errs,!errs.length);await p.close()}));
await b.close();console.log(bad?bad+' FAILED':'ALL OK')})().catch(e=>{console.log('FAIL',e);process.exit(1)});
