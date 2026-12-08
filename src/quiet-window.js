'use strict';

// Coordinates in the 950 × 475 detail beginning at (960,25) on the 1920 × 1080 bar plate.
const quietGlass=[
 [[229,129],[255,126],[278,151],[333,282],[310,286],[297,271],[215,267]],
 [[350,99],[615,42],[637,64],[696,213],[682,220],[666,227],[665,197],[662,197],[662,229],[646,235],[643,218],[640,218],[640,237],[630,240],[628,196],[625,195],[625,147],[623,147],[622,193],[617,194],[614,245],[579,256],[548,279],[507,283],[506,294],[565,296],[590,313],[600,317],[599,321],[454,336],[451,346],[406,345],[353,161],[344,126]]
];
const quietShuttleHull=[[424,204],[426,197],[436,191],[458,187],[466,184],[470,178],[476,179],[480,185],[486,184],[490,188],[505,188],[513,192],[522,192],[527,197],[535,198],[543,204],[552,207],[560,214],[561,221],[553,226],[535,230],[521,227],[518,233],[506,236],[502,233],[502,228],[482,227],[479,230],[463,230],[459,226],[444,225],[433,221],[426,217]];
const quietShuttlePatch={x:383,y:156,w:215,h:99};
let quietShuttleLayers=null;

function quietWindowPolygon(g,points){
 g.moveTo(...points[0]);
 for(let i=1;i<points.length;i++)g.lineTo(...points[i]);
 g.closePath();
}
function quietWindowLayers(im){
 if(quietShuttleLayers)return quietShuttleLayers;
 const {x,y,w,h}=quietShuttlePatch;
 const make=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const hull=make(),sky=make(),mask=make(),m=mask.getContext('2d');
 m.translate(-x,-y);m.fillStyle='#fff';m.filter='blur(1.5px)';
 m.beginPath();quietWindowPolygon(m,quietShuttleHull);m.fill();
 // The two amber nozzles light a little of the mist behind the stern.
 for(const [cx,cy,rx,ry] of [[432,214,44,11],[459,216,17,12]]){
  m.save();m.translate(cx,cy);m.scale(rx,ry);
  const halo=m.createRadialGradient(0,0,0,0,0,1);halo.addColorStop(0,'white');halo.addColorStop(.45,'#ffffffe0');halo.addColorStop(1,'#fff0');
  m.fillStyle=halo;m.fillRect(-1,-1,2,2);m.restore();
 }
 const ink=hull.getContext('2d');ink.drawImage(im,960+x,25+y,w,h,0,0,w,h);
 const source=ink.getImageData(0,0,w,h);
 const back=sky.getContext('2d'),under=back.createImageData(w,h);
 // Extend the surrounding sky across the cleared silhouette. Relax a small
 // color grid against all four photographic edges so stars don't streak.
 const nx=29,ny=15,grid=new Float32Array(nx*ny*3);
 for(let j=0;j<ny;j++)for(let k=0;k<nx;k++){
  const px=Math.round(k*(w-1)/(nx-1)),py=Math.round(j*(h-1)/(ny-1)),i=(j*nx+k)*3;
  for(let channel=0;channel<3;channel++){
   let sum=0;
   for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
    sum+=source.data[(clamp(py+dy,0,h-1)*w+clamp(px+dx,0,w-1))*4+channel];
   }
   grid[i+channel]=sum/25;
  }
 }
 for(let pass=0;pass<240;pass++)for(let j=1;j<ny-1;j++)for(let i=(j*nx+1)*3;i<((j+1)*nx-1)*3;i++){
  grid[i]=(grid[i-3]+grid[i+3]+grid[i-nx*3]+grid[i+nx*3])*.25;
 }
 for(let py=0;py<h;py++)for(let px=0;px<w;px++){
  const i=(py*w+px)*4,u=px*(nx-1)/(w-1),v=py*(ny-1)/(h-1);
  const gx=Math.min(nx-2,Math.floor(u)),gy=Math.min(ny-2,Math.floor(v)),index=(gy*nx+gx)*3;
  const edge=clamp(Math.min(px/17,(w-1-px)/20,py/19,(h-1-py)/14),0,1);
  for(let c=0;c<3;c++){
   const a=grid[index+c]+(grid[index+3+c]-grid[index+c])*(u-gx);
   const b=grid[index+nx*3+c]+(grid[index+(nx+1)*3+c]-grid[index+nx*3+c])*(u-gx);
   const grain=(source.data[((py%10)*w+px)*4+c]-source.data[(((py+1)%10)*w+px)*4+c])*.30;
   under.data[i+c]=a+(b-a)*(v-gy)+clamp(grain,-2,2);
  }
  under.data[i+3]=255*edge*edge*(3-2*edge);
 }
 back.putImageData(under,0,0);ink.globalCompositeOperation='destination-in';ink.drawImage(mask,0,0);
 return quietShuttleLayers={hull,sky};
}
function quietWindowShuttle(time){
 const t=time%45,smooth=x=>x*x*(3-2*x);
 // Hold in the painted position, then ease toward the platform. An interval
 // with an empty traffic lane separates the outbound ship from the next one.
 if(t<3)return 0;
 if(t<17)return 396*smooth((t-3)/14);
 if(t<30)return null;
 return -406*(1-smooth((t-30)/15));
}
function mountQuietWindow(){
 const pane=ui.querySelector('.quiet-room-art');if(!pane)return;
 const el=document.createElement('canvas');el.width=531;el.height=122;el.setAttribute('aria-hidden','true');
 pane.classList.add('quiet-traffic-window');pane.appendChild(el);
 const visit=residentVisit(),t=portMotion?.visit===visit?portMotion.t:0;
 portMotion={el,pane,visit,t,quietWindow:true};drawQuietWindow(portMotion,0);
}
function drawQuietWindow(state,dt){
 const {pane,el}=state;state.t+=dt;
 const width=pane.clientWidth,height=pane.clientHeight;
 if(!width||!height)return;
 // This small transparent strip covers just the traffic lane. Register it to
 // the CSS background's 64% / 22% cover crop, including on phone screens.
 if(state.width!==width||state.height!==height){
  const s=Math.max(width/1920,height/1080);
  el.style.left=((width-1920*s)*.64+(960+210)*s)+'px';el.style.top=((height-1080*s)*.22+(25+150)*s)+'px';
  el.style.width=el.width*s+'px';el.style.height=el.height*s+'px';state.width=width;state.height=height;
 }
 const dx=quietWindowShuttle(state.t);
 if(dx===state.offset)return;
 const im=Art.image('art/bar.webp');if(!im)return;
 const {hull,sky}=quietWindowLayers(im),g=el.getContext('2d'),{x,y}=quietShuttlePatch;
 state.offset=dx;g.clearRect(0,0,el.width,el.height);
 if(dx===0)return;
 g.save();g.translate(-210,-150);g.beginPath();
 for(const pane of quietGlass)quietWindowPolygon(g,pane);
 g.clip();g.drawImage(sky,x,y);
 if(dx!==null)g.drawImage(hull,x+dx,y-dx*.085);
 g.restore();
}
