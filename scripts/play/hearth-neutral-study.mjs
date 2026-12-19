#!/usr/bin/env node
// Static fitting review only. All views share the same captured actor and
// world-space lamps. No walking, dialogue, scene clock or running pilot.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {writeFileSync,existsSync,readFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {applyVolume,fine,crown,lowerLeg,shoulders} from './studio-volume.mjs';
import {facing,standingRig,settle} from './rook-facing.mjs';
import {facialResiduals,settleFace,balanceFace,forearm,soles,pairLipEdges} from './rook-balance.mjs';
import {fitYoke} from './rook-yoke.mjs';
import {fitCollar} from './rook-collar.mjs';
import {fitJaw,checkJaw} from './rook-jaw.mjs';
import {refineProfile,profileObservations,finishSkin} from './rook-profile.mjs';
import {matchSurface,reflectedDepth,shapeCheeks} from './rook-mirror.mjs';
import {handColour,capturePigment,solvePigment} from './rook-pigment.mjs';
import {turnMaterials} from './rook-turn-materials.mjs';
import {fitTurn} from './rook-turnup.mjs';
import {fabricViews,fitCanvas} from './rook-canvas.mjs';
import {fitDrape} from './rook-drape.mjs';
import {bootLeather,fitFootwear} from './rook-footwear.mjs';
import {alignSweeps} from './rook-sweeps.mjs';
import {shapeCurls,protectHairline,toneLocks,wisps} from './rook-groom.mjs';
import {fitSymmetry} from './rook-symmetry.mjs';
import {fitRim} from './rook-rim.mjs';
import {dressFringe} from './rook-fringe.mjs';
import {fitLocks} from './rook-locks.mjs';
import {hems} from './rook-hems.mjs';
import {portrait,skinAtlas,settleLips} from './rook-portrait.mjs';
import {outfit} from './rook-lapel.mjs';
import {hands,clearance} from './rook-hands.mjs';
import {solveFit,fitCameras} from './solve-neutral.mjs';
import {join} from 'node:path';
import {deflateSync} from 'node:zlib';
import {game} from './seed-chapter.mjs';
import {writeFittingPage} from './hearth-neutral-page.mjs';
import {studyAssets} from './hearth-study-assets.mjs';
import {fitNeutralRook} from './rook-neutral-shape.mjs';
import {finishRise,trouserPockets} from './rook-pockets.mjs';
import {rookMaterials} from './rook-neutral-materials.mjs';
import {referenceSet,digest} from './reference-set.mjs';

const [site,art,variant]=process.argv.slice(2);
const variants=['--registration-control','--volume-fit','--volume-control','--refine-control','--refine-fit','--tailor-fit','--portrait-fit','--garment-fit','--lapel-fit','--hand-fit','--hem-fit','--facing-control','--facing-fit','--balance-fit','--locks-fit','--ear-fit','--collar-fit','--yoke-fit','--rest-fit','--fringe-fit','--jaw-fit','--rim-fit','--symmetry-fit','--profile-fit','--groom-fit','--sweep-fit','--boot-fit','--mirror-fit','--drape-fit','--canvas-fit','--turn-fit','--pigment-fit','--pigment-check'];
if(variant&&(!art||!variants.includes(variant)))throw Error('Use '+variants.join(', ')+' with calibrated reference sheets');
const reference=art&&referenceSet(art);
const cameras=art&&JSON.parse(readFileSync(join(art,'reference.json'))).camera;
if(art&&(!cameras||readdirSync(site).length))throw Error('Provide calibrated cameras and an empty capture directory');
if(!site||!art&&!existsSync(join(site,'review-hearth.html')))throw Error('Usage: node scripts/play/hearth-neutral-study.mjs <generated --bar review directory> OR <empty folder> <calibrated references>');
// The three-person review shares a folder with an existing bar preview.
// Protect even pre-digest studies and partially completed captures.
if(!art&&readdirSync(site).some(name=>/^neutral\.(html|json)$|^still-.*\.png$/.test(name)))
 throw Error('This folder already contains a fitting. Generate a fresh bar review for new renders.');
