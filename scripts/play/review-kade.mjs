// Build only Kade. The older cast gallery and its pins remain immutable.
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {prepareCast} from './cast-measure.mjs';
import {exportStudy} from './review-cast.mjs';
import {buildKade} from './kade-pattern.mjs';
import {registerKade} from './kade-registration.mjs';
import {kadeAtlas} from './kade-atlas.mjs';
import {kadeFinish} from './kade-material.mjs';
import {audit} from './cast-audit.mjs';

import {shadeConstruction} from './tailor-render.mjs';

const [command,site,path]=process.argv.slice(2);
if(!site||!path||!['build','audit'].includes(command))
 throw Error('Expected build NEW_FOLDER MPFB_DIR or audit FOLDER NEW_REPORT.json');
if(command==='build'){
 const art=fileURLToPath(new URL('../../docs/art-reference/hearth/kade-01/',import.meta.url));
 const data=prepareCast(art,path);
 const model=registerKade(data,buildKade(data));
 exportStudy(art,site,data,model,kadeFinish,'Kade · personal fitting 06',[kadeAtlas]);
 console.log('Kade',model.length,'parts',Object.keys(data.views).length,'views');
}else{
 // Recheck depth after removing the harness. A pauldron can hide an
 // exposed shoulder. Sample the actual first visible triangle per pixel.
 const exposure={};
 const report=audit(site,kadeFinish,(view,show,colors,model,...buffers)=>{
  if(view.name.startsWith('face-'))return;
  function count(meshes,pixels,ids,xyz,depth){
   let covered=0,visible=0;
   for(let i=0;i<depth.length;i++){
    if(!depth[i]||meshes[ids[i]].kind!=='body'&&meshes[ids[i]].finish!=='liner')continue;
    const x=Math.abs(xyz[i*3]),y=xyz[i*3+1];
    if((x<94&&y>1430)||(x>162&&y>690&&y<903))visible++;
    else covered++;
   }
   if(!visible)throw Error('No head or hand pixels in '+view.name);
   return covered;
  }
  const dressed=count(model,...buffers);
  let unequipped;
  shadeConstruction(model.filter(m=>m.layer!=='band'),show,colors,view.width,view.height,
   view.sin,view.cos,(...args)=>{unequipped=count(...args)});
  exposure[view.name]={dressed,unequipped};
 });
 report.exposure=exposure;
 report.silhouetteTarget=.97;
 report.underTarget=Object.keys(report.results).filter(k=>report.results[k].iou<report.silhouetteTarget);
 writeFileSync(path,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 if(Object.keys(exposure).length!==8||Object.values(exposure).some(e=>e.dressed||e.unequipped))
  throw Error('Check coverage in '+path);
 for(const [key,r] of Object.entries(report.results))
  console.log(key,'silhouette',r.iou.toFixed(3),'RGB error',r.meanAbsoluteRGB.toFixed(2));
}
