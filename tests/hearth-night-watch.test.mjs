import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Hearth prints each label at bottle scale, without a stretched back seam',()=>{
 const {run}=game();
 run(`const wraps=Landmarks.hearthBarRoom().labels;
 const paper=Art.image(wraps.surfaceAtlas);`);
 assert.ok(run("paper===Art.image('paper/hearth-stock')&&paper.width===1024&&paper.height===1024"));
 assert.ok(run(`(()=>{
  const {p,n,uv}=wraps,seen=new Set();
  for(let j=0;j<p.length;j+=9){
   const v=j/3*2;
   const a=uv[v],b=uv[v+1],c=uv[v+2],d=uv[v+3],e=uv[v+4],f=uv[v+5];
   if(!(Math.abs((c-a)*(f-b)-(d-b)*(e-a))>1e-7))return false;
   const slot=2*Math.floor(4*(b+d+f)/3)+Math.floor(2*(a+c+e)/3);
   if(!hearthNightStock[slot]||Math.max(a,c,e)-Math.min(a,c,e)>.013)return false;
   const [z,h,r,i]=hearthNightStock[slot],[low,high]=hearthPrintLimits[i];
   const dx=p[j]+hearthBarOrigin[0]+13.057,dz=p[j+2]+hearthBarOrigin[2]-z;
   if(Math.abs(Math.hypot(dx,dz)-r*1.017)>.0001||dx*n[j]+dz*n[j+2]<=0)return false;
   // Compare the physical horizontal and vertical radii of a 48-unit seal.
   const width=48*hearthPrintScale(slot)/1024*2*Math.PI*r*1.017;
   if(Math.abs(width-48/256*h*(high-low)/.964)>.0001)return false;
   seen.add(slot);
  }
  return seen.size===hearthNightStock.length;
 })()`));
});

test('the hanging stemware sits on both rails, clear of the lamp and the bottle seals',()=>{
 const {run}=game();
 const check=run(`(()=>{
   const {p,e}=Landmarks.hearthBarRoom();
   const stockTop=hearthRackTop+Math.max(...hearthNightStock.map(([,h])=>h*1.04));
   const rack=hearthStemware.map(z=>({z,feet:new Set(),bottom:2,top:0,width:0}));
   const rails=new Set();
   for(let i=0;i<e.length;i++){
     const [x,y,z]=V.add(p.slice(i*3,i*3+3),hearthBarOrigin),dx=x+13.057;
     if(Math.abs(dx)>.05||y<1.41||z<20.62||z>21.25)continue;
     if(e[i]===-4&&Math.abs(y-1.535)<1e-5&&Math.abs(Math.abs(dx)-.017)<1e-5)
       rails.add(Math.sign(dx)+':'+Math.round(z*1000));
     if(e[i]!==-13)continue;
     const glass=rack.find(g=>Math.abs(g.z-z)<.033);
     if(!glass)return false;
     glass.bottom=Math.min(glass.bottom,y);
     glass.top=Math.max(glass.top,y);
     glass.width=Math.max(glass.width,Math.abs(z-glass.z));
     if(Math.abs(y-1.535)<1e-5&&Math.abs(dx)>.02)glass.feet.add(Math.sign(dx));
   }
   return rails.size===4&&rack.length===5&&rack.every((g,i)=>
    g.bottom>stockTop&&g.top<1.547-.004&&g.feet.size===2&&g.width>.025&&
    (!i||g.z-rack[i-1].z>g.width+rack[i-1].width));
 })()`);
 assert.ok(check);
});

test('the workshop roof carries the watch cab below the clinic shuttle circuit',()=>{
 const {run}=game();
 assert.ok(run(`(()=>{
  const m=Landmarks.hearthArrivalHall(),ship=Models.ship(5,'#948f79');
  let top=0;
  for(let j=0;j<m.e.length;j++)if(m.e[j]>1.45&&m.p[3*j]>74&&m.p[3*j]<80)top=Math.max(top,m.p[j*3+1]);
  if(!(top>13))return false;
  const extent=[0,0,0];
  for(let j=0;j<ship.p.length;j++)extent[j%3]=Math.max(extent[j%3],Math.abs(ship.p[j])*1.65);
  for(let j=0;j<=360;j++){
   const {pos,basis}=hearthApronTraffic(j*Math.PI/180/.021);
   const low=pos[1]-basis.reduce((n,a,k)=>n+Math.abs(a[1])*extent[k],0);
   if(low<top+1)return false;
  }
  return true;
 })()`));
});
