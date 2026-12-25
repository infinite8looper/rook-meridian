// Independently mark the visible skin in the original 512px paintings.
// Start at the part and travel clockwise around the ears, jaw, exposed
// throat and temple. Follow the dense fringe, ignoring single stray hairs.
// Jewellery stays in the region but does not count as skin on the model.
export const exposedSkin={
 'face-1':[[300,105],[316,110],[327,121],[336,137],[348,152],[357,177],
 [363,204],[371,216],[380,195],[386,190],[390,195],[384,223],[379,244],[371,260],
 [364,265],[356,264],[349,295],[341,310],[335,318],[334,367],[329,391],
 [310,408],[294,431],[283,455],[275,477],[263,460],[245,438],[236,414],
 [221,401],[199,386],[197,317],[187,304],[180,283],[177,267],[166,267],
 [157,256],[149,236],[151,223],[160,217],[169,229],[174,211],[188,189],
 [204,175],[228,170],[246,162],[259,149],[275,119],[288,109]],
 'face-2':[[351,107],[365,119],[375,138],[383,167],[384,191],[382,206],
 [386,227],[384,245],[377,258],[368,299],[358,329],[346,343],[332,349],
 [328,390],[331,408],[318,445],[310,476],[300,454],[288,423],[277,405],
 [256,391],[226,366],[198,347],[197,311],[194,286],[188,270],[177,267],
 [164,253],[154,231],[155,215],[164,213],[177,224],[192,228],[205,216],
 [218,211],[234,190],[254,175],[273,169],[296,164],[313,155],[326,142],[340,115]],
 'face-6':[[222,106],[245,107],[261,113],[278,133],[293,147],[307,163],
 [316,178],[326,205],[341,216],[354,208],[362,189],[370,184],[379,187],
 [385,199],[382,220],[373,241],[357,259],[345,262],[339,266],[335,308],
 [337,346],[333,358],[317,370],[288,393],[262,413],[240,433],[224,465],
 [218,447],[215,398],[209,351],[194,344],[179,321],[166,295],[161,273],
 [152,256],[148,235],[151,214],[148,194],[148,180],[164,168],[180,150],
 [193,123],[206,111]]
};

// Rasterize independently of Kade's geometry or the painting background.
// The top and bottom edges are meaningful across the brow and neckline.
export const browColumns={'face-1':[188,356],'face-2':[221,371],'face-6':[158,314]};
// The neckline is asymmetric. On each 512 px profile, start at the
// cheek and walk back to the first 5x5 patch with a majority of hair.
// Reference samples use luma < 70 in the paintings. On the model use
// the first visible surface so a dark collar or shadow cannot pass.
export function napeFit(name,meshes,ids,depth,width,height){
 const right=name==='face-3';
 if(!right&&name!=='face-5')return;
 if(width!==512||height!==512)throw Error('Expected an original portrait crop');
 const targets=right?[231,234,228,227,220,208,203]:[310,310,321,329,344,346,354];
 const rows=targets.map((source,i)=>{
  const y=274+i*8;
  for(let d=0;d<104;d++){
   const x=right?245-d:283+d;
   let hair=0;
   for(let v=y-2;v<=y+2;v++)for(let u=x-2;u<=x+2;u++){
    const j=v*width+u;
    if(depth[j]&&meshes[ids[j]].layer==='hair')hair++;
   }
   if(hair>=13)return {y,source,render:x,deltaPx:x-source};
  }
  return {y,source,render:null,deltaPx:null};
 });
 const missing=rows.filter(r=>r.render===null).length;
 const meanAbsolutePixels=missing?null:rows.reduce((a,r)=>a+Math.abs(r.deltaPx),0)/rows.length;
 return {rows,missing,meanAbsolutePixels};
}

