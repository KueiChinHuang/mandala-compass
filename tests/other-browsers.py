# The main steps in other browsers: python other-browsers.py firefox (or webkit), with the page served and pip install selenium.
import os,sys,json,base64,time
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.common.action_chains import ActionChains
w=sys.argv[1]; OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out','')
if w=='firefox':
    o=webdriver.FirefoxOptions(); o.add_argument('-headless')
    d=webdriver.Firefox(options=o)
else:
    from selenium.webdriver.webkitgtk.service import Service
    o=webdriver.WebKitGTKOptions(); o.binary_location='/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser'; o.add_argument('--automation')
    d=webdriver.WebKitGTK(options=o,service=Service('/usr/bin/WebKitWebDriver'))
try:
    print(w,d.capabilities.get('browserVersion')); d.set_window_size(1300,1000); d.set_script_timeout(60)
    d.get('http://localhost:8123/'); time.sleep(1)
    J=d.execute_script; I=lambda i:d.find_element(By.ID,i); V=lambda i:J('return document.getElementById(arguments[0]).value',i)
    print('width',J('return innerWidth'),J('return document.querySelector("main").className'))
    I('name-0').send_keys('Rest'); print('twin',V('name-0-twin')=='Rest')
    I('item-0-0').send_keys('Nap')
    ActionChains(d).click_and_hold(I('grip-0-0')).move_to_element(I('item-0-3')).move_by_offset(3,3).release().perform(); print('drag',V('item-0-3')=='Nap')
    I('free-switch').click(); I('free-0').send_keys('hi'); I('free-switch').click(); print('free keeps items',V('item-0-3')=='Nap')
    s=json.dumps(json.load(open(OUT+'sample.json')),ensure_ascii=False)
    J('''const t=new DataTransfer();t.items.add(new File([arguments[0]],'a.json'));const f=document.getElementById('file');f.files=t.files;f.dispatchEvent(new Event('change'));''',s); time.sleep(.6)
    I('ask-yes').click(); time.sleep(.5); print('import',V('name-1')=='學習與成長')
    J('''window.B=[];const o=URL.createObjectURL;URL.createObjectURL=b=>{B.push(b);return o.call(URL,b)};HTMLAnchorElement.prototype.click=function(){window.N=this.download}''')
    I('export').click(); I('export-json').click(); time.sleep(.3)
    t=time.time(); I('export').click(); I('a4').click(); I('export-pdf').click()
    while J('return B.length')<2 and time.time()-t<40: time.sleep(.2)
    print('pdf s',round(time.time()-t,1),J('return document.querySelector("#toast span").textContent'),J('return N'))
    r=lambda i:base64.b64decode(d.execute_async_script('const [i,c]=arguments;B[i].arrayBuffer().then(a=>{let s="";for(const x of new Uint8Array(a))s+=String.fromCharCode(x);c(btoa(s))})',i))
    print('json exact',json.loads(r(0))==json.loads(s)); open(f'{OUT}{w}.pdf','wb').write(r(1)); d.save_screenshot(f'{OUT}{w}_page.png')
    from selenium.webdriver.support.ui import Select
    for i,k in enumerate(('svg','png')):
        I('export').click(); I('export-'+k).click(); t=time.time()
        while J('return B.length')<3+i and time.time()-t<30: time.sleep(.2)
        open(f'{OUT}{w}.{k}','wb').write(r(2+i)); print(k,J('return N'),len(r(2+i)))
finally: d.quit()
