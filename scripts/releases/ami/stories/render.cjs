// node render.cjs  -> story-1..4.jpg (1080x1920)
const pp=require('../../../../zoomcut/render/node_modules/puppeteer-core');
(async()=>{const b=await pp.launch({channel:'chrome',headless:true,args:['--allow-file-access-from-files']});for(const n of[1,2,3,4]){const p=await b.newPage();await p.setViewport({width:1080,height:1920});await p.goto('file:///'+__dirname.replace(/\\/g,'/')+'/story.html#'+n,{waitUntil:'networkidle0'});await p.evaluate(()=>document.fonts.ready.then(()=>1));await p.screenshot({path:__dirname+`/story-${n}.jpg`,type:'jpeg',quality:93});await p.close()}await b.close()})()
