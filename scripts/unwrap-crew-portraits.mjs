// Project our studio photographs onto the actual head surface. The resulting
// wrap crosses the temple continuously and leaves the profile tiles available
// to the separately modeled ears and hair. Requires FFmpeg and the WebP command-line encoder.
import fs from 'node:fs';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';

const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const smoothStep=x=>x*x*(3-2*x);
const context=vm.createContext({clamp,smoothStep});
const source=fs.readFileSync('src/landmarks.js','utf8');
vm.runInContext(source.replace('globalThis.Landmarks=','globalThis.studioSurface=deckHeadSurface;globalThis.Landmarks='),context);
const width=1024,tile=width/2,bytes=width*width*3;
const ffmpeg=args=>execFileSync('ffmpeg',['-v','error',...args],{maxBuffer:bytes*3});
const heights=[1.335,1.414,1.335+.346*29/90,1.498,1.536,1.582,1.681];
// Per-tile vertical landmarks: lower neck, chin, closed lips, nose, eyes,
// brow and crown in each original studio portrait.
const casts={
 'hearth-bar':{source:'hearth-bar-cast',faces:[
  [[.86,.70,.60,.521,.405,.345,.028],[.86,.69,.585,.501,.383,.328,.024]],
  [[.87,.698,.560,.487,.362,.308,.025],[.87,.700,.568,.49,.368,.313,.025]]]},
 'arrival':{source:'arrival-faces',faces:[
  [[.88,.688,.543,.471,.345,.294,.024],[.89,.678,.55,.467,.344,.30,.027]],
  [[.88,.687,.545,.465,.346,.296,.031],[.88,.682,.549,.472,.348,.300,.025]]]},
 'survivor':{source:'arrival-survivors',faces:[
  [[.87,.692,.54,.464,.346,.295,.028],[.87,.674,.532,.457,.338,.293,.027]],
  [[.87,.689,.543,.467,.342,.294,.027],[.87,.685,.548,.47,.347,.30,.026]]]},
 'family':{source:'arrival-family',faces:[
  [[.88,.69,.536,.465,.347,.30,.024],[.88,.68,.539,.466,.344,.294,.024]],
  [[.88,.679,.543,.467,.361,.300,.025],[.88,.670,.538,.463,.346,.30,.023]]]}
};
function coord(y,marks){
 let i=1;while(i<heights.length-1&&y>heights[i])i++;
 const t=clamp((y-heights[i-1])/(heights[i]-heights[i-1]),0,1);
 return marks[i-1]+(marks[i]-marks[i-1])*t;
}
function studioTile(rgb,idx){
 const x0=(idx%2)*tile,y0=Math.floor(idx/2)*tile;
 const byte=(x,y)=>3*((y+y0)*width+x+x0);
 // Follow the photographed silhouette so neither the far nape nor the
 // underside of the releasing jaw samples the grey studio background.
 const edges=[];
 for(let y=0;y<tile;y++){
  const l=byte(3,y),r=byte(tile-4,y);
  function foreground(x){
   const k=byte(x,y),t=x/(tile-1);
   return [0,1,2].reduce((sum,c)=>sum+(rgb[k+c]-(rgb[l+c]*(1-t)+rgb[r+c]*t))**2,0)>850;
  }
  let lo=7,hi=tile-8;
  while(lo<tile*.48&&!foreground(lo))lo++;
  while(hi>tile*.52&&!foreground(hi))hi--;
  edges.push([lo+4,hi-4]);
 }
 return (u,v)=>{
  const y=clamp(v*(tile-1),1,tile-2),iy=Math.floor(y),[lo,hi]=edges[iy];
  const x=clamp(u*(tile-1),lo,Math.max(lo,hi)),ix=Math.floor(x),dx=x-ix,dy=y-iy;
  const a=byte(ix,iy),b=a+width*3;
  return [0,1,2].map(c=>(1-dy)*((1-dx)*rgb[a+c]+dx*rgb[a+c+3])+dy*((1-dx)*rgb[b+c]+dx*rgb[b+c+3]));
 };
}
// Reuse the measured positions for each original cast pair.
const surface=[];
for(let j=0;j<tile;j++)for(let i=0;i<tile;i++){
 const phi=((i+.5)/tile-.5)*2*Math.PI,y=1.681-.346*(j+.5)/tile;
 const [x,,z]=context.studioSurface(phi,y);
 surface.push({phi,y,x,z});
}
for(const [name,{source,faces}] of Object.entries(casts)){
 const photo=ffmpeg(['-i','assets/art/'+source+'.webp','-vf','scale=1024:1024','-f','rawvideo','-pix_fmt','rgb24','pipe:1']),pixels=Buffer.from(photo);
 for(let col=0;col<2;col++){
  const front=studioTile(photo,col),side=studioTile(photo,col+2);
  for(let j=0;j<tile;j++)for(let i=0;i<tile;i++){
   const {phi,y,x,z}=surface[j*tile+i];
   // The front photograph ends at the jaw. Below the chin project the
   // narrow band of visible neck skin, clear of the photographed collars.
   const v=marks=>Math.min(coord(y,marks),marks[1]+.057);
   const f=front(.512-x*2.65,v(faces[col][0])),s=side(.440+z*2.88,v(faces[col][1]));
   // Hand the cheek over to its profile before the front projection reaches
   // a wisp of hair or the grey backing. Keep frontal eyes and lips intact.
   const orbital=Math.exp(-(((y-1.536)/.018)**2));
   const blend=smoothStep(clamp((Math.abs(phi)-(.42+.12*orbital))/.39,0,1)),at=3*(j*width+col*tile+i);
   for(let c=0;c<3;c++)pixels[at+c]=Math.round(f[c]+(s[c]-f[c])*blend);
  }
 }
 const ppm=Buffer.concat([Buffer.from('P6\n1024 1024\n255\n'),pixels]);
 execFileSync('cwebp',['-quiet','-q','92','-o','assets/art/'+name+'-head-wrap.webp','--','-'],{input:ppm});
 console.log('Registered '+name+' head wrap');
}