// Only the approved Rook study drives the solver. Independent checks
// supply their own cameras and never contribute fitting observations.
const pigmentCheck=variant==='--pigment-check';
const pigmentFit=variant==='--pigment-fit'||pigmentCheck;
const turnFit=variant==='--turn-fit'||pigmentFit;
const canvasFit=variant==='--canvas-fit'||turnFit;
const drapeFit=variant==='--drape-fit'||canvasFit;
const mirrorFit=variant==='--mirror-fit'||drapeFit;
const bootFit=variant==='--boot-fit'||mirrorFit;
const sweepFit=variant==='--sweep-fit'||bootFit;
const groomFit=variant==='--groom-fit'||sweepFit;
const profileFit=variant==='--profile-fit'||groomFit;
const symmetryFit=variant==='--symmetry-fit'||profileFit;
const rimFit=variant==='--rim-fit'||symmetryFit;
const jawFit=variant==='--jaw-fit'||rimFit;
const fringeFit=variant==='--fringe-fit'||jawFit;
const restFit=variant==='--rest-fit'||fringeFit;
const yokeFit=variant==='--yoke-fit'||restFit;
const collarFit=variant==='--collar-fit'||yokeFit;
const earFit=variant==='--ear-fit'||collarFit;
const locksFit=variant==='--locks-fit'||earFit;
const balanceFit=variant==='--balance-fit'||locksFit;
const facingFit=variant==='--facing-fit'||balanceFit;
const registered=variant==='--facing-control'||facingFit;
const hemFit=variant==='--hem-fit'||registered;
const handFit=variant==='--hand-fit'||hemFit;
const lapelFit=variant==='--lapel-fit'||handFit;
const garmentFit=variant==='--garment-fit'||lapelFit;
const portraitFit=variant==='--portrait-fit'||garmentFit;
const tailored=variant==='--tailor-fit'||portraitFit;
const twoPass=variant==='--refine-fit'||tailored;
const refined=variant==='--refine-control'||twoPass;
const volume=refined||variant==='--volume-fit'||variant==='--volume-control';
const source=fileURLToPath(new URL('../../docs/art-reference/hearth/rook-01/',import.meta.url));
const original=volume&&referenceSet(source);
if(volume){
 if(reference.role!=='rook')throw Error('This fitting is for Rook only');
 if(reference.images.every((im,i)=>im.hash===original.images[i]?.hash)&&reference.images.length===original.images.length){
  fitCameras(cameras,refined);
  if(registered)standingRig(cameras);
 }
}
const {output,decode}=studyAssets(site,{fromSource:!!art});
let surface,coat,leather,canvas,turn,palms;
const roles=art?[reference.role]:['rook','kade','bartender'];
const angles={front:0,quarter:40,profile:90,back:180,reverse:-90,other:-40};
const framing={body:[940,2000,.91,1.97],face:[1160,1160,1.549,.56]};
const {run}=game({startFree:false});
const capture=run(`role=>{
 const draws=[];
 renderer.mesh=(key,build,pos,scale,basis,material,tint,texture)=>{
   const m=typeof build==='function'?build():build;
   draws.push({key,obj:{m},pos,scale:Array.isArray(scale)?scale:[scale,scale,scale],basis,
     mode:material?.mode||material,texture,rotation:material?.neck||material?.shoulder,
     jaw:material?.poseWeight??material?.jaw??0,eyes:material?.eyes,jawLine:material?.jawLine});
 };
 arrivalActor(hearthRestActor(role),0);
 return draws;
}`);

// Identify the actual triangles, normals, material coordinates and rest
// transforms. This also catches accidental in-place deformation by a view.
function fingerprint(draws){
 const hash=createHash('sha256');
 if(palms)hash.update('palms').update(palms.pixels);
 if(turn)hash.update('turn').update(turn.pixels);
 if(canvas)hash.update('trouserCanvas').update(canvas.pixels);
 if(leather)hash.update('bootLeather').update(leather.pixels);
 if(surface)hash.update('skinAtlas').update(surface.pixels);
 if(coat)hash.update('coatAtlas').update(coat.pixels);
 for(const {obj:{m},...transform} of draws){
   if(m.studioEye)hash.update(JSON.stringify(m.studioEye));
   hash.update(JSON.stringify(transform));
   for(const field of ['p','n','c','e','uv','panelUV']){
     if(m[field])hash.update(field).update(Buffer.from(Float32Array.from(m[field]).buffer));
   }
 }
 return hash.digest('hex');
}

