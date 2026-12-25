import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {exportStudy} from './review-cast.mjs';
import {fineViewer} from './cast-fine-viewer.mjs';
import {prepareKez,kezArt} from './kez-measure.mjs';
import {kezPortrait} from './kez-skin.mjs';
import {kezHair} from './kez-hair.mjs';
import {kezFinish,kezColors,kezShadow} from './kez-finish.mjs';
import {kezPigment} from './kez-pigment.mjs';
import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {strandAxes,strandLight} from './cast-strands.mjs';
import {resolveCoverage} from './hair-coverage.mjs';

export const helpers=[pigmentIsland,pigmentAt,kezPigment,kezShadow,strandAxes,strandLight,resolveCoverage];

export function exportKez(donor,out){
 if(existsSync(out))throw Error('Use a fresh review folder for Kez');
 const data=prepareKez(donor);
 const head=kezPortrait(data);
 const model=head.concat(kezHair(head[0]));
 for(const [id,v] of Object.entries(data.views)){
  if(!id.startsWith('face-')){
   delete data.views[id];
   delete data.detections[id];
  }else if(Math.abs(v.sin)>.99){
   v.picks=Object.values(data.joints).map(j=>j.marks?.[id]).filter(Boolean);
   v.fitNote='The profile picks supply the nose, jaw, near eye and lip depth.';
  }else if(id==='face-2'||id==='face-6')v.fitNote='Three-quarter check. Only the iris spacing and position informed the camera.';
  else if(id==='face-4')v.fitNote='Inspect the curls along the nape. Turn to see the back of each ear.';
 }
 exportStudy(kezArt,out,data,model,kezFinish,'Kez · Portrait 03',helpers);
 const path=join(out,'index.html');
 const colors=Object.entries(kezColors).map(([k,v])=>k+":'"+v+"'").join(',');
 const page=readFileSync(path,'utf8')
  .replace(/const colors=\{.*?\};/,'const colors={'+colors+'};')
  .replace(/const layers=\{.*?\};/,"const layers={bed:'Hair volume',curls:'Curls',brows:'Brows',moustache:'Moustache & tuft'};")
  .replace('model.filter(m=>enabled(m.layer))','model.filter((m,i)=>enabled(m.control||m.layer)&&(!start||m.control!=="curls"||i%5===0))')
  .replace('data-flags="11"','data-flags="9" data-portrait-only')
  .replace(/<option value="torso">.*?<\/select>/,'</select>')
  .replace(/<a href="wardrobe.obj".*?<\/a>/,'')
  .replace('Body OBJ','Head OBJ').replace('>Body</label>','>Head</label>')
  .replace('Body only','Hide hair').replace('Dress all','All layers')
  .replace('>Skin</label>','>Materials</label>')
  .replace("if(k!=='rear'){","if(k==='face'){")
  .replace("for(const k of ['face','body','rear'])","for(const k of ['face'])")
  .replace(/outfit\(query.get\('outfit'\).*?sync\(\);/,"outfit(query.get('outfit')!=='bare');el('skin').checked=!query.has('plain');sync();")
  .replace('}else if(d.face?.length){','}else if(v.picks){path(v.picks,false,true)}else if(d.face?.length){')
  .replace('const home=[v.width/2,v.height/2];','const home=[v.width/2,202];')
  .replace('Math.min(W/v.width,H/v.height)','Math.min(W/484,H/422)')
  .replace('Switch off Skin to see the underlying shape in blue. Toggle the garments to inspect their fit.',
   'Switch off Materials to inspect Kez’s head in blue. Hide hair removes the curls, brows and moustache.');
 if(!page.includes('data-portrait-only')||!page.includes('path(v.picks')||page.includes('value="torso"')||
    !page.includes('enabled(m.control')||!page.includes("!query.has('plain')"))throw Error('Check the portrait template');
 writeFileSync(path,fineViewer(page,{finish:kezFinish,portrait:true,locks:true}));
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [donor,out]=process.argv.slice(2);
 if(!out)throw Error('Expected DONOR NEW_DIRECTORY');
 exportKez(donor,out);
}
