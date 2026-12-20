// Append-only, build-specific notes for the local, rotatable mannequin.
import {createServer} from 'node:http';
import {appendFileSync,existsSync,readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {digest} from './reference-set.mjs';

export function serveLayers(site){
 const files=new Map(['index.html','face.png','rear.png','body.png','body.obj','wardrobe.obj','joints.json']
  .map(name=>[name,readFileSync(join(site,name))]));
 if(existsSync(join(site,'hair.obj')))files.set('hair.obj',readFileSync(join(site,'hair.obj')));
 const index=files.get('index.html');
 const count=index.includes('data-flags="16"')?16:index.includes('data-flags="11"')?11:index.includes('data-flags="10"')?10:9;
 const study=digest(Buffer.concat([...files.values()]));
 // Optional read-only comparison. It never changes the pin namespace.
 if(existsSync(join(site,'check.html')))files.set('check.html',readFileSync(join(site,'check.html')));
 const log=join(site,'..','rook-layers-'+study.slice(0,16)+'.jsonl');
 const comparison=files.has('check.html')?'<a href="check.html" target="_blank" rel="noopener">Compare new angles</a>':'';
 const page=files.get('index.html').toString().replace('<!--CHECK-->',comparison).replace('data-study=""','data-study="'+study+'"');
 const earFrame=page.includes('"ear":[');
 const portraitOnly=page.includes('data-portrait-only');
 const gazeFrame=page.includes('"gaze":[');
 const collarFrame=page.includes('"collar":[');
 const jawFrame=page.includes('"jaw":[');
 function valid(n){
  return n&&n.study===study&&typeof n.text==='string'&&n.text.trim().length&&n.text.length<=2000&&
   (!portraitOnly||(/^face-[1-6]$/.test(n.view)&&['full','gaze','jaw','ear'].includes(n.focus)))&&
   ['art','solid'].includes(n.surface)&&/^(?:body-[1-6]|face-[1-6]|rear-[12])$/.test(n.view)&&
   (['full','left','right','torso','hips','feet'].includes(n.focus)||
    (collarFrame&&n.focus==='collar'&&/^face-[1-6]$/.test(n.view))||
    (((gazeFrame&&n.focus==='gaze')||(earFrame&&n.focus==='ear')||(jawFrame&&n.focus==='jaw'))&&/^face-[12356]$/.test(n.view)))&&Number.isFinite(n.turn)&&
   Number.isFinite(n.zoom)&&n.zoom>=1&&n.zoom<=3&&typeof n.flags==='string'&&n.flags.length===count&&!/[^01]/.test(n.flags)&&
   [n.x,n.y].every(t=>Number.isFinite(t)&&Math.abs(t)<10000);
 }
 const server=createServer(async(req,res)=>{
  const host='127.0.0.1:'+server.address().port,origin='http://'+host;
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Frame-Options','DENY');
  res.setHeader('X-Content-Type-Options','nosniff');
  const send=(code,data)=>res.writeHead(code,{'Content-Type':'application/json'}).end(JSON.stringify(data));
  if(req.headers.host!==host||req.headers.origin&&req.headers.origin!==origin)return send(403,'Local only');
  try{
   const path=new URL(req.url,origin).pathname.slice(1)||'index.html';
   if(path==='notes'){
    if(req.method==='POST'&&req.headers.origin===origin&&req.headers['content-type']==='application/json'){
     let body='';
     req.setEncoding('utf8');
     for await(const part of req){
      body+=part;
      if(body.length>16000)return send(413,'Too long');
     }
     const note=JSON.parse(body);
     if(!valid(note))return send(400,'Check this tab and note');
     appendFileSync(log,JSON.stringify({...note,time:new Date().toISOString()})+'\n',{mode:0o600});
    }else if(req.method!=='GET')return send(403,'Use the local editor');
    return send(200,{study,notes:existsSync(log)?readFileSync(log,'utf8').trim().split('\n').map(s=>JSON.parse(s)):[]});
   }
   if(!['GET','HEAD'].includes(req.method)||!files.has(path))return send(404,'Unknown file');
   const type={png:'image/png',html:'text/html; charset=utf-8',json:'application/json',obj:'text/plain'}[path.split('.').pop()];
   res.writeHead(200,{'Content-Type':type}).end(path==='index.html'?page:files.get(path));
  }catch{if(!res.headersSent)send(400,'Unable to read or save')}
 });
 return {server,log,study};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {server,log}=serveLayers(resolve(process.argv[2]));
 server.listen(Number(process.argv[3]||8982),'127.0.0.1',()=>console.log(server.address(),log));
}
