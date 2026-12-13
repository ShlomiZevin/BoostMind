// node render.js <page.html> <out.png> [w h] (transparent when the page is)
const pp=require('../../../zoomcut/render/node_modules/puppeteer-core');
(async()=>{const [f,o,w=1080,h=1920]=process.argv.slice(2);const b=await pp.launch({channel:'chrome',headless:true,args:['--allow-file-access-from-files']});const p=await b.newPage();await p.setViewport({width:+w,height:+h});
await p.goto('file:///'+__dirname.replace(/\\/g,'/')+'/'+f,{waitUntil:'networkidle0'});await p.evaluate(()=>document.fonts.ready.then(()=>1));await p.screenshot({path:o,omitBackground:true});await b.close()})()
