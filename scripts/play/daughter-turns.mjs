import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {png} from './cast-png.mjs';
import {dependencies,palette} from './daughter-portrait.mjs';
import {daughterFinish} from './daughter-pigment.mjs';

// Native cells share the same centre, magnification and eye line through
// a free turn. Count samples before reduction so iris slivers are measured.
export function daughterTurns(site,out){
 if(out&&existsSync(out))throw Error('Choose a new turn directory');
 const page=readFileSync(join(site,'index.html'),'utf8');
 for(const f of [...dependencies,shadeConstruction,daughterFinish])if(!page.includes(f.toString()))throw Error('Check '+f.name);
 const {model,views}=JSON.parse(page.match(/joints\}=(.+);\n/)[1]);
 const sheets=readShirtArt(site,['face']),rows=[];
 if(out)mkdirSync(out);
 for(let yaw=0;yaw<360;yaw+=15){
  const angle=yaw*Math.PI/180,s=Math.sin(angle),c=Math.cos(angle);
  const v={...views['face-1'],sin:s,cos:c,rollSin:0,rollCos:1,center:256};
  const row={yaw,rightIris:0,rightWhite:0,leftIris:0,leftWhite:0,scalp:0,blue:0};
  const show=p=>[...project(v,p).map(q=>2*q),s*p[0]+c*p[2]];
  const px=shadeConstruction(model,show,palette,1024,824,s,c,(m,px,ids,xyz,depth,w,h)=>{
   for(let j=0;j<ids.length;j++)if(depth[j]){
    const id=ids[j],x=Math.abs(xyz[3*j]),y=xyz[3*j+1],z=xyz[3*j+2];
    if(id===1||id===2){
     const key=(id===1?'right':'left')+(Math.hypot(x-41,y-1578.5)>8.84?'White':'Iris');
     row[key]+=.25;
    }
    if(!id&&y>1510&&z<-30)row.scalp+=.25;
    if(!id&&y<1360)row.blue+=.25;
   }
   if(out)daughterFinish(m,px,ids,xyz,depth,w,h,sheets,views,true,s,c);
  });
  rows.push(row);
  if(out)writeFileSync(join(out,String(yaw).padStart(3,'0')+'.png'),png(resolveCoverage(px,512,412,2),512,412));
 }
 if(out)writeFileSync(join(out,'coverage.json'),JSON.stringify(rows,null,2)+'\n');
 return rows;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==4)throw Error('Expected STUDY NEW_TURNS_FOLDER');
 daughterTurns(...process.argv.slice(2));
}
