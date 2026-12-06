/* Navigational references: Gary Dwyer's original system charts, the vanilla
   initialworld.ini lock table, and the shipboard survey in the player guide.
   https://gamefaqs.gamespot.com/pc/913966-freelancer/faqs/23929
   https://swat-portal.com/forum/thread/12456-opening-locked-jumpholes-and-gates/
   https://www.supercheats.com/pc/walkthroughs/freelancer-walkthrough05.txt
   https://freelancer.fandom.com/wiki/Omicron_Beta_system
   https://freelancer.fandom.com/wiki/Omicron_Minor_system
   Classifications describe infrastructure. Course locks do not prevent travel
   in the open-flight adaptation. Keys use ordinary JS alphabetical sort(). */
(() => {
  "use strict";
  const types = {}, details = {};
  // G = constructed gate, H = natural hole, ! = campaign-locked portal.
  // A plus sign identifies a second physical portal of the same type.
  // The optional last two columns are the local hole effects at the named endpoints.
  const routes = `Alaska|New York|G!
Bering|Hamburg|G,H|orange|standard
Bering|Hudson|H|orange|orange
Bering|Texas|G
California|Cortez|G,H|light|light
California|Magellan|G
California|New York|G
California|Texas|H
Cambridge|Leeds|H!
Cambridge|New London|G,H|red|red
Cambridge|Omega-3|G,H!|light|light
Cambridge|Omega-5|H|light|standard
Chugoku|Hokkaido|H|light|light
Chugoku|Honshu|H|light|light
Chugoku|Sigma-13|H!
Chugoku|Tohoku|H!|light|standard
Colorado|Galileo|G,H
Colorado|Kepler|G,H
Colorado|New York|G,H
Cortez|Magellan|H|light|light
Cortez|Manchester|G
Dresden|Frankfurt|H|orange|standard
Dresden|New Berlin|G,H|orange|standard
Dresden|Omega-11|H
Dresden|Stuttgart|H|orange|orange
Dublin|Leeds|H!|red|red
Dublin|New London|G,H|red|red
Edinburgh|Leeds|G,H|red|red
Edinburgh|Tau-31|H|light|light
Frankfurt|Hamburg|H+!
Frankfurt|New Berlin|G
Frankfurt|Sigma-13|G,H|standard|light
Galileo|Kepler|H
Galileo|Shikoku|G,H|standard|light
Hamburg|Hudson|G
Hamburg|New Berlin|G,H
Hokkaido|Kyushu|H|light|light
Hokkaido|New Tokyo|G
Hokkaido|Tohoku|H!|light|standard
Honshu|New Tokyo|G,H|light|standard
Honshu|Sigma-13|G,H|light|light
Honshu|Sigma-19|G,H|light|light
Hudson|Texas|G,H|orange|standard
Kepler|Shikoku|G
Kyushu|New Tokyo|G,H|light|standard
Kyushu|Shikoku|H|light|light
Kyushu|Tau-23|H|light|standard
Kyushu|Tau-29|G
Leeds|Magellan|H!|orange|light
Leeds|Manchester|H|red|red
Leeds|New London|G,H|red|red
Leeds|Tau-31|G
Magellan|Manchester|G,H|light|red
Magellan|New York|G!
Manchester|New London|G
New Berlin|Sigma-13|H!
New Berlin|Stuttgart|G
New Tokyo|Shikoku|G
New York|Texas|G,H
Omega-11|Omega-41|H
Omega-11|Omega-5|H
Omega-11|Omega-7|H|standard|orange
Omega-11|Stuttgart|G,H|standard|orange
Omega-3|Omega-5|H
Omega-3|Omega-7|G
Omega-41|Omega-5|H
Omega-41|Omicron Gamma|H|standard|orange
Omega-41|Omicron Theta|H
Omega-5|Omega-7|H|standard|orange
Omega-7|Stuttgart|G
Omicron Alpha|Omicron Beta|H
Omicron Alpha|Omicron Theta|H|green|green
Omicron Alpha|Tau-37|H|standard|light
Omicron Alpha|Unknown Alpha|H|green|standard
Omicron Beta|Omicron Major|H!
Omicron Beta|Omicron Minor|H!
Omicron Beta|Sigma-19|H|standard|light
Omicron Gamma|Omicron Theta|H
Omicron Gamma|Unknown Gamma|H|green|standard
Omicron Major|Omicron Minor|G!
Omicron Theta|Sigma-17|H|standard|green
Sigma-13|Sigma-17|H|light|standard
Sigma-13|Sigma-19|H|light|light
Sigma-17|Sigma-19|G,H
Tau-23|Tau-29|H
Tau-23|Tau-31|G
Tau-23|Tau-37|H|standard|light
Tau-29|Tau-31|G,H|standard|light`;
  const adapted = {
    "Omicron Beta|Omicron Major":"Open-flight shortcut. The normal Omicron Beta map has no connection to the Dyson sphere.",
    "Omicron Beta|Omicron Minor":"Campaign route consolidated into one map. The original departs from the separate Nomad Lair instance of Omicron Beta."
  };
  const storyNote = {
    "Alaska|New York":"Liberty controls access to Alaska through Zone 21.",
    "Magellan|New York":"The Magellan escape gate is activated during the campaign.",
    "Omicron Major|Omicron Minor":"The Order's passage to the final system uses an alien jump gate."
  };
  for(const row of routes.split('\n')){
    const [a,b,spec,fromA,fromB] = row.split('|');
    const key = [a,b].sort().join('|');
    const portals = [];
    for (const token of spec.split(',')){
      const kind = token[0]==="G"?"gate":"hole";
      if (token.includes('+')) portals.push({kind,restricted:false});
      portals.push({kind,restricted:token.includes('!')});
    }
    const restricted=portals.every(p=>p.restricted);
    const physical=new Set(portals.map(p=>p.kind)).size===2?"both":portals[0].kind;
    const isAdapted=Object.hasOwn(adapted,key);
    types[key]=restricted?'restricted':physical;
    details[key]={physical,portals,restricted,adapted:isAdapted,
      ...(fromA?{holeEffects:{[a]:fromA,[b]:fromB}}:{}),
      restriction:restricted?'campaign':portals.some(p=>p.restricted)?'partial':'open',
      note:adapted[key]||storyNote[key]||''};
  }
  const zoneRows=`New York|Jersey Debris Field|Pittsburgh Debris Field|Detroit Debris Field|Badlands|Area 21
California|Sierra Ice Field|Whitney Ice Field|Tahoe Ice Cloud
Colorado|Silverton Asteroid Field|Copperton Asteroid Field|Cheyenne Asteroid Field|Alamosa Asteroid Field
Texas|North Dallas Debris Field|West Dallas Debris Field|East Dallas Debris Field|South Dallas Debris Field|Pequeña Negra|Grande Negra
New London|Cumbria Asteroid Field|Cornwall Asteroid Field|Southampton Debris Field|Devon Asteroid Field|Somerset Asteroid Field
Manchester|Birmingham Ice Field|North Sheffield Ice Field|South Sheffield Ice Field|Newgate Mine Field
Leeds|West Leeds Smog Cloud|East Leeds Smog Cloud|Stokes Asteroid Field|LD-14 asteroid field
Cambridge|Newcastle Asteroid Field|Cardiff Asteroid Field|Grasmere Ice Cloud|Keswick Ice Cloud
Edinburgh|Islay Ice Cloud|Tain Asteroid Field|Arran Ice Cloud
Dublin|IMG Gold Field|BMM Gold Field|Wager Asteroid Field|Molly Asteroid Field
New Tokyo|Kanto Field|Chiba Field
Shikoku|Saiun Cloud|Shiun Cloud|Keiun Cloud
Kyushu|Hayate Dust Field|Ohka Dust Field|Seiran Dust Cloud
Honshu|Hiyo Cloud|Hiryo Cloud|Chuyu Cloud
Hokkaido|Shiden Cloud|Kayo Cloud|Unyo Cloud|Kyofu
New Berlin|Harzer Feld|Aachener Feld|Ruhrfeld|Saarfeld
Hamburg|Südheide|Alsterfeld|Kieler Feld|Nordheide
Stuttgart|Ostnebel|Westnebel
Frankfurt|Westerwald
Dresden|Giftnebel|Krüger-Lavafeld|Schwefelnebel|Daumann-Lavafeld|Lavafeld
Cortez|Paloma Ice Cloud|Roatan Ice Cloud|Corcovado Ice Field
Magellan|Wendell Ice Field|The Barrier
Kepler|Kuryo Cloud|Denko Cloud|Matsuo Cloud
Galileo|Reppu Cloud|Raiden Cloud|Komatsu Cloud
Bering|Tanner Asteroid Belt
Hudson|Sitka Field|Kenai Field|Wrangell Field
Tau-31|Tau-31 Ice Field
Tau-29|Freeport 6 Ice Field|Nago Hydrocarbon Asteroid Field|Samura Ice Asteroid Field|Oxygen Asteroid Field
Tau-23|Tau-23 Barrier Asteroid Field
Sigma-13|Sigma-13 Crow Nebula|Yanagi Cloud|Yanagi Debris Field
Sigma-19|Hiryu Cloud|Donryu Cloud|Gekku Dust Cloud
Sigma-17|Nemuro Dust Cloud|Kunashir Cloud
Omega-3|Graham Ice Cloud|Burgess Ice Field|Wilkes Ice Field|Coombe Asteroid Field|Roth Asteroid Field
Omega-7|Omega-7 / Walker Cloud|Gubener Feld Cloud|Fürstenfeld Cloud|Ebersfelde Cloud
Omega-5|Hammen Hole
Omega-11|Kraft Fragment|Franke Fragment|Jeschke Fragment|Madsack Fragment|Abyss|Von Rohe Belt
Tau-37|Malwinen Cloud|Bermejo Cloud|Torres Ice Crystal Field
Omega-41|Planetary Fragments Field
Omicron Beta|Omicron Beta Edge Nebula
Omicron Theta|Sabana Fragments|Napo Cloud|Amarus Cloud|Orinoco Cloud
Omicron Alpha|Mahon Dust Cloud|Alborada Junkyard|Siniestra Cloud
Omicron Gamma|Cella Dor|Tripoli Shipyard
Alaska|Prison Station Mitchell|Juneau Shipyard
Chugoku|Okamura Cloud|Kyoto Base
Tohoku|Takase's Arch|Ryuku Base
Unknown Alpha|Nomad jump hole
Unknown Gamma|Primus|Gammu
Omicron Minor|Toledo|Alien Jump Gate
Omicron Major|Dyson Sphere|Hypergate`;
  const landmarks=Object.fromEntries(zoneRows.split('\n').map(line=>{
    const [system,...names]=line.split('|');
    return [system,names];
  }));
  // These identify well-attested hazards only. Fields omitted from this list
  // can still supply the ordinary local mining and traffic environment.
  const hazards={
    "New York":[["Zone 21","mines"],["Badlands","radiation"]],
    Manchester:[["Newgate Mine Field","mines"]],Hokkaido:[["Kyofu","radiation"],["Kayo Cloud","sensor interference"]],
    "Omega-7":[["Walker Cloud","volatile gas"]],"Omega-11":[["Abgrund","radiation"]],
    "Omega-41":[["Neutron star","radiation"]],"Unknown Alpha":[["Unmarked radiation zone","radiation"]]
  };
  globalThis.PassageTypes=Object.freeze(types);
  globalThis.PassageDetails=Object.freeze(details);
  globalThis.NavigationSurvey=Object.freeze({landmarks,hazards});
})();
