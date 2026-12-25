// Exercise the frozen HTML without writing synthetic pins into a live log.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {runInNewContext} from 'node:vm';

export async function castViewer(site,search='?view=face-1&outfit=all&skin&marks&edge&trace'){
 const nodes={},queue=[],sheet={},notes=[];
 const element=()=>({checked:false,value:'',clientWidth:320,clientHeight:340,options:[],children:[],
  add(opt){this.options.push(opt)},append(...children){this.children.push(...children);for(const q of children)if(q.id)nodes[q.id]=q},
  replaceChildren(){this.children=[]},focus(){},setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0,width:320,height:340}},
  getContext(){return {drawImage(im){this.im=im},getImageData(){return {data:this.im.rgba}},
   putImageData(im){sheet.frame=im.data},beginPath(){},lineTo(){},moveTo(){},closePath(){},stroke(){},fillRect(){},arc(){},fill(){},fillText(){}}}
 });
 const el=k=>nodes[k]??=element();
 el('focus').value='full';
 class Image{
  set src(name){
   this.width=this.naturalWidth=readFileSync(join(site,name)).readUInt32BE(16);
   this.rgba=execFileSync('ffmpeg',['-v','error','-i',join(site,name),'-pix_fmt','rgba','-f','rawvideo','pipe:1'],{maxBuffer:1e7});
   this.height=this.rgba.length/(4*this.width);
   this.onload();
  }
 }
 const context={document:{getElementById:el,createElement:element,body:{dataset:{study:'isolated'}}},
  devicePixelRatio:1,ImageData:class{constructor(data){this.data=data}},Image,URLSearchParams,
  Option:class{constructor(label,value){this.value=value}},window:{addEventListener(){}},
  location:{search},requestAnimationFrame:fn=>queue.push(fn),
  fetch:async(url,options)=>{
   assert.equal(url,'/notes');
   if(options.body)notes.push(JSON.parse(options.body));
   return {ok:true,json:async()=>({study:'isolated',notes})};
  }};
 const run=name=>runInNewContext(readFileSync(join(site,name),'utf8').match(/<script>([\s\S]+)<\/script>/)[1],name==='index.html'?context:{...context});
 run('index.html');
 await new Promise(resolve=>setImmediate(resolve));
 function paint(){
  assert.ok(queue.length);
  while(queue.length)queue.shift()();
  assert.ok(sheet.frame.some(x=>x));
  return Buffer.from(sheet.frame);
 }
 return {nodes,notes,el,context,paint,run};
}