const render=run(`(decode)=>{
 const cache=new Map(),joints=new WeakMap(),blocks=new WeakMap();
 Art.image=x=>x;
 function texture(path){
   if(!cache.has(path)){
     const tile=decode(path);
     if(path==='art/kade-skin.webp')Art.blendKadeCheeks(tile[0].pixels);
     cache.set(path,tile);
   }
   return cache.get(path);
 }
 return (draws,degrees,width,height,centerY,field,centerX=width/2,elevation=0,roll=0,withDepth=false,studioSample=null)=>{
   renderer.canvas={width,height};
   const distance=8,angle=degrees*Math.PI/180,offset=(centerX-width/2)*field/height;
   const center=[offset*Math.cos(angle),centerY,-offset*Math.sin(angle)];
   const tilt=elevation*Math.PI/180,range=distance*Math.cos(tilt);
   const eye=V.add(center,[range*Math.sin(angle),distance*Math.sin(tilt),range*Math.cos(angle)]);
   const camera=lookAt(eye,center,2*Math.atan(.5*field/distance));
   if(roll){
     const [right,up]=camera.basis,c=Math.cos(roll*Math.PI/180),s=Math.sin(roll*Math.PI/180);
     camera.basis[0]=right.map((x,i)=>x*c+up[i]*s);
     camera.basis[1]=up.map((x,i)=>x*c-right[i]*s);
   }
   camera.studio=true;camera.enclosedWorkroom=true;camera.boothLight=.65;
   camera.workLamps=[[-1.75,2.45,1.45,1.15],[1.45,2.26,1.35,.96],[.57,2.1,-.83,.82]];
   const f=height*distance/field;
   const r=Object.assign(Object.create(DeckRaster.prototype),{width,height,sx:f,sy:f,workLights:true,
     frame:{data:new Uint8ClampedArray(width*height*4)},depth:new Float32Array(width*height),
     joints,blocks,texture,studioSample,vertices:Array.from({length:3},()=>new Float64Array(9))});
   for(const draw of draws)r.mesh(draw,camera);
   return withDepth?{pixels:r.frame.data,depth:r.depth}:r.frame.data;
 };
}`)(path=>{
 const atlas=path==='rook-fit-palms'?palms:path==='rook-fit-turn'?turn:path==='rook-fit-canvas'?canvas:path==='rook-fit-leather'?leather:
   path==='rook-fit-coat'?coat:path==='rook-fit-face'?surface:null;
 return atlas?[atlas]:decode(path);
});

function encode(filename,data,w,h){
 execFileSync('ffmpeg',['-v','error','-f','rawvideo','-pixel_format','rgba','-video_size',w+'x'+h,
   '-i','pipe:0','-frames:v','1','-n',output(filename)],{input:Buffer.from(data.buffer)});
 return digest(readFileSync(output(filename)));
}

