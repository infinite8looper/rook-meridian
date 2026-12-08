import {createServer} from 'node:http';
import {createReadStream,realpathSync} from 'node:fs';
import {realpath,stat} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const types={
 '.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css',
 '.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg',
 '.svg':'image/svg+xml','.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav','.m4a':'audio/mp4',
 '.mp4':'video/mp4','.webm':'video/webm','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf'
};

function byteRange(header,size){
 const match=/^bytes=(\d*)-(\d*)$/.exec(header);
 if(!match||(!match[1]&&!match[2]))return null; // Unrecognized or multiple ranges get the whole file.
 const start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]));
 const end=match[1]&&match[2]?Math.min(Number(match[2]),size-1):size-1;
 return {start,end};
}

export function gameServer(directory,walkDirectory){
 const gameRoot=realpathSync(directory),walkRoot=walkDirectory&&realpathSync(walkDirectory);
 return createServer(async(req,res)=>{
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,{Allow:'GET, HEAD'}).end();return}
  try{
   let root=gameRoot,route=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
   if(walkRoot&&route.startsWith('/__walk/')){root=walkRoot;route=route.slice('/__walk'.length)}
   if(route.split('/').some(part=>part.startsWith('.'))){res.writeHead(404).end();return}
   const file=await realpath(path.join(root,route,route.endsWith('/')?'index.html':''));
   if(!file.startsWith(root+path.sep)){res.writeHead(404).end();return}
   const info=await stat(file);
   if(!info.isFile()){res.writeHead(404).end();return}
   const size=info.size,range=byteRange(req.headers.range||'',size);
   const headers={'Content-Type':types[path.extname(file).toLowerCase()]||'application/octet-stream','Accept-Ranges':'bytes','Cache-Control':'no-cache'};
   if(range){
    if(range.start>range.end){res.writeHead(416,{...headers,'Content-Range':'bytes */'+size}).end();return}
    headers['Content-Range']='bytes '+range.start+'-'+range.end+'/'+size;
   }
   headers['Content-Length']=range?range.end-range.start+1:size;
   res.writeHead(range?206:200,headers);
   if(req.method==='HEAD'||!size){res.end();return}
   const stream=createReadStream(file,range||undefined);
   res.on('close',()=>stream.destroy());
   stream.on('error',()=>res.destroy()).pipe(res);
  }catch{if(!res.headersSent)res.writeHead(404);res.end()}
 });
}

if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 const port=Number(process.argv[2]||8080);
 const server=gameServer(process.cwd());
 server.listen(port,'127.0.0.1',()=>console.log('Rook Meridian at http://127.0.0.1:'+server.address().port+'/'));
}
