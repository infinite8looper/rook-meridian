// Fit over Senet's measured skeleton. Keep the pose observations in xyz
// and record the fitted joints in rest. +X is her right, +Z is forward.
import {senetSpan} from './senet-fit.mjs';
import {senetSkin} from './senet-skin.mjs';
import {refineSkin} from './cast-subdivide.mjs';
const {abs,sign,exp}=Math;
const bell=t=>exp(-t*t);
const mix=(a,b,t)=>a+(b-a)*t;
const clip=t=>Math.min(1,Math.max(0,t));
const ease=t=>clip(t)**2*(3-2*clip(t));
function sample(table,y){
 let i=1;
 while(i+1<table.length&&y>table[i][0])i++;
 const a=table[i-1],b=table[i],t=clip((y-a[0])/(b[0]-a[0]));
 return a.slice(1).map((x,j)=>mix(x,b[j+1],t));
}

// The shirt's front edge is partly webbing. Use the exposed back,
// side seam and front placket to infer the underlying figure. The
// belt is at ~1090, the side vents at 920, rear hem near 850.
// height, half-width scale, back and front depth corrections
const torso=[
 [790,.92,-9,-16],[850,.92,-5,-10],[900,.905,-2,-5],
 [965,.908,-13,-12],[1000,.898,-25,-20],[1080,.89,-27,-22],
 [1140,.908,-27,-22],[1180,.923,-24,-22],[1210,.93,-28,-15],
 [1240,.927,-23,-13],[1270,.913,-19,-12],[1300,.91,-11,-8],
 [1340,.936,-2,-12],[1370,.951,1,-7],[1400,.974,5,-3],[1415,1,0,0]
];
// Arm sections. The front cuffs span x51–79 and x268–295, while
// the side shots give a sloping opening with the near wrist farther
// forward than the elbow. Preserve the small asymmetry at her hands.
// height, existing centre, fitted centre, lateral scale, depth correction
const sleeve=[
 [840,235,230,1,-2],[882,235,230,1.04,-1],[938,230,225,.977,0],
 [995,221,215,.97,-1],[1050,214,207,1.02,-2],[1100,207,200,.99,0],
 [1150,195,192,.966,2],[1200,187,184,.957,1],[1250,180,177,.923,1],
 [1295,177,174,.87,2],[1340,172,164,.86,5],[1380,158,149,.9,3],
 [1415,122,122,1,0]
];
function trunk([x,y,z]){
 const [scale,d0,d1]=sample(torso,y);
 return [x*scale,y,z+mix(d0,d1,ease((z+62)/166))];
}
function upper([x,y,z]){
 const [old,axis,width,dz]=sample(sleeve,y);
 const clear=bell((y-1270)/65)*ease((185-abs(x))/53);
 return [sign(x)*(axis+(abs(x)-old)*width+6.3*clear),y,z+dz+(x>0?5.8:10.9)*ease((1100-y)/255)];
}
// Centre and width of the leg from the two unobstructed views. The
// boots have room for the heel and a separate outsole below the foot.
// height, existing axis, target, width ratio, depth change
const lower=[
 [0,136,138,.94,-18],[88,136,138,.94,-17],[150,135,137,.95,-14],
 [230,135,136,.985,-10],[315,131,131,.984,-6],[386,128,123,.94,-4],
 [450,118,117,.947,1],[500,105,108,.91,-4],[550,99,106,.96,-7],
 [620,97,101,.94,-10],[680,96,97,.91,-14],[755,96,92,.865,-14],
 [795,98,91,.876,-13],[850,96,88,.92,-8],[920,96,86,.90,-4]
];
function leg([x,y,z]){
 const [old,axis,width,dz]=sample(lower,y);
 const thigh=ease((y-705)/118);
 const rear=ease((40-z)/110),heel=ease((132-y)/66)*ease((91-z)/110);
 const p=[sign(x)*(axis+(abs(x)-old)*width),y+heel*7,z+dz+thigh*rear*5];
 const t=ease((y-785)/70);
 if(!t)return p;
 const q=trunk([x,y,z]);
 return p.map((v,j)=>mix(v,q[j],t));
}

