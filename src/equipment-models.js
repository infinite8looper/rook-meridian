/* Physical models for the dealer's inspection turntable. +Y up, +Z muzzle. */
(() => {
  'use strict';
  const TAU=2*Math.PI, steel='#657585',silver='#c1ccd1',dark='#263744',black='#15232d',gold='#dfaa52',white='#d7d8cd',amber='#ffb65e',ice='#9ae9ff';
  const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]), mul=(a,s)=>a.map(v=>v*s), len=a=>Math.hypot(...a), unit=a=>mul(a,1/(len(a)||1)), dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], avg=a=>mul(a.reduce(add,[0,0,0]),1/a.length);
  const rgb=c=>Array.isArray(c)?c:(c=parseInt(c.slice(1),16),[(c>>16)/255,((c>>8)&255)/255,(c&255)/255]);
  const tint=(c,k)=>rgb(c).map(x=>Math.min(x*k,1));
  const seed=str=>[...str].reduce((n,c)=>((Math.imul(n,31)+c.charCodeAt(0))>>>0),9);
  function noise(k){return()=>((k=(Math.imul(k,1664525)+1013904223)>>>0)/4294967296);}
  const fresh=()=>({p:[],n:[],c:[],e:[]});
  function tri(m,a,b,c,col,em,inside){let v=cross(sub(b,a),sub(c,a));if(dot(v,sub(a,inside))<0){[b,c]=[c,b];v=mul(v,-1);} if(len(v)<1e-9)return;v=unit(v);col=rgb(col);m.p.push(...a,...b,...c);m.n.push(...v,...v,...v);m.c.push(...col,...col,...col);m.e.push(em,em,em);}
  function cap(m,A,col,e,inside){for(let i=1;i<A.length-1;i++)tri(m,A[0],A[i],A[i+1],col,e,inside);}
  function join(m,A,B,col,e=0){const p=avg([avg(A),avg(B)]);for(let i=0;i<A.length;i++){const j=(i+1)%A.length;tri(m,A[i],A[j],B[j],col,e,p);tri(m,A[i],B[j],B[i],col,e,p);}}
  function frustum(m,a,b,r0,r1,col,n=9,em=0,twist=0){
    const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),v=cross(axis,u),ring=(p,r)=>Array.from({length:n},(_,i)=>{const t=twist+TAU*i/n;return add(p,add(mul(u,r*Math.cos(t)),mul(v,r*Math.sin(t))));}),A=ring(a,r0),B=ring(b,r1),inside=avg([a,b]);join(m,A,B,col,em);cap(m,A,col,em,inside);cap(m,B,col,em,inside);
  }
  function block(m,p,size,col,em=0,yaw=0,top=1){
    const c=Math.cos(yaw),s=Math.sin(yaw),h=mul(size,.5),ring=(y,k)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,z])=>[p[0]+(h[0]*x*c+h[2]*z*s)*k,p[1]+y,p[2]+(-h[0]*x*s+h[2]*z*c)*k]),A=ring(-h[1],1),B=ring(h[1],top);join(m,A,B,col,em);cap(m,A,col,em,p);cap(m,B,col,em,p);
  }
  function ztube(m,x,y,z1,z2,r1,r2,c,n=10,e=0){frustum(m,[x,y,z1],[x,y,z2],r1,r2,c,n,e);}
  function ytube(m,x,z,y1,y2,r1,r2,c,n=10,e=0){frustum(m,[x,y1,z],[x,y2,z],r1,r2,c,n,e);}
  function ring(m,center,r,w,col,axis='y',n=20,e=0){const points=Array.from({length:n},(_,i)=>{const a=TAU*i/n;return add(center,axis==='y'?[r*Math.cos(a),0,r*Math.sin(a)]:[r*Math.cos(a),r*Math.sin(a),0]);});for(let i=0;i<n;i++)frustum(m,points[i],points[(i+1)%n],w,w,col,5,e);}
  function normalize(m){const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<m.p.length;i++){let j=i%3;lo[j]=Math.min(lo[j],m.p[i]);hi[j]=Math.max(hi[j],m.p[i]);}const k=4/Math.max(...sub(hi,lo)),center=avg([lo,hi]);for(let i=0;i<m.p.length;i++)m.p[i]=(m.p[i]-center[i%3])*k;
    if(m.nozzleRadius)m.nozzleRadius*=k;
    if(m.feedPorts)m.feedPorts=m.feedPorts.map(port=>mul(sub(port,center),k));
    if(m.boostNozzle){m.boostNozzle.point=mul(sub(m.boostNozzle.point,center),k);m.boostNozzle.radius*=k;}
    if(m.boostFoot)m.boostFoot=mul(sub(m.boostFoot,center),k);
    return m;}
  function crystal(m,base,axis,r,colors,n=6,em=0){const ortho=unit(cross(unit(axis),[0,0,1])),v=unit(cross(unit(axis),ortho)),tip=add(base,axis),center=add(base,mul(axis,.50));let A=[],B=[];for(let i=0;i<n;i++){const s=add(mul(ortho,Math.cos(i*TAU/n)*r),mul(v,Math.sin(i*TAU/n)*r));A.push(add(base,mul(s,.77)));B.push(add(add(base,mul(axis,.65)),s));}for(let i=0;i<n;i++){let j=(i+1)%n,col=colors[i%colors.length];tri(m,A[i],A[j],B[j],col,em,center);tri(m,A[i],B[j],B[i],col,em,center);tri(m,B[i],B[j],tip,colors[j%colors.length],em+.03,center);}cap(m,A,colors[0],em,center);}
  function crate(m,p,size,col,stripe){block(m,p,size,col,0,0,.97);let [x,y,z]=p,[w,h,d]=size;
    for(const s of [-1,1]){block(m,[x+w*.30*s,y,z],[.07*w,h*1.035,d*1.024],stripe);block(m,[x,y-h*.51,z+s*d*.34],[w*1.03,.055*h,.10*d],dark);}
    block(m,[x,y+h*.515,z],[.30*w,.024*h,.26*d],white);for(let i=0;i<4;i++)block(m,[x+(i-1.5)*w*.04,y+h*.533,z],[.017*w,.017*h,.15*d],dark);
  }
  function vessel(m,x,z,y,r,h,col,band,shape=0){
    ytube(m,x,z,y,y+h*.11,r*.76,r,col,12);ytube(m,x,z,y+h*.11,y+h*.77,r,r,col,12);ytube(m,x,z,y+h*.77,y+h*.91,r,r*(shape?.38:.68),col,12);
    ytube(m,x,z,y+h*.91,y+h*.96,r*(shape?.24:.43),r*(shape?.24:.43),dark,10);ytube(m,x,z,y+h*.96,y+h,r*(shape?.31:.52),r*(shape?.31:.52),band,10);
    for(const t of [.16,.65])ytube(m,x,z,y+h*t,y+h*(t+.042),r*1.025,r*1.025,band,12);
  }
  function pallet(m,w,d){for(const x of [-w*.37,w*.37])block(m,[x,-.10,0],[w*.14,.18,d],dark);for(let n=0;n<4;n++)block(m,[0,.02,(-.38+n*.25)*d],[w,.09,d*.19],steel);}
  function stackBars(m,col,shape){pallet(m,1.65,1.25);const n=shape===2?2:3;for(let row=0;row<2;row++)for(let i=0;i<n-row;i++){
    const x=(i-(n-row-1)/2)*.48,z=0,y=.24+row*.32;
    if(shape===1){frustum(m,[x,y,-.60],[x,y,.60],.226,.226,col,8);frustum(m,[x,y,-.36],[x,y,-.30],.231,.231,dark,8);}
    else {block(m,[x,y,z],[.45,.30,1.08],tint(col,.92+i*.055),0,0,shape===2?.96:.78);block(m,[x,y+.153,z-.23],[.17,.013,.09],tint(col,.72));}
  }}
  const itemLines={
    'Food Rations':'Shelf-stable meal packs are pressed into moisture-resistant bricks for long freight runs.',Water:'Sealed potable water tanks carry a metered flow port and independently serviceable valves.',Oxygen:'Portable breathing-oxygen bottles travel upright in a shock-isolated rack.','H-Fuel':'Insulated propellant casks keep a volatile shipment behind reinforced collars.',Pharmaceuticals:'Temperature-controlled medical vials travel in a padded field case.','Consumer Goods':'Sealed cartons consolidate household goods for transfer between local markets.','Scrap Metal':'Twisted beams and used hull offcuts are strapped as a single salvage lot.','Hull Panels':'Replacement armor plates are nested with separator rails to protect the mounting edges.','Engine Components':'A stripped turbine cartridge exposes its inlet blades and armored bearing case.',Optronics:'Calibrated optical heads and lenses share a rigid alignment bench.','Mining Machinery':'A replaceable industrial boring head has a ring of wear teeth around its central cutter.','Construction Machinery':'A compact powered lifter carries its telescoping boom folded for transport.',Diamonds:'Uncut industrial diamonds are packed in a mineral matrix for weighing at the exchange.',Niobium:'Refined niobium billets retain the temper colors from their last processing cycle.',Gold:'Stamped bullion bars are nested on a reinforced assay pallet.',Silver:'Refined silver ingots are stacked in a compact bonded lot.',Copper:'Conductive copper stock ships as tied lengths with clean exposed ends.',Cobalt:'Dense cobalt metal is supplied as blue-gray industrial stock.',Beryllium:'Lightweight structural stock is banded and tagged as a controlled metal shipment.',Boron:'Brittle, dark boron fragments are presented as a crystalline raw-material sample.','Basic Alloy':'General-purpose structural billets are bundled to standard freight dimensions.','Super Alloy':'Precision-finished alloy stock is destined for turbine and pressure hardware.','High-Temperature Alloy':'Heat-resistant metal carries a protective oxide finish on its outer faces.',Hydrocarbons:'Hydrocarbon feedstock travels in heavy drums with reinforced sealing rings.',Superconductors:'Nested low-temperature windings are secured to an insulating spool assembly.',Polymers:'Industrial polymer stock is wound into dense extruded reels.','Optical Chips':'Precision dies are clipped into a transport carrier to protect the polished optical surfaces.','Gate/Lane Parts':'A field-coil segment includes its reinforced yoke and service contacts.','Light Arms':'A secured shipment of compact sidearm assemblies travels in a fitted case.','Luxury Consumer Goods':'Precision-made instruments are presented in a fitted lacquered transit case.','Luxury Food':'Climate-controlled provisions are packed in a partitioned, insulated crate.',Fertilizer:'Sealed nutrient sacks are battened down on a load-bearing pallet.','Terraforming Gases':'Color-coded pressure vessels isolate the component gases until delivery.',MOX:'Ceramic fuel elements travel in a shielded cask with external handling ribs.','Toxic Waste':'Sealed hazardous waste drums are secured in a spill-containment frame.','Alien Organisms':'An unfamiliar specimen rests inside a sealed, instrumented life-support cage.',Artifacts:'The excavation frame protects a faceted object with an unfamiliar internal light.',Cardamine:'Dark, sealed packages travel in an unmarked case with tamper-evident bindings.'
  };
  function mineral(m,type){
    const c=type==='Diamonds'?['#cbf3ff','#7ca9c3','#e4f8fd','#91bdcd']:['#615759','#82756b','#464c50','#9a8d78'];const r=noise(seed(type));
    block(m,[0,.05,0],[1.2,.17,.94],'#68655c',0,.12,.86);
    for(let i=0;i<10;i++){let a=TAU*i/10,R=i<7?.43:.18,x=Math.cos(a)*R,z=Math.sin(a)*R;crystal(m,[x,.08,z],[x*(.38+r()*.3),.55+r()*.62,z*.39],.12+r()*.13,c,5+i%3,type==='Diamonds'?.08:0);}
  }
  function machine(m,name){
    if(name==='Engine Components'){
      ztube(m,0,0,-.67,.50,.36,.54,steel,14);ztube(m,0,0,.48,.63,.56,.56,dark,14);ztube(m,0,0,.63,.65,.48,.47,black,14);
      for(let i=0;i<14;i++){const a=i*TAU/14,b=a+.21;frustum(m,[Math.cos(a)*.13,Math.sin(a)*.13,.68],[Math.cos(b)*.43,Math.sin(b)*.43,.68],.026,.06,silver,4);}
      ztube(m,0,0,.65,.77,.13,.05,silver);for(let z=-.48;z<.44;z+=.12)ztube(m,0,0,z,z+.035,.43+(z+.48)*.09,.44+(z+.48)*.09,steel,14);
    }else if(name==='Mining Machinery'){
      ytube(m,0,0,-.55,-.12,.24,.30,dark,8);ytube(m,0,0,-.12,.17,.30,.67,steel,12);ytube(m,0,0,.17,.28,.67,.64,gold,12);
      for(let i=0;i<11;i++){const a=i*TAU/11;frustum(m,[.53*Math.cos(a),.22,.53*Math.sin(a)],[.65*Math.cos(a+.08),.52,.65*Math.sin(a+.08)],.12,.027,'#ded6ba',4);}ytube(m,0,0,.28,.57,.21,.075,dark,7);
    }else if(name==='Construction Machinery'){
      block(m,[0,.15,0],[.82,.32,1.18],'#d99340');for(const x of [-.46,.46]){block(m,[x,-.02,0],[.23,.25,1.31],dark);for(let j=0;j<8;j++)block(m,[x,-.10,-.54+j*.15],[.27,.085,.068],steel);}
      block(m,[-.17,.43,-.30],[.36,.36,.42],steel);block(m,[-.17,.51,-.09],[.28,.14,.029],'#6697a2');frustum(m,[.21,.40,-.41],[.18,.84,.27],.12,.092,'#efb851',5);frustum(m,[.18,.84,.27],[.18,.67,.73],.09,.062,steel,5);block(m,[.18,.56,.72],[.39,.24,.13],dark);
    }else if(name==='Optronics'){
      block(m,[0,-.12,0],[1.02,.18,.93],steel);for(const [x,z,h] of [[-.25,-.13,.32],[.21,.03,.51],[0,.28,.22]]){ytube(m,x,z,0,h,.16,.17,dark);ytube(m,x,z,h,h+.043,.18,.18,silver);ytube(m,x,z,h+.045,h+.072,.12,.12,'#5caac8',12,.22);}
    }else if(name==='Superconductors'||name==='Polymers'){
      const cold=name==='Superconductors';ztube(m,0,0,-.59,.59,.21,.21,steel,12);for(const z of [-.45,.45])ztube(m,0,0,z-.045,z+.045,.53,.53,cold?silver:'#c4ad8e',12);
      for(let j=0;j<12;j++)ring(m,[0,0,-.37+j*.067],.35,.067,cold?['#b57c57','#c9936e'][j%2]:['#f1e6bf','#d3c49e'][j%2],'z',13);
    }else if(name==='Optical Chips'){
      block(m,[0,0,0],[1.17,.13,.87],'#526e66');for(let x=0;x<4;x++)for(let z=0;z<3;z++){block(m,[(x-1.5)*.236,.094,(z-1)*.24],[.18,.061,.15],dark);block(m,[(x-1.5)*.236,.137,(z-1)*.24],[.086,.032,.076],['#b3b0ca','#7ca9bc'][x%2],.12);}
      for(let x=0;x<14;x++)block(m,[(x-6.5)*.074,.078,.409],[.036,.016,.08],gold);
    }else{
      for(let j=0;j<3;j++){const a=(j-1)*.64;const A=[Math.sin(a-.32)*.91,.12,Math.cos(a-.32)*.91],B=[Math.sin(a+.32)*.91,.12,Math.cos(a+.32)*.91];frustum(m,A,B,.18,.18,silver,6);const c=avg([A,B]);block(m,c,[.25,.41,.34],dark,0,a);block(m,add(c,[0,.22,0]),[.18,.038,.19],ice,.70,a);}
    }
  }
  function transferReel(m,parts){
    const casework='#396062',brass='#cb9057',tape='#663f2b',enamel='#e9d8b0';
    // The removable magazine carries its own guides. Follow the strip from
    // the left reel, past the two lower rollers and across the read head.
    block(m,[0,0,-.09],[1.81,1.17,.2],dark);
    block(m,[0,0,.01],[1.76,1.11,.06],casework);
    block(m,[0,0,-.2],[1.74,1.10,.036],casework);
    block(m,[0,0,-.224],[1.53,.92,.014],black);
    for(const side of [-1,1]){
      block(m,[side*.895,0,-.04],[.052,1.13,.27],steel);
      block(m,[0,side*.56,-.06],[1.81,.04,.23],silver);
      for(const y of [-.49,.49]){
        ztube(m,.813*side,y,.035,.065,.033,.027,brass,12);
        block(m,[.813*side,y,.065],[.035,.007,.005],dark);
      }
      const x=.412*side,y=.091,r=side<0?.314:.249;
      ztube(m,x,y,.04,.063,.387,.384,black,48);
      ztube(m,x,y,.063,.081,.374,.369,steel,48);
      ztube(m,x,y,.081,.194,r,r,tape,48);
      const start=m.e.length;
      for(let i=0;i<6;i++){
        const a=TAU*i/6+.12*side,c=Math.cos(a),s=Math.sin(a);
        ztube(m,x+.189*c,y+.189*s,.193,.20,.052,.05,'#43291f',20);
        frustum(m,[x+.093*c,y+.093*s,.215],[x+.346*c,y+.346*s,.215],.045,.025,side<0?enamel:silver,8);
      }
      ring(m,[x,y,.215],.348,.019,side<0?enamel:silver,'z',48);
      ztube(m,x,y,.085,.25,.114,.112,brass,28);
      ztube(m,x,y,.25,.264,.088,.078,dark,28);
      ztube(m,x,y,.264,.276,.049,.049,silver,6);
      ztube(m,x,y,.276,.279,.027,.024,black,12);
      parts?.push({start,end:m.e.length,radius:r});
      ztube(m,side*.663,-.388,.04,.219,.071,.071,steel,24);
      ztube(m,side*.663,-.388,.218,.23,.045,.033,brass,16);
      // External tangent of the wound tape and guide wheel.
      const dx=.251,dy=-.479,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx)+Math.acos((r-.071)/d);
      const u=Math.cos(a)*side,v=Math.sin(a);
      const strip=(from,to)=>join(m,[[from[0],from[1],.09],[from[0]+u*.006,from[1]+v*.006,.09],[from[0]+u*.006,from[1]+v*.006,.182],[from[0],from[1],.182]],
       [[to[0],to[1],.09],[to[0]+u*.006,to[1]+v*.006,.09],[to[0]+u*.006,to[1]+v*.006,.182],[to[0],to[1],.182]],tape);
      strip([x+r*u,y+r*v],[side*.663+.071*u,-.388+.071*v]);
      block(m,[side*.59,-.29,-.238],[.23,.04,.02],brass);
    }
    block(m,[0,-.462,.136],[1.326,.006,.092],tape);
    block(m,[0,-.369,.122],[.52,.17,.164],steel);
    block(m,[0,-.373,.208],[.475,.134,.019],black);
    for(let i=0;i<6;i++){
      const start=m.e.length;
      block(m,[(i-2.5)*.068,-.373,.222],[.038,.071,.012],ice,.52);
      parts?.push({start,end:m.e.length});
    }
    block(m,[0,.05,-.235],[1.3,.42,.015],enamel);
    for(let i=0;i<6;i++){
      block(m,[.49,.181-i*.052,-.245],[.125,.019,.006],tape);
      block(m,[-.061,.181-i*.052,-.245],[.82,.007,.006],casework);
      for(let j=0;j<4;j++)block(m,[-.32+j*.141,.197-i*.052,-.245],[.012,.018,.006],dark);
    }
    for(let i=0;i<21;i++)block(m,[(i-10)*.043,.35,-.244],[i%3?.014:.031,.09,.03],brass);
  }
  // Keep one casting for cargo, resale and inspection. Separate only the
  // moving parts after normalization so the pivots share the housing scale.
  function transferParts(){
    const parts=[],m=fresh(),body=fresh();
    transferReel(m,parts);normalize(m);
    let previous=0;
    function copy(target,start,end){
      for(const key of ['p','n','c','e']){
        const stride=key==='e'?1:3;
        for(let j=start*stride;j<end*stride;j++)target[key].push(m[key][j]);
      }
    }
    for(const part of parts){
      copy(body,previous,part.start);
      const mesh=part.mesh=fresh();copy(mesh,part.start,part.end);previous=part.end;
      const lo=[Infinity,Infinity,Infinity],hi=lo.map(()=>-Infinity);
      mesh.p.forEach((v,i)=>{const j=i%3;lo[j]=Math.min(lo[j],v);hi[j]=Math.max(hi[j],v)});
      part.pivot=avg([lo,hi]);
      mesh.p=mesh.p.map((v,i)=>v-part.pivot[i%3]);
    }
    copy(body,previous,m.e.length);
    const lamp=parts[2].mesh;
    const off={...lamp,c:lamp.c.map(v=>v*.15),e:lamp.e.map(()=>0)};
    return {body,reels:parts.slice(0,2),lights:parts.slice(2),lamp,off};
  }
  function fieldArtifact(m,name){
    if(name==='Ward Transfer Spool')return transferReel(m);
    const k=seed(name),metal=['#997958','#a5a399','#73878a'][k%3],signal=['#8cdbdd','#d5a4f1','#edbd7c'][k%3];
    if(/lens|prism|horizon|seed/i.test(name)){
      for(let i=0;i<3+(k%3);i++){const a=TAU*i/(3+k%3);crystal(m,[.37*Math.cos(a),-.25,.37*Math.sin(a)],[-.14*Math.cos(a),.74+.1*(i%2),-.14*Math.sin(a)],.13,[metal,signal,'#8a929c'],5,.17)}
      ring(m,[0,-.19,0],.4,.055,metal);
    }else if(/archive|tablet|cipher|plate|punch/i.test(name)){
      for(let i=0;i<4;i++){block(m,[i*.032,i*.09,0],[.96,.074,.62],i%2?metal:dark,0,i*.034);
        for(let j=0;j<6;j++)block(m,[(j-2.5)*.12,i*.09+.04,(j%2)*.1],[.018,.009,.19+.08*(j%3)],signal,.25);}
    }else{
      ytube(m,0,0,-.32,.10,.35,.43,metal,24);ytube(m,0,0,.10,.13,.40,.38,dark,24);
      ring(m,[0,.16,0],.36,.033,metal);for(let i=0;i<12;i++){const a=TAU*i/12;block(m,[Math.sin(a)*.3,.152,Math.cos(a)*.3],[.018,.02,i%3?.04:.08],signal,.28,a)}
      frustum(m,[-.2,.18,.1],[.23,.19,-.14],.045,.012,signal,6);
    }
  }
  function mineBody(spec){
    const m=fresh(),fast=spec.speed===80,grade=spec.ammoRank||1,heavy=grade>=22;
    const paint=fast?'#80675e':heavy?'#676958':'#667785',radius=heavy?.35:fast?.28:.31,n=36;
    const profile=[[-.5,.51],[-.47,.67],[-.40,.84],[-.30,.96],[-.2,1],[.03,1.02],[.19,.98],[.28,.91],[.36,.77],[.43,.57],[.46,.39]];
    for(let i=1;i<profile.length;i++){
      const [z0,r0]=profile[i-1],[z1,r1]=profile[i];
      ztube(m,0,0,z0,z1,radius*r0,radius*r1,i<3?dark:paint,n);
    }
    const ribs=fast?4:heavy?6:3;
    for(let i=0;i<ribs;i++){
      const a=TAU*i/ribs,x=Math.cos(a),y=Math.sin(a);
      const at=(r,z)=>[x*r,y*r,z];
      // A sprung outer shoe stands clear of the casing on two cast brackets.
      const shoe=radius+.075;
      frustum(m,at(radius*.94,.11),at(shoe,.01),.038,.031,steel,12);
      frustum(m,at(radius*.88,-.32),at(shoe,-.28),.042,.037,dark,12);
      frustum(m,at(shoe,-.31),at(shoe,.03),.043,.035,paint,14);
      frustum(m,at(shoe+.031,-.26),at(shoe+.026,-.10),.009,.009,gold,8);
      if(fast)frustum(m,at(shoe,-.29),at(shoe+.05,-.50),.035,.014,dark,12);
    }
    for(const z of [-.19,.10])ring(m,[0,0,z],radius*1.01,.012,silver,'z',n);
    for(let i=0;i<1+Math.floor(grade/6);i++){
      const z=-.15+i*.029;ztube(m,0,0,z,z+.011,radius*1.017,radius*1.017,heavy?gold:'#c8b58a',n);
    }
    // The nose glass sits below the lip of a threaded retaining collar.
    ztube(m,0,0,.45,.47,radius*.43,radius*.42,dark,n);
    ring(m,[0,0,.473],radius*.36,.013,silver,'z',n);
    ztube(m,0,0,.469,.481,radius*.32,radius*.26,'#46646c',n);
    ztube(m,0,0,.481,.488,radius*.26,radius*.13,'#a2cbd1',n,.15);
    for(let i=0;i<12;i++){
      const a=i*TAU/12,x=Math.cos(a),y=Math.sin(a);
      const at=r=>[x*r,y*r,-.03];
      frustum(m,at(radius*1.004),at(radius*1.033),.01,.009,dark,8);
    }
    return normalize(m);
  }
  function flareBody(spec){
    const m=fresh(),band=spec.chance>=.9?gold:spec.chance>=.8?silver:'#a9654e';
    ztube(m,0,0,-.54,.34,.16,.16,steel,24);
    ztube(m,0,0,.34,.5,.16,.09,band,24);
    for(const z of [-.48,-.32,.16,.25])ztube(m,0,0,z,z+.034,.168,.168,band,24);
    for(let i=0;i<6;i++){
      const a=TAU*i/6,x=Math.cos(a),y=Math.sin(a);
      frustum(m,[x*.15,y*.15,-.13],[x*.23,y*.23,-.44],.017,.033,dark,5);
    }
    ztube(m,0,0,-.55,-.54,.102,.105,'#b9e6da',18,.22);
    return normalize(m);
  }
  function thrustBell(m){
    // Walk the metal section from the outside over the lip and back down the bore.
    // Opposite sides of the nozzle wall need opposite radial normals.
    const profile=[[-.39,.30],[-.49,.31],[-.65,.369],[-.789,.415],
      [-.802,.407],[-.802,.358],[-.785,.351],[-.65,.298],[-.51,.213],[-.415,.16]];
    const alloys=['#615c55','#786b60','#827062','#9b8d78','#b4a998',
      '#82766a','#62594f','#433e39','#343330'];
    for(let i=0;i<48;i++){
      const a=TAU*i/48,b=TAU*(i+1)/48,mid=(a+b)*.5;
      const at=(angle,z,r)=>[r*Math.cos(angle),r*Math.sin(angle),z];
      for(let j=1;j<profile.length;j++){
        const [z0,r0]=profile[j-1],[z1,r1]=profile[j];
        const r=(r0+r1)/2,z=(z0+z1)/2;
        const inside=at(mid,z-(r1-r0)*.20,r+(z1-z0)*.20);
        const col=tint(alloys[j-1],i%4===0?.83:1);
        const A=at(a,z0,r0),B=at(b,z0,r0),C=at(b,z1,r1),D=at(a,z1,r1);
        tri(m,A,B,C,col,0,inside);tri(m,A,C,D,col,0,inside);
      }
      if(i%4===1){
        frustum(m,at(mid,-.494,.312),at(mid,-.751,.407),.012,.009,'#61574f',8);
        ztube(m,.114*Math.cos(mid),.114*Math.sin(mid),-.433,-.411,.026,.032,black,12);
      }
    }
    // The injector is recessed behind the throat and stays dark when parked.
    ztube(m,0,0,-.416,-.385,.164,.192,'#514c43',32);
    ztube(m,0,0,-.445,-.412,.046,.066,'#554f43',20);
    m.boostNozzle={point:[0,0,-.802],radius:.34};
  }
  function hardwareModel(item,type){
    const m=fresh(),tier=item.tier||1;
    if(type==='thruster'){
      thrustBell(m);
      ztube(m,0,0,-.39,.45,.36,.29,steel,36);
      for(let i=0;i<12;i++){const a=TAU*i/12;ztube(m,.34*Math.cos(a),.34*Math.sin(a),-.386,.15,.025,.022,'#958168',8)}
      // A single shoe supports the pressure body on two bolted strap saddles.
      block(m,[0,-.502,.015],[.41,.066,.84],dark,0,0,.92);
      m.boostFoot=[0,-.535,.015];
      for(const z of [-.29,.29]){
        ring(m,[0,0,z],z<0?.348:.305,.026,silver,'z',32);
        for(const s of [-1,1]){
          frustum(m,[s*.148,-.482,z],[s*.204,-.23,z],.059,.062,steel,8);
          ytube(m,s*.156,z,-.48,-.448,.029,.027,gold,6);
        }
      }
      if(item.jacket){
        const paint=item.id==='vigil'?'#716860':['#586f78','#78735d','#735b48','#506873'][item.jacket-1];
        for(let i=0;i<item.jacket;i++){
          const angle=(i+.5)*TAU/item.jacket,x=Math.cos(angle),y=Math.sin(angle);
          const elbow=[x*.45,y*.45,-.23],inlet=[x*.32,y*.32,.30];
          frustum(m,[x*.37,y*.37,-.52],elbow,.038,.048,paint,12);
          frustum(m,elbow,inlet,.048,.035,silver,12);
          ztube(m,inlet[0],inlet[1],.26,.36,.060,.052,gold,12);
        }
        for(let i=0;i<7+item.jacket;i++){
          const z=-.375+i*.068,r=.36-(z+.39)*.085;
          ztube(m,0,0,z,z+.024,r+.022,r+.022,i%3===0?paint:dark,36);
        }
        ztube(m,0,0,.41,.48,.31,.26,paint,32);
        ztube(m,0,0,.48,.52,.19,.19,black,24);
        for(let i=0;i<12;i++){
          const angle=i*TAU/12;
          ztube(m,.24*Math.cos(angle),.24*Math.sin(angle),.465,.492,.018,.016,silver,6);
        }
      }
    }else if(type==='shield'){
      const freight=item.frame==='freight',heavy=item.frame==='heavy',count=freight?4:heavy?3:item.frame?2:3;
      const width=count*.32+.18,span=freight?.56:heavy?.45:.38;
      const wear=item.caseStage||0,failed=wear===4;
      const alloy=tint({graviton:'#678183',molecular:'#8d766b',positron:'#b39155'}[item.technology]||steel,1-.12*wear);
      const band=failed?'#473933':{graviton:'#82c4d2',molecular:'#b991ba',positron:'#e6b466'}[item.technology]||ice;
      block(m,[0,-.29,0],[width,.15,span*2+.12],dark,0,0,.93);
      for(let i=0;i<count;i++){
        const x=(i-(count-1)/2)*.32;
        ztube(m,x,-.055,-span,span,.138,.138,alloy,24);
        for(let j=0;j<4+tier%3;j++){
          const z=-span*.72+j*span*1.44/(3+tier%3);
          const scorched=wear>0&&(i*3+j*5)%7<wear;
          ring(m,[x,-.055,z],.145,.021,scorched?'#694733':band,'z',24,scorched||failed?0:.14);
        }
        for(const end of [-1,1]){
          const z=end*span;
          ztube(m,x,-.055,z-.026,z+.026,.158,.158,steel,20);
          ztube(m,x,-.055,z+end*.026,z+end*.048,.083,.078,dark,12);
        }
      }
      for(const side of [-1,1]){
        const x=side*(width*.5-.045);
        block(m,[x,-.12,0],[.085,.16,1.75*span],alloy);
        for(const z of [-span*.72,0,span*.72])ytube(m,x,z,-.042,-.02,.028,.024,silver,6);
      }
      // Saddle clamps bridge the coils to the two side rails. Four lamps
      // on the inspection strip follow the condition of this specific unit.
      for(const z of [-span*.42,span*.42]){
        block(m,[0,.119,z],[width,.048,.088],steel);
        for(const sign of [-1,1]){
          const x=sign*(width*.5-.046);
          block(m,[x,.035,z],[.084,.158,.088],dark);
          ytube(m,x,z,.143,.154,.026,.024,silver,6);
        }
      }
      block(m,[0,.148,-span*.42],[.37,.018,.073],black);
      for(let i=0;i<4;i++){
        const on=i<4-wear;
        block(m,[(i-1.5)*.083,.16,-span*.42],[.058,.009,.038],on?(wear>=2?amber:ice):'#493c34',on?.68:0);
      }
      if(item.frame)for(let i=0;i<Math.ceil(tier/2);i++)
        block(m,[(i-2)*.05,.147,span*.42],[.026,.009,.047],band,failed?0:.22);
    }else if(item.cartridge){
      const mine=type==='mine',fast=mine&&item.speed===80,alloy=mine?(fast?'#75645d':'#66737a'):'#536b70';
      const width=mine?.36:.49,row=mine?1:2;
      block(m,[0,.23,0],[width*2+.2,.13,1.05],dark,0,0,.92);
      m.feedPorts=[];
      for(let i=0;i<2*row;i++){
        const x=(i%2-.5)*(mine?.38:.29),y=.06-Math.floor(i/2)*.29,r=mine?.195:.14;
        ztube(m,x,y,-.59,.47,r,r*.91,alloy,24);
        ztube(m,x,y,-.605,-.58,r*1.12,r*1.12,steel,24);
        ztube(m,x,y,-.612,-.604,r*.83,r*.83,black,24);
        for(const z of [-.41,-.12,.17])ztube(m,x,y,z,z+.04,r*1.05,r*1.05,fast?gold:silver,20);
        m.feedPorts.push([x,y,-.615]);
      }
      for(const side of [-1,1]){
        const x=side*width;
        block(m,[x,.12,0],[.075,.2,.78],alloy);
        for(const z of [-.27,0,.27])ytube(m,x,z,.213,.244,.036,.032,gold,6);
      }
    }else{
      block(m,[0,-.22,0],[1.04,.28,1.12],steel);
      const n=type==='mine'?2:4;for(let i=0;i<n;i++){const x=(i%2-.5)*.43,y=.02+Math.floor(i/2)*.26;
        ztube(m,x,y,-.5,.5,.21,.18,dark,12);ztube(m,x,y,.50,.54,.15,.15,gold,12);}
    }
    return normalize(m);
  }
  function commodity(good){const name=typeof good==='string'?good:good?.name||'Consumer Goods',m=fresh(),metals={'Niobium':['#9b94ab',1],Gold:['#e5aa45',0],Silver:['#c7cfd3',0],Copper:['#c87b4f',1],Cobalt:['#718193',0],Beryllium:['#a6a69e',2],'Basic Alloy':['#88969c',2],'Super Alloy':['#a3a6b1',1],'High-Temperature Alloy':['#9c7d71',2]};
    if(good?.artifact)fieldArtifact(m,name);
    else if(metals[name])stackBars(m,...metals[name]);
    else if(name==='Diamonds'||name==='Boron')mineral(m,name);
    else if(['Optronics','Engine Components','Mining Machinery','Construction Machinery','Polymers','Superconductors','Optical Chips','Gate/Lane Parts'].includes(name))machine(m,name);
    else if(['Oxygen','Water','H-Fuel','Hydrocarbons','Terraforming Gases','Toxic Waste','MOX'].includes(name)){
      const setups={Oxygen:[3,.20,1.19,'#becbd2','#568ac1',1],Water:[1,.46,.95,'#b9d7d9','#4a97b1',0],'H-Fuel':[2,.27,1.16,'#d08d4b','#664c43',0],Hydrocarbons:[3,.29,.80,'#6b624f','#c6aa6c',0],'Terraforming Gases':[3,.22,1.23,'#afb8b7','#4a9181',1],'Toxic Waste':[3,.275,.83,'#b8a84b','#454c50',0],MOX:[1,.44,1.13,'#92a09a','#c88a4b',0]};
      const [n,r,h,col,trim,shape]=setups[name];pallet(m,1.5,1.22);for(let j=0;j<n;j++){const x=n===1?0:n===2?(j-.5)*.61:(j-1)*.47,z=n===3&&j===1?-.24:.10;vessel(m,x,z,.075,r,h,col,name==='Terraforming Gases'?['#ba7354','#6597a7','#aeb173'][j]:trim,shape);if(name==='MOX'){for(let t=0;t<14;t++){const a=TAU*t/14;frustum(m,[x+Math.cos(a)*r,.30,z+Math.sin(a)*r],[x+Math.cos(a)*r,.92,z+Math.sin(a)*r],.033,.033,steel,4);}}}
      if(name==='Toxic Waste'){for(const z of [-.50,.5])block(m,[0,.19,z],[1.51,.24,.065],dark);}
    }else if(name==='Hull Panels'||name==='Scrap Metal'){
      pallet(m,1.50,1.11);const rand=noise(seed(name));for(let j=0;j<(name==='Hull Panels'?6:11);j++){const tidy=name==='Hull Panels',w=tidy?1.31:.40+rand()*.94,z=tidy?0:(rand()-.5)*.55;block(m,[(rand()-.5)*(tidy?.04:.40),.13+j*.065,z],[w,.052,tidy?.79:.105+rand()*.20],tint(tidy?silver:steel,.69+rand()*.35),0,tidy?.04:(rand()-.5)*1.4);}
    }else if(name==='Alien Organisms'||name==='Artifacts'){
      const alien=name==='Alien Organisms',r=.53;ytube(m,0,0,-.06,.07,r,r,steel,8);ytube(m,0,0,.07,.12,r*.88,r*.88,dark,8);
      if(alien){for(let j=0;j<6;j++){const a=TAU*j/6;const A=[0,.39,0],B=[Math.cos(a)*.22,.38,Math.sin(a)*.23],C=[Math.cos(a+.37)*.31,.58+(j%2)*.13,Math.sin(a+.37)*.35];frustum(m,A,B,.09,.061,'#9b9285',7);frustum(m,B,C,.062,.012,'#bb8c98',7);}crystal(m,[0,.16,0],[.02,.63,.01],.20,['#a29789','#bd9eaa','#867f82'],8);}
      else{for(let i=0;i<4;i++){const a=TAU*i/4;crystal(m,[Math.cos(a)*.24,.13,Math.sin(a)*.24],[-Math.cos(a)*.22,.78,-Math.sin(a)*.22],.112,['#727587','#b3b2b8','#7f8499'],5,.04);}crystal(m,[0,.21,0],[.03,.50,.02],.14,['#9d85cd','#cac4e3'],6,.45);}
      for(let i=0;i<4;i++){const a=TAU*i/4+.3;ytube(m,Math.cos(a)*r*.89,Math.sin(a)*r*.89,.08,1.0,.029,.028,silver,6);}
      ring(m,[0,.99,0],r*.89,.035,steel);ring(m,[0,.94,0],r*.89,.013,alien?'#6bd5c9':'#b29cde','y',16,.5);
    }else if(['Luxury Consumer Goods','Luxury Food','Light Arms','Pharmaceuticals','Cardamine'].includes(name)){
      const luxury=name.startsWith('Luxury'),caseCol=luxury?'#724d3b':name==='Cardamine'?'#484e42':'#697a7a';
      block(m,[0,0,0],[1.34,.10,.95],caseCol);for(const x of [-.63,.63])block(m,[x,.12,0],[.07,.26,.95],caseCol);for(const z of [-.445,.445])block(m,[0,.12,z],[1.32,.26,.062],caseCol);
      if(name==='Pharmaceuticals'||name==='Luxury Food'){for(let i=0;i<6;i++){const x=(i%3-1)*.37,z=(Math.floor(i/3)-.5)*.36;if(name==='Luxury Food')vessel(m,x,z,.05,.122,.44,'#7a8062',gold,1);else{vessel(m,x,z,.05,.107,.48,'#accad2','#b6bbc4',0);ytube(m,x,z,.245,.35,.111,.111,['#728e9f','#e3e6d4','#977e85'][i%3],10);}}}
      else if(name==='Cardamine'){for(let i=0;i<6;i++){let p=[(i%3-1)*.38,.19,((i/3|0)-.5)*.37];crate(m,p,[.32,.26,.31],'#626d52','#474d44');}}
      else if(name==='Light Arms'){for(const x of [-.29,.29]){block(m,[x,.16,-.08],[.16,.16,.45],steel);block(m,[x,.20,.20],[.11,.12,.24],dark);block(m,[x,.112,-.18],[.24,.15,.16],'#8b7860');}}
      else{for(const x of [-.30,.29]){ytube(m,x,0,.06,.13,.22,.18,gold);ytube(m,x,0,.13,.21,.17,.16,'#a7b3bc',14);ytube(m,x,0,.21,.242,.138,.138,'#3a6675',14,.09);block(m,[x,.26,0],[.023,.013,.17],gold,0,.7);}}
    }else if(name==='Fertilizer'){
      pallet(m,1.40,1.18);for(let i=0;i<5;i++){let x=i<3?(i-1)*.42:(i-3.5)*.43,y=i<3?.23:.52;block(m,[x,y,0],[.44,.29,.96],'#b4a57a',0,0,.84);for(const z of [-.39,.39])block(m,[x,y+.135,z],[.35,.026,.065],'#83845d');}
    }else{const ration=name==='Food Rations';pallet(m,1.42,1.08);for(let j=0;j<(ration?5:3);j++){const x=ration?(j%3-1)*.41:(j%2-.5)*.61,y=j<(ration?3:2)?.29:.75;crate(m,[x,y,0],[ration?.38:.56,.43,ration?.78:.86],ration?'#b3a985':'#b99a72',ration?'#87865f':'#5e7484');}}
    return normalize(m);
  }
  const familyNotes={laser:'A straight optical path ends at a recessed focusing lens.',plasma:'A broad magnetic chamber holds the discharge behind a heavily shielded muzzle.',pulse:'Two energized arms form the emitter of this shield-stripping pulse gun.',photon:'A precision optical assembly contains a multi-element photon emitter.',particle:'Staged accelerator housings surround the central particle channel.',neutron:'A thick, armored containment assembly encloses the neutron emitter.',tachyon:'Spaced field rings surround a narrow tachyon projector.',prototype:'Experimental field hardware combines exposed conductors with a reinforced firing head.',nomad:'A luminous crystalline organ grows inside the weapon’s curved alien shell.',missile:'A clustered launcher holds individual conventional missile canisters.',homing:'Seeker-equipped rounds sit in independent tracking-missile cells.',torpedo:'A large launch cradle supports a heavy anti-ship torpedo.',disruptor:'A short launch pack carries cruise-disruption rounds.'};
  const weaponColors={laser:ice,photon:'#ffe3a1',particle:'#f9ae83',plasma:'#ff926f',pulse:'#71e8d8',neutron:'#a3e8aa',tachyon:'#c6a4ff',prototype:'#d4e7ff',nomad:'#b7a3ff',missile:gold,homing:'#85aab3',torpedo:'#e9955e',disruptor:'#a8cb6f',emp:'#88e6ed'};
  // Cupolas share the attachment shoe. Cast naval cheeks, civilian service
  // hatches and salvaged faction trunnions rotate with the actual gun head.
  const workshopPaint={li:'#657a87',br:'#827962',ku:'#687660',rh:'#707883',fc_or:'#444859',
    co:'#969485',gd_im:'#89836c',gd_gm:'#b1a175',gd_bh:'#717d82',gd_z:'#8b8374',
    fc_c:'#996b57',fc_lr:'#79564c',fc_lh:'#677675',fc_ou:'#687b82',fc_rh:'#6d6561'};
  function turretHousing(m,item,armor,accent){
    const cast=['li','br','ku','rh','fc_or'].includes(item.workshop);
    const civilian=item.workshop==='co'||item.workshop.startsWith('gd_');
    const radius=.37+item.tier*.009,paint=workshopPaint[item.workshop]||'#81796b';
    const wear=noise(seed(item.registry));

    for(const side of [-1,1]){
      const hinge=[side*.36,0,-.83],cap=[side*(cast?.57:.50),0,-.83];
      frustum(m,hinge,cap,radius,radius*.82,paint,24);
      frustum(m,cap,add(cap,[side*.025,0,0]),radius*.58,radius*.55,dark,16);
      for(let i=0;i<6;i++){
        const a=i*TAU/6,pin=add(cap,[side*.027,Math.cos(a)*radius*.67,Math.sin(a)*radius*.67]);
        frustum(m,pin,add(pin,[side*.018,0,0]),.020,.020,silver,6);
      }
      // Maker's witness marks and rubbed paint follow the outboard cap.
      for(let i=0;i<8;i++){
        const a=wear()*TAU,rad=radius*(.63+.12*wear());
        const start=add(cap,[side*.005,rad*Math.cos(a),rad*Math.sin(a)]);
        frustum(m,start,add(start,[0,-.015*Math.sin(a),.015*Math.cos(a)]),.006,.002,armor,4);
      }
      const band=add(cap,[side*.03,radius*.19,0]);
      for(let i=0;i<1+item.tier%3;i++)block(m,add(band,[0,0,i*.038]),[.012,.10,.016],i?gold:silver);
      if(cast){
        frustum(m,[side*.33,.17,-1.27],[side*.43,.15,-.68],.22,.20,paint,10);
        for(let i=0;i<5;i++)block(m,[side*.43,.305,-1.16+i*.078],[.12,.028,.027],dark);
      }else if(civilian){
        block(m,[side*.32,.26,-.99],[.24,.15,.69],paint);
        ztube(m,side*.32,.33,-1.14,-.82,.065,.065,dark,14);
        ztube(m,side*.32,.33,-.82,-.798,.053,.05,accent,14,.40);
      }else{
        for(const y of [-.14,.14]){
          frustum(m,[side*.42,y,-1.28],[side*.47,y,-.70],.046,.046,silver,10);
          frustum(m,[side*.47,y,-.70],[side*.29,y,-.26],.062,.050,armor,10);
        }
      }
    }
  }
  // The pivot is a separate casting. Its side pins rotate in the cradle,
  // while the receiver, focus rails and muzzle run back along the bore.
  const bronze='#b58551',nickel='#aca898',carbon='#171f28',manganese='#48515b';
  function cheek(m,side,x,y,z,r0,r1,a,b,col,n=12){
    frustum(m,[side*(x+a),y,z],[side*(x+b),y,z],r0,r1,col,n);
  }
  function receiverPanels(m,bulk,armor,accent){
    m.fittedMetal=true;
    // Two seam bands retain longitudinal covers over the ceramic liner.
    const sleeve=(z,r)=>ztube(m,0,0,z,z+.035,r*bulk,r*bulk,manganese,12);
    sleeve(-1.335,.374);sleeve(-.22,.402);
    ztube(m,0,0,-1.60,-1.40,.205,.339,steel,14);
    ztube(m,0,0,-1.565,-1.527,.244,.256,bronze,14);
    ztube(m,0,0,-1.64,-1.59,.16,.204,black,16);
    for(let k=0;k<8;k++){
      const p=(a,z,r)=>[Math.cos(a*TAU/8)*r*bulk,Math.sin(a*TAU/8)*r*bulk,z];
      const seam=(a,b,z,t,r,s,c)=>{
        const pa=p(a,z,r),pb=p(b,z,r),pc=p(b,t,s),pd=p(a,t,s);
        tri(m,pa,pb,pc,c,0,[0,0,z]);tri(m,pa,pc,pd,c,0,[0,0,z]);
      };
      for(const [z,t] of [[-1.292,-1.05],[-1.032,-.588],[-.57,-.235]]){
        const r=.398+.027*(z+1.3);
        seam(k+.032,k+.968,z,t,r,r+.005,k%3?armor:tint(armor,.79));
        seam(k+.032,k+.968,t,t+.009,r+.005,r-.045,steel);
        seam(k+.032,k+.968,z-.009,z,r-.045,r,nickel);
        for(const a of [k+.032,k+.968])seam(a,a+.012,z,t,r+.002,r+.009,manganese);
      }
    }
    for(const s of [-1,1]){
      const side=(x,y,z,w,h,l,c,e)=>block(m,[s*x*bulk,y*bulk,z],[w*bulk,h*bulk,l],c,e);
      side(.37,0,-.772,.104,.28,.954,carbon);
      side(.428,.003,-.83,.02,.156,.598,steel);
      side(.441,.003,-.83,.014,.126,.535,black);
      side(.45,.003,-.83,.01,.094,.51,accent,.36);
      for(let i=0;i<3;i++)side(.456,.003,-1.03+.18*i,.007,.095,.012,steel);
      for(const h of [-1,1])side(.416,h*.144,-.782,.031,.023,.87,nickel);
      for(const z of [-1.19,-.37]){
        cheek(m,s,.418*bulk,0,z,.04,.035,0,.022,bronze,8);
        cheek(m,s,.418*bulk,0,z,.019,.019,.022,.026,carbon,6);
        side(.204,.329,z,.115,.067,.105,manganese);
        side(.205,.366,z,.05,.031,.078,bronze);
      }
    }
    block(m,[0,.356*bulk,-.729],[.311,.122*bulk,.80],manganese);
    block(m,[0,.414*bulk,-.715],[.303,.035*bulk,.748],armor);
    block(m,[0,.434*bulk,-.77],[.237,.026*bulk,.506],carbon);
    for(let j=0;j<7;j++)block(m,[0,.447*bulk,-.982+j*.071],[.204,.018*bulk,.022],steel);
  }
  function focusCage(m,kind,accent){
    const n=kind==='tachyon'?4:6,h=1.30/n,r0=n===4?.40:.30;
    const radius=z=>r0-(z-.08)*.018/h;
    ztube(m,0,0,-.02,1.67,.15,.064,carbon,16);
    for(let i=0;i<n;i++){
      const z=.08+i*h,r=radius(z);
      // Form a continuous annular channel. No caps across the bore.
      const band=(a,b,d,f,c,em=0)=>{
        const p=(k,R,t)=>[R*Math.cos(k*TAU/24),R*Math.sin(k*TAU/24),t+z];
        for(let k=0;k<24;k++){
          const mid=p(k+.5,r,0),v=p(k,a,d),w=p(k+1,a,d),x=p(k+1,b,f),y=p(k,b,f);
          const col=em&&k%6===0?tint(c,.45):c;
          tri(m,v,w,x,col,em,mid);tri(m,v,x,y,col,em,mid);
        }
      };
      band(r+.044,r+.044,-.043,.038,manganese);
      band(r+.044,r+.031,.038,.054,nickel);
      band(r+.031,r-.027,.054,.054,accent,.72);
      band(r-.027,r-.041,.054,.036,steel);
      band(r-.041,r-.041,.036,-.043,tint(accent,.66),.45);
      band(r-.041,r+.044,-.043,-.043,steel);
      for(const s of [-1,1]){
        block(m,[0,s*(r+.04),z],[.11,.081,.118],bronze);
        block(m,[0,s*(r+.066),z],[.088,.04,.077],carbon);
        block(m,[s*(r+.038),0,z],[.057,.068,.102],manganese);
        cheek(m,s,r+.066,0,z,.023,.019,0,.01,bronze,6);
      }
      const bore=.152-z*.051;
      ztube(m,0,0,z,z+.05,bore+.01,bore+.008,steel,12);
    }
    for(const s of [-1,1]){
      const a=-.12,b=.08+(n-1)*h+.066;
      frustum(m,[0,s*(r0-.088),-.195],[0,s*(radius(.08)+.04),.08],.055,.036,manganese,8);
      for(const x of [-.022,.022])
        frustum(m,[x,s*(r0+.047),.045],[x,s*(radius(b)+.047),b],.022,.022,x>0?bronze:steel,6);
      frustum(m,[s*.304,-.098,a],[s*(radius(b)-.027),-.098,b],.026,.018,nickel,7);
    }
    for(const [z,r] of [[1.32,.104],[1.48,.096],[1.568,.094]])ztube(m,0,0,z,z+.055,r,r-.005,steel,14);
    ztube(m,0,0,1.62,1.658,.096,.085,bronze,16);
    ztube(m,0,0,1.658,1.67,.083,.077,black,16);
  }
  function reactorBarrel(m,kind,bulk,armor,accent){
    const r=(kind==='plasma'?.45:.37)*bulk;
    ztube(m,0,0,.05,.44,.28,r,armor,16);
    ztube(m,0,0,.44,1.25,r,r*.95,carbon,20);
    for(let k=0;k<13;k++){
      const z=.49+k*.057,R=r*(1.053-k*.003);
      ztube(m,0,0,z,z+.021,R,R,k%5===0?steel:manganese,16);
    }
    for(let j=0;j<6;j++){
      const a=j*TAU/6,pt=(R,z)=>[R*Math.cos(a),R*Math.sin(a),z];
      frustum(m,pt(r*.98,.418),pt(r*.95,1.264),.055,.045,kind==='neutron'?silver:accent,8,kind==='plasma'?.42:0);
      for(const z of [.461,1.195])frustum(m,pt(r*.91,z),pt(r+.065,z),.044,.036,bronze,6);
    }
    for(const [z,t,a,b,c,e] of [
      [1.237,1.274,1.02,1.083,steel],[1.274,1.399,1.083,1.083,armor],
      [1.399,1.417,1.07,1.07,black],[1.417,1.46,1.083,1.056,bronze],
      [1.46,1.48,1.056,.92,nickel],[1.48,1.493,.9,.9,carbon],
      [1.493,1.50,.79,.79,steel],[1.50,1.514,.724,.724,tint(accent,.76),.23],
      [1.514,1.52,.566,.54,accent,.92]
    ])ztube(m,0,0,z,t,a*r,b*r,c,16,e);
  }
  function weapon(item){
    if(item?.registry==='Justice Mk I'&&!item.mounted)return WaylarkWeapon.inspection();
    if(typeof item==='string')item={name:item,kind:item.toLowerCase()};item=item||{};const m=fresh(),kind=item.kind||'laser',tier=Math.max(1,Math.min(10,+item.tier||1)),name=item.name||kind,rand=noise(seed(name)),accent=item.color||weaponColors[kind]||ice,bulk=.91+.027*tier,armor=tint(['#a2a8a4','#8f9397','#9da4a8','#9c9888'][Math.floor(rand()*4)],.90+rand()*.10),turret=/turret/i.test(name),zshift=.14*(rand()-.5);
    if(kind==='nomad'){
      crystal(m,[0,0,-1.57],[0,.08,3.15],.28,['#6c678f','#9385b5','#77739d','#a296c8'],7,.12);
      if(name==='Ghost Current'){
        // A Concord-built cradle lets the trials wing attach the recovered crystal to its gun sockets.
        block(m,[0,-.28,-.78],[.59,.22,1.13],dark);
        for(const z of [-1.08,-.39]){
          ztube(m,0,0,z,z+.10,.41,.41,silver,24);
          for(const sign of [-1,1]){
            block(m,[sign*.38,.02,z+.05],[.14,.24,.22],steel);
            frustum(m,[sign*.38,.02,z+.16],[sign*.32,-.22,z+.31],.045,.045,gold,8);
          }
        }
        for(let i=0;i<6;i++)block(m,[-.30,-.14,-1.02+i*.12],[.13,.12,.048],silver);
      }
      for(let j=0;j<4;j++){const a=j*TAU/4;const P=(r,z)=>[Math.cos(a)*r,Math.sin(a)*r,z],pts=[P(.12,-1.45),P(.43,-.85),P(.49,-.14),P(.38,.73),P(.21,1.49+zshift)];for(let k=1;k<pts.length;k++){frustum(m,pts[k-1],pts[k],k===1?.06:.15,k===4?.018:.15,'#746e95',6);frustum(m,add(pts[k-1],[.024,.024,0]),add(pts[k],[.024,.024,0]),.018,.018,accent,5,.8);}}
      return normalize(m);
    }
    if(['missile','homing','torpedo','disruptor','emp'].includes(kind)){
      const single=kind==='torpedo',hw=single?.45:.23,rows=single?1:kind==='disruptor'?1:2,cols=single?1:tier>5?3:2;
      block(m,[0,-.27,-.29],[single?.92:cols*.45,.24,1.52],steel);
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
        const x=(i-(cols-1)/2)*.46,y=(j-(rows-1)/2)*.45+.05+bias(i)*.021;
        ztube(m,x,y,-1.3,.84,hw,hw,armor,8);for(const z of [-1.13,-.48,.56])ztube(m,x,y,z,z+.11,hw*1.06,hw*1.06,dark,8);
        ztube(m,x,y,.84,.874,hw*.88,hw*.88,black,10);ztube(m,x,y,.88,1.22,hw*.67,hw*.60,silver,10);ztube(m,x,y,1.22,1.61+(single?.15:0),hw*.60,.024,kind==='homing'?'#324d5a':accent,10,kind==='disruptor'?.09:0);
        if(kind==='emp')for(const z of [.96,1.08,1.20])ztube(m,x,y,z,z+.035,hw*.70,hw*.70,accent,16,.32);
      }return normalize(m);
    }
    // Common attachment shoe with replaceable optics, cooling, and focusing hardware.
    if(!item.mounted){block(m,[0,-.30,-.48],[.53,.19,1.10],dark);block(m,[0,-.435,-.53],[.70,.10,.73],steel);}
    if((turret||item.turret)&&!item.mounted){ytube(m,0,-.46,-.61,-.42,.57,.45,steel,24);ytube(m,0,-.46,-.67,-.61,.58,.58,dark,24);}
    if(item.workshop)turretHousing(m,item,armor,accent);
    if(name==='Registry Light'){
      for(const side of [-1,1]){
        ztube(m,side*.34,.14,-1.16,-.43,.10,.10,steel,16);
        ztube(m,side*.34,.14,-.43,-.405,.086,.076,side===1?accent:ice,16,.42);
        for(let i=0;i<5;i++)block(m,[side*.34,.24,-1.03+i*.09],[.095,.035,.018],silver);
      }
    }
    ztube(m,0,0,-1.64,-1.36,.17,.36*bulk,dark,12);
    ztube(m,0,0,-1.36,-.18,.36*bulk,.39*bulk,armor,12);
    ztube(m,0,0,-.18,.10,.41*bulk,.29*bulk,steel,12);
    receiverPanels(m,bulk,armor,accent);
    if(kind==='pulse'||kind==='prototype'){
      const n=kind==='pulse'?2:3;ztube(m,0,0,.06,.88,.23,.105,dark,8);
      for(let i=0;i<n;i++){const a=TAU*i/n,x=Math.cos(a),y=Math.sin(a),P=(r,z)=>[x*r,y*r,z],ps=[P(.18,-.08),P(.39,.22),P(.43,1.10),P(.25,1.55+zshift)];for(let j=1;j<ps.length;j++)frustum(m,ps[j-1],ps[j],j===1?.12:.10,j===3?.049:.10,armor,6);for(let z=.26;z<1.0;z+=.22)frustum(m,P(.41,z),P(.41,z+.065),.12,.12,accent,6,.52);}
    }else if(kind==='tachyon'||kind==='particle'){
      focusCage(m,kind,accent);
    }else if(item.splitBeam){
      block(m,[0,0,.22],[.97,.35,.55],dark);
      for(const x of [-.45,.45]){
        ztube(m,x,0,.23,1.19,.14,.11,armor,8);
        for(let j=0;j<4;j++)ztube(m,x,0,.42+j*.16,.48+j*.16,.17,.17,steel,8);
        ztube(m,x,0,1.19,1.30,.11,.13,gold,8);ztube(m,x,0,1.30,1.33,.082,.078,accent,8,.92);
      }
    }else if(kind==='plasma'||kind==='neutron'){
      reactorBarrel(m,kind,bulk,armor,accent);
    }else{
      const photon=kind==='photon';const r=photon?.23:.16;ztube(m,0,0,.02,1.60,.24,r,armor,photon?12:8);
      for(let j=0;j<4;j++){const z=.19+j*.22;ztube(m,0,0,z,z+.09,.25-j*.013,.25-j*.013,dark,8);}
      ztube(m,0,0,1.26,1.60,r*1.20,r*(photon?1.47:1.16),steel,photon?14:8);ztube(m,0,0,1.60,1.65,r*.96,r*.96,black,12);ztube(m,0,0,1.65,1.67,r*.70,r*.70,accent,12,.74);
      if(photon)for(const s of [-1,1])ztube(m,s*.20,.01,.08,.94,.076,.050,gold,7);
    }return normalize(m);
  }
  function bias(i){return i%2?1:-1;}
  function projectile(item){
    const m=fresh(),kind=item?.kind||'missile',tier=item?.tier||1,heavy=kind==='torpedo';
    const r=(heavy?.18:kind==='emp'?.145:kind==='homing'?.11:.12)*(1+tier*.012),n=32;
    const finish=({homing:'#748790',disruptor:'#858d7a',emp:'#6d7f88',torpedo:'#716e64'})[kind]||'#8b8075';
    const stripe=({homing:'#d7a34b',disruptor:'#c2d889',emp:'#7eb7d2',torpedo:'#cc8260'})[kind]||'#d9ccab';
    const sections=[[-.92,.68],[-.85,.89],[-.72,.96],[-.62,1],[-.15,1],[.27,.98],[.47,.94],[.62,.83],[.74,.66],[.86,.39],[.95,.06]];
    for(let i=1;i<sections.length;i++){
      const [a,ra]=sections[i-1],[b,rb]=sections[i];
      ztube(m,0,0,a,b,ra*r,rb*r,i<3?dark:i<6?finish:i<8?silver:'#515d66',n);
    }
    for(const z of [-.69,-.61,-.37,.23,.29,.43])ztube(m,0,0,z,z+.014,r*(z>.3?.96:1.012),r*(z>.3?.96:1.012),z===.23?gold:steel,n);
    if(item?.kind==='emp')for(const z of [.31,.37,.43])ztube(m,0,0,z,z+.025,r,r,'#80d6e8',n,.42);
    // The loading crew identifies families by their bands, tier by the number of ticks.
    for(let i=0;i<Math.ceil(tier/2);i++)ztube(m,0,0,-.44+i*.034,-.426+i*.034,r*1.016,r*1.016,stripe,n);
    for(let i=0;i<6;i++){
      const a=i*TAU/6,x=Math.cos(a),y=Math.sin(a);
      for(const z of [-.54,.14])frustum(m,[x*r*.985,y*r*.985,z],[x*r*1.045,y*r*1.045,z],.009,.008,dark,8);
    }
    if(kind==='homing'){
      ztube(m,0,0,.735,.76,r*.69,r*.66,gold,n);
      ztube(m,0,0,.76,.84,r*.66,r*.47,'#244957',n);
      ztube(m,0,0,.84,.88,r*.47,r*.35,'#88b9bd',n,.15);
    }
    if(kind==='disruptor')for(const z of [.32,.4,.48])ring(m,[0,0,z],r*.995,.008,stripe,'z',24);
    if(heavy)for(const x of [-r*.96,r*.96])ztube(m,x,0,-.65,.21,.028,.017,dark,12);
    // Four swept stabilisers. Their roots follow the casing and the tips
    // taper to a narrow edge. The exhaust exits just behind their trailing edge.
    for(let i=0;i<4;i++){
      const a=i*TAU/4+Math.PI/4,rad=[Math.cos(a),Math.sin(a),0],side=[-rad[1],rad[0],0];
      const at=(reach,z,w)=>add(add(mul(rad,reach*r),mul(side,w)),[0,0,z]);
      const outline=w=>[at(.85,-.78,w),at(2.05,-.85,w*.4),at(1.85,-.58,w*.5),at(.96,-.25,w)];
      const A=outline(-.015),B=outline(.015),center=avg([...A,...B]);join(m,A,B,steel);cap(m,A,white,0,center);cap(m,B,silver,0,center);
      const line=at(1.01,-.02,0);frustum(m,line,add(line,[0,0,.17]),.008,.008,gold,6);
    }
    // A recessed, unlit ceramic bell. Keep the original axial extent
    // for the launcher rails and derive the gas radius from its aperture.
    const circle=(radius,z)=>Array.from({length:n},(_,i)=>[radius*Math.cos(TAU*i/n),radius*Math.sin(TAU*i/n),z]);
    const lip=circle(.74*r,-.975),opening=circle(.55*r,-.975),throat=circle(.35*r,-.923);
    join(m,lip,circle(.69*r,-.91),steel);
    const band=(outer,inner,tone,inside)=>{
      for(let i=0;i<n;i++){
        const j=(i+1)%n,shade=tint(tone,i%4===0?.7:i%2?.91:1);
        tri(m,outer[i],outer[j],inner[j],shade,0,inside(i));
        tri(m,outer[i],inner[j],inner[i],shade,0,inside(i));
      }
    };
    band(lip,opening,'#a69378',()=>[0,0,-.92]);
    band(opening,throat,'#564235',i=>[lip[i][0],lip[i][1],-.94]);
    cap(m,throat,black,0,[0,0,-.91]);
    m.nozzleRadius=r*.55;
    return normalize(m);
  }
  function launcherRack(item){
    const fixed=typeof cedarMissile!=='undefined'&&item===cedarMissile;
    const m=fresh(),single=item.kind==='torpedo'||fixed,half=single?.45:.675;
    const graphite='#383b40',iron='#767375',brass='#b28954';
    // The four shoes, lower boss and plate stay inside the volumes tested
    // in fitPortableRack. Even a .26-scale torpedo fin passes above -.42.
    block(m,[0,-.524,0],[2*half-.068,.092,2.66],graphite);
    block(m,[0,-.585,-.5],[.50,.14,.8],dark);
    for(const x of single?[0]:[-.32,.32]){
      block(m,[x,-.46,0],[.30,.044,2.60],black);
      for(const side of [-1,1]){
        block(m,[x+side*.122,-.438,0],[.028,.028,2.64],steel);
        block(m,[x+side*.084,-.44,0],[.012,.011,2.48],brass);
      }
      for(const z of [-1.2,1.2])block(m,[x,-.431,z],[.167,.019,.138],graphite);
    }
    for(const sign of [-1,1]){
      const x=sign*(half-.085);
      block(m,[x,-.49,0],[.128,.109,2.7],iron);
      block(m,[x,-.43,0],[.065,.016,2.62],silver);
      block(m,[sign*(half-.21),-.457,0],[.047,.069,2.63],black);
      for(const end of [-1,1]){
        const z=end*1.34;
        block(m,[x,-.5,z],[.17,.132,.29],graphite);
        block(m,[x,-.43,z],[.157,.019,.28],iron);
        block(m,[x,-.47,z+end*.144],[.107,.075,.023],black);
        block(m,[x,-.47,z+end*.154],[.063,.016,.011],brass,.15);
        block(m,[sign*(half-.028),-.493,end*.88],[.044,.129,.41],graphite);
        block(m,[sign*(half-.012),-.49,end*.88],[.018,.089,.228],black);
        block(m,[sign*(half-.005),-.49,end*.88],[.009,.038,.16],'#ff7622',.76);
      }
      // Shoulder covers, recessed inspection lamps and diagonal warning paint.
      block(m,[sign*(half-.028),-.494,0],[.044,.13,.66],iron);
      block(m,[sign*(half-.017),-.49,0],[.028,.102,.50],black);
      for(let k=0;k<5;k++){
        const point=(z,y)=>[sign*(half-.002),y,-.223+k*.083+z+(y+.52)*.76];
        const a=point(0,-.52),b=point(.041,-.52),c=point(.041,-.44),d=point(0,-.44);
        tri(m,a,b,c,gold,.11,[0,-.48,0]);tri(m,a,c,d,gold,.11,[0,-.48,0]);
      }
      for(const z of [-1.166,-.60,-.365,.365,.60,1.166]){
        block(m,[sign*(half-.03),-.489,z],[.052,.134,.052],steel);
        block(m,[sign*(half-.005),-.48,z],[.009,.037,.025],silver);
      }
    }
    // Morning Bell's swivelling launcher has no hull-mounted carriage
    // fitter. Its single round uses the rack frame at 60 percent scale.
    if(fixed){
      const guides=launcherGuides(projectile(item),1,.6,0,.8);
      for(const key of ['p','n','c','e'])m[key].push(...guides[key]);
    }
    return m;
  }
  function launcherGuides(projectile,size,roundSize,rows,stroke=.72,braces=[]){
    const m=fresh(),bounds=contactTree(projectile),tip=Math.max(-bounds.lo[0],bounds.hi[0])*roundSize;
    const track=rows?.115:0,wall=track+tip+.003;
    // Sample the entire swept casing in the thin equatorial band occupied
    // by the runners. Diagonal fins pass above and below this band. Include
    // the intersections along triangle edges, not just the vertices.
    const band=.006;
    let radius=0;
    for(let i=0;i<projectile.p.length;i+=9)for(let j=0;j<3;j++){
      const a=i+3*j,b=i+3*((j+1)%3);
      const x=projectile.p[a]*roundSize,y=projectile.p[a+1]*roundSize;
      const u=projectile.p[b]*roundSize,v=projectile.p[b+1]*roundSize;
      if(Math.abs(y)<=band)radius=Math.max(radius,Math.abs(x));
      for(const edge of [-band,band])if((y<edge)!==(v<edge))radius=Math.max(radius,Math.abs(x+(u-x)*(edge-y)/(v-y)));
    }
    // Axial runners bridge the full reload stroke. Keep the overhang inside
    // the already-cleared fin corridor behind the mounting plate.
    const inner=track+radius+.0005,outer=track+tip-.001;
    const gauge=Math.min(size*.078,(rows?.675:.45)*size-wall-.003),foot=-.495*size,top=rows+.018;
    const brass='#b89566',graphite='#34383d',steelEdge='#c7bbaa';
    const plate=(x,y,z,w,h,d,col,glow=0)=>block(m,[x/size,y/size,z/size],[w/size,h/size,d/size],col,glow);
    // Long pylons carry a splayed pair of compression struts. Endpoints
    // are in the fitted carriage frame, clear of each ship's local plating.
    for(const {heel,span} of braces)for(const side of [-1,1]){
      const top=[side*span,-.51,heel[2]];
      frustum(m,heel,top,.054,.041,steel,6);
      frustum(m,add(mul(heel,.75),mul(top,.25)),add(mul(heel,.58),mul(top,.42)),.065,.062,brass,6);
      block(m,top,[.12,.132,.18],graphite);
    }
    for(const side of [-1,1]){
      for(const y of rows?[0,rows]:[0]){
        const rear=-stroke-.09,front=.235;
        plate(side*(outer+inner)/2,y,(rear+front)/2,outer-inner,2*band,front-rear,steelEdge);
        plate(side*(outer-.004),y+.006,(rear+front)/2,.008,.006,front-rear,graphite);
      }
      for(const z of [-.216,.165]){
        const x=side*(wall+gauge/2);
        plate(x,(top+foot)/2,z,gauge,top-foot,.068,graphite);
        plate(x,foot+.041,z,gauge+.003,.087,.094,steel);
        for(const lip of [-.031,.031])plate(x,(top+foot)/2,z+lip,gauge+.003,top-foot,.011,steelEdge);
        for(const y of rows?[0,rows]:[0]){
          plate(side*(outer+wall+gauge)/2,y,z,wall+gauge-outer+.002,.014,.047,brass);
          plate(x,y+.003,z,gauge+.002,.028,.08,steel);
          frustum(m,[side*(wall+gauge-.002)/size,y/size,z/size],[side*(wall+gauge+.002)/size,y/size,z/size],.033,.027,brass,8);
        }
        for(let y=foot+.111;y<top-.029;y+=.022)plate(side*(wall+gauge),y,z,.003,.008,.04,steel);
      }
    }
    return m;
  }
  // Moving parts of the raised pilot mount. The cradle rocks with the gun
  // and hangs a lug under the trunnions. A strut leans from the turntable to
  // that lug, ahead of the breech when it drops and behind the cage.
  function mountJack(part){
    const m=fresh();
    if(part==='lug'||part==='short lug'){
      const foot=part==='lug'?-.847:-.694;
      for(const s of [-1,1]){
        frustum(m,[s*.17,-.215,0],[s*.115,foot,0],.075,.05,steel,6);
        frustum(m,[s*.225,-.225,.02],[s*.15,foot+.06,.012],.018,.014,nickel,5);
        cheek(m,s,0,foot,0,.074,.07,.075,.17,bronze,12);
        cheek(m,s,0,foot,0,.038,.036,.17,.183,carbon,8);
      }
    }else if(part==='track'){
      block(m,[0,-.150,0],[.33,.026,.94],carbon);
      for(const s of [-1,1])block(m,[s*.14,-.133,0],[.035,.022,.92],nickel);
      for(let i=-4;i<=4;i++)block(m,[0,-.136,i*.1],[.2,.008,.025],steel);
    }else if(String(part).startsWith('ram')){
      // Cut to the open length, so a closed rod stays inside the base.
      ytube(m,0,0,-.1*part.slice(3),0,.074,.074,nickel,14);
      cheek(m,1,-.075,0,0,.066,.066,0,.15,steel,12);
    }else for(let i=0;i<part;i++){
      // A pair of ridges marks each joint of the outer tube.
      const y=i*.22,r=Math.max(.09,.126-.006*i);
      ytube(m,0,0,y,y+.23,r,r-.01,i%2?manganese:steel,16);
      ytube(m,0,0,y+.155,y+.2,r+.012,r+.012,carbon,16);
      ytube(m,0,0,y+.2,y+.22,r+.012,r+.002,i%2?nickel:bronze,16);
    }
    return m;
  }
  function mountBase(){
    const m=fresh();
    // Keep the weld face and its full landing area on the cast shoe.
    block(m,[0,-.526,0],[1.25,.128,1.05],manganese,0,0,.95);
    m.soleEnd=m.p.length;m.fittedMetal=true;
    block(m,[0,-.445,0],[1.17,.042,.994],nickel,0,0,.957);
    block(m,[0,-.419,0],[1.09,.028,.95],carbon);
    for(const [a,b,r,s,c] of [[-.41,-.354,.462,.475,steel],[-.354,-.32,.467,.451,bronze],
      [-.32,-.245,.447,.447,carbon],[-.245,-.193,.48,.48,manganese],[-.193,-.16,.48,.446,nickel]])
      ytube(m,0,0,a,b,r,s,c,20);
    for(const s of [-1,1]){
      for(const t of [-1,1]){
        ytube(m,s*.484,t*.385,-.426,-.396,.067,.063,carbon,10);
        ytube(m,s*.484,t*.385,-.397,-.369,.046,.046,nickel,6);
      }
      block(m,[s*.478,-.31,0],[.081,.19,.134],manganese);
      block(m,[s*.521,-.304,0],[.021,.09,.084],bronze);
    }
    return m;
  }
  function mountYoke(){
    const m=fresh();m.fittedMetal=true;
    // The cross-head carries both gussets on the narrow lifting ram.
    block(m,[0,-.226,0],[.78,.054,.25],manganese);
    for(const s of [-1,1]){
      // Twin gussets follow yaw. Leave a clear channel for the slide.
      block(m,[s*.423,-.204,0],[.157,.121,.526],manganese,0,0,.9);
      for(const t of [-1,1]){
        const a=[s*.434,-.227,t*.192],b=[s*.434,.036,t*.052];
        frustum(m,a,b,.088,.067,steel,6);
        frustum(m,add(a,[s*.079,0,0]),add(b,[s*.062,0,0]),.023,.018,nickel,5);
      }
      for(const [a,b,r,t,c] of [[.318,.47,.119,.156,manganese],[.47,.511,.149,.149,bronze],
        [.511,.537,.126,.119,carbon],[.537,.554,.101,.10,nickel],[.554,.568,.079,.075,bronze],
        [.568,.577,.047,.047,carbon]])cheek(m,s,0,0,0,r,t,a,b,c,16);
    }
    return m;
  }
  const modelCache=new Map();function cached(type,item,build){const k=type+'|'+(typeof item==='string'?item:[item?.name,item?.kind,item?.tier,item?.color].join('|'));if(!modelCache.has(k)){if(modelCache.size>=28)modelCache.delete(modelCache.keys().next().value);modelCache.set(k,build(item));}return modelCache.get(k);}
  globalThis.Items=Object.freeze({transferParts:()=>cached('transfer','ward',transferParts),launcherGuides,flare:spec=>cached('flare-body',spec,flareBody),mine:spec=>cached('mine-body',spec,mineBody),hardware:(item,type)=>cached('hardware-'+type+(item.caseStage||''),item,i=>hardwareModel(i,type)),launcherRack:i=>cached('launcher-rack',i,launcherRack),mountJack:step=>cached('plinth',String(step),()=>mountJack(step)),mountBase:()=>cached('mount-base','base',mountBase),mountYoke:()=>cached('mount-yoke','yoke',mountYoke),mountedWeapon:i=>cached('mounted-weapon',i,()=>weapon({...i,mounted:true})),projectile:i=>cached('projectile',i,projectile),commodity:i=>cached('good',i,commodity),weapon:i=>cached('weapon',i,weapon),description:(type,i)=>{const name=typeof i==='string'?i:i?.name;return itemLines[name]||familyNotes[i?.kind||name]||'';}});
})();
