import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {digest} from './reference-set.mjs';
import {portraitAudit} from './cast-portrait-audit.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {png} from './cast-png.mjs';
import {mairFinish} from './mair-pigment.mjs';
import {portraitHelpers,mairColors} from './mair-portrait.mjs';

const detail=[
 ['Lids and brows',1,'gaze',174,147,191,109],['Bridge and far eye',2,'gaze',243,142,157,105],
 ['Right hoop and temple',3,'ear',185,143,149,158],['Knot',4,'full',157,85,228,222],
 ['Left lobe',5,'ear',181,150,158,146],['Mouth and chin',6,'jaw',104,226,193,147]
];

// Inspect the actual rounded export, including angles between the six
// paintings. Count visible samples per side before background compositing.
export function mairTurns(site,{model,views}){
 const sheets=readShirtArt(site,['face']),turns=[],frames=[];
 const colors=mairColors;
 for(let yaw=0;yaw<360;yaw+=15){
  const theta=yaw*Math.PI/180,S=Math.sin(theta),C=Math.cos(theta);
  const v={...views['face-1'],center:256,rollSin:0,rollCos:1,sin:S,cos:C};
  const show=p=>{
   const [x,y]=project(v,p);
   return [x*.625,y*.625,p[0]*S+p[2]*C];
  };
  const frame={yaw,hoops:[0,0],eyes:[0,0],crop:0};
  const pixels=shadeConstruction(model,show,colors,320,244,S,C,(m,p,ids,xyz,d,w,h)=>{
   mairFinish(m,p,ids,xyz,d,w,h,sheets,views,true,S,C);
   for(let i=0;i<d.length;i++)if(d[i]){
    const side=+(xyz[3*i]<0),k=m[ids[i]].kind;
    if(k==='gold')frame.hoops[side]++;
    if(k==='eye')frame.eyes[side]++;
    if(i<w||i%w===0||i%w===w-1)frame.crop++;
   }
  });
  const raw=png(pixels,320,244);
  frames.push('<figure><img width="320" height="244" alt="Mair at '+yaw+' degrees" src="data:image/png;base64,'+raw.toString('base64')+'"><figcaption>'+yaw+'°</figcaption></figure>');
  turns.push({...frame,raster:digest(raw)});
 }
 return {turns,frames:frames.join('')};
}

export function auditMair(site,baseline,file){
 const path=join(site,'check.html');
 if(!file||existsSync(file)||existsSync(path))throw Error('Choose fresh comparison and report paths');
 const html=readFileSync(join(site,'index.html'),'utf8');
 const data=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 const report=portraitAudit(site,baseline,true,{actor:'mair',title:'Mair Bell',helpers:portraitHelpers,finish:mairFinish,details:detail});
 const {turns,frames}=mairTurns(site,data);
 const page=readFileSync(path,'utf8').replace('<h2 id="layers">Hair layers</h2>',
  '<details><summary>Full turn · 24 angles</summary><aside>'+frames+'</aside></details><h2 id="layers">Hair layers</h2>');
 if(!page.includes('Full turn · 24 angles'))throw Error('No turn panels');
 writeFileSync(path,page);
 const anchors=Object.entries(data.joints).filter(([id])=>id.startsWith('face-')).map(([id,j])=>
  ({id,marks:j.marks,point:j.visible||j.xyz,error:j.checks}));
 const archive={actor:'mair',revision:3,...report,comparison:digest(page),anchors,turns};
 writeFileSync(file,JSON.stringify(archive,null,2)+'\n',{flag:'wx'});
 return archive;
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 if(process.argv.length!==5)throw Error('Expected SITE BASELINE NEW_REPORT');
 console.log(auditMair(...process.argv.slice(2)).study);
}