function captureReference(draws,role,id){
 const hashes={},sheets={},coverage={};
 for(const {name,cells} of reference.images){
   for(const [i,[,,w,h]] of cells.entries()){
     const [yaw,centerX,centerY,field,elevation=0,roll=0]=cameras[name][i];
     if(![yaw,centerX,centerY,field,elevation,roll].every(Number.isFinite)||field<=0)throw Error('Invalid camera');
     // Resolve four evenly spaced samples per native pixel. Keep
     // subpixel strands, stitching and boot laces in the silhouette.
     const samples=render(draws,yaw,2*w,2*h,centerY,field,centerX*2,elevation,roll);
     const data=new Uint8ClampedArray(w*h*4);
     const alpha=new Uint8ClampedArray(w*h);
     let covered=0;
     const paper=[111,108,108];
     for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=4){
       const a=8*(y*2*w+x),b=a+4,c=a+8*w,d=c+4;
       const blank=4-(samples[a+3]+samples[b+3]+samples[c+3]+samples[d+3])/255;
       alpha[k/4]=(4-blank)*255/4;
       covered+=1-blank*.25;
       for(let i=0;i<3;i++){
         data[k+i]=(samples[a+i]+samples[b+i]+samples[c+i]+samples[d+i]+blank*paper[i])*.25;
       }
       data[k+3]=255;
     }
     const key=name+'-'+(i+1);
     if(covered<w*h*.07)throw Error('Empty '+key);
     hashes[key]=encode(key+'.png',data,w,h);
     // Preserve area coverage independently of the material and backdrop.
     // Tie each plane to these exact pixels and this frozen actor.
     coverage[key]={geometry:id,render:hashes[key],hash:digest(alpha),alpha:deflateSync(alpha).toString('base64')};
     sheets[key]=reference.sheets[name]+' '+(i+1)+' · '+yaw+'°';
     console.log(key,id.slice(0,10),covered);
   }
 }
 writeFileSync(output('reference.json'),JSON.stringify({role,title:reference.title+' · Neutral model',sheets,hashes,cameras,geometry:id,coverage},null,2)+'\n');
}