// The studs are smaller than the portrait landmarks. Compare the visible
// pixels of each setting to its painted centre, even at oblique angles
// where the cheek or hanging hair may hide some of the metal.
export function earFit(name,meshes,ids,depth,width,height){
 const targets={
  'face-1':{Right:[168,260],Left:[364,257]},
  'face-2':{Right:[187,262]},'face-3':{Right:[252,262]},
  'face-5':{Left:[292,249]},'face-6':{Left:[350,254]}
 }[name];
 if(!targets)return;
 if(width!==512||height!==512)throw Error('Expected an original portrait crop');
 const result={};
 for(const [side,source] of Object.entries(targets)){
  const part=meshes.map(m=>m.name===side+' auricle'?1:
   m.name===side+' silver stud'||m.name===side+' stud centre'?2:0);
  let x=0,y=0,metal=0,ear=0;
  for(let j=0;j<ids.length;j++){
   if(!depth[j])continue;
   if(part[ids[j]]===1)ear++;
   if(part[ids[j]]!==2)continue;
   x+=j%width+.5;y+=Math.floor(j/width)+.5;metal++;
  }
  const render=metal?[x/metal,y/metal].map(q=>+q.toFixed(2)):null;
  const deltaPx=render?.map((q,i)=>+(q-source[i]).toFixed(2));
  // Compare the exposed outer edge from the helix down to the lobe.
  // Where hair covers the ear, report the missing sample explicitly.
  // Pixel centres in the same 512 px reference frame as the piercing.
  const border={
   'face-1':{Right:[[151,224],[149,236],[153,246],[157,256]],
    Left:[[384,223],[381,236],[378,246],[373,256]]},
   'face-2':{Right:[[154,220],[154,231],[159,242],[164,253]]},
   'face-3':{Right:[[208,209],[207,220],[211,232],[218,244],[232,255]]},
   'face-5':{Left:[[330,199],[330,209],[326,220],[318,231],[305,243]]},
   'face-6':{Left:[[385,199],[382,220],[378,230],[373,241],[364,251]]}
  }[name][side];
  const edge=border.map(([x,y])=>{
   const step=side==='Right'?1:-1;
   for(let u=step>0?0:width-1;u>=0&&u<width;u+=step){
    const j=y*width+u;
    if(depth[j]&&part[ids[j]]===1)return {x,y,deltaPx:u+.5-x};
   }
   return {x,y,deltaPx:null};
  });
  result[side]={earPixels:ear,studPixels:metal,source,render,deltaPx,edge};
 }
 return result;
}

export function skinFit(name,meshes,ids,depth,width,height){
 const poly=exposedSkin[name];
 if(!poly)return;
 if(width!==512||height!==512)throw Error('Expected an original portrait crop');
 const paper=new Uint8Array(width*height),skin=new Uint8Array(width*height);
 fillPolygon(paper,width,height,poly,1);
 let missed=0,extra=0,shared=0;
 const bounds=meshes.map(m=>m.kind==='body'||m.kind==='eye');
 for(let i=0;i<skin.length;i++){
  skin[i]=depth[i]&&bounds[ids[i]]?1:0;
  if(paper[i]){if(skin[i])shared++;else missed++}
  else if(skin[i])extra++;
 }
 const band=(range,top)=>{
  const samples=[];
  for(let x=range[0];x<=range[1];x+=6){
   function edge(a){
    // Count the first sustained run. Avoid single pixels in the fringe.
    const d=top?1:-1;
    for(let y=top?0:height-1;y>=0&&y<height;y+=d){
     if(!a[x+y*width])continue;
     let n=0;
     for(let j=0;j<7;j++)n+=a[x+(y+d*j)*width]||0;
     if(n>=6)return y;
    }
    throw Error('Missing skin at column '+x);
   }
   samples.push([x,edge(paper),edge(skin)]);
  }
  return {meanAbsolutePixels:samples.reduce((s,[,a,b])=>s+Math.abs(b-a),0)/samples.length,samples};
 };
 const brow=browColumns[name],throat={'face-1':[207,327],'face-2':[207,321],'face-6':[219,327]}[name];
 return {shared,missed,extra,iou:shared/(shared+missed+extra),hairline:band(brow,true),neckline:band(throat,false)};
}

function fillPolygon(paper,width,height,poly,id){
 for(let y=0;y<height;y++){
  const cuts=[];
  for(let i=0;i<poly.length;i++){
   const [u,v]=poly[i],[a,b]=poly[(i+1)%poly.length];
   if((v>y+.5)!==(b>y+.5))cuts.push(u+(a-u)*(y+.5-v)/(b-v));
  }
  cuts.sort((a,b)=>a-b);
  for(let i=0;i<cuts.length;i+=2)
   paper.fill(id,y*width+Math.ceil(cuts[i]-.5),y*width+Math.ceil(cuts[i+1]-.5));
 }
}

// Painted edges of the straps, buckles, rear bridge and ceramic caps.
// Trace the source sheets once. Sample all visible pixels of each part,
// including fasteners and any extra pixels protruding beyond the outline.
const shoulders={
 'face-1':[
  [[109,411],[145,397],[165,440],[177,491],[177,512],[130,512],[125,477],[116,433]],
  [[390,397],[429,410],[419,459],[413,512],[368,512],[373,459]],
  [[0,471],[21,440],[48,418],[73,408],[95,407],[106,421],[122,466],[124,475],[99,491],[80,512],[0,512]],
  [[512,448],[496,431],[470,414],[445,408],[435,415],[425,451],[423,482],[463,502],[474,512],[512,512]]],
 'face-2':[
  [[108,409],[148,394],[174,416],[210,463],[230,496],[225,512],[179,512],[164,475],[141,436]],
  [[401,420],[416,427],[436,512],[393,512],[387,465],[377,444]],
  [[0,512],[17,469],[43,438],[76,417],[105,411],[121,421],[146,444],[164,481],[124,512]],
  [[412,423],[445,432],[476,454],[499,486],[512,510],[512,512],[452,512],[432,490]]],
 'face-4':[
  [[119,410],[157,395],[183,438],[194,451],[351,451],[366,433],[379,396],[415,410],[393,469],[396,489],[407,512],[357,512],[352,491],[195,491],[189,512],[137,512],[152,484],[147,446]],
  [[10,512],[21,480],[43,446],[70,423],[102,410],[114,413],[138,454],[110,472],[79,512]],
  [[512,512],[502,485],[486,454],[461,429],[426,413],[415,436],[408,461],[438,479],[466,512]]],
 'face-6':[
  [[121,427],[143,416],[151,429],[158,448],[140,512],[100,512],[114,455]],
  [[290,512],[303,475],[343,423],[378,397],[423,417],[389,443],[353,485],[337,512]],
  [[38,512],[49,480],[71,453],[101,431],[122,425],[113,466],[107,487],[90,491],[78,512]],
  [[512,512],[512,486],[492,456],[456,426],[429,417],[408,422],[372,453],[355,491],[391,512]]]
};

