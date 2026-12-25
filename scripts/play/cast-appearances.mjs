// Read-only inventory. Run from the repository with node scripts/play/cast-appearances.mjs.
// Uses a disposable VM pilot. Do not count a radio call or an initial as a new face.
import {game} from '../game-vm.mjs';
import {actorId,scenes} from './cast-gallery.mjs';

function inventory(){
 const campaigns={};
 for(const [id,chapters] of Object.entries({register:Story,classic:ClassicStory})){
  const speakers=Object.create(null);
  for(const chapter of chapters)for(const cue of [...chapter.scenes,...chapter.outro]){
   cinema={frames:[cue],index:0,chapter,number:chapter.number,location:chapter.location,title:chapter.title};
   showCine();
   const row=speakers[cue.speaker]??={cues:0,portraits:0};
   row.cues++;
   if(ui.innerHTML.includes('class="portrait"'))row.portraits++;
  }
  campaigns[id]=speakers;
 }
 const rooms=[];
 for(const system of Universe.systems)for(const port of system.ports||[]){
  const room=residentRoomAt(system.name,port.name);
  if(!room?.people)continue;
  rooms.push({system:system.name,port:port.name,
   residents:Array.from(room.byId.values(),({id,name,role})=>({id,name,role}))});
 }
 const residents=rooms.flatMap(r=>r.residents);
 const names=['Mair Bell','Els Venn','Rika Mohn','Kojo Vale'].map(name=>
  ({name,registry:Registry.text(name),shown:DisplayNames.text(name)}));
 return {campaigns,names,counts:{rooms:rooms.length,rows:residents.length,
  names:new Set(residents.map(p=>p.name)).size,ids:new Set(residents.map(p=>p.id)).size},rooms};
}
const actors=Object.values(scenes).flat().map(actorId);
const gallery={rooms:Object.keys(scenes).length,appearances:actors.length,people:new Set(actors).size};
const {rooms,...data}=game()('('+inventory.toString()+')()');
console.log(JSON.stringify({gallery,...data,...(process.argv.includes('--residents')?{rooms}:{})},null,2));
