import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {runInNewContext} from 'node:vm';
import {mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {bake,reviewServer} from '../scripts/play/airframe-review.mjs';
import {raster} from '../scripts/play/model-fit-raster.mjs';
import {studyAssets} from '../scripts/play/hearth-study-assets.mjs';

test('the desk uses the captured model data and keeps replay pins on their exact view',
 {skip:!process.env.ROOK_FIT_ART},async t=>{
 const tmp=mkdtempSync(join(tmpdir(),'rook-object-test-'));
 t.after(()=>rmSync(tmp,{recursive:true,force:true}));
 const site=bake(tmp,true),server=reviewServer(site);
 server.listen(0,'127.0.0.1');await once(server,'listening');
 t.after(()=>server.close());
 const origin='http://127.0.0.1:'+server.address().port;
 const request=(name,options)=>fetch(origin+'/'+name,{...options,headers:{...options?.headers,origin}});
 const {rows,key}=await (await request('models.json')).json();
 assert.deepEqual(rows.map(r=>r.id),['waylark','writ','tag','bench']);
 assert.equal(rows[3].cameras.length,12);
 assert.deepEqual(rows[3].cast,{rook:17,kade:19,clerk:8,fitter:8});
 for(const r of rows)for(const c of r.cameras){
  if(!c.frame)continue;
  const png=Buffer.from(await (await request(c.frame)).arrayBuffer());
  assert.equal(png.readUInt32BE(16),1672);assert.equal(png.readUInt32BE(20),941);assert.ok(png.length>50000);
 }
 const {decode}=studyAssets('.',{fromSource:true});
 const html=await (await request('')).text(),dom={},ctx={
  drawImage(img){this.last=img.src},getImageData(){return {data:this.bitmap}},
  putImageData(img){this.last=img},clearRect(){},beginPath(){},arc(){},stroke(){}};
 function element(){
  const g=Object.create(ctx);
  return {classList:{toggle(){},remove(){}},replaceChildren(...c){this.children=c},
   getContext:()=>g,setAttribute(k,v){this[k]=v},getBoundingClientRect:()=>({width:500,height:300,left:0,top:0}),
   setPointerCapture(){},focus(){}};
 }
 for(const [,id] of html.matchAll(/id="([^"]+)"/g))dom[id]=element();
 const d={createElement:element,getElementById:id=>dom[id]};
 const events={};
 const inputs={window:{addEventListener:(name,f)=>events[name]=f},document:d,location:{hash:''},Option:class{},fetch:request,raster,
  Image:class{async decode(){
   if(this.src.endsWith('.png')){this.width=1672;this.height=941;return;}
   const p=decode('art/'+this.src)[0];this.naturalWidth=p.w;this.naturalHeight=p.h;this.pixels=p.pixels;
  }},
  ImageData:class{constructor(data,w,h){this.data=data;assert.equal(data.length,w*h*4)}},
  requestAnimationFrame:f=>{f();return 0}};
 ctx.drawImage=function(img){this.last=img.src;this.bitmap=img.pixels};
 const js=await (await request('airframe-desk.mjs')).text();
 await runInNewContext('(async()=>{'+js.slice(js.indexOf('const el='))+'})()',inputs);
 inputs.location.hash='#bench';
 await events.hashchange();
 assert.equal(dom.options.hidden,true);
 inputs.location.hash='#waylark';
 await events.hashchange();
 assert.equal(dom.options.hidden,false);
 for(let i=0;i<rows.length;i++){
  await dom.items.children[i].onclick();
  for(const button of dom.cameras.children){
   await button.onclick();
   const image=dom.model.getContext().last;
   if(i===3)assert.match(image,/shot-\d+\.png/);
   else assert.ok(image.data.some(n=>n>0));
  }
 }
 await dom.items.children[0].onclick();
 await dom.cameras.children[2].onclick();
 dom.model.onpointerdown({clientX:102,clientY:42});
 dom.model.onpointermove({clientX:161,clientY:67});
 dom.model.onlostpointercapture();
 dom.plus.onclick();dom.mix.value=28;dom.mix.oninput();
 dom.pin.onclick();dom.model.onpointerdown({clientX:250,clientY:150});
 dom.text.value='Only this view';await dom.save.onclick();
 const [n]=(await (await request('notes')).json()).notes;
 assert.equal(n.key,key);assert.equal(n.view,2);assert.equal(n.mix,.28);assert.equal(n.x,.5);assert.equal(n.y,.5);
 assert.equal(n.zoom,1.3);assert.notEqual(n.yaw,-90);
 await dom.reset.onclick();await dom.notes.children[0].onclick();
 assert.equal(dom.message.textContent,n.text);assert.equal(+dom.mix.value,28);
 for(const [edit,status] of [[{key:'old'},409],[{layer:'invalid'},400],[{x:2},400],[{text:'  '},400]]){
  const response=await request('notes',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...n,...edit})});
  assert.equal(response.status,status);
 }
 assert.equal((await (await request('notes')).json()).notes.length,1);
 assert.equal((await request('missing')).status,404);
 const file=join(site,'waylark.bin');
 writeFileSync(file,readFileSync(file).subarray(8));
 assert.throws(()=>reviewServer(site),/do not match/);
});
