// node endslide.cjs -> end-slide.jpg (1080x1920): the video's end slide (story.html#5)
const pp=require('../../../../zoomcut/render/node_modules/puppeteer-core');
(async()=>{const b=await pp.launch({channel:'chrome',headless:true,args:['--allow-file-access-from-files']});const p=await b.newPage();await p.setViewport({width:1080,height:1920});await p.goto('file:///'+__dirname.replace(/\\/g,'/')+'/story.html#5',{waitUntil:'networkidle0'});await p.evaluate(()=>document.fonts.ready.then(()=>1));await p.screenshot({path:__dirname+'/end-slide.jpg',type:'jpeg',quality:93});await b.close()})()
