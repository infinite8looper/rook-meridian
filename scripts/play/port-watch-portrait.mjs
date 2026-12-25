import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {exportStudy} from './review-cast.mjs';
import {portraitControls,portraitViews} from './cast-portrait.mjs';
import {prepareWatch,watchArt} from './port-watch-measure.mjs';
import {watchSkin,watchCut} from './port-watch-skin.mjs';
import {watchHair} from './port-watch-hair.mjs';
import {watchHelmet} from './port-watch-helmet.mjs';
import {watchFinish,watchColors,watchHelpers} from './port-watch-pigment.mjs';

export function watchModel(data){
 const [body,...inserts]=watchSkin(data),head=watchCut(body);
 const parts=[head,...inserts,...watchHair(head),...watchHelmet(head)];
 for(const mesh of parts){
  if(!watchColors[mesh.kind])throw Error('No swatch for '+mesh.kind);
  mesh.vertices=mesh.vertices.map(p=>p.map(v=>{
   if(!Number.isFinite(v))throw Error('Open surface at '+mesh.name);
   return +v.toFixed(3);
  }));
 }
 return parts;
}
export function exportWatch(donor,out){
 if(!out||existsSync(out))throw Error('Select a new study directory');
 const data=prepareWatch(donor),model=watchModel(data);
 data.joints=Object.fromEntries(Object.entries(data.joints).filter(([name])=>name.startsWith('face-')));
 portraitViews(data);
 const notes=['Look at the tear line, chin sling and webbing.','Check the near ear and buckle.',
  'Only the right eye constrains the socket here.','Inspect the lower edge of the shell and the fade beneath.',
  'Compare the near lobe and strap clearance.','Check the left cheek and far eye.'];
 for(const [id,v] of Object.entries(data.views)){
  if(id!=='face-4'){
   v.gaze=[v.sin*28,1608,98];v.ear=[v.sin<0?-72:72,1583,15];v.jaw=[0,1549,112];
  }
  v.fitNote=notes[Number(id.at(-1))-1];
 }
 exportStudy(watchArt,out,data,model,watchFinish,'Port watch · Portrait 03',watchHelpers);
 const file=join(out,'index.html'),jfile=join(out,'joints.json');
 const joints=JSON.parse(readFileSync(jfile));
 for(const p of Object.values(joints))if(p.apex)p.apex=p.apex.map(x=>+(x*data.meta.height/1743).toFixed(4));
 writeFileSync(jfile,JSON.stringify(joints,null,2)+'\n');
 portraitControls(out,watchColors,watchFinish,{center:203,caption:'Eyebrows'});
 const html=readFileSync(file,'utf8').replace("mass:'Hair volume',hair:'Curls & strands',ends:'Loose locks'",
  "mass:'Close crop',hair:'Helmet',ends:'Webbing & sling'")
  .replace('>Hide hair<','>Head only<').replace('>Fine hair<','>Fine detail<')
  .replace('Clothing and equipment are in progress.', 'The helmet and its webbing are separate. Toggle both to see the hairline.')
  .replace('<a href="hair.obj"', '<a href="wardrobe.obj" download>Helmet OBJ</a> <a href="hair.obj"');
 if(!html.includes("hair:'Helmet'")||!html.includes('Helmet OBJ'))throw Error('Check portrait controls');
 writeFileSync(file,html);
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 if(process.argv.length!==4)throw Error('Expected DONOR NEW_SITE');
 exportWatch(...process.argv.slice(2));
}
