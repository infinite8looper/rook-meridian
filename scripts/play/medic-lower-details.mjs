import {grid} from './tailor-coat.mjs';
import {rounded} from './medic-stance.mjs';
import {medicTrousers,trouserPoint,clamp} from './medic-lower.mjs';
import {medicBoots,seam,band} from './medic-lower-boots.mjs';

const {PI,sin,cos,abs,min}=Math;
const layer='trousers';
const bound=(u,v)=>min(1,14*u,14*(1-u),16*v,16*(1-v));
export function cargoDetails(){
 const out=[],add=m=>out.push(rounded(m));
 const line=(name,n,fn,r=1.36,kind='thread')=>add(seam(name,kind,layer,n,fn,r));
 for(const s of [1,-1]){
  const cloth=(name,kind,w,h,fn)=>add(grid(name+' '+s,kind,layer,w,h,fn,s<0));
  const at=(t,y,d)=>trouserPoint(s,t,y,d);
  // Both profiles show a pleat down the unfastened pale pockets.
  const bag=(u,v,d=0)=>at((u-.5)*(.729-.021*(2*v-1)**8)-.006,627+189*v-5.8*sin(PI*u)+2*s,
   d-.78+bound(u,v)*(9.4+1.65*cos(5.6*u+v)-2.39*clamp(1-21*abs(u-.48))));
  const flap=(u,v,d=0)=>at((u-.5)*(.681-.039*(1-v)**5)-.018,757+64*v+6.5*(2*u-1)**4-4*sin(u*PI)+2*s,
   d+11.28-12.31*clamp((v-.57)/.43)+1.23*sin(PI*v));
  cloth('Cargo','pouch',41,51,bag);
  cloth('Flap','flap',40,17,flap);
  line('Cargo pleat '+s,49,t=>bag(.474+.009*sin(PI*t),.034+.7*t,.44),1.71,'edge');
  line('Flap fold '+s,41,u=>flap(u,0,.29),2.09,'edge');
  line('Flap seam '+s,41,u=>flap(u,.115,.21));
  for(const [i,w] of [.028,.972].entries()){
   line('Cargo side '+[s,i],46,v=>bag(w,v,.15),1.77,'edge');
   line('Cargo rim '+[s,i],38,v=>bag(v,w,.15),1.77,'edge');
   line('Flap side '+[s,i],22,v=>flap(w,v,.16),1.66,'edge');
   line('Flap trim '+[s,i],22,v=>flap(i?.932:.068,v,.25));
  }
  const hip=(u,v,d=0)=>at(-.319+.407*u,800+v*(163-65*u),d-.57+3.15*bound(u,v));
  cloth('Slant pocket','hip',29,40,hip);
  line('Hip lip '+s,33,t=>hip(t,.989,.33),1.88,'edge');
  line('Hip piping '+s,33,t=>hip(t,.944,.34));
  line('Hip binding '+s,36,t=>hip(.038,t,.53),1.51,'edge');
  const rear=(u,v,d=0)=>at(.303+.492*u,850+118*v+21*abs(2*u-1)**1.2*(1-v)+1.9*s,
   d-.62+bound(u,v)*(2.92+1.36*sin(u*PI)));
  cloth('Seat pocket','seat',34,31,rear);
  // Light knee overlays wrap the front folds, with the inner edge set
  // slightly higher. In the rear the same rows continue as plain seams.
  const knee=(u,v,d=0)=>at(-.644+(u-.5)*(.904-.131*(2*v-1)**10),395+203*v-9*sin(PI*u)-7*u+2*s,
   d-.64+bound(u,v)*(2.63+.78*cos(7.11*v+5*u)));
  cloth('Knee','knee',47,51,knee);
  for(const [name,fn] of [['Seat',rear],['Knee',knee]])for(const [i,h] of [.021,.979].entries()){
   line(name+' top '+[s,i],48,t=>fn(t,h,.27),2.04,'edge');
   line(name+' side '+[s,i],47,t=>fn(h,t,.28),2.18,'edge');
   line(name+' thread '+[s,i],42,t=>fn(i?.944:.056,t,.34));
   line(name+' hem '+[s,i],45,t=>fn(t,i?.947:.053,.37));
  }
  for(const y of [374,593])for(const d of [0,6]){
   add(band('Knee seam '+[s,y,d],d?'thread':'edge',layer,110,4,
    (a,t)=>at(a/(.75*PI),y+d+4.3*t+4.3*cos(a+s*.26),-.53+(d?1.38:2.12)*sin(t*PI)),'',s<0));
  }
  for(const y of [234,246])add(band('Hem '+[s,y],'edge',layer,112,4,(a,t)=>at(a/(.75*PI),y+5.2*t,-.48+2.86*sin(t*PI)),'',s<0));
  for(const [i,[a,b]] of [[246,612],[813,968]].entries()){
   line('Side '+[s,i],69,t=>at(0,a+t*(b-a),.56),1.92,'edge');
   line('Side thread '+[s,i],63,t=>at(.026,a+t*(b-a),.37));
  }
  const dart=(t,d)=>at(-.797+.117*clamp((t-.19)/.81)+d,590+373*t,.34);
  line('Front dart '+s,88,t=>dart(t,0),1.35,'edge');
  line('Dart seam '+s,88,t=>dart(t,.024));
 }
 line('Fly fold',49,t=>trouserPoint(1,-.996,804+164*t,.39),1.86,'edge');
 line('Fly seam',46,t=>trouserPoint(-1,-.992,804+166*t,.49));
 line('Fly turn',47,t=>trouserPoint(-1,-.993+.108*clamp(3*t)**.51,862+106*t,.35),1.19);
 line('Seat join',48,t=>trouserPoint(1,.994,803+169*t,.36),1.92,'edge');
 line('Seat seam',51,t=>trouserPoint(-1,.993,805+167*t,.53));
 return out;
}
export const medicLower=()=>[medicTrousers(),...cargoDetails(),...medicBoots()];
export const lowerLining=parts=>parts.filter(m=>!['lug','heel','weltSole','lace','shoeThread','shoeEdge','thread','edge'].includes(m.kind)||/^Hem |^Knee seam /.test(m.name))
 .map(m=>({...m,name:m.name+' inside',kind:'reverse',triangles:m.triangles.map(([a,b,c])=>[a,c,b])}));
