/* A sheet of faces from the resident browser in cast-studio.mjs. Pass a JSON
   list of castStudio.portrait arguments: node cast-portraits.mjs out.jpg '[["rook",{"smile":0.4},{"from":0.4}]]' */
import {execFileSync} from 'node:child_process';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
const [out,list,cols='4',port='8790']=process.argv.slice(2),rows=JSON.parse(list),dir=await mkdtemp(path.join(tmpdir(),'cast-'));
const page=async body=>{const r=await(await fetch('http://127.0.0.1:'+port+'/eval',{method:'POST',body})).json();if(r.error)throw Error(r.error);return r.value};
await page('motorCast.preload();motorCast.preload(["porter","medic","guard","port-watch"]);hearthSeated.preload();storyCast.roles.forEach(storyCast.preload);(async()=>{for(let i=0;i<300&&(motorCast.loading()||!hearthSeated.ready()||!storyCast.roles.every(storyCast.ready));i++)await new Promise(r=>setTimeout(r,100))})()');
for(const [i,row] of rows.entries())await writeFile(path.join(dir,String(i).padStart(3,'0')+'.jpg'),Buffer.from(await page('castStudio.portrait(...'+JSON.stringify(row)+')'),'base64'));
execFileSync('ffmpeg',['-v','error','-y','-i',path.join(dir,'%03d.jpg'),'-vf','tile='+cols+'x'+Math.ceil(rows.length/cols)+':padding=4','-frames:v','1','-q:v','2',out]);
await rm(dir,{recursive:true});
