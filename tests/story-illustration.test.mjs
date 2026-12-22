import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

test('painted room conversations use the full frame and keep separate ticket and gallery views',()=>{
 const run=game();
 const rows=run(`(()=>{
   p=newPilot('classic');mountViewer=()=>{};AudioDeck.speak=()=>{};
   ui.classList.add=(...names)=>{ui.className+=' '+names.join(' ')};
   const rows=[];
   for(const [chapter,idx,name,room,key] of [
     [5,0,'wager','offer','announce'],[5,0,'wager','offer','offer'],
     [5,2,'wager','winner','fix'],[5,4,'bell','mine','question'],[5,7,'bell','home','knock'],
     [8,0,'arch','map','sheet'],[8,3,'arch','chamber','hall'],[8,3,'arch','chamber','take'],
     [10,0,'rescue','brief','proof'],[10,3,'rescue','roster','choose'],
     [10,7,'rescue','ward','alarm'],[10,10,'rescue','report','hand']
   ]){
     const s=allStory()[chapter].steps[idx];
     p.chapter=chapter;p.system=s.system||allStory()[chapter].system;p.port=s.targetName;
     p.mission={source:'story',index:chapter,n:0,step:idx,system:p.system,wagerRevision:4};
     spawnLocal();
     const lines={wager:wagerLines,bell:bellLines,arch:archLines,rescue:rescueLines}[name](room);
     if(!lines.includes(key))throw Error(key);
     p.mission[name+'Line']=name==='rescue'?key:lines.indexOf(key);
     ({wager:showWagerRoom,bell:showBellRoom,arch:showArchRoom,rescue:showPresidentialRoom})[name]();
     rows.push([key,storyBackdrop,ui.className]);
   }
   return rows;
 })()`);
 for(const [key,art,classes] of rows){
   assert.equal(classes.includes('story-illustration'),key!=='proof',key);
   assert.equal(classes.includes('arch-audience'),art==='arch-audience',key);
   assert.equal(classes.includes('hollis-route'),key==='fix',key);
 }
});

test('Hollis’s ink tracks the fractional size of the painted chart on a landscape phone',()=>{
 const run=game();
 const error=run(`(()=>{
   const sheet={style:{}},width=306.72,height=width*9/16;
   backdrop.querySelector=()=>({querySelector:()=>sheet,getBoundingClientRect:()=>({width,height})});
   globalThis.getComputedStyle=()=>({backgroundPositionX:'50%'});
   fitHollisChart();
   const matrix=sheet.style.transform.slice(9,-1).split(',').map(Number);
   const s=width/1672;
   return Math.max(...[[0,0,865,512],[450,0,1217,427],[450,174,1213,581],[0,174,868,672]].map(([u,v,x,y])=>{
     const row=k=>u*matrix[k]+v*matrix[4+k]+matrix[12+k];
     return Math.hypot(row(0)/row(3)-x*s,row(1)/row(3)-y*s-(height-941*s)/2);
   }));
 })()`);
 assert.ok(error<1e-8,String(error));
});
