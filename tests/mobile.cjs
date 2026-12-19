'use strict';
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const server = require('node:http').createServer((req,res)=>{
  if(!['/','/index.html','/sw.js'].includes(req.url)){res.writeHead(404);res.end();return;}
  const sw=req.url==='/sw.js';
  res.setHeader('Content-Type',sw?'text/javascript':'text/html');
  res.end(fs.readFileSync(sw?'sw.js':'index.html'));
});
async function run(){
  fs.mkdirSync('screens',{recursive:true});
  await new Promise(resolve=>server.listen(0,'localhost',resolve));
  const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--no-sandbox']});
  try {
    const page=await browser.newPage();
    page.setDefaultTimeout(8000);
    const errors=[];
    page.on('pageerror',e=>{console.error(e);errors.push(e.message);});
    await page.goto('http://localhost:'+server.address().port+'/');
    await page.waitForSelector('#looks canvas',{timeout:8000});
    const check=async()=>{
      const problems=await page.evaluate(()=>{
        const out=[];
        const score=document.querySelector('#reading small')?.textContent;
        if(!score||!/^· (10|[0-9])\/10$/.test(score))out.push('Invalid visibility '+score);
        if(document.querySelector('#results').textContent.includes('NaN'))out.push('Invalid frame contrast');
        if(document.documentElement.scrollWidth>innerWidth)out.push('page overflow');
        for(const el of document.querySelectorAll('button,input')){
          if(!el.offsetWidth)continue;
          if(el.offsetWidth<44||el.offsetHeight<44)out.push('small '+(el.id||el.innerText));
          if(el.tagName==='BUTTON'&&el.scrollWidth>el.clientWidth+1)out.push('overflow '+el.innerText);
        }
        return out;
      });
      if(problems.length){console.error('Layout',page.viewportSize(),problems);errors.push(...problems);}
    };
    for(const [width,height] of [[320,680],[360,800],[390,844],[412,915],[768,1024],[1440,960]]){
      await page.setViewportSize({width,height});
      await page.reload();
      await page.waitForSelector('#looks canvas',{timeout:8000});
      await check();
      await page.screenshot({path:'screens/'+width+'.png'});
      for(const tab of ['fonts','graphics','text','motion','texture','wheel']){
        await page.locator('[data-tab="'+tab+'"]').evaluate(el=>el.click());
        if(tab!=='wheel')await page.locator('[data-pick]').nth(1).evaluate(el=>el.click());
        await check();
      }
      await page.locator('[data-tab="colours"]').evaluate(el=>el.click());
      await page.evaluate(()=>scrollTo(0,0));
      console.log('PASS layout: '+width+' x '+height);
    }
    await page.locator('[data-tab=creator]').evaluate(el=>el.click());
    const click=selector=>page.locator(selector).first().evaluate(el=>el.click());
    const tab=key=>click('[data-tab="'+key+'"]');
    await page.waitForSelector('#looks canvas',{timeout:7000});
    assert.equal(await page.locator('#looks canvas').count(),10);
    for(const id of ['1','2','3','0']){
      await page.selectOption('#reference',id);
      assert.equal(await page.locator('#looks [aria-pressed=true]').count(),1);
    }
    const captionExamples=new Set();
    for(let i=0;i<10;i++){
      await click('[data-look="'+i+'"]');
      captionExamples.add(await page.evaluate(()=>state.caption));
      await click('#openGuide');
      assert(await page.locator('#instructions li').count()>=5);
      await page.keyboard.press('Escape');
      await check();
    }
    assert.equal(captionExamples.size,10);
    await click('[data-look="0"]');
    await page.evaluate(()=>Promise.all(document.getAnimations().map(a=>a.finished)));
    await page.screenshot({path:'screens/looks.png',fullPage:true});
    await click('#edit');
    await page.fill('#fields input:first-of-type','Dr Example');
    await page.keyboard.press('Escape');
    await click('#play');
    const waitPNG=page.waitForEvent('download');
    await click('#export');
    const pngFile=await waitPNG;
    const pngData=fs.readFileSync(await pngFile.path());
    assert.equal(pngData.readUInt32BE(16),1920);
    assert.equal(pngData.readUInt32BE(20),1080);
    assert.equal(pngData[25],6);
    const pixels=await page.evaluate(async data=>{
      const img=new Image();
      img.src='data:image/png;base64,'+data;
      await img.decode();
      const c=document.createElement('canvas');c.width=img.width;c.height=img.height;
      const ctx=c.getContext('2d');ctx.drawImage(img,0,0);
      return [ctx.getImageData(900,300,1,1).data[3],ctx.getImageData(160,750,1,1).data[3]];
    },pngData.toString('base64'));
    assert.deepEqual(pixels,[0,255]);
    for(const group of ['fonts','graphics','text','motion','texture']){
      await tab(group);
      assert.equal(await page.locator('[data-pick]').count(),10);
      for(let i=0;i<10;i++){
        await click('[data-pick="'+(group==='texture'?i+1:i)+'"]');
        await check();
      }
      if(group==='text')await click('.wordRow button:nth-child(2)');
      await page.screenshot({path:'screens/'+group+'.png'});
    }
    await tab('wheel');
    await click('[data-key=fg]');
    await page.fill('#wheelHex','#FFFF00');
    await click('[data-key=bg]');
    await page.fill('#wheelHex','#FFFFFF');
    await page.selectOption('#surface','2');
    await page.locator('#strength').evaluate(el=>{el.value=65;el.dispatchEvent(new Event('input'));});
    assert.match(await page.innerText('#reading'),/Bad/);
    await click('#fix');
    assert.match(await page.innerText('#reading'),/Excellent/);
    await page.click('#spectrum');
    await page.screenshot({path:'screens/wheel.png',fullPage:true});
    await page.setViewportSize({width:360,height:800});
    await page.locator('#workspace').evaluate(el=>scrollTo(0,el.offsetTop-document.querySelector('#previewCard').offsetHeight-8));
    await check();
    await page.screenshot({path:'screens/phoneWheel.png'});
    await tab('creator');
    await check();
    await page.screenshot({path:'screens/phoneCreator.png'});
    await page.setViewportSize({width:1440,height:960});
    await page.evaluate(()=>scrollTo(0,0));
    await tab('colours');
    console.log('PASS: three channel modes, 10 guided looks, 50 choices, PNG transparency, wheel and contrast fix');
    await page.click('#more');
    assert.equal(await page.locator('.pair').count(),12);
    await page.click('#manualBtn');
    await page.fill('#fgHex','#FFFF00');
    await page.fill('#bgHex','#FFFFFF');
    assert.match(await page.innerText('#manualScore'),/Bad/);
    await page.fill('#fgHex','#000000');
    assert.match(await page.innerText('#manualScore'),/21:1.*Excellent/);
    await page.click('#theme');
    await page.click('#safe');
    await page.click('#save');
    await page.fill('#client','Test client');
    await page.click('#saveForm button');
    await page.click('#clients button:first-child');
    await check();
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(()=>scrollTo(0,0));
    await check();
    await page.screenshot({path:'screens/light.png'});
    const png=await page.screenshot();
    await page.setInputFiles('#file',{name:'test.png',mimeType:'image/png',buffer:png});
    await page.waitForSelector('#sample',{state:'hidden',timeout:5000});
    assert((await page.locator('.swatch').count())<=8);
    await page.click('#safe');
    await page.evaluate(()=>scrollTo(0,0));
    await page.screenshot({path:'screens/portrait.png'});
    await tab('text');
    await click('#edit');
    await page.fill('#fields input:first-of-type','Keep this exact sentence.');
    await page.keyboard.press('Escape');
    await tab('creator');
    await click('[data-look="2"]');
    await tab('text');
    assert.equal(await page.locator('#caption').getAttribute('aria-label'),'Caption · Keep this exact sentence.');
    await check();
    // Known full-frame pixels test colour conversion, the sampler and the /10 score.
    await page.evaluate(()=>{
      function testFrame(colour){
        const canvas=document.createElement('canvas');canvas.width=320;canvas.height=180;
        const ctx=canvas.getContext('2d');ctx.fillStyle=colour;ctx.fillRect(0,0,320,180);
        frameStats=analyse(canvas);frameStats.light=[];
        showOnly('lower');state.power=0;
        applyPair('#FFFFFF','#000000');
        const {edge,bare,score}=assess(settings());
        return [edge,bare,score];
      }
      for(const [colour,expected] of [['#FFFFFF',[21,1,10]],['#000000',[1,21,8]]]){
        const actual=testFrame(colour);
        if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error('Frame contrast '+colour+' '+actual);
      }
    });
    console.log('PASS: known white and black frames score 10/10 and 8/10 for a black card with white text');
    await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
    await page.context().setOffline(true);
    await page.reload();
    await page.waitForSelector('#looks canvas',{timeout:8000});
    assert.deepEqual(errors,[]);
    console.log('PASS manual check, palette save, image input and offline reload');
  } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