const names=['thumb','index','middle','ring','pinky'];
// Offsets from the fitted donor chain after aligning the wrist.
// Allow the thumb to rest on the palm side of the first knuckle.
const spread=[
 [[-5,-1,2],[-13,1,5],[-17,3,6],[-16,5,7]],
 [[2,1,0],[4,0,0],[5,-1,0],[5,-1,1]],
 [[1,1,0],[2,1,0],[4,2,-1],[4,3,-1]],
 [[0,0,-1],[1,0,-1],[2,1,-1],[3,2,-1]],
 [[0,0,-2],[0,-1,-3],[2,0,-3],[2,1,-4]]
];
function fingerOffset(i,k,s){
 const [x,y,z]=spread[i][k];
 return [x*s,y,z];
}
function deform(p,delta){
 return upper(p).map((x,k)=>x+delta[k]);
}
// Secondary camera registration for the finished standing solve.
// Keep the pose reconstruction and portrait cameras unchanged. Shoulder,
// hip and wrist alignment suggest shallower front turns and narrower
// wrist spacing in the back pair. Keep the floor and crown datums.
export function standingSenetViews(views){
 const turns=[[0,174],[36,131],[90,110],[180,144],[-92,140],[-29,164],[140,269],[-142,264]];
 for(const [i,[yaw,center]] of turns.entries()){
  const v=views[i<6?'body-'+(i+1):'rear-'+(i-5)];
  const a=Math.PI*yaw/180;
  Object.assign(v,{center,sin:Math.sin(a),cos:Math.cos(a),camera:[yaw,center,...v.camera.slice(2)]});
  if(i>=6)v.fitNote='Rear angle adjusted for shoulder and wrist spacing. Foot placement varies in these paintings.';
 }
}

export function senetStance(data,weights){
 if(data.meta.role!=='senet'||data.meta.revision!==1)throw Error('Expected Mara Senet reference 1');
 standingSenetViews(data.views);
 const [skin,...eyes]=senetSkin(data);
 const {vertices,areas}=skin;
 const arms=new Float64Array(vertices.length),hands=[],digits={};
 for(const side of ['right','left']){
  const s=side==='right'?1:-1;
  for(const part of ['upperarm','lowerarm','hand']){
   for(const [i,w] of weights[part+'_'+side[0]])if(i<data.body.vertices.length)arms[i]+=w;
  }
  for(const [j,name] of names.entries()){
   const id=side+'-'+name,chain=data.body.digits[id];
   digits[id]=chain.map((p,k)=>senetSpan(deform(p,fingerOffset(j,k,s))));
   for(let k=0;k<3;k++){
    const a=chain[k],b=chain[k+1],d=b.map((x,n)=>x-a[n]);
    const start=fingerOffset(j,k,s),end=fingerOffset(j,k+1,s);
    for(const [i,w] of weights[name+'_0'+(k+1)+'_'+side[0]]){
     if(i>=data.body.vertices.length||!w)continue;
     const p=vertices[i],delta=hands[i]??=[0,0,0];
     const t=clip(d.reduce((v,x,n)=>v+x*(p[n]-a[n]),0)/d.reduce((v,x)=>v+x*x,0));
     for(let n=0;n<3;n++)delta[n]+=w*mix(start[n],end[n],t);
    }
   }
  }
 }
 const body={...skin,digits,vertices:vertices.map((p,i)=>{
  const y=p[1];
  if(y>=1415)return p;
  if(y<950&&areas[i].endsWith('arm'))return hands[i]?deform(p,hands[i]):upper(p);
  if(y<890)return leg(p);
  const t=clip(arms[i]);
  const q=trunk(p);
  if(t===0)return q;
  const r=upper(p);
  return q.map((v,k)=>mix(v,r[k],t));
 })};
 for(const [id,j] of Object.entries(data.joints)){
  const [side,part,n]=id.split('-');
  if(side==='face')j.rest=j.xyz.slice();
  else if(part==='hand'&&+n>0)j.rest=digits[side+'-'+names[Math.floor((n-1)/4)]][(n-1)%4];
  else if(['wrist','hand','elbow','shoulder'].includes(part))j.rest=senetSpan(upper(j.xyz));
  else j.rest=leg(j.xyz);
 }
 relaxWebbing(body);
 const refined=refineSkin(body,([,y])=>y<1400?.85*ease((1400-y)/55):null);
 refined.vertices=refined.vertices.map(senetSpan);
 return [refined,...eyes];
}

// The donor folds inside the web between thumb and palm and along the
// side of two toes. Ease only the immediate neighbourhood on this mesh.
// Keep the fingers' shafts, nail beds, tread surface and wrist fixed.
function relaxWebbing(body){
 const points=body.vertices;
 const active=new Map();
 for(const [i,[x,y,z]] of points.entries()){
  const u=abs(x);
  const side=x>0?1:-1;
  const palm=bell((u-214)/14)*bell((y-818)/16)*bell((z-(side===1?92:89))/13);
  const toes=bell((u-151)/6)*bell((y-30)/7)*bell((z-83)/10);
  const weight=Math.max(palm,toes);
  if(weight>.02)active.set(i,{weight,ring:new Set()});
 }
 for(const f of body.triangles)for(const k of f){
  const a=active.get(k);
  if(a)for(const j of f)if(j!==k)a.ring.add(j);
 }
 for(let round=0;round<10;round++){
  const previous=points.slice();
  for(const [i,{ring,weight}] of active){
   const mean=[0,0,0];
   for(const j of ring)for(let a=0;a<3;a++)mean[a]+=previous[j][a]/ring.size;
   points[i]=previous[i].map((v,k)=>mix(v,mean[k],.79*weight));
  }
 }
}
