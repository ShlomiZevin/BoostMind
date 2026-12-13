// end.html -> end-A.png / end-B.png (1080x1920)
const pp=require('../../../../zoomcut/render/node_modules/puppeteer-core');
(async()=>{const b=await pp.launch({channel:'chrome',headless:true,args:['--allow-file-access-from-files']});const p=await b.newPage();await p.setViewport({width:1080,height:1920});
for(const v of ['A','B']){await p.goto('file:///'+__dirname.replace(/\\/g,'/')+'/end.html?v='+v,{waitUntil:'networkidle0'});await p.evaluate(()=>document.fonts.ready.then(()=>1));await p.screenshot({path:`end-${v}.png`});}
await b.close()})()
