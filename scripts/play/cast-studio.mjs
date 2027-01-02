/* A resident browser for reviewing acted scenes. The page is the real game.
   node scripts/play/cast-studio.mjs --port 8790 --output <dir> [--canvas]
   POST /eval with page source returns its JSON value, GET /reload picks up
   edited source files, GET /quit stops the browser. See cast-film.mjs. */
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {runPlay} from '../play-driver.mjs';

const {values:o}=parseArgs({options:{port:{type:'string',default:'8790'},output:{type:'string'},canvas:{type:'boolean'},width:{type:'string',default:'1280'},height:{type:'string',default:'720'},hours:{type:'string',default:'12'}}});
const helpers=fileURLToPath(new URL('cast-scenes-page.js',import.meta.url));
await runPlay(async play=>{
 const prepare=async()=>{
  await play.waitFor('typeof stairsTalk==="object"&&typeof renderer==="object"&&!!renderer',60000);
  await play.evaluate(await readFile(helpers,'utf8')+';0');
 };
 await prepare();
 await new Promise((stop,fail)=>{
  const server=createServer(async(q,s)=>{
   try{
    let body='';for await(const chunk of q)body+=chunk;
    if(q.url==='/quit'){s.end('bye');server.close();stop();return}
    if(q.url==='/reload'){await play.evaluate('location.reload()').catch(()=>{});await play.wait(600);await prepare();s.end('reloaded');return}
    const value=await play.evaluate(body);
    s.setHeader('content-type','application/json');s.end(JSON.stringify({value}));
   }catch(error){s.statusCode=500;s.end(JSON.stringify({error:String(error.message).slice(0,2000)}))}
  });
  server.on('error',fail);server.listen(Number(o.port),'127.0.0.1',()=>console.log('studio on '+o.port));
 });
},{name:'cast-studio',output:o.output,canvas:o.canvas,width:o.width,height:o.height,maxSeconds:Number(o.hours)*3600,quiet:true});
