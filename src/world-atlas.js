// Equirectangular baking uses samples on a unit sphere so both sides of the
// longitude seam and every longitude at a pole describe the same terrain.
'use strict';
function worldAtlasPainter(identity,kind,weather,width,height,profile=null){
 let seed=2166136261,stream=5381;
 for(const ch of identity+'|'+kind+(weather?'|air':'|ground')){
  seed=Math.imul(seed^ch.codePointAt(0),16777619)>>>0;
  stream=(Math.imul(stream,33)^ch.codePointAt(0))>>>0;
 }
 const random=()=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  stream^=stream<<13;stream^=stream>>>17;stream^=stream<<5;
  return ((seed^stream)>>>0)/4294967296;
 };
 const lattice=new Float32Array(32**3);
 for(let i=0;i<lattice.length;i++)lattice[i]=random()*2-1;
 const blend=(a,b,t)=>a+(b-a)*t, smooth=t=>t*t*(3-2*t),unit=t=>Math.max(0,Math.min(1,t));
 function noise(x,y,z){
  const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z);
  const a=smooth(x-ix),b=smooth(y-iy),c=smooth(z-iz);
  const x0=ix&31,x1=(ix+1)&31,y0=(iy&31)*32,y1=((iy+1)&31)*32,z0=(iz&31)*1024,z1=((iz+1)&31)*1024;
  return blend(blend(blend(lattice[z0+y0+x0],lattice[z0+y0+x1],a),blend(lattice[z0+y1+x0],lattice[z0+y1+x1],a),b),
   blend(blend(lattice[z1+y0+x0],lattice[z1+y0+x1],a),blend(lattice[z1+y1+x0],lattice[z1+y1+x1],a),b),c);
 }
 const colors={
  terran:[[9,31,65],[21,71,104],[47,116,133],[176,154,104],[60,91,63],[92,104,74],[129,117,96],[213,220,215]],
  ocean:[[5,23,49],[11,47,80],[23,80,113],[52,133,149],[98,174,172],[174,156,105],[79,111,75],[149,147,130]],
  crater:[[37,39,45],[65,64,68],[92,90,92],[118,116,112],[150,148,141],[194,192,182]],
  redMoon:[[38,21,25],[68,37,35],[109,54,44],[145,76,56],[176,98,72],[207,144,98]],
  blueMoon:[[29,33,54],[47,55,78],[71,82,111],[98,110,141],[140,151,178],[182,192,209]],
  ice:[[30,61,91],[54,102,125],[104,157,180],[175,200,207],[224,234,233],[121,159,180],[227,239,237]],
  desert:[[78,49,47],[144,81,52],[190,113,68],[216,164,110],[161,104,71],[132,89,68],[224,182,132]],
  volcanic:[[30,26,34],[61,49,47],[91,64,54],[52,46,49],[117,81,64],[154,114,88]],
  jade:[[31,61,60],[63,105,93],[118,153,123],[76,118,96],[169,179,139],[198,208,178],[97,134,129]],
  iceGas:[[61,93,119],[97,141,160],[152,193,202],[117,163,180],[191,213,214],[229,237,232],[141,184,194]],
  cobalt:[[28,53,91],[42,82,142],[91,133,170],[60,92,149],[127,169,193],[172,197,209],[74,112,153]],
  amethyst:[[49,41,85],[90,62,141],[148,111,171],[101,77,152],[183,142,197],[214,184,215],[121,123,173]],
  gas:[[78,69,90],[151,122,115],[222,195,157],[157,106,84],[215,171,127],[241,216,177],[131,144,158]],
  greyhaven:[[29,41,48],[55,71,74],[87,91,75],[97,88,72],[126,108,87],[164,147,119],[204,197,178]]
 };
 const palette=profile?.palette||colors[kind==='dyson'?'volcanic':kind]||colors.terran;
 const gaseous=['gas','amethyst','jade','cobalt','iceGas'].includes(kind);
 const lavaColor=[247,84,13];
 const grading=[.89+.18*random(),.89+.18*random(),.89+.18*random()];
 if(profile?.id==='blue-water')grading.fill(1);
 const stops=profile?.stops||(kind==='ocean'?[0,.23,.47,.64,.75,.77,.80,1]:kind==='terran'?[0,.28,.45,.46,.49,.61,.78,1]:palette.map((_,i)=>i/(palette.length-1)));
 const scale=2.1+random()*2.25,seaLevel=(random()-.5)*.13,bands=14+random()*20,tilt=random()*6.28,ordinaryIce=.84+.1*random();
 const polarIce=profile?.polarIce??ordinaryIce,iceVariation=profile?.iceVariation??.06,coast=profile?.coast??(kind==='ocean'?.75:.45);
 const storms=Array.from({length:5},()=>{
  const lat=(random()-.5)*2.1,lon=random()*Math.PI*2,cl=Math.cos(lat);
  return {x:cl*Math.cos(lon),y:Math.sin(lat),z:cl*Math.sin(lon),size:9+random()*18,spin:random()>.5?1:-1};
 });
 // Seed each storm's tangent frame on the sphere. Longitude wrapping and
 // latitude foreshortening then follow from the dot products, even at a pole.
 const cloudTint=({desert:[226,178,122],volcanic:[169,153,143],dyson:[172,165,171],jade:[192,222,181],
  iceGas:[207,230,234],cobalt:[175,204,239],amethyst:[210,188,232],gas:[231,210,178],greyhaven:[200,192,174],ice:[205,228,241]})[kind]||[236,244,246];
 if(weather)for(const storm of storms){
  const cosLat=Math.hypot(storm.x,storm.z);
  storm.cosLon=storm.x/cosLat;storm.sinLon=storm.z/cosLat;storm.cosLat=cosLat;
  storm.stretch=gaseous?1.5+.9*random():.83+.39*random();
  storm.arms=2+Math.floor(random()*3);
  storm.reach=(gaseous?.91:1.05)/Math.sqrt(storm.size);
  const major=storm.reach*Math.max(1,storm.stretch);
  storm.minFacing=Math.sqrt(1-major*major);
 }
 const cos=new Float64Array(width),sin=new Float64Array(width);
 for(let i=0;i<width;i++){const lon=((i+.5)/width-.5)*2*Math.PI;cos[i]=Math.cos(lon);sin[i]=Math.sin(lon)}
 // Bin spherical impact caps by latitude. A scanline touches only the
 // longitude spans occupied by a crater, including caps across the seam.
 const impacts=(kind==='crater'||kind==='blueMoon')?Array.from({length:height},()=>[]):null;
 const ejecta=impacts?new Float32Array(width):null;
 if(impacts){
  for(let i=0;i<850;i++){
   const latitude=Math.asin(2*random()-1),longitude=(random()-.5)*2*Math.PI;
   const radius=i<12?.115+.105*random():i<90?.04+.075*random():.005+.041*random()**2,reach=radius*1.62;
   const impact={latitude,longitude,radius,cosLat:Math.cos(latitude),sinLat:Math.sin(latitude),
    edge:Math.cos(reach),age:.35+.65*random(),rays:4+Math.floor(random()*8),angle:random()*6.28};
   const rowAt=lat=>Math.floor((.5-lat/Math.PI)*height);
   for(let j=Math.max(0,rowAt(latitude+reach));j<=Math.min(height-1,rowAt(latitude-reach));j++)impacts[j].push(impact);
  }
 }
 function impactRow(j,y,cl){
  ejecta.fill(0);
  for(const c of impacts[j]){
   // Every longitude in a collapsed pole row is the same sample.
   if(cl===0&&y*c.sinLat<c.edge)continue;
   const edge=cl===0?-1:(c.edge-y*c.sinLat)/(cl*c.cosLat);if(edge>=1)continue;
   const arc=edge<=-1?Math.PI:Math.acos(edge);
   const pixel=(c.longitude/(2*Math.PI)+.5)*width-.5,half=arc*width/(2*Math.PI);
   const first=Math.ceil(pixel-half),last=Math.min(first+width-1,Math.floor(pixel+half));
   for(let k=first;k<=last;k++){
    const i=(k+width)%width,longitude=(k-pixel)*2*Math.PI/width;
    const dl=Math.cos(longitude),d=Math.sqrt(Math.max(0,2*(1-y*c.sinLat-cl*c.cosLat*dl)))/c.radius;
    const az=Math.atan2(cl*Math.sin(longitude),y*c.cosLat-cl*c.sinLat*dl);
    const rim=d-.91-.018*Math.cos(az*3+c.angle),scarp=Math.exp(-rim*rim*115);
    const bowl=(1-smooth(unit((d-.64)/.34)))*(.075+.025*Math.cos(az-.7)*d);
    const ray=d>1?Math.max(0,Math.cos(c.rays*az+c.angle))**8*(1-smooth(unit((d-1)/.62)))*.10:0;
    ejecta[i]+=c.age*((.10+.11*Math.cos(az-.7))*scarp-bowl+ray);
   }
  }
 }
 const pixels=new Uint8ClampedArray(width*height*4);
 function row(j){
  if(kind==='greenHalo'){
   for(let i=0;i<width;i++){
    const d=Math.hypot(2*(i+.5)/width-1,2*(j+.5)/height-1),at=(j*width+i)*4;
    const halo=.55*Math.exp(-9*d)+.16*Math.exp(-((d-.24)**2)/.002);
    pixels[at]=0;pixels[at+1]=230-26*d;pixels[at+2]=204-153*d;
    pixels[at+3]=255*halo*(1-smooth(unit((d-.72)/.28)));
   }
   return;
  }
  // The GPU clamps at the top and bottom texels. Sampling their centres as
  // latitude rings would project different colours onto a single polar point.
  const pole=j===0||j===height-1;
  const lat=(j===0?.5:j===height-1?-.5:.5-(j+.5)/height)*Math.PI,y=Math.sin(lat),radius=pole?0:Math.cos(lat);
  if(impacts)impactRow(j,y,radius);
  for(let i=0;i<width;i++){
   const x=radius*cos[i],z=radius*sin[i],index=(j*width+i)*4;
   if(kind==='accretion'){
    const u=(j+.5)/height,angle=2*Math.PI*i/width;
    const ripple=noise(cos[i]*3,sin[i]*3,u*9);
    const shear=angle+u*3+.09*ripple,dx=Math.cos(shear),dz=Math.sin(shear);
    const cloud=noise(dx*3,dz*3,u*11)+.45*noise(dx*9+5,dz*9,u*24);
    const fine=noise(dx*11+ripple,dz*11,u*100+.8*cloud)+.34*noise(dx*28,dz*28,u*210);
    const thread=Math.exp(-8*Math.abs(fine+.4*cloud));
    const heat=unit(.46+.33*cloud+.17*fine+.23*thread-.19*u);
    const veil=smooth(unit(u/.30))*smooth(unit((1-u)/.20));
    pixels[index]=157+98*heat;pixels[index+1]=59+177*heat;pixels[index+2]=43+155*heat*heat;
    pixels[index+3]=204*veil*unit(.34+.42*cloud+.27*fine+.28*thread);
    continue;
   }
   const warp=noise(x*2+7,y*2+19,z*2+3),bend=noise(x*3-11,y*3+3,z*3+6);
   let a=x+.29*warp,b=y+.18*bend,c=z+.20*bend;
   let band=0,stormBank=0,clearEye=0;
   if(weather&&profile){
    // These two source cloud sheets break into small irregular banks over
    // water and land. Keep the moving sheet on the sphere across its seam.
    a=2.4*x+.35*warp;b=2.1*y+.22*bend;c=2.4*z+.32*bend;
   }else if(weather||gaseous){
    let vortex=0;
    for(const storm of storms){
     const dx=x-storm.x,dy=y-storm.y,dz=z-storm.z;
     const r2=(dx*dx+dy*dy+dz*dz)*storm.size;
     if(r2<2)vortex+=storm.spin*(dy+.34*(dz*storm.x-dx*storm.z))*Math.exp(-3*r2);
     if(weather&&x*storm.x+y*storm.y+z*storm.z>storm.minFacing){
      const east=(z*storm.cosLon-x*storm.sinLon)/(storm.reach*storm.stretch);
      const north=(y*storm.cosLat-storm.y*(x*storm.cosLon+z*storm.sinLon))/storm.reach;
      const d=Math.hypot(east,north);
      if(d<1){
       const eye=1-smooth(unit((d-.055)/.09)),skirt=(1-smooth(unit((d-.56)/.44)))*(1-eye);
       const spiral=storm.arms*(Math.atan2(north,east)+storm.spin*(d*5.8+.32*warp));
       const arms=(.5+.5*Math.cos(spiral))**2;
       const wall=Math.exp(-((d-.16)**2)/.004);
       stormBank=Math.max(stormBank,skirt*(.10+.53*arms+.39*wall));
       clearEye=Math.max(clearEye,eye);
      }
     }
    }
    const wind=1.15*Math.sin(3.7*lat+tilt)+warp*.24+vortex*5;
    const cw=Math.cos(wind),sw=Math.sin(wind);
    a=x*cw-z*sw;c=x*sw+z*cw;b=y+vortex;
    band=Math.sin(bands*(lat+radius*(vortex+warp*.12))+tilt);
   }
   const plate=noise(a*scale,b*scale,c*scale);
   const hill=noise(a*11+7,b*11+13,c*11-3),ridge=noise(a*34,b*34+15,c*34+9);
   const grain=noise(a*105+7,b*105-4,c*105),fine=noise(a*302,b*302,c*302+9);
   const relief=hill*.26+ridge*.13+grain*.055+fine*.022;
   if(kind==='whiteStar'||kind==='redStar'||kind==='blueStar'||kind==='yellowStar'){
    const hot=unit(.66+plate*.12+hill*.09+ridge*.13+grain*.09+fine*.05);
    if(kind==='redStar'){
     pixels[index]=209+46*hot;pixels[index+1]=46+97*hot;pixels[index+2]=13+48*hot;
    }else if(kind==='yellowStar'){
     pixels[index]=229+26*hot;pixels[index+1]=163+87*hot;pixels[index+2]=61+141*hot;
    }else if(kind==='blueStar'){
     pixels[index]=150+100*hot;pixels[index+1]=178+75*hot;pixels[index+2]=239+16*hot;
    }else{
     pixels[index]=178+74*hot;pixels[index+1]=204+49*hot;pixels[index+2]=234+21*hot;
    }
    pixels[index+3]=255;continue;
   }
   if(kind==='neutron'){
    const fissure=Math.exp(-12*Math.abs(plate+.30*hill+.07*ridge));
    const heat=unit(.70+.22*plate+.15*hill+.12*ridge+.07*grain+.20*fissure);
    pixels[index]=245+10*heat;pixels[index+1]=143+110*heat;pixels[index+2]=69+163*heat;
    pixels[index+3]=255;continue;
   }
   if(weather){
    const front=unit((plate*.55+hill*.55+ridge*.21+grain*.10+band*.13-.07)*2.2);
    const bank=unit((Math.max(front*.89,stormBank)+stormBank*(.16+.13*ridge))*(1-.91*clearEye));
    const light=unit(.40+.32*bank+.18*hill+.10*fine);
    for(let channel=0;channel<3;channel++)pixels[index+channel]=cloudTint[channel]*(.79+.21*light)+10*light;
    const clear=profile?.id==='azure-archipelago'?smooth(unit((.963-y)/.10)):1;
    pixels[index+3]=255*bank*bank*clear;continue;
   }
   let h=.5+seaLevel+.55*plate+relief;
   if(profile?.id==='azure-archipelago')h=blend(h,.144+.045*grain,smooth(unit((y-.84)/.087)));
   if(impacts){
    const maria=smooth(unit((-.07-plate+.16*hill)*4));
    h=.55+.15*plate-.18*maria+relief*(.68-.38*maria)+ejecta[i]*(1-.52*maria);
   }
   if(gaseous)h=.51+.16*band+.12*Math.sin(62*b+3*hill)+relief*.64+plate*.19;
   if(kind==='ice')h+=.1*Math.abs(y)-.13*Math.exp(-55*Math.abs(plate+.36*hill));
   if(kind==='desert')h+=.06*Math.sin(65*(y+warp*.28)+11*hill);
   h=unit(h);let stop=1;while(stop<stops.length-1&&h>stops[stop])stop++;
   const mix=unit((h-stops[stop-1])/(stops[stop]-stops[stop-1]));
   let snow=kind==='terran'||kind==='ocean'?unit((Math.abs(y)-polarIce+iceVariation*hill)*11):0;
   if(profile?.landIce)snow*=.18+.82*smooth(unit((h-coast+.03)/.12));
   const lava=kind==='volcanic'||kind==='dyson'||kind==='redMoon'?Math.exp(-120*Math.abs(plate+.36*hill+.1*ridge))*unit(hill+.31):0;
   const detail=(1+(.08*grain+.045*fine)*(((kind==='terran'||kind==='ocean')&&h<coast)?.2:1));
   for(let k=0;k<3;k++){
    const color=blend(palette[stop-1][k],palette[stop][k],mix)*grading[k]*detail;
    pixels[index+k]=blend(color,218+4*k,snow)+lava*lavaColor[k];
   }
   pixels[index+3]=255;
  }
 }
 return {pixels,row};
}
