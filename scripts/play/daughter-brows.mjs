import {depthField,strand} from './cast-strands.mjs';
import {bell} from './daughter-skin.mjs';

export function daughterSeed(seed){
 return ()=>((seed=Math.imul(1103515245,seed)+12345>>>0)/4294967296);
}
export function daughterBrows(skin){
 const face=depthField(skin,p=>p[2]>50),draw=daughterSeed(385713);
 const parts=[];
 function add(name,path,size,tone){
  const piece=strand(name+' '+parts.length,'brow',path,size,tone);
  parts.push({...piece,control:'brows'});
 }
 for(const side of [1,-1]){
  const sideName=side===1?'Right':'Left';
  // Brow peaks at the outer third of the eye on the front painting.
  for(let i=0;i<267;i++){
   const t=draw(),a=15+50*t,length=2+7*draw()+t;
   const base=1599.4+4.9*bell((t-.59)/.34)-3*t*t+1.4*(side<0);
   const y=base+(draw()-.56)*(9.6-5*t);
   const rise=(.6+draw())*(4.2-8*t),path=[];
   for(let j=0;j<=5;j++){
    const q=j/5,x=side*(a+q*length),h=y+q*rise+1.05*Math.sin(Math.PI*q);
    const z=face(x,h);
    path.push([x,h,z+(j===0?-.48:.64+.44*Math.sin(Math.PI*q))]);
   }
   add(sideName+' brow',path,(.17+.21*draw())*(1-.48*t),1.16+.48*draw());
  }
  // Locate the actual aperture in this side's refined lid. The corners
  // have different heights, especially near the tear duct.
  for(const upper of [true,false]){
   const arc=[];
   for(let x=20;x<=61;x+=.6){
    let low=Infinity,high=-Infinity;
    for(let y=1566;y<1590;y+=.2)if(face(x*side,y)<95){
     low=Math.min(low,y);high=Math.max(high,y);
    }
    if(high-low<1.3)continue;
    const h=upper?high+.58:low-.58;
    const z=face(side*x,h);
    if(z<99)continue;
    arc.push([side*x,h,z]);
   }
   if(arc.length<35)throw Error('Check daughter eyelid '+sideName);
   add(sideName+(upper?' upper lid':' lower lid'),arc.map(([x,y,z])=>[x,y,z+.21]),upper?1.06:.24,upper?.62:1.34);
   for(let j=1;j<arc.length-1;j+=upper?1:2){
    const [x,y,z]=arc[j],t=j/arc.length;
    const reach=(upper?3.3:1.8)*(draw()+.6)*(.32+t);
    const lift=upper?.36:-.45;
    const curve=[];
    for(let k=0;k<=5;k++){
     const f=k/5;
     curve.push([x+side*reach*f*(1.5*t-.36),y+lift*reach*f*f+.17*f,z-.51+reach*f]);
    }
    add(sideName+(upper?' upper lash':' lower lash'),curve,(upper?.39:.15)*(.65+draw()*.65),.48+draw()*.49);
   }
  }
 }
 return parts;
}
