import {strand,depthField} from './cast-strands.mjs';

// Coordinates follow the upsweep of each painted brow. The outer tips
// bend towards the cheek. Use only the skin surface to seat each root.
export function doctorBrows(skin,revised=false){
 const front=depthField(skin,([,y,z])=>y>1575&&z>20),out=[];
 let seed=14785;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function add(name,path,radius,tone){
  const m=strand('Doctor • '+name+' '+out.length,'brow',path,radius,tone);
  m.control='brows';out.push(m);
 }
 for(const sign of [1,-1]){
  const [cx,cy,cz]=skin.eyes[sign>0?0:1];
  for(let i=0;i<(revised?377:365);i++){
   const u=random(),spread=(random()-.5)*(revised?5.45:5.4)*(1-(revised?.68:.56)*u*u);
   const x=-.55+sign*(revised?10.5+36*u:13+33*u);
   const sweep=revised?1.83+3.5*u+4.4*random():1.5+2.8*u+3.4*random();
   const arch=t=>(revised?1619.3+5.2*Math.sin(t*2.1)-3.4*t**3:1620+6.35*Math.sin(t*2.29)-4.45*t**3)+(sign<0?.8:0);
   const y=arch(u)+spread,tip=(revised?2.1+random()*2.65:1.6+random()*1.65)*(1-u);
   const path=[];
   for(let j=0;j<=7;j++){
    const t=j/7,a=x+sign*sweep*t,b=y+(arch(u+sweep*t/36)-arch(u))+tip*t;
    path.push([a,b,front(a,b)+.58*Math.sin(2.44*t)-.34*(1-t)]);
   }
   if(path.every(p=>Number.isFinite(p[2])))add('brow',path,revised?(.16+random()*.16)*(1-.56*u**3):(.21+random()*.18)*(1-.37*u**3),.55+random()*.89);
  }
  for(let i=0;i<82;i++){
   const u=(i+.5)/82,x=cx+sign*(u-.5)*24;
   // Walk up to the actual eyelid edge before seating the lash.
   let root;
   if(revised){
    root=cy-2.45;
    const lens=v=>cz+16*Math.sqrt(Math.max(0,1-((x-cx)/14.8)**2-((v-cy)/14.2)**2));
    while(root<cy+7&&front(x,root)<lens(root)+.18)root+=.08;
    root+=random()*.34;
   }else{
    root=cy+.23+2.7*Math.sin(Math.PI*u)+.31*random();
    while(root<cy+8&&!Number.isFinite(front(x,root)))root+=.16;
   }
   const z=front(x,root);
   if(!Number.isFinite(z))continue;
   const length=(2.4+random()*2.5)*(revised?.78+.44*u:.55+.52*u);
   const path=Array.from({length:7},(_,j)=>{
    const t=j/6;
    return [x+sign*t*(3*u-.7),root+(revised?2.92*t*t-2.42*t:1.6*t*t-1.42*t),z+length*t-(revised?.28:.45)];
   });
   add('upper lash',path,revised?.16+random()*.13:.13+random()*.09,.38+random()*.27);
  }
 }
 return out;
}
