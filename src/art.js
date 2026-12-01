'use strict';
const Art={
 images:new Map(),faults:new Set(),readyAt:new Map(),
 url(path){return globalThis.SIRIUS_ART?.[path]||path},
 image(path){if(!path||this.faults.has(path))return null;let img=this.images.get(path);if(!img){img=new Image();img.decoding='async';img.onload=()=>this.readyAt.set(path,Date.now());img.onerror=()=>this.faults.add(path);img.src=this.url(path);this.images.set(path,img)}return img.complete&&img.naturalWidth?img:null},
 opacity(path,now=Date.now()){if(!this.image(path))return 0;if(!this.readyAt.has(path))this.readyAt.set(path,now);const q=clamp((now-this.readyAt.get(path))/450,0,1);return q*q*(3-2*q)},
 cache(path){this.image(path)},
 glowCache:new Map(),
 glow(color){let key=Array.isArray(color)?color.map(v=>Math.round(255*v)).join(','):color,bitmap=this.glowCache.get(key);if(bitmap)return bitmap;
 let v=typeof color==='string'?rgb(color):color,cs=v.map(i=>Math.round(255*i)).join(',');bitmap=document.createElement('canvas');bitmap.width=bitmap.height=60;let ctx=bitmap.getContext('2d'),g=ctx.createRadialGradient(30,30,0,30,30,30);g.addColorStop(0,'rgba(255,252,239,1)');g.addColorStop(.11,'rgba('+cs+',.97)');g.addColorStop(.29,'rgba('+cs+',.65)');g.addColorStop(.58,'rgba('+cs+',.18)');g.addColorStop(1,'rgba('+cs+',0)');ctx.fillStyle=g;ctx.fillRect(0,0,60,60);this.glowCache.set(key,bitmap);return bitmap},
};
function loadFlightArt(){const a=['cockpit','disc-terran','sky-liberty','planet-terran','material-hull','material-rock','material-hull-surface','material-rock-surface'];for(const type of ['terran','ice','desert','gas','volcanic'])a.push('planet-'+type,'disc-'+type);for(const n of new Set(a))Art.cache('art/'+n+'.webp')}
function paintPilot(w,h){
 const ctx=pen,f=flight;if(keys.has('KeyV'))return;
 if(f.view==='cockpit'){let im=Art.image('art/cockpit.webp');if(im){let roll=f.roll*.027;ctx.save();ctx.translate(w/2,h/2);ctx.rotate(roll);ctx.drawImage(im,-w*.513,-h*.518,w*1.026,h*1.036);ctx.restore()}return}
 // The chase ship is rendered in world space, with the same mesh used during docking.
}

let eventsFX=[];
function effect3D(type,pos,size){eventsFX.push({type,pos:pos.slice(),size,age:0,ttl:type==='detonation'?1.18:.55,roll:Math.random()*6})}
function screenEffects(w,h){const g=pen,cx=w*.5,cy=h*.5;
 g.save();g.globalCompositeOperation='screen';
 const sunny=renderer.project(V.add(renderer.cam.eye,V.mul([-.52,.68,-.49],10000)));
 if(sunny.z>0&&sunny.x>-.22&&sunny.x<1.22&&sunny.y>-.25&&sunny.y<1.25){const sx=sunny.x*w,sy=sunny.y*h,sz=.2*h;g.globalAlpha=.42;g.drawImage(Art.glow('#ffe4b0'),sx-sz,sy-sz,sz*2,sz*2);g.globalAlpha=.12;for(let i=0;i<3;i++){let n=.49+i*.42,x=sx+(cx-sx)*n,y=sy+(cy-sy)*n,r=sz*(i+1)*.25;g.drawImage(Art.glow(i%2?'#a3dfff':'#eb9d62'),x-r,y-r,r*2,r*2)}}
 for(let f of eventsFX){const p=renderer.project(f.pos),t=f.age/f.ttl;if(p.z<1||t>1)continue;const s=clamp(f.size*h/(renderer.lens[1]*p.z)*(.5+Math.sin(Math.min(1,t*1.3)*Math.PI*.52)),12,h*.65);let im=Art.glow(f.type==='shield'?'#6eeaff':'#ff883d');
 g.save();g.translate(p.x*w,p.y*h);g.rotate(f.roll+t*.09);g.globalAlpha=(1-t)**.64;g.drawImage(im,-s/2,-s/2,s,s);g.strokeStyle=f.type==='shield'?'#95e9fa':'#ddaf72';g.lineWidth=Math.max(1,s*.009);g.globalAlpha=.4*(1-t);g.beginPath();g.ellipse(0,0,s*(.23+.45*t),s*(.13+.25*t),-.29,0,Math.PI*2);g.stroke();g.restore()}
 g.restore()
}
