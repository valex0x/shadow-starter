// Use the same isolated browser and project root as the Python export path.
const {chromium}=require(process.argv[2]);
const fs=require("node:fs"),path=require("node:path");
const root=fs.realpathSync(process.argv[3]);
let browser,page;
async function serve(route){
  try {
    const url=new URL(route.request().url());
    const parts=decodeURIComponent(url.pathname).split("/").slice(1);
    if(url.origin!=="https://scene.invalid" || parts.some(p=>!p||p.startsWith(".")||/[\\:\0]/.test(p)))
      return route.abort();
    const file=fs.realpathSync(path.join(root,...parts));
    const name=path.relative(root,file);
    if(name.startsWith("..")||path.isAbsolute(name)||!fs.statSync(file).isFile())return route.abort();
    return route.fulfill({path:file});
  }catch{return route.fulfill({status:404,body:"Missing scene file"})}
}
async function run(m){
  if(m.op==="start"){
    let last;
    for(const name of m.requested?[m.requested]:["chromium","msedge","chrome"]){
      try{
        browser=await chromium.launch({channel:name==="chromium"?undefined:name});
        page=await browser.newPage({offline:true,serviceWorkers:"block"});
        await page.route("**/*",serve);
        return name;
      }catch(e){if(browser)await browser.close();browser=null;last=e}
    }
    throw last;
  }
  if(m.op==="open"){await page.goto(m.url);return}
  if(m.op==="evaluate"){
    // Python calls a function expression. Node evaluates a string literally.
    const js=m.expression.includes("=>") ?
      "("+m.expression+")(..."+JSON.stringify(m.args)+")" : m.expression;
    return page.evaluate(js);
  }
  throw Error("Unexpected browser request");
}

(async()=>{
  const lines=require("node:readline").createInterface({input:process.stdin});
  try{
    for await(const line of lines){
      try{console.log(JSON.stringify({result:await run(JSON.parse(line))}))}
      catch(e){console.log(JSON.stringify({error:e.message}))}
    }
  }finally{if(browser)await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
