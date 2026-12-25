import {radialField,depthField,strand} from './cast-strands.mjs';
import {patternRow} from './cast-pattern.mjs';

const {sin,cos,PI,min,max,abs,atan2}=Math;
const clamp=t=>min(1,max(0,t));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=(a,b,t)=>{const v=clamp((t-a)/(b-a));return v*v*(3-2*v)};
export const rootCentre=[0,1610,16],rootRadii=[71,104,96];
// Latitude fitted to the opening at the frontal corners and to the
// exposed skin at the helix, behind the ear and below the coiled nape.
const fringe=[[0,.95],[.32,.982],[.61,1.027],[.83,1.12],[.979,1.262],[1.061,1.418],
 [1.131,1.518],[1.23,1.615],[1.331,1.543],[1.41,1.42],[1.52,1.362],[1.704,1.363],
 [1.845,1.447],[1.93,1.71],[2.021,1.974],[2.22,2.18],[2.55,2.277],[PI,2.316]];
function limit(a){
 const k=atan2(sin(a),cos(a));
 return patternRow(fringe,abs(k))[0]+.018*sin(7*k)+.011*cos(17*k);
}
export function guardHair(head){
 const out=[],surface=radialField(head,rootCentre,rootRadii);
 const front=depthField(head,([,y,z])=>y>1623&&z>48);
 let seed=4938;
 const roll=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 function position(a,b,h){
  const d=[sin(a)*sin(b),cos(b),cos(a)*sin(b)],scale=surface(d)+h/92;
  return rootCentre.map((x,i)=>x+rootRadii[i]*d[i]*scale);
 }
 function lift(a,b){
  const back=ease(2,2.39,abs(atan2(sin(a),cos(a))))*ease(1.46,2.08,b);
  return 2.1+back*7.1+1.1*sin(18*a+b*14)**2;
 }
 const vertices=[position(0,0,2.9)],triangles=[],n=192;
 for(let j=1;j<=52;j++)for(let i=0;i<n;i++){
  const v=j/52,a=i*2*PI/n,b=limit(a)*v,k=vertices.length,l=k+1-(i+1===n?n:0);
  vertices.push(position(a,b,mix(lift(a,b),.28,v**32)));
  if(j===1)triangles.push([0,k,l]);else triangles.push([k-n,k,l],[k-n,l,l-n]);
 }
 out.push({vertices,triangles,kind:'roots',name:'Curled underlayer',layer:'hair',control:'mass'});
 // A small cluster of irregular coils per guide, rooted in the actual
 // head rather than the outside of the cap. Shorter at the sideburn.
 for(let i=0;i<493;i++){
  const side=roll()<.5?-1:1;
  const a=side*(i<285?1.961+1.166*roll():i<419?.878+roll()*1.053:PI*roll());
  const back=abs(a)>2.045;
  const end=limit(a),b=(i<419?mix(back?1.565:.939,back?min(2.152,end-.091):end-.064,roll()):.23+.63*roll())-.025;
  const spin=roll()<.5?-1:1,phase=roll()*PI*2,advance=spin*(3.6+3.84*roll());
  const rad=(back?.071:.052)*(.53+.96*roll()),reach=back?.139:.104;
  const count=back?17:12;
  for(let j=0;j<count;j++){
   const path=[],offset=(roll()-.5)*.053,along=(roll()-.5)*.058,twist=phase+(roll()-.5)*.64;
   const top=(lift(a,b)+roll()*(back?7.4:5.38))*(.56+.44*ease(1.11,1.5,b)),w=rad*(.68+.66*roll());
   for(let k=0;k<=13;k++){
    const t=k/13,turn=twist+t*advance;
    const x=a+offset+w*cos(turn),y=b+along+w*sin(turn)+reach*t;
    const h=mix(-1.49,top,ease(0,.37,t))-.36*top*ease(.69,1,t);
    const p=position(x,y,h);
    if(p[1]<1549&&k>0){
     const d=1549-p[1];p[1]=1549-20*Math.tanh(d/20);p[2]+=min(4,d*.2);
    }
    path.push(p);
   }
   const kind=back?'Nape coil':i<419?'Temple curl':'Crown curl';
   out.push({...strand(kind,'curl',path,j===0?1.07:.116+.43*roll(),roll()),control:'hair'});
  }
 }
 // Two stronger escaping forelocks on his right, fine tendrils across
 // the forehead and short reversed hooks over the left temple.
 const guides=[
  [[0,49,1679,1],[1,45,1675,5],[2,44,1668,7],[3,40,1665,9],[4,35,1666,11],[5,31,1672,14],[6,29,1679,11],[7,19,1681,5]],
  [[0,34,1685,1],[1,28,1677,2],[2,24,1671,4],[3,17,1669,6],[4,9,1670,8],[5,-3,1683,6]],
  [[0,55,1678,2],[1,53,1674,6],[2,49,1669,8],[3,42,1668,4]],
  [[0,16,1689,1],[1,4,1684,8],[2,-10,1681,8],[3,-16,1688,3]],
  [[0,-46,1675,1],[1,-41,1681,5],[2,-34,1681,7],[3,-31,1678,5],[4,-27,1684,2]],
  [[0,-19,1691,1],[1,-23,1685,8],[2,-21,1679,9],[3,-15,1685,5]]
 ];
 for(const [i,guide]of guides.entries())for(let k=0;k<[93,23,109,58,54,22][i];k++){
  const path=[],sx=(roll()-.5)*6.84,sy=(roll()-.5)*6.22,sz=roll()*4.23,phase=roll()*PI*2;
  for(let j=0;j<=26;j++){
   const t=j/26,[a,b,h]=patternRow(guide,(guide.length-1)*t);
   const x=a+sx+sin(phase+t*7),y=b+sy+cos(phase+t*12)*.66;
   path.push([x,y,front(x,y)+(j?h+sz*sin(t*3):-1.52)]);
  }
  out.push({...strand('Forehead tendril','curl',path,.092+.223*roll(),roll()),control:'hair',forehead:true});
 }
 for(const side of [-1,1]){
  const field=depthField({vertices:head.vertices.map(([x,y,z])=>[z,y,x*side]),triangles:head.triangles});
  for(let i=0;i<277;i++){
   const path=[],z0=32+23*roll(),y0=1617+roll()*18,length=17+roll()*17,tone=roll(),phase=8*roll();
   for(let j=0;j<=11;j++){
    const t=j/11,z=z0+(2.5+2.24*sin(phase))*sin(phase+10*t)-1.1*t,y=y0-length*t+2.13*cos(phase+10*t);
    path.push([side*(field(z,y)+(j?1.11+4.67*sin(t*PI):-.87)),y,z]);
   }
   out.push({...strand('Sideburn','curl',path,.104+.297*roll(),tone),burn:true,control:'hair'});
  }
 }
 return out;
}
