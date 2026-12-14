// the two real screens for story 3: the live site, and the same site after "רוחמה נכנסה לחדר"
const pp=require('../../../../zoomcut/render/node_modules/puppeteer-core');
(async()=>{const b=await pp.launch({channel:'chrome',headless:true});const p=await b.newPage();await p.setViewport({width:360,height:640,deviceScaleFactor:2,isMobile:true,hasTouch:true});await p.setRequestInterception(true);p.on('request',r=>/\/t\.js/.test(r.url())?r.abort():r.continue());
await p.goto('https://shlomiverse.com/ami/',{waitUntil:'load'});await new Promise(r=>setTimeout(r,6000));
// the page's lines are about real people - on a poster: Ami's own line instead (same page, same design)
await p.evaluate(()=>{document.querySelector('#run').style.animation='none';document.querySelector('#run').innerHTML='<span>גשם בשבת <span class="up"><span class="n">2.35 ▲</span></span></span><span>הריבית יורדת <span class="dn"><span class="n">3.80 ▼</span></span></span><span>תיקו בדרבי <span class="up"><span class="n">3.40 ▲</span></span></span>';
const h=document.querySelector('#hot');h.querySelector('.q').textContent='האם ירד גשם עד סוף השבת?';const v=['2.35','1.64','58%','+36.3%'];h.querySelectorAll('.four .n').forEach((n,k)=>n.textContent=v[k]);h.querySelector('.why').innerHTML='<b>עמי לוקח כן, בנקר.</b> רוחמה כבר הכניסה את הכביסה. זה מידע שהשוק עוד לא קיבל.'});
await p.screenshot({path:__dirname+'/site.png'});await p.click('#panic');await new Promise(r=>setTimeout(r,900));await p.screenshot({path:__dirname+'/wood.png'});await b.close()})()