const ids={},frames={};
for(const role of roles){
 const draws=capture(role);
 if(role==='rook'){
   const originalRoll=balanceFit&&draws.find(d=>d.key.endsWith('rook1 rolled')).obj.m;
   rookMaterials(draws);
   // Repeat the earlier geometry with the revised cameras. Match only
   // the new origin so the 19 mm change of floor datum cancels out.
   if(variant==='--registration-control'){
     for(const d of draws)d.pos=[d.pos[0],d.pos[1]-.019,d.pos[2]];
   }else{
     const fitted=refined||variant==='--volume-fit';
     fitNeutralRook(draws,fitted);
     if(fitted){
       const setup=JSON.parse(readFileSync(join(source,'reference.json'))).camera;
       // The control renders the previous fit with only the new framing.
       fitCameras(setup,twoPass);
       applyVolume(draws,solveFit(draws,original,setup,source));
       if(twoPass)applyVolume(draws,solveFit(draws,original,setup,source,{volume:fine}),fine);
       if(tailored)trouserPockets(draws.find(d=>d.key.includes('trouser seat')));
       if(garmentFit){
         finishRise(draws.find(d=>d.key.includes('trouser seat')));
         const rows=solveFit(draws,original,setup,source,{volume:fine,steps:8,stiffness:.015,garments:true});
         applyVolume(draws.filter(d=>!d.key.includes('arrival head')),rows,fine);
       }
       if(portraitFit){
         const head=draws.find(d=>d.key.includes('arrival head rook'));
         portrait(head);
         const rows=solveFit([head],original,setup,source,{volume:crown,steps:6,stiffness:.058});
         applyVolume([head],rows,crown);
         const face=decode('rook-fit-face')[0];
         surface=skinAtlas(head,face);
         if(lapelFit)coat=outfit(draws,face,decode('rook-fit-rear')[0],decode('rook-fit-body')[0]);
         if(handFit){
           hands(draws,run('crewHandVertices'),run('crewHandFaces'),run('crewNails'));
           // Settle the sleeves, wrists and adjoining garment together.
           // Preserve the profiles as the rear hand contours move.
           const rows=solveFit(draws,original,setup,source,{volume:fine,steps:6,stiffness:.018,
             garments:true,viewWeights:{'body-6':2.1,'body-5':1.3}});
           applyVolume(draws.filter(d=>!d.key.includes('arrival head')),rows,fine);
           if(hemFit){
             hems(draws);
             // Let the trousers and attached boot details follow the same
             // displacement. Limit observations to the lower legs.
             const lower=draws.filter(d=>/arrival (boot |trouser seat)/.test(d.key));
             for(const [volume,steps,stiffness,viewWeights] of [
               [fine,9,.018,{'body-1':2.05,'body-6':2.7,'body-2':2.5,'body-5':1.57,'body-3':1.34,'rear-2':2.76,'rear-1':4.2}],
               [lowerLeg,10,.013,{'body-6':2.8,'body-2':1.7,'body-1':1.55,'body-5':1.65,'body-3':1.35,'rear-2':2.95,'rear-1':3.4}]
             ]){
               const legRows=solveFit(lower,original,setup,source,{volume,steps,stiffness,garments:true,maxHeight:646,viewWeights});
               applyVolume(lower,legRows,volume);
             }
           }
           if(facingFit){
             facing(draws,surface,decode('rook-fit-body')[0]);
             standingRig(setup);
             settle(draws);
             // Start the adjustment above the grounded boots. Use the
             // whole actor for visibility and leave the face rigid.
             const clothes=parts=>parts.filter(d=>!d.key.includes('arrival head'));
             const rows=solveFit(draws,original,setup,source,{
               volume:fine,steps:10,band:[85,1505],stiffness:.016,viewWeights:{
                 'face-1':10,'face-2':9,'face-3':3,'face-4':12,'face-5':2.6,'face-6':4.9,
                 'rear-1':2.2,'rear-2':4.1,'body-1':4,'body-2':3,'body-3':3,'body-4':3,'body-5':3,'body-6':4}});
             applyVolume(clothes(draws),rows,fine);
             const upper=draws.filter(d=>/arrival (head|uniform|binding|sleeve)|standing placket/.test(d.key));
             const fineRows=solveFit(upper,original,setup,source,{
               volume:shoulders,steps:10,band:[1225,1508],stiffness:.008,viewWeights:{
                 'face-1':4,'face-2':4,'face-3':3,'face-4':8,'face-5':2.6,'face-6':3,
                 'rear-1':2.2,'rear-2':4.1,'body-1':3,'body-2':3,'body-3':4,'body-4':3,'body-5':6,'body-6':3}});
             applyVolume(clothes(upper),fineRows,shoulders);
             if(balanceFit){
               balanceFace(head,run('hearthHeadVertices'),earFit);
               forearm(draws,originalRoll);
               soles(draws);
               const contour=solveFit(draws,original,setup,source,{
                 volume:fine,steps:11,band:[45,1250],stiffness:.013,
                 hull:{'rear-1':3.6,'rear-2':3.0},viewWeights:{
                   'body-1':2,'body-2':2,'body-3':1.8,'body-4':2,'body-5':2.6,'body-6':2.6,
                   'rear-1':1.8,'rear-2':1.8,'face-1':4,'face-4':4}});
               applyVolume(clothes(draws),contour,fine);
               if(locksFit)fitLocks(head,surface,original,setup,source,earFit);
               if(collarFit)fitCollar(draws,surface,original,setup,source);
               if(yokeFit)fitYoke(draws,coat,face,decode('rook-fit-rear')[0],original,setup,source);
               if(restFit){
                 const donor=run('hearthHeadVertices'),before=head.obj.m;
                 settleFace(head,donor);
                 console.log('Peak reflected distance in mm',facialResiduals(before,head.obj.m,donor));
                 settleLips(head,surface,face);
                 if(fringeFit)dressFringe(draws,head,surface,face,setup.face,{original,setup,source});
                 if(jawFit){
                   const previous=head.obj.m,edges=pairLipEdges(head,donor);
                   fitJaw(head,surface,face,setup.face);
                   console.log('Jaw mesh',checkJaw(previous.p,head.obj.m.p,previous.headFaces.length*3));
                   if(rimFit)console.log('Ear mesh',fitRim(head,surface,face,setup.face,donor));
                   if(symmetryFit)console.log('Reflected skin',fitSymmetry(head,surface,face,setup.face,donor));
                   if(profileFit){
                     console.log('Profile geometry',refineProfile(head));
                     const observations=profileObservations(head,face,setup.face,render);
                     console.log('Skin texels',finishSkin(head,surface,observations));
                   }
                   if(groomFit){
                     shapeCurls(head);
                     if(sweepFit)alignSweeps(head,original,setup,source);
                     for(let pass=0;pass<(sweepFit?3:1);pass++){
                       const frames=profileObservations(head,face,setup.face,render,true);
                       protectHairline(frames,face);
                       console.log('Hair texels',toneLocks(head,surface,frames));
                     }
                   }
                   const regions=facialResiduals(previous,head.obj.m,donor,rimFit);
                   regions.lipEdges={pairs:edges.pairs,before:edges.before,after:edges.peak(head.obj.m.p)};
                   console.log('Final reflected distance in mm',regions);
                   for(const [name,row] of Object.entries(regions)){
                     if(!(row.pairs>0&&row.after<.001))throw Error('Check neutral facial symmetry at '+name);
                   }
                   // Append geometry only after comparing the matching base topology.
                   if(groomFit)console.log('Fine strand triangles',wisps(head));
                   if(mirrorFit){
                     const count=head.obj.m.headFaces.length;
                     console.log('Prior skin depth',reflectedDepth(head,count,render));
                     console.log('Cheek mesh',shapeCheeks(head));
                     // The second pass gives the frontal swatch double weight.
                     // All observations come from the original fitting set.
                     for(let pass=0;pass<2;pass++){
                       const frames=profileObservations(head,face,setup.face,render);
                       const samples=pass?[frames[0],...frames]:frames;
                       console.log('Cheek pigment',finishSkin(head,surface,samples));
                     }
                     const topology=matchSurface(head);
                     console.log('Reflected triangles',topology);
                     const depth=reflectedDepth(head,count+3*topology.split,render);
                     console.log('Final skin depth',depth);
                     if(depth.unpaired||depth.overMicron)throw Error('Asymmetric neutral surface');
                   }
                 }
               }
             }
           }
           console.log('Hand clearance in mm',clearance(draws));
         }
       }
     }
   }
 }
 if(bootFit){
   fitFootwear(draws);
   leather=bootLeather();
 }
 if(drapeFit)console.log('Garment sections',fitDrape(draws));
 if(canvasFit){
   // The cut and pigmentation are bound on the fitting rig. A separately
   // supplied verification camera set can only photograph the result.
   const rig=JSON.parse(readFileSync(join(source,'reference.json'))).camera;
   fitCameras(rig,true);
   standingRig(rig);
   const views=fabricViews(draws,original,rig,decode,render);
   canvas=fitCanvas(draws,views);
 }
 if(turnFit){
   console.log('Turned sleeve',fitTurn(draws));
   turn=turnMaterials(draws,decode('rook-fit-rear')[0]);
 }
 if(pigmentFit){
   const rig=JSON.parse(readFileSync(join(source,'reference.json'))).camera;
   fitCameras(rig,true);
   standingRig(rig);
   palms=handColour(draws);
   const maps=[surface,coat,turn,canvas,leather,palms];
   const observations=capturePigment(draws,maps,original,rig,decode,render);
   // Omit two observations only from the final colour solve. Older
   // geometry and material fits still use the entire approved sheet.
   for(const [i,map] of maps.entries()){
    const frames=pigmentCheck?observations[i].filter(s=>s.view!=='face-2'&&s.view!=='body-4'):observations[i];
    console.log('Material',i,solvePigment(map,frames,i<2?{passes:3,prior:.21,cap:28}:undefined));
   }
 }
 ids[role]=fingerprint(draws);
 if(art)captureReference(draws,role,ids[role]);
 else for(const [angle,degrees] of Object.entries(angles)){
   for(const [crop,frame] of Object.entries(framing)){
     const data=render(draws,degrees,...frame),[w,h]=frame;
     const filename='still-'+role+'-'+angle+'-'+crop+'.png';
     let opaque=0;
     for(let i=3;i<data.length;i+=4)if(data[i]){
       const j=i>>2;
       if(j<w||crop==='body'&&(j>=w*(h-1)||j%w===0||j%w===w-1))throw Error('Clipped '+filename);
       opaque++;
     }
     if(opaque<w*h*.07)throw Error('Empty '+filename);
     frames[filename]=encode(filename,data,w,h);
   }
   console.log(role,angle,ids[role].slice(0,10));
 }
 if(fingerprint(draws)!==ids[role])throw Error('A view changed the '+role+' fitting');
}
if(!art){
 writeFileSync(output('neutral.json'),JSON.stringify({ids,angles,framing,frames},null,2)+'\n');
 writeFittingPage(site);
}
