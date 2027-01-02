/* Presentation aliases only: canonical save IDs and route graph remain compatible. */
globalThis.DisplayNames=(()=>{
 const systems=['Meridian','Sunward','Red Mesa','Cinder Reach','Frostline','Crownwell','Ironmere','Scholar’s Reach','Greyhaven','Greenwater','Highfell','Hoshin','Four Winds','Azure Coast','Heartwater','Winter Lotus','Westward Isles','Silent Arch','Eisenmark','Tidehaven','Forge Vale','Copperfield','Ashenwald','Far Passage','Northwake','Wayfarer','Solstice','Aster','Lens Reach','Rift-3','Rift-5','Rift-7','Rift-11','Rift-41','Veil-13','Veil-17','Veil-19','Drift-23','Drift-29','Drift-31','Drift-37','Hollow Dawn','Hollow Dusk','Hollow Crown','Hollow Lantern','Uncharted Dawn','Uncharted Crown','Choir Verge','Choir Heart'];
 const map={'Sirius':'Meridian','SIRIUS':'MERIDIAN','Liberty':'Concord','Bretonia':'Crown League','Kusari':'Jade Compact','Rheinland':'Iron Directorate','Manhattan':'Hearth','Pittsburgh':'Foundry','Newark Station':'Waystation Nine','Freeport 7':'Haven Seven','The Order':'The Vigil','Nomads':'The Choir','Nomad':'Choir','Cardamine':'Nightbloom'};
 Universe.systems.forEach((s,i)=>map[s.name]=systems[i]||'Reach '+(i+1));
 const factions=['Concord Patrol','Crown Constabulary','Jade Peacekeepers','Directorate Watch','Free Settlers','Transit Union','Broken Oath','Worldseed','Helix Medical','Stonecutters Guild','Red Serpents','Exiles','Lattice Systems','Celestial Retreats','Basalt Extraction','Forgeworks','Ash Legion','Briar Front','Crown Industrial','Green Covenant','The Unbound','Federal Carriers','Lane Cutters','Golden Petals','Voidwrights','Cloud Harvesters','Hoshin Combine','Prism Instruments','Agrarian League','Frontier Exchange','Warrant Guild','Meridian Commerce','Reclaim Services','Scrappers','Threshold Freight','Veiled Hand','Longhaul Union','Privateers','Castaways','Workers Front','Automata','Wayward Kin','Jade Fleet','Crown Admiralty','Directorate Fleet','Concord Navy','Concord Intelligence','The Vigil','The Choir','Cultured Harvest'];
 Universe.factions.forEach((name,i)=>map[name]=factions[i]||'Frontier Assembly '+(i+1));
 const first=['Amber','Slate','Lantern','Brass','Juniper','Silver','Cedar','Cobalt','Ember','Ivory','Sable','Copper','Willow','Glass','Pale','Golden','Crimson','Quiet','Verdant','Indigo'];
 const last=['Reach','Harbor','Crossing','Landing','Spire','Rest','Anchor','Gate','Hollow','Beacon','Cairn','Watch','Basin','Quay','Loom','Crown','Shelter','Step','Hearth','Sound'];
 let n=0;for(const s of Universe.systems)for(const port of s.ports||[]){if(map[port.name])continue;map[port.name]=first[n%first.length]+' '+last[Math.floor(n/first.length)%last.length]+(port.type==='planet'?'':/battleship/i.test(port.name)?' Command':/shipyard/i.test(port.name)?' Shipyard':' Station');n++}
 map['Battleship Wager']='Battleship Wager';
 // The naval prison once drew Juniper, a name four friendlier ports share.
 map['Prison Station Mitchell']='Thornwall Station';map.Mitchell='Thornwall';
 // Olin's recordings and portrait keep their first name. He is no relation to Kez.
 map['Olin Marr']='Olin Pruett';
 // Jori Olt's sister once shared a name with the girl from Haven.
 map['Mina Olt']='Agnes Olt';
 // These can turn up long before Hasumi says who the Choir are.
 map['Choir Seed']='Twelve-Note Seed';map['Choir resonators']='Unlicensed resonators';map['Choir contact notebooks']='Interpreter’s contact notebooks';
 map['Omicron Beta Edge Nebula']='Gloaming Shelf';
 map['Mahon Dust Cloud']='Silt Sound';
 map['Barrera Passage']='Sable Passage';
 map.Willard=map['Willard Research Station'].replace(/ Station$/,'');
 map.Silverton='Brasswater';
 map.Pueblo=map['Pueblo Station'].replace(/ Station$/,'');
 // Kez came off the Haven boats, before anyone learns his name.
 map['Freeport survivor']='Haven survivor';
 // Several navigation headers arrive here already capitalized by the flight UI.
 for(const [name,alias] of Object.entries(map))map[name.toUpperCase()]=alias.toUpperCase();
 const pattern=new RegExp('\\b(?:([Aa]n?|AN) )?('+Object.keys(map).sort((a,b)=>b.length-a.length).map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?!\\w)','g');
 const text=s=>Registry.text(String(s??'')).replace(pattern,(all,article,key)=>{
  if(!article)return map[key];
  // The article follows the new name: a Rheinland warship, an Iron Directorate one.
  const vowel=/^[aeiou]/i.test(map[key])&&!/^(?:uni[^nm]|eu|one\b|us[aeu])/i.test(map[key]),n=map[key].length>1&&map[key]===map[key].toUpperCase()?'N':'n';
  return article[0]+(vowel?n:'')+' '+map[key];
 });
 function rewrite(root){if(root.nodeType===3){const value=text(root.nodeValue);if(value!==root.nodeValue)root.nodeValue=value;return}for(const child of root.childNodes||[])rewrite(child)}
 function translate(records){
  for(const r of records){
   if(r.type==='characterData')rewrite(r.target);
   else for(const node of r.addedNodes)rewrite(node);
  }
 }
 let observer;
 if(typeof MutationObserver!=='undefined'){
  observer=new MutationObserver(translate);
  observer.observe(document.getElementById('ui'),{childList:true,subtree:true,characterData:true});
 }
 // Read the same names the player will see when sizing panels mid-frame.
 function flush(){if(observer)translate(observer.takeRecords())}
 return {text,map,flush};
})();
