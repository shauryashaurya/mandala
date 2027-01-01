const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true});
 try{
  const page=await browser.newPage();
  await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href);
  for(const [width,height] of [[1280,800],[390,844],[320,480],[640,320]]){
   await page.setViewportSize({width,height});
   await page.click('#gifOptions');
   await page.fill('#gifPause','120');
   const dialog=page.locator('#gifDialog');
   await page.screenshot({path:path.resolve(__dirname,'../../mandala-gif-'+width+'.png')});
   const bounds=await dialog.evaluate(el=>{
    const rect=id=>document.getElementById(id).getBoundingClientRect();
    const box=el.getBoundingClientRect();
    const options=el.querySelector('.gif-options');
    return [box.left>=0,box.right<=innerWidth,box.top>=0,box.bottom<=innerHeight,
     options.scrollWidth<=options.clientWidth,options.clientHeight>60,
     rect('cancelGIF').bottom<=box.bottom,rect('exportGIF').top>=options.getBoundingClientRect().bottom,
     el.scrollWidth<=el.clientWidth,Math.abs(rect('gifArea').right-rect('gifSize').right)<1,
     rect('gifTools').top>rect('gifArea').bottom,rect('gifAlpha').top>rect('gifTools').bottom];
   });
   assert.ok(bounds.every(Boolean),'Dialog bounds or alignment failed at '+width+'px');
   await page.check('#gifAlpha');
   await page.uncheck('#gifAlpha');
   await page.click('#cancelGIF');
   assert.equal(await dialog.isVisible(),false);
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
