// Use the close-up Rook 17 and Kade 19 fitted rigs, including rigid
// shoulder shells, the resting hand solver and the full strand pass.
import {join} from 'node:path';
import {readFileSync} from 'node:fs';
import {drape} from './motor-drape.mjs';
import {fitPortrait} from './motor-portrait.mjs';
import {sourceSurface} from './motor-surface.mjs';
import {apronLight} from './motor-light.mjs';
const read=k=>JSON.parse(readFileSync('docs/reference/motor-pool/'+k+'.json'));
export function kit(root){
 const files={},overrides={};
 for(const id of ['rook-17','kade-19']){
  files[id.split('-')[0]]=join(root,id+'.bin');
  overrides['art/motor-'+id+'.webp']=join(root,'motor-'+id+'.webp');
 }
 return {files,overrides};
}
export function install(run,files){
 const motor=run('motorCast'),models={};
 for(const [role,path] of Object.entries(files)){
  const m=models[role]=motor.install(role,readFileSync(path));
  if(!m.meta.fine?.some(Boolean))throw Error('Missing portrait detail for '+role);
 }
 return models;
}
const marks={
 rook:[[[.559,.891,-.061],[.356,.846,-.117],-1.38,-.04,-.26],
        [[.575,.977,.343],[.21,.858,.003],-1.24,-.12,-1.35]],
 kade:[[[.00,.81,-.644],[.058,.854,-.513],.092,-.15,.03],
       [[.470,.914,-.552],[.463,.849,-.462],.31,-.12,-.19]]
};
export function pilots(run,models,files,poses,stone){
 const motor=run('motorCast'),guards=read('guards'),groom=read('groom');
 const V=run('V'),mount=run('mountToWorld');
 return (room,r)=>{
  const cast=room.cast.filter(a=>a.role!=='van-esch');
  for(const actor of cast){
   const {role}=actor,fit=poses[role],m=models[role],rook=role==='rook';
   const {belt,chest,head}=fit;
   const arms=marks[role].map(([elbow,wrist,aim,pitch,roll])=>({elbow,wrist:wrist.slice(),aim,pitch,roll,rest:true}));
   const pos=[belt[0],.82-.9785,belt[2]];
   Object.assign(actor,{pos,yaw:chest[0],eye:room.camera.eye,look:stone,marks:{belt,chest,head,neck:[0,0,0],arms},
    jaw:0,pad:arms[1].wrist,speech:{},smile:0,brow:-.12,restHands:true});
   if(!rook)actor.grips=null;
   m.posture=true;
   const sections={[role+'L']:{start:[.05,.012,0]},[role+'R']:{start:[.03,.021,0]}};
   drape(actor,models,files,sections,0,0,0,0,guards,0);
   fitPortrait(m,groom[role].map(x=>x*.77),rook?sourceSurface(files.rook):null);
   motor.draw(actor,0,r);
   const world=p=>mount(p,actor.pos,V.basis(actor.yaw),1);
   const point=(i,p)=>world([0,4,8].map(j=>V.dot(m.frames[i].slice(j,j+3),p)+m.frames[i][j+3]));
   const joints={};
   for(const [name,p] of Object.entries(m.meta.joints))if(name.startsWith('face-'))joints[name]=point(1,p);
   for(const {s,e,w,side} of m.bones){
    const n=side<0?'left-':'right-',i=side<0?2:8;
    joints[n+'shoulder']=point(i,s);joints[n+'elbow']=point(i,e);joints[n+'wrist']=point(i+2,w);
   }
   actor.points=joints;
   const p=m.mesh.p,root=V.basis(actor.yaw),verts=new Float32Array(p.length);
   let low=Infinity;
   for(let j=0;j<p.length;j+=3){
    const q=mount([p[j],p[j+1],p[j+2]],actor.pos,root,1);
    if(q[2]>(q[0]>.47?.065:-.19)&&q[1]>.745){
     low=Math.min(low,q[1]);
     if(q[1]<.83){
      const y=.82025+.00975*Math.exp((q[1]-.83)/.00975);
      p[j+1]+=y-q[1];q[1]=y;
     }
    }
    for(let k=0;k<3;k++)verts[j+k]=q[k]*1000;
   }
   actor.low=low;
   Object.defineProperty(actor,'surface',{value:{verts,index:m.mesh.castIndex}});
  }
  const opposite=([x,y,z])=>[-x,y,-z];
  apronLight({cast:cast.map(a=>({...a,pos:opposite(a.pos),yaw:a.yaw+Math.PI})),
   camera:{eye:opposite(room.camera.eye)},lamps:room.lamps.map(opposite)},models,r.faces);
 };
}
