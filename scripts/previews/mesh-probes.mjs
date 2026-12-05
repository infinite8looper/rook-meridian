// One mesh builder alone in front of the camera, drawn by the game's renderer.
// These recipes compare WebGL with the Canvas back-face cull after a winding
// repair; scripts/audit-mesh-culling.mjs finds the meshes worth a look.
//   node scripts/generate-previews.mjs [--canvas] --only mesh-veil-rotor --output <dir>
const probe=(mesh,eye,size=1,target=[0,0,0],lamp)=>({kind:'meshProbe',mesh,eye,size,target,...(lamp?{lamp}:{})});
export const meshProbes={
 // The sealed rescue capsule, seen from its service hatch and beacon end.
 'mesh-rescue-pod-hatch':probe('Landmarks.rescuePod()',[-2.3,1.8,-3.1],1,[0,0,-.15],[-4,3,-6]),
 'mesh-rescue-pod-nose':probe('Landmarks.rescuePod()',[2.2,1.5,3.1],1,[0,0,.12],[3,2,5]),
 // The intake impeller of the Veil pump, seen from above its blades.
 'mesh-veil-rotor':probe('Landmarks.veilRotor()',[7,15,-13]),
 // The Bellwether ore skip from beneath and from above its open top.
 'mesh-bell-ore-skip-below':probe('Landmarks.bellOreSkip()',[30,-34,-38],140,[0,1,0],[10,-20,-12]),
 'mesh-bell-ore-skip-above':probe('Landmarks.bellOreSkip()',[22,40,-30],140,[0,-4,0]),
 // The Pale Reach rock with the laboratory in its mouth, as the station is drawn.
 'mesh-research-rock':probe(['Landmarks.researchLab(true)','Landmarks.researchLab(false)'],[62,34,-58],24),
 // A torn plate of the Alborada: both of its faces.
 'mesh-alborada-plate':probe('Landmarks.alboradaScrap(16)',[26,22,-30],24),
 // Silt Sound shale from beneath: the undersides of its ledges.
 'mesh-silt-shale':probe('Landmarks.siltShale(3)',[40,-38,50],30,[0,0,0],[10,-20,12]),
 // The Bellwether rock and ore works, looking into the receiving shaft.
 'mesh-bell-ore-shaft':probe(['Landmarks.researchLab(true)','Landmarks.bellOreWorks()'],[26,9,150],60,[0,0,40],[0,10,30]),
 // The torn side plate of a Veil flagship bow, from outside the hull.
 'mesh-veil-fragment':probe('Landmarks.veilFragment("flag bow")',[-62,6,-52],1,[-21,0,-32],[-20,15,-10]),
 // The berth mouth of the Gloaming shelf, from outside.
 'mesh-gloaming-berth':probe('Landmarks.gloamingShell(true)',[70,40,-440],1,[0,0,-150],[20,30,-60]),
 // The engine nozzles of the prison transport, from astern.
 'mesh-prison-transport-nozzles':probe('Landmarks.prisonTransport()',[9,5,-50],6,[0,-.5,-27],[2,4,-12]),
};
