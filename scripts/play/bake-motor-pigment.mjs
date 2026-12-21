// Run from the expansion checkout, using the same verified studies as
// bake-motor-cast. Only the local material shader is sampled here.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,basename} from 'node:path';
import {execFileSync} from 'node:child_process';
import {roster,directory} from './cast-desk.mjs';
import {game} from '../game-vm.mjs';
import {clothFinish} from './tailor-finish.mjs';
import {kadeFinish} from './kade-material.mjs';
import {armPigment,complexion,forearmChart,handPigment,keyArmPigment,keyHandPigment} from './motor-complexion.mjs';
import {paintGrip} from './motor-grip.mjs';

// Weft skips across the warp in the tailored twill. Work in the
// unposed chart so that the thread direction follows the fabric.
function twill(i,x,y,z,sleeve){
 const around=Math.atan2(sleeve?Math.abs(x)-(232-59*(y-880)/540):x,
  sleeve?z-(28-59*(y-880)/540):z*.84);
 const u=around*(sleeve?49:112);
 // Sparse contrasting yarns on the working sleeve form the worn
 // check in the painted reach. Use the same chart as the twill so
 // crossings stay in the cloth as the elbow rolls.
 const stripe=t=>Math.max(0,1-Math.abs(t-Math.round(t/36)*36)/1.35);
 const check=sleeve&&x>0?32*stripe(u+.8*Math.sin(y*.055))+24*stripe(y+.9*Math.sin(u*.13)):0;
 const diagonal=2.07*u-1.75*y+.8*Math.sin(.12*u)+.3*Math.sin(.16*y);
 let seed=Math.imul(i,0x7feb352d);
 seed=Math.imul(seed^(seed>>>15),0x846ca68b);
 const wear=((seed^(seed>>>16))>>>0)/4294967296;
 return check+14*Math.cos(diagonal)+7*Math.sin(2.83*u+.45*y)+37*(wear-.5)+(wear>.983?52:0);
}

