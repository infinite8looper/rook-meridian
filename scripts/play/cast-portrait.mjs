// Shared export controls only. The geometry, cameras, maps, light
// response and layers come from the individual fit.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fineViewer} from './cast-fine-viewer.mjs';

// Restrict the early inspection to a portrait. The full connected body
// stays in the anatomical solve for later garment and joint checks.
export function neckCut({kind,name,layer,eyes,triangles,vertices},floor=1415){
 const remap=new Map(),points=[],faces=[];
 for(const face of triangles){
  if(face.some(i=>vertices[i][1]<floor))continue;
  faces.push(face.map(i=>{
   if(!remap.has(i))remap.set(i,points.push(vertices[i])-1);
   return remap.get(i);
  }));
 }
 return {kind,name,layer,eyes,vertices:points,triangles:faces};
}

export function portraitViews(data){
 for(const [id,v] of Object.entries(data.views)){
  if(!id.startsWith('face-')){
   delete data.views[id];delete data.detections[id];continue;
  }
  delete v.collar;
  if(id==='face-3'||id==='face-5'){
   v.picks=Object.values(data.joints).map(j=>j.marks?.[id]).filter(Boolean);
  }
 }
}

export function portraitControls(out,colors,finish,{center=201,caption='Brows & lashes',recordFine=true}={}){
 const path=join(out,'index.html');
 const palette=Object.entries(colors).map(([k,v])=>k+":'"+v+"'").join(',');
 let html=readFileSync(path,'utf8')
  .replace(/const colors=\{.*?\};/,'const colors={'+palette+'};')
  .replace(/const layers=\{.*?\};/,"const layers={mass:'Hair volume',hair:'Curls & strands',ends:'Loose locks',brows:'"+caption+"'};")
  .replace('const meshes=model.filter(m=>enabled(m.layer));',
   'const meshes=model.filter((m,i)=>enabled(m.control||m.layer)&&(!start||!m.fibre||m.control==="ends"||m.control==="brows"||i%6===0));')
  .replace('data-flags="11"','data-flags="9" data-portrait-only')
  .replace(/<option value="torso">.*?<\/select>/,'</select>')
  .replace(/<a href="wardrobe.obj".*?<\/a>/,'')
  .replace('Body OBJ','Head OBJ').replace('>Body</label>','>Head</label>')
  .replace('Body only','Hide hair').replace('Dress all','All layers')
  .replace('>Skin</label>','>Materials</label>')
  .replace("if(k!=='rear'){","if(k==='face'){")
  .replace("for(const k of ['face','body','rear'])","for(const k of ['face'])")
  .replace("outfit(query.get('outfit')==='all');el('skin').checked=query.has('skin');","outfit(query.get('outfit')!=='bare');el('skin').checked=!query.has('plain');")
  .replace('}else if(d.face?.length){','}else if(v.picks){path(v.picks,false,true);\n  }else if(d.face?.length){')
  .replace('const home=[v.width/2,v.height/2];','const home=[v.width/2,'+center+'];')
  .replace('Math.min(W/v.width,H/v.height)','Math.min(W/478,H/414)')
  .replace('Switch off Skin to see the underlying shape in blue. Toggle the garments to inspect their fit.',
   'Portrait study through the neck. Clothing and equipment are in progress. Switch off Materials to inspect the shape.');
 if(!html.includes('data-portrait-only')||!html.includes('m.control||')||!html.includes('path(v.picks')||
    !html.includes('v.width/2,'+center)||html.includes('value="torso"'))throw Error('Portrait template changed');
 // Senet 03 already has notes stored with the original nine switches.
 if(recordFine){
  html=html.replace('data-flags="9"','data-flags="10"').replace("'edge','skin'];","'edge','skin','fine'];");
  if(!html.includes("'edge','skin','fine'];"))throw Error('Expected Fine hair in the note state');
 }
 writeFileSync(path,fineViewer(html,{finish,portrait:true,locks:true}));
}
