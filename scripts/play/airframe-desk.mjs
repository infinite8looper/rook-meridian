import {raster} from './model-fit-raster.mjs';
const el=id=>document.getElementById(id);
const target=el('model'),ctx=target.getContext('2d'),art=el('art'),guide=el('guide');
const {rows,key}=await fetch('models.json').then(r=>r.json());
const images=new Map(),models=new Map();
let row,view,state,drag,placing=false,pin=null,frame=null,queue=0,loading=0,notes=[];
function menu(id,items,current,choose){
 el(id).replaceChildren(...items.map((item,i)=>{
  const b=document.createElement('button');
  b.textContent=item.name;b.setAttribute('aria-pressed',i===current);
  b.onclick=()=>choose(i);
  return b;
 }));
}
async function image(name){
 if(!images.has(name)){
  const img=new Image();img.src=name;
  images.set(name,img.decode().then(()=>img));
 }
 return images.get(name);
}
async function object(r){
 if(!r.file)return null;
 if(!models.has(r.id))models.set(r.id,(async()=>{
  const [data,img]=await Promise.all([fetch(r.file).then(x=>x.arrayBuffer()),image(r.atlas)]);
  const mesh={layers:r.layers};
  let start=0;
  for(const [name,k] of Object.entries({p:3,n:3,c:3,e:1,uv:2})){
   mesh[name]=new Float32Array(data,start,r.points*k);start+=4*r.points*k;
  }
  const c=document.createElement('canvas'),w=c.width=img.naturalWidth,h=c.height=img.naturalHeight;
  const t=c.getContext('2d');t.drawImage(img,0,0);
  return {mesh,atlas:{w,h,pixels:t.getImageData(0,0,w,h).data}};
 })());
 return models.get(r.id);
}
function setPin(n){
 pin=n;placing=false;target.classList.remove('pin');
 el('pin').setAttribute('aria-pressed',false);el('editor').hidden=true;
}
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
async function open(r,i=0,replay=null){
 const job=++loading;
 frame=null;
 const c=r.cameras[i];
 const [model,ref,shot]=await Promise.all([object(r),image(c.reference),c.frame?image(c.frame):null]);
 if(job!==loading)return;
 row=r;view=i;frame={model,ref,shot,c};
 location.hash=r.id;
 menu('items',rows,rows.indexOf(r),k=>open(rows[k]));
 menu('cameras',r.cameras,i,k=>open(r,k));
 const [,,w,h]=c.rect;
 target.width=art.width=1200;target.height=art.height=Math.round(1200*h/w);
 el('options').hidden=!model;
 el('layer').replaceChildren(new Option('Full assembly',''),...Object.keys(r.layers||{}).map(s=>new Option(s,s)));
 state=replay?{...replay}:{pitch:c.pitch||0,yaw:c.yaw||0,zoom:1,dx:0,dy:0,layer:'',lit:true,mapped:true,mix:0};
 el('layer').value=state.layer;el('lit').checked=state.lit;el('mapped').checked=state.mapped;
 el('mix').value=Math.round(state.mix*100);
 el('caption').textContent=model?'3D study · '+(r.points/3).toLocaleString()+' triangles':'Game software render · '+c.age+' s';
 const people=c.mode==='clerk'?'Rook 17 and the clerk 08':c.mode==='fitter'?'The fitter 08':'Rook 17 and Kade 19';
 guide.textContent=(model?'Drag the model to rotate. Shift-drag to pan.':'Drag to pan. These are frames from the game’s software renderer. The exterior uses the base sky without moving haze. Cast from the dressed studies · '+people+'.' + (c.mode==='pair'||c.mode==='fitter'?' Inspection camera.':''))+
 ' Scroll or use + and − to zoom. Choose Place pin, then click the right image.'+
 (c.score?' Registered silhouette overlap '+(100*c.score.iou).toFixed(1)+'% at reset.':'');
 setPin(replay);
 el('message').textContent=replay?.text||'';
 draw();list();
}
function draw(){
 if(!frame)return;
 const {model,ref,shot,c}=frame;
 const [x,y,w,h]=c.rect,W=target.width,H=target.height,k=W/w;
 const zoom=state.zoom,dx=state.dx*W,dy=state.dy*H;
 const paint=(g,img,src)=>{
  g.drawImage(img,...src,W*(1-zoom)/2+dx,H*(1-zoom)/2+dy,W*zoom,H*zoom);
 };
 const t=art.getContext('2d');t.clearRect(0,0,W,H);paint(t,ref,[x,y,w,h]);
 ctx.clearRect(0,0,W,H);
 if(model){
  const [a,b]=c.offset||[0,0];
  const camera={...c,width:W,height:H,pitch:state.pitch,yaw:state.yaw,
   scale:c.scale*k*zoom,offset:[dx+a*k*zoom,dy+b*k*zoom]};
  const {frame:pixels}=raster(model.mesh,state.mapped?model.atlas:null,camera,state.layer,state.lit);
  ctx.putImageData(new ImageData(pixels,W,H),0,0);
 }else paint(ctx,shot,[0,0,shot.width,shot.height]);
 if(state.mix){ctx.globalAlpha=state.mix;ctx.drawImage(art,0,0);ctx.globalAlpha=1;}
 if(pin){
  ctx.beginPath();ctx.arc(pin.x*W,pin.y*H,12,0,Math.PI*2);
  ctx.lineWidth=9;ctx.strokeStyle='#092024';ctx.stroke();
  ctx.lineWidth=5;ctx.strokeStyle='#ffbf60';ctx.stroke();
 }
}
function refresh(){
 if(!queue)queue=requestAnimationFrame(()=>{queue=0;draw()});
}
function list(){
 const current=notes.filter(n=>n.id===row.id);
 el('count').textContent=current.length+' notes on this revision';
 el('notes').replaceChildren(...current.map((n,i)=>{
  const b=document.createElement('button');
  b.textContent=(i+1)+' · '+row.cameras[n.view].name+' · '+n.text;
  b.onclick=()=>open(row,n.view,n);
  return b;
 }));
}
function position(e){
 const box=target.getBoundingClientRect();
 return {x:clamp((e.clientX-box.left)/box.width,0,1),y:clamp((e.clientY-box.top)/box.height,0,1)};
}
el('pin').onclick=()=>{
 if(!frame)return;
 placing=!placing;target.classList.toggle('pin',placing);
 el('pin').setAttribute('aria-pressed',placing);
 el('message').textContent=placing?'Click the right image to mark this exact view.':'';
};
target.onpointerdown=e=>{
 if(!frame)return;
 const p=position(e);
 if(placing){
  setPin({...state,...p,key,id:row.id,view});el('editor').hidden=false;
  el('text').value='';el('text').focus();el('message').textContent='';refresh();return;
 }
 if(!el('editor').hidden)return;
 target.setPointerCapture(e.pointerId);drag={...state,...p,pan:e.shiftKey||!frame.model};
};
target.onpointermove=e=>{
 if(!drag)return;
 const p=position(e),x=p.x-drag.x,y=p.y-drag.y;
 pin=null;
 if(drag.pan){state.dx=clamp(drag.dx+x,-5,5);state.dy=clamp(drag.dy+y,-5,5)}
 else{state.yaw=(drag.yaw+360*x)%360;state.pitch=(drag.pitch+180*y)%360}
 refresh();
};
target.onlostpointercapture=()=>{drag=null};
function zoom(f){
 if(!frame||!el('editor').hidden)return;
 pin=null;state.zoom=clamp(state.zoom*f,.45,4);refresh();
}
target.onwheel=e=>{e.preventDefault();zoom(e.deltaY<0?1.12:1/1.12)};
el('plus').onclick=()=>zoom(1.3);el('minus').onclick=()=>zoom(1/1.3);
el('reset').onclick=()=>open(row,view);
for(const id of ['layer','lit','mapped','mix'])el(id).oninput=()=>{
 state[id]=id==='layer'?el(id).value:id==='mix'?Number(el(id).value)/100:el(id).checked;
 if(!el('editor').hidden)Object.assign(pin,state);
 refresh();
};
el('cancel').onclick=()=>{setPin(null);refresh()};
el('save').onclick=async()=>{
 const text=el('text').value.trim();if(!pin||!text)return;
 el('save').disabled=true;
 try{
  const response=await fetch('notes',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...pin,text})});
  if(!response.ok)throw Error();
  notes=(await response.json()).notes;list();
  el('editor').hidden=true;el('message').textContent='Saved to this version on this Mac.';
 }catch{el('message').textContent='Could not save. Keep this note and check that the same study is running.'}
 finally{el('save').disabled=false}
};
notes=(await fetch('notes').then(r=>r.json())).notes;
await open(rows.find(r=>r.id===location.hash.slice(1))||rows[0]);
window.addEventListener('hashchange',()=>{
 const next=rows.find(r=>r.id===location.hash.slice(1))||rows[0];
 if(next!==row)return open(next);
});
