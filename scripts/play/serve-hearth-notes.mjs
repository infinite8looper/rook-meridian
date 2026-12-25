#!/usr/bin/env node
// Local review only. Serve just the fitting sheets and their own notes.
// Never expose the working tree, pilot saves or notes from other studies.
import {createServer} from 'node:http';
import {readFileSync,writeFileSync,mkdirSync,renameSync,createReadStream,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {homedir} from 'node:os';
import {pathToFileURL} from 'node:url';
import {digest} from './reference-set.mjs';
import {reviewFrames,fittingHTML} from './hearth-neutral-page.mjs';

export function reviewServer(site,directory){
 const manifest=readFileSync(join(site,'neutral.json'));
 const data=JSON.parse(manifest),{ids,angles,framing}=data;
 const hashes=reviewFrames(site,data),id=digest(manifest).slice(0,16);
 const frame=n=>hashes['still-'+n.role+'-'+n.angle+'-'+n.crop+'.png'];
 // Upgrade the archived editor in memory. Leave the private originals intact.
 const page=data.reference?readFileSync(join(site,'neutral.html'),'utf8'):fittingHTML(manifest,hashes);
 const html=page.replace('data-store="browser"','data-store="disk"');
 mkdirSync(directory,{recursive:true,mode:0o700});
 const filename=join(directory,'hearth-'+id+'.json');
 const read=()=>existsSync(filename)?JSON.parse(readFileSync(filename)):
   {study:id,revision:0,ids,notes:[]};
 const files=new Map([['assets/art/hearth-bar-cast.webp','image/webp'],['assets/art/arrival-faces.webp','image/webp']]);
 if(existsSync(join(site,'inspect.html'))&&existsSync(join(site,'report.json'))){
   files.set('inspect.html','text/html; charset=utf-8');
   files.set('report.json','application/json');
 }
 for(const role of Object.keys(ids))for(const angle of Object.keys(angles))for(const crop of Object.keys(framing)){
   files.set('still-'+role+'-'+angle+'-'+crop+'.png','image/png');
 }
 const valid=n=>n&&typeof n.id==='string'&&/^[a-z0-9-]{1,64}$/i.test(n.id)&&
   Object.hasOwn(ids,n.role)&&ids[n.role]===n.fit&&Object.hasOwn(angles,n.angle)&&Object.hasOwn(framing,n.crop)&&
   (n.render===undefined||n.render===frame(n))&&
   [n.x,n.y].every(v=>Number.isFinite(v)&&v>=0&&v<=1)&&
   ['keep','change','question'].includes(n.kind)&&typeof n.text==='string'&&n.text.trim()&&n.text.length<=3000&&
   typeof n.part==='string'&&n.part.length<=90;
 const server=createServer(async(req,res)=>{
   const host='127.0.0.1:'+server.address().port;
   res.setHeader('X-Content-Type-Options','nosniff');
   res.setHeader('X-Frame-Options','DENY');
   res.setHeader('Cache-Control','no-store');
   const send=(code,data)=>res.writeHead(code,{'Content-Type':'application/json'}).end(JSON.stringify(data));
   if(req.headers.host!==host||req.headers.origin&&req.headers.origin!=='http://'+host)return send(403,'Local only');
   try{
     const url=new URL(req.url,'http://'+host),path=url.pathname.slice(1);
     if(path==='notes'){
       if(req.method==='GET')return send(200,read());
       if(req.method!=='PUT'||req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return send(403,'Use the local editor');
       let data='';
       req.setEncoding('utf8');
       for await(const chunk of req){
         data+=chunk;
         if(data.length>2000000)return send(413,'Export a backup first');
       }
       const {study,revision,notes}=JSON.parse(data);
       if(!Array.isArray(notes)||!notes.every(valid)||new Set(notes.map(n=>n.id)).size!==notes.length)return send(400,'Invalid note');
       const current=read();
       if(study!==id||revision!==current.revision)return send(409,'Refresh this review');
       // Never infer a render from the current server for a pin from another
       // tab. Older notes can survive unchanged in their original study.
       const previous=new Map(current.notes.map(n=>[n.id,n]));
       for(const n of notes){
         const prior=previous.get(n.id);
         if(prior&&(prior.role!==n.role||prior.crop!==n.crop||prior.angle!==n.angle))return send(409,'The pin belongs to a different image');
         if(frame(n)&&!n.render&&(!prior||prior.render))return send(409,'Reload the review before adding pins');
       }
       const next={study:id,revision:revision+1,ids,updated:new Date().toISOString(),notes};
       writeFileSync(filename+'.tmp',JSON.stringify(next,null,2)+'\n',{mode:0o600});
       renameSync(filename+'.tmp',filename);
       return send(200,next);
     }
     if(!['GET','HEAD'].includes(req.method))return send(405,'Read only');
     if(!path||path==='neutral.html'){
       res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html);return;
     }
     if(path==='neutral.json')return res.writeHead(200,{'Content-Type':'application/json'}).end(manifest);
     if(!files.has(path)||!existsSync(join(site,path)))return send(404,'No such image');
     // Serve the same bytes we checked, even if a generator replaces the file.
     const requested=url.searchParams.get('render');
     if(requested!==null&&requested!==hashes[path])return send(409,'This tab is for a different image.');
     if(hashes[path]){
       const bytes=readFileSync(join(site,path));
       if(digest(bytes)!==hashes[path])return send(409,'This image has changed. Open its new review.');
       return res.writeHead(200,{'Content-Type':files.get(path)}).end(bytes);
     }
     res.writeHead(200,{'Content-Type':files.get(path)});
     createReadStream(join(site,path)).on('error',()=>res.destroy()).pipe(res);
   }catch(error){send(error instanceof SyntaxError?400:500,'Could not read or save review')}
 });
 return {server,filename};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [site,port='8947',directory=join(homedir(),'Library','Application Support','Rook Meridian','Reviews')]=process.argv.slice(2);
 if(!site)throw Error('Usage: node scripts/play/serve-hearth-notes.mjs <neutral study> [port] [notes directory]');
 const {server,filename}=reviewServer(resolve(site),directory);
 server.listen(Number(port),'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/\n'+filename));
}