const [root,out,...roles]=process.argv.slice(2);
if(!root||!out)throw Error('Pass the Reviews root and output directory');
mkdirSync(out,{recursive:true});
const cast=game()('motorCast');
for(const role of roles.length?roles:['rook','kade']){
 const rook=role==='rook';
 if(!rook&&role!=='kade')throw Error('Unknown fitted surface');
 const meshPath=process.env.MOTOR_CAST_DIR?join(process.env.MOTOR_CAST_DIR,basename(cast.path(role))):cast.path(role);
 const file=readFileSync(meshPath),start=8+file.readUInt32LE(4);
 const actor=cast.install(role,file),{mesh,xyz,meta}=actor,{uv,e,castIndex:idx}=mesh;
 const row=roster().find(r=>r.id===role);
 if(row.study!==mesh.study)throw Error('Study and mesh differ');
 const {loadMotorStudy}=await import('./'+role+'-motor-export.mjs');
 const {model,views,colors,sheets,hair,tone}=loadMotorStudy(join(root,directory(row)));
 const materials={head:0,hand:0,arm:0};
 for(const [label,name] of Object.entries({
  shirt:rook?'Work shirt':'Right thermal collar',jacket:rook?'Jacket':'Outer jacket',
  sleeve:'Right sleeve',hair:rook?'umber locks':'Swept crop',...rook?{}:{pauldron:'Right pauldron crown'}
 })){
  const id=model.findIndex(m=>m.name===name);
  if(id<0)throw Error(name);
  materials[label]=id;
 }
 materials.locks=materials.wisps=materials.hair;
 const labels=Array.from(e,(_,i)=>meta.labels[file[start+10*i+9]]);
 if(rook&&meta.fine)forearmChart(actor,i=>labels[i]);
 function finish(xyz,ids,depth){
  const n=ids.length,pixels=new Uint8ClampedArray(n*4);
  for(let j=0;j<n;j++)if(depth[j]){
   const raw=colors[model[ids[j]].kind],value=rook?parseInt(raw.slice(1),16):raw;
   if(!Number.isInteger(value))throw Error('Invalid layer colour');
   pixels[4*j]=value>>16;pixels[4*j+1]=value>>8&255;pixels[4*j+2]=value&255;pixels[4*j+3]=255;
  }
  if(rook)clothFinish(model,pixels,ids,xyz,depth,n,1,hair,tone);
  else kadeFinish(model,pixels,ids,xyz,depth,n,1,sheets,views,true);
  return pixels;
 }
 // Compare dense surface samples with the same dye sampled on the
 // triangle corners. The difference retains the underlying painted
 // colour changes across the trim, fasteners and individual locks.
 const rest=xyz.map(v=>v*1000);
 const corner=finish(rest,Uint16Array.from(labels,l=>materials[l]??0),e.map((v,i)=>uv[2*i]>=0?1:0));
 const w=2048,n=w*w,ids=new Uint16Array(n),pos=new Float32Array(3*n),base=new Uint8ClampedArray(3*n);
 const depth=new Float32Array(n),outer=new Float32Array(n).fill(-Infinity);
 for(let k=0;k<idx.length;k+=3){
  const a=idx[k],b=idx[k+1],c=idx[k+2];
  if(e[a]===0&&e[b]===0&&e[c]===0)continue;
  const label=labels[a],id=materials[label];
  if(id===undefined||labels[b]!==label||labels[c]!==label)throw Error('Mixed chart '+label);
  const ax=w*uv[2*a]-.5,ay=w*uv[2*a+1]-.5,bx=w*uv[2*b]-.5,by=w*uv[2*b+1]-.5,cx=w*uv[2*c]-.5,cy=w*uv[2*c+1]-.5;
  const det=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
  if(Math.abs(det)<1e-7)continue;
  const right=Math.floor(Math.max(ax,bx,cx)),bottom=Math.floor(Math.max(ay,by,cy));
  for(let y=Math.ceil(Math.min(ay,by,cy));y<=bottom;y++)
   for(let x=Math.ceil(Math.min(ax,bx,cx));x<=right;x++){
    const v=((x-ax)*(cy-ay)-(y-ay)*(cx-ax))/det;
    const s=((y-ay)*(bx-ax)-(x-ax)*(by-ay))/det,u=1-v-s;
    if(Math.min(u,v,s)<0)continue;
    const i=y*w+x;
    const X=u*rest[3*a]+v*rest[3*b]+s*rest[3*c];
    const Z=u*rest[3*a+2]+v*rest[3*b+2]+s*rest[3*c+2];
    const d=label==='hand'||label==='pauldron'?Math.abs(X):X*X+Z*Z;
    if(outer[i]>=d)continue;
    outer[i]=d;
    depth[i]=1;ids[i]=id;
    for(let j=0;j<3;j++){
     pos[3*i+j]=u*rest[3*a+j]+v*rest[3*b+j]+s*rest[3*c+j];
     base[3*i+j]=u*corner[4*a+j]+v*corner[4*b+j]+s*corner[4*c+j];
    }
   }
 }
 const clean=finish(pos,ids,depth),rgb=Buffer.alloc(n*3,128);
 const fineSkin=meta.fine&&process.env.MOTOR_PORTRAIT_GRAIN!=='0';
 const tailored=role==='kade'&&meta.labels.includes('pauldron-twill');
 let count=0;
 for(let i=0;i<n;i++)if(depth[i]){
  count++;
  const m=model[ids[i]],boost=m.kind==='body'?1.05:m.layer==='hair'?1.4:1.25;
  const cloth=tailored&&(ids[i]===materials.sleeve||ids[i]===materials.jacket);
  const skin=fineSkin&&ids[i]===materials.head?complexion(rook,pos[i*3],pos[i*3+1],pos[i*3+2]):0;
  const thread=cloth?twill(i,pos[i*3],pos[i*3+1],pos[i*3+2],ids[i]===materials.sleeve):0;
  for(let j=0;j<3;j++){
   const prior=base[3*i+j],delta=clean[4*i+j]-prior;
   rgb[3*i+j]=Math.min(218,Math.max(47,Math.round(128+thread+skin+128*boost*delta/(prior+12))));
  }
 }
 if(rook&&fineSkin){armPigment(rgb);handPigment(rgb)}
 if(tailored&&meta.labels.includes('arm'))keyHandPigment(rgb);
 if(role==='kade'&&meta.labels.includes('arm'))paintGrip(actor,rgb);
 if(tailored&&meta.labels.includes('arm')){
  for(let y=1270;y<1536;y++)if(depth.subarray(y*w+1536,(y+1)*w).includes(1))
   throw Error('No room for Kade’s exposed forearm');
  keyArmPigment(rgb);
 }
 const ppm=Buffer.concat([Buffer.from('P6\n'+w+' '+w+'\n255\n'),rgb]);
 const blob=execFileSync('cwebp',['-quiet','-q','94','-m','5','-o','-','--','-'],
  {input:ppm,maxBuffer:8*n});
 const path=join(out,mesh.surfaceAtlas.split('/').pop());
 writeFileSync(path,blob);
 console.log(path,count+' painted texels',blob.length+' bytes');
}