export function shoulderClass(m){
 if(m.layer!=='band')return 0;
 if(/pauldron|plate |shell join|unit |washer/.test(m.name))return 2;
 if(/web|saddle|chest |back |bridge|tab |box tab|cross stitch/.test(m.name))return 1;
 return 0;
}

export function shoulderMask(name,width,height){
 const shapes=shoulders[name];
 if(!shapes)return;
 if(width!==512||height!==512)throw Error('Expected an original portrait crop');
 const reference=new Uint8Array(width*height);
 shapes.forEach((poly,j)=>fillPolygon(reference,width,height,poly,j<shapes.length-2?1:2));
 return reference;
}

export function fittingMask(name,width,height){
 const mask=shoulderMask(name,width,height);
 if(!mask)return;
 if(exposedSkin[name])fillPolygon(mask,width,height,exposedSkin[name],3);
 return mask;
}

export function shoulderFit(name,meshes,ids,depth,width,height){
 const reference=shoulderMask(name,width,height);
 if(!reference)return;
 const visible=meshes.map(shoulderClass);
 const stats={};
 for(const [part,k] of [['harness',1],['plate',2]]){
  let shared=0,missed=0,extra=0;
  for(let i=0;i<depth.length;i++){
   const actual=depth[i]&&visible[ids[i]]===k;
   if(reference[i]===k){if(actual)shared++;else missed++}
   else if(actual)extra++;
  }
  stats[part]={shared,missed,extra,iou:shared/(shared+missed+extra)};
 }
 return stats;
}

// A visible gap can still have an opaque pixel when it looks through
// both lips onto another part of the head. Inspect actual rest-space
// depth under the observed lip polygon as well as the surface identity.
export function mouthFit(landmarks,meshes,ids,depth,xyz,width,height){
 const lip=[61,37,0,267,291,17].map(i=>landmarks[i]);
 const region=new Uint8Array(width*height);
 fillPolygon(region,width,height,lip,1);
 let open=0,inside=0,checked=0,nearestBack=Infinity;
 for(let i=0;i<region.length;i++){
  if(!region[i])continue;
  checked++;
  const z=xyz[i*3+2],m=meshes[ids[i]];
  if(!depth[i]||m.kind!=='body'||z<78)open++;
  if(depth[i]&&m.finish==='oral')inside++;
  nearestBack=Math.min(nearestBack,z);
 }
 if(!checked)throw Error('Empty reference lip region');
 return {checked,open,inside,minDepth:+nearestBack.toFixed(2)};
}

// Fixed regions of the paintings, including the opening, folds and
// the ends of the sideburns. Score the same pixels even when a lock
// covers a landmark. A missing sample incurs maximum channel error.
const earRegions={
 'face-1':[[153,222,174,258],[359,212,381,257]],
 'face-2':[[155,217,195,260]],
 'face-3':[[209,205,263,256]],
 'face-5':[[284,190,327,242]],
 'face-6':[[341,203,382,247]]
};
export function earColour(view,pixels,reference){
 const regions=earRegions[view.name];
 if(!regions)return;
 const [left,top,w,h]=view.cell;
 if(w!==512||h!==512)throw Error('Expected a 512px Kade portrait');
 return regions.map(box=>{
  const [l,t,r,b]=box;
  let error=0,missing=0;
  for(let y=t;y<b;y++)for(let x=l;x<r;x++){
   const i=(y*w+x)*4,j=((y+top)*reference.w+x+left)*4;
   if(!pixels[i+3]){error+=765;missing++;continue}
   for(let c=0;c<3;c++)error+=Math.abs(pixels[i+c]-reference.pixels[j+c]);
  }
  const samples=(r-l)*(b-t);
  return {box,samples,missing,meanAbsoluteRGB:+(error/(3*samples)).toFixed(3)};
 });
}
