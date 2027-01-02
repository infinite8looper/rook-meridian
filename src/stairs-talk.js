'use strict';
// Conversations at the foot of the Hearth service stairs. Silas Lonner stops
// Rook on the bottom step, and later the equipment clerk sits him down on the
// same treads. Weeks afterwards a patrol officer walks out onto the apron
// beside them, and Kade steps in front of him. Marks are metres in the stair's own frame: x to the
// right of the picture, y up and z out over the deck.
const stairsTalk=(()=>{
 const {smooth,swell,glance,mix,speech,step}=windowBooth.acting;
 const ankle=.115,set=serviceStairs,world=q=>set.toWorld(q),turned=q=>V.sub(world(q),world([0,0,0]));
 const names={'Elias Rook':'rook','Equipment clerk':'witness','Silas Lonner':'lonner',Kade:'kade','Concord patrol officer':'officer','Freeport survivor':'kez'};
 const rooms={pad:['rook','lonner'],after:['rook','lonner'],witness:['rook','witness'],officer:['kade','officer','rook','kez'],kez:['kade','rook','kez']};
 // A hand is a wrist mark, the way its fingers run, the way its palm looks
 // and the mark that its elbow swings toward.
 const hand=(wrist,fingers,palm,elbow)=>({wrist,fingers,palm,elbow});
 const blocking={
  witness:{
   rook:{belt:[-.50,.545,-.40],face:[.34,1],chest:[-.34,.03],feet:[[-.30,ankle,.27],[-.72,ankle,.17]],phase:.11,
    right:hand([-.60,.62,.06],[.30,-.62,.72],[.45,-.80,-.20],[-.92,.62,-.18]),
    left:hand([-.20,.61,.02],[-.42,-.60,.68],[-.45,-.82,-.10],[.04,.66,-.24])},
   witness:{belt:[.44,.545,-.40],face:[-.42,1],chest:[-.30,-.02],feet:[[.64,ankle,.16],[.24,ankle,.24]],phase:.63,
    right:hand([.20,.63,.03],[-.10,-.55,.80],[.30,-.86,-.30],[-.02,.68,-.25]),
    left:hand([.62,.63,.02],[-.34,-.52,.78],[-.30,-.90,-.24],[.86,.68,-.26])}
  },
  talk:{
   rook:{belt:[.74,1.085,-.20],face:[.62,1],chest:[-.26,.03],feet:[[.90,ankle,.20],[.62,.19+ankle,-.16]],phase:.11,
    right:hand([.47,.93,.07],[.06,-1,.16],[1,.06,.05],[.43,1.17,-.10]),
    left:hand([1.245,1.212,-.07],[.06,-.52,.85],[.10,-.85,-.50],[1.17,1.26,-.34])},
   lonner:{belt:[1.66,.885,.58],face:[-1,.34],chest:[-.17,-.03],feet:[[1.62,ankle,.74],[1.54,ankle,.44]],phase:.41,
    right:hand([1.38,1.10,.36],[-.55,.60,-.30],[-.35,.40,-.80],[1.60,1.00,.20]),
    left:hand([1.40,1.17,.70],[-.42,.42,-.80],[.86,.30,-.35],[1.70,1.00,.94])}
  },
  apron:{
   kade:{belt:[2.28,.915,1.98],face:[1,-.22],chest:[-.03,-.02],feet:[[2.10,ankle,1.84],[2.26,ankle,2.18]],phase:.26,
    right:hand([2.36,.90,2.30],[.10,-1,.02],[-.10,0,-1],[2.12,1.10,2.36]),
    left:hand([2.40,.90,1.70],[.10,-1,.02],[-.10,0,1],[2.16,1.10,1.62])},
   officer:{belt:[3.50,.925,1.72],face:[-1,.32],chest:[.01,.01],feet:[[3.52,ankle,1.90],[3.46,ankle,1.56]],phase:.47,
    right:hand([3.36,.92,1.42],[-.08,-1,.03],[-.10,0,1],[3.58,1.12,1.36]),
    left:hand([3.48,.92,2.04],[-.08,-1,.03],[-.10,0,-1],[3.66,1.12,2.06])}
  }
 };
 // Kez is down beside the ladder. His head lies toward it and Rook kneels
 // at his shoulder. A foot behind a kneeling pilot rests on its laces.
 const tucked=V.basis(0,-1.15,0);
 const down={
  kez:{belt:[1.45,.16,3.08],face:[0,1],flat:[2.38,.165,3.08],chest:[0,0],feet:[[2.245,.090,2.95],[2.215,.090,3.25]],ankles:[V.basis(-.42),V.basis(.55)],phase:.72,
   right:hand([1.30,.060,3.43],[.50,-.02,.80],[0,1,.05],[1.02,.06,3.52]),
   left:hand([1.36,.335,3.00],[.28,-.10,.90],[0,-1,-.10],[1.16,.12,2.74])},
  rook:{belt:[.99,.47,2.42],face:[-.06,1],chest:[-.72,.02],feet:[[1.20,ankle,2.72],[.86,.075,2.22]],ankles:[V.basis(),tucked],phase:.11,
   right:hand([.83,.41,2.87],[.12,-.42,.90],[.05,-.90,-.40],[.56,.70,2.66]),
   left:hand([1.17,.41,2.93],[-.14,-.30,.94],[0,-1,-.25],[1.46,.66,2.62])}
 };
 blocking.care={...down,kade:blocking.apron.kade,officer:blocking.apron.officer};
 blocking.fallen={...down,
  kade:{belt:[2.20,.915,2.02],face:[-.50,.86],chest:[-.05,.02],feet:[[2.34,ankle,2.10],[2.08,ankle,1.96]],phase:.26,
   right:hand([1.98,.90,2.06],[.04,-1,.08],[.60,0,.10],[1.96,1.12,1.86]),
   left:hand([2.40,.90,2.24],[.04,-1,.06],[-.60,0,-.10],[2.48,1.12,2.06])}};
 blocking.stone={kez:down.kez,
  rook:{...down.rook,belt:[.99,.50,2.42],face:[.42,.90],chest:[-.26,.02],
   right:hand([.86,.52,2.78],[.30,-.40,.86],[.20,-.90,-.30],[.62,.72,2.50]),
   left:hand([1.36,.62,2.74],[.80,.10,.44],[-.10,.98,-.10],[1.40,.66,2.42])},
  kade:{belt:[1.98,.52,2.42],face:[-.86,.50],chest:[-.22,.02],feet:[[1.66,ankle,2.62],[2.26,.080,2.24]],ankles:[V.basis(),tucked],phase:.26,
   right:hand([1.70,.60,2.36],[-.75,-.30,.40],[.10,-.90,.20],[2.00,.78,2.12]),
   left:hand([1.64,.64,2.66],[-.72,-.42,.36],[-.15,-.95,-.10],[1.98,.72,2.80])}};
 const eyes={rook:{witness:[-.44,1.20,-.20],talk:[.90,1.70,.06],care:[.98,1.05,2.96],fallen:[.98,1.05,2.96],stone:[1.05,1.18,2.68],wait:[1.06,1.67,2.48],kez:[1.06,1.67,2.48],offered:[1.06,1.67,2.48]},kez:{care:[.76,.30,3.08],fallen:[.76,.30,3.08],stone:[.76,.30,3.08],kez:[1.94,1.66,2.72],offered:[1.94,1.66,2.72]},witness:[.38,1.18,-.20],lonner:[1.50,1.60,.52],kade:{apron:[2.38,1.64,1.96],care:[2.38,1.64,1.96],fallen:[2.14,1.64,2.12],wait:[2.14,1.64,2.12],stone:[1.82,1.20,2.52]},officer:[3.38,1.68,1.74]};
 const places={paper:[.02,.74,.12],deck:[-.2,.02,1.5],cart:[-3.2,.9,1.6],door:[-2.4,1.3,-1.0],bay:[-3.5,1.4,3.0],hands:[-.30,.60,.15],
  shoes:[1.6,.05,.5],wrist:[1.42,1.17,.68],stair:[.2,2.3,-2.4],ship:[4.5,1.7,1.0],apron:[3.4,1.35,4.0],ward:[-1.6,2.0,-2.6],kez:[.90,.32,3.05],pilot:[.98,1.05,2.90],ground:[2.6,.05,2.4],body:[3.5,.15,2.0],neck:[.92,.30,3.06],knee:[1.14,.04,2.72],palm:[1.44,.66,2.78],far:[4.6,1.5,4.2],burn:[1.74,1.12,2.72],gift:[1.60,1.12,2.62],rung:[.0,.86,2.90],boats:[-3,1.5,-2],lining:[1.92,1.18,2.84],ticket:[1.50,1.29,2.84]};
 const [easy,man,cart]=ashbyRooms.witness.map(line=>line[1]);
 const [halt,medic,custody,orders,shotHim,trained,named,badlands,wing]=departureTalk.officer.map(line=>line[1]);
 const [bag,bench,coat,brake,lining,blame,tailor]=departureTalk.witness.map(line=>line[1]);
 const [askShip,rung,askBuyer,ticket,lighter]=['ledgerQuestion','ledgerAnswer','buyerQuestion','buyerAnswer','milo'].map(key=>departureTalk[key][1]);
 const [call,silas,bed,wrist]=ashbyRooms.pad.map(line=>line[1]),wait=ashbyRooms.after[1][1];
 const {faces,windows}=ashbyQuestions;
 // A pose cue blends one hand to another mark and back, on the words.
 const nape=hand([-.545,1.115,-.40],[.30,.78,-.30],[.10,-.10,1],[-.86,1.10,-.22]);
 const cues={
  [easy]:{shot:[['two',0],['witness',2.45]],look:{witness:[[0,'rook'],[1.2,'hands'],[1.85,'rook'],[5.1,'deck'],[5.6,'rook']],rook:[[0,'deck'],[1.05,'witness'],[3.1,'deck'],[4.5,'witness']]},
   nod:{witness:[[.15,.4,.6,1.0,.05],[.95,1.25,1.5,1.9,-.06],[3.0,3.3,3.5,4.0,-.045],[4.75,5.0,5.3,5.8,-.06]],rook:[[.2,.8,1.6,2.6,-.10],[5.0,5.4,5.8,6.4,.05]]},
   brow:{witness:[[.1,.4,1.5,2.2,.55],[2.6,3.0,3.8,4.4,-.35],[4.5,4.8,5.8,6.8,.75]],rook:[[0,.3,2.4,3.2,-.75],[4.6,5.0,6.4,7.6,.6]]},
   smile:{witness:[[.1,.5,1.8,2.6,.45],[4.6,5.2,6.8,8.4,.75]],rook:[[5.3,5.9,7.4,9,.45]]},lean:{witness:[[.0,.6,2.0,3.0,-.05]],rook:[[0,.2,3,4.4,-.05]]},
   pose:[['rook','right',nape,[-1,-.5,4.6,5.7],[.04,.06,.14]],['witness','left',hand([.50,.80,.16],[-.72,.10,.62],[-.10,-1,.10],[.80,.72,-.16]),[1.0,1.35,1.75,2.4]]]},
  [man]:{shot:[['rook',0],['two',3.45]],look:{rook:[[0,'witness'],[.55,'deck'],[1.5,'door'],[2.5,'witness'],[3.9,'door'],[4.4,'witness']],witness:[[0,'rook'],[4.1,'door'],[4.9,'rook']]},
   nod:{rook:[[.6,.85,1.0,1.4,-.05],[1.75,2.0,2.2,2.6,-.045],[3.6,3.85,4.1,4.6,.05]],witness:[[1.3,1.6,1.8,2.3,-.045],[2.7,3.0,3.2,3.7,-.04]]},
   brow:{rook:[[.3,.8,2.8,3.4,-.55],[3.5,3.8,4.6,5.8,.85]],witness:[[1.6,2.1,3.4,4.2,-.35],[3.6,4.0,5.2,6.6,.5]]},lean:{rook:[[3.4,3.9,4.8,6,-.06]]},
   pose:[['rook','right',hand([-.70,.86,.24],[-.86,.22,.46],[.20,-.35,.90],[-.98,.76,-.10]),[1.55,2.05,2.9,3.6]]]},
  [cart]:{shot:[['witness',0],['two',4.86]],look:{witness:[[0,'rook'],[.75,'cart'],[2.3,'rook'],[2.5,'cart'],[3.2,'rook'],[4.95,'paper'],[5.9,'rook']],rook:[[0,'witness'],[1.2,'cart'],[2.9,'witness'],[5.3,'paper'],[6.7,'witness'],[7.4,'paper']]},
   nod:{witness:[[.6,.9,1.1,1.6,-.05],[2.0,2.25,2.4,2.8,-.045],[3.6,3.85,4.1,4.6,.06],[5.8,6.1,6.3,6.8,-.05]],rook:[[2.4,2.7,2.9,3.4,-.045],[5.6,6.0,6.6,7.6,-.05]]},
   brow:{witness:[[1.9,2.3,2.9,3.5,-.45],[3.5,3.8,4.5,5.1,.7],[5.6,6.0,6.8,8,.35]],rook:[[1.0,1.5,3.0,3.8,-.4],[3.8,4.2,5.0,5.8,-.6],[5.9,6.3,7.4,9,.55]]},
   smile:{witness:[[5.4,6.0,7.2,9,.4]]},lean:{witness:[[5.0,5.7,6.6,7.6,-.045]],rook:[[5.4,6.0,8,10,-.04]]},
   pose:[['witness','left',hand([.52,.90,.26],[-.62,.16,.72],[-.25,.92,.20],[.80,.76,-.12]),[.85,1.25,2.4,3.1]],
    ['witness','right',hand([.13,.80,.14],[-.88,-.12,.42],[.30,-.05,.95],[.14,.72,-.22]),[4.95,5.65,6.75,7.7]],
    ['rook','left',hand([-.13,.78,.16],[.90,-.06,.40],[-.30,-.05,.95],[-.12,.68,-.22]),[5.35,6.10,60,61]]]},
  [call]:{shot:[['two',0],['lonner',2.1],['two',4.2]],look:{lonner:[[0,'rook'],[1.5,'ship'],[2.25,'rook'],[2.5,'apron'],[3.3,'rook'],[5.2,'shoes'],[5.7,'rook']],rook:[[0,'lonner'],[2.8,'apron'],[3.7,'lonner'],[5.3,'shoes'],[6.0,'lonner']]},
   nod:{lonner:[[.35,.6,.8,1.2,.05],[1.2,1.45,1.6,2.0,-.05],[3.1,3.4,3.7,4.2,-.05],[5.0,5.3,5.7,6.2,-.06]],rook:[[4.6,4.9,5.1,5.6,-.05]]},
   brow:{lonner:[[.2,.6,1.8,2.4,.7],[2.3,2.8,3.6,4.2,-.45],[4.3,4.7,6.6,8,.8]],rook:[[0,.3,2.2,3.0,.7],[2.8,3.3,5,6.2,-.5]]},lean:{lonner:[[2.1,2.7,3.8,4.6,-.05]],rook:[[4.6,5.4,8,10,-.06]]},
   pose:[['lonner','right',hand([1.27,1.22,.34],[-.35,.86,-.25],[-.70,.10,-.60],[1.56,1.04,.20]),[.2,.55,1.6,2.3]],['lonner','right',hand([1.26,1.04,.30],[-.80,.12,-.42],[-.05,-.95,-.10],[1.58,1.00,.18]),[4.5,5.1,6.2,7.2]]]},
  [silas]:{shot:'rook',look:{rook:[[0,'lonner'],[1.7,'ward'],[2.5,'lonner'],[4.55,'shoes'],[5.2,'lonner']],lonner:[[0,'rook'],[3.0,'apron'],[3.9,'rook'],[4.95,'shoes'],[5.7,'rook']]},
   nod:{rook:[[.5,.75,.95,1.3,-.06],[1.6,1.9,2.2,2.7,-.045],[3.3,3.55,3.8,4.2,.045],[4.5,4.8,5.0,5.5,-.05]],lonner:[[2.2,2.5,2.7,3.2,.04]]},
   brow:{rook:[[.2,.5,1.3,2.0,.95],[3.0,3.5,4.2,4.6,-.6],[4.5,4.8,5.5,6.8,.8]],lonner:[[2.8,3.3,4.8,6,.6]]},lean:{rook:[[.3,.9,2,3,-.05]]},
   pose:[['rook','right',hand([.60,1.16,.26],[.55,-.10,.80],[.66,.55,-.35],[.38,1.16,-.08]),[3.0,3.5,4.6,5.6]]]},
  [bed]:{shot:[['lonner',0],['two',7.6]],look:{lonner:[[0,'rook'],[.45,'shoes'],[1.4,'rook'],[2.7,'shoes'],[3.4,'rook'],[4.7,'apron'],[5.5,'rook'],[7.9,'stair'],[8.8,'rook']],rook:[[0,'lonner'],[1.2,'shoes'],[2.2,'lonner'],[8.3,'stair'],[9.2,'lonner']]},
   nod:{lonner:[[.3,.55,.8,1.3,-.05],[2.5,2.75,3.0,3.5,-.045],[4.6,4.85,5.1,5.6,-.05],[6.6,6.9,7.1,7.6,-.05]],rook:[[3.4,3.7,3.9,4.4,-.045],[7.1,7.4,7.6,8.1,-.04]]},
   smile:{lonner:[[.3,.9,2.0,3.2,.5],[6.1,6.7,7.4,8.4,.42]],rook:[[1.4,2.0,2.8,3.8,.35]]},brow:{lonner:[[2.1,2.6,3.6,4.2,.75],[4.5,4.9,5.8,6.4,-.5],[7.6,8.0,9.4,11,.45]],rook:[[4.4,5.0,7,8.4,-.55]]},
   pose:[['lonner','right',hand([1.25,1.13,.33],[-.60,.55,-.35],[-.10,.80,-.55],[1.56,1.00,.18]),[2.2,2.7,3.5,4.1]],['lonner','right',hand([1.30,1.22,.42],[-.25,.80,-.50],[.60,-.10,-.75],[1.56,1.04,.20]),[4.55,4.95,5.5,6.3]],['lonner','right',hand([1.34,1.16,.26],[-.10,.45,-.90],[-.80,.15,-.10],[1.62,1.02,.16]),[7.8,8.3,9.2,10.2]]]},
  [wrist]:{shot:[['rook',0],['two',1.62]],look:{rook:[[0,'lonner'],[.45,'wrist'],[1.7,'lonner'],[2.2,'wrist'],[3.0,'lonner']],lonner:[[0,'rook'],[1.0,'wrist'],[2.0,'rook'],[2.7,'wrist'],[3.5,'rook']]},
   nod:{rook:[[.6,.85,1.0,1.4,-.05],[1.8,2.05,2.2,2.6,-.05],[3.0,3.25,3.4,3.9,-.05]],lonner:[[3.0,3.3,3.5,4.0,-.05]]},brow:{rook:[[.3,.7,1.6,2.2,-.65],[2.7,3.0,3.8,5,.65]],lonner:[[1.9,2.3,3.4,4.6,.75]]},smile:{rook:[[3.0,3.5,4.6,6,.4]],lonner:[[3.6,4.2,5,6.4,.3]]},lean:{rook:[[.3,.9,3.6,5,-.05]]},
   pose:[['rook','right',hand([.92,1.12,.38],[.94,-.04,.24],[-.10,.90,-.20],[.52,1.08,.02]),[1.75,2.35,60,61]],['lonner','left',hand([1.36,1.12,.52],[-.88,-.10,-.44],[.20,-.95,-.20],[1.72,.98,.80]),[2.35,3.05,60,61]],['lonner','right',hand([1.50,.96,.28],[-.30,-.90,.20],[-.20,.05,.95],[1.74,1.04,.16]),[1.9,2.6,60,61]]]},
  [faces.ask]:{shot:'rook',look:{rook:[[0,'lonner']],lonner:[[0,'rook']]},nod:{rook:[[.5,.75,.9,1.3,-.05],[1.4,1.65,1.8,2.2,-.045]]},brow:{rook:[[.3,.7,1.8,2.8,.75]],lonner:[[1.2,1.8,3,4,.4]]},lean:{rook:[[.2,.8,2.4,3.4,-.05]]}},
  [windows.ask]:{shot:'rook',look:{rook:[[0,'lonner']],lonner:[[0,'rook'],[1.4,'ship'],[2.4,'rook']]},nod:{rook:[[.6,.85,1.0,1.4,-.05]]},brow:{rook:[[.4,.8,1.6,2.6,.8]],lonner:[[1.0,1.6,3,4,-.35]]},lean:{rook:[[.2,.8,2.4,3.4,-.05]]}},
  [faces.reply]:{shot:[['lonner',0],['two',3.2],['lonner',5.85]],look:{lonner:[[0,'rook'],[.9,'shoes'],[2.1,'rook'],[3.5,'stair'],[4.5,'rook'],[6.3,'ward'],[7.3,'rook']],rook:[[0,'lonner'],[4.9,'stair'],[5.7,'lonner']]},
   nod:{lonner:[[.5,.8,1.0,1.4,-.05],[2.3,2.6,2.8,3.3,-.045],[4.0,4.3,4.5,5.0,-.045],[7.0,7.3,7.5,8.1,-.055]],rook:[[2.8,3.1,3.3,3.8,-.05]]},smile:{lonner:[[1.7,2.2,2.8,3.4,.5]],rook:[[2.3,2.8,3.4,4.2,.4]]},
   brow:{lonner:[[.3,.8,1.8,2.2,-.4],[1.8,2.2,2.9,3.4,.6],[6.1,6.6,8.4,10,-.7]],rook:[[6.4,7.0,9,11,-.75]]},lean:{lonner:[[6.0,6.6,8.2,9.6,-.05]]},
   pose:[['lonner','right',hand([1.26,1.02,.34],[-.80,.10,-.40],[.05,-.95,-.10],[1.58,.98,.18]),[1.1,1.5,2.4,3.1]],['lonner','right',hand([1.36,1.17,.27],[-.15,.42,-.90],[-.80,.15,-.10],[1.62,1.02,.16]),[4.1,4.6,5.4,6.2]]]},
  [windows.reply]:{shot:[['lonner',0],['two',5.2],['lonner',9.05]],look:{lonner:[[0,'rook'],[1.0,'apron'],[2.3,'rook'],[2.8,'ship'],[4.2,'rook'],[5.8,'stair'],[6.9,'rook'],[9.3,'rook']],rook:[[0,'lonner'],[1.6,'apron'],[2.5,'lonner'],[6.4,'stair'],[7.3,'lonner']]},
   nod:{lonner:[[.55,.8,1.0,1.4,-.045],[3.3,3.6,3.8,4.3,-.05],[5.5,5.75,5.9,6.3,-.045],[7.7,8.0,8.2,8.7,.05],[9.4,9.7,10.0,10.6,.065]],rook:[[4.3,4.6,4.8,5.3,-.045],[10.2,10.5,10.7,11.3,-.05]]},
   brow:{lonner:[[.4,.8,1.6,2.2,.6],[2.4,2.8,4.6,5.2,.8],[6.8,7.2,8.6,9.2,-.6],[9.2,9.5,10.6,12,.6]],rook:[[3.0,3.6,5.2,6.2,.7],[8.0,8.6,10,12,-.6]]},smile:{lonner:[[7.2,7.7,8.5,9.2,.4]]},
   pose:[['lonner','right',hand([1.28,1.24,.36],[-.30,.92,-.10],[-.75,0,-.60],[1.56,1.04,.20]),[.45,.8,1.4,2.1]],['lonner','right',hand([1.28,1.28,.44],[.10,.62,.75],[.60,-.10,-.70],[1.54,1.06,.22]),[2.5,3.1,4.4,5.2]],['lonner','right',hand([1.27,1.05,.32],[-.75,.20,-.45],[-.05,.95,-.30],[1.58,.98,.18]),[7.4,7.8,8.6,9.4]]]},
  [wait]:{shot:'rook',look:{rook:[[0,'apron'],[2.4,'apron']],lonner:[[0,'apron']]},nod:{rook:[[1.1,1.35,1.5,1.9,.05],[1.7,1.95,2.1,2.5,-.06],[2.9,3.2,3.5,4.0,-.05]]},brow:{rook:[[.2,.8,3.4,5,.95]]},lean:{rook:[[.4,1.0,5,7,-.07]]},
   pose:[['rook','right',hand([.78,1.30,.42],[.62,.30,.72],[-.20,.35,.80],[.46,1.14,.04]),[.8,1.35,3.0,4.2]]]},
  // His palm is up before he speaks. The second order is for Kade.
  [halt]:{shot:'entrance',look:{officer:[[0,'kez'],[2.05,'pilot'],[4.2,'kez'],[5.7,'pilot']],kade:[[0,'officer']]},
   nod:{officer:[[.55,.8,1.0,1.4,-.055],[2.3,2.55,2.75,3.2,-.045],[2.95,3.2,3.4,3.9,-.045],[4.3,4.55,4.8,5.3,-.055],[6.2,6.5,6.7,7.2,-.06]]},
   brow:{officer:[[0,.3,1.8,2.4,-.95],[2.9,3.3,3.9,4.3,.35],[4.2,4.6,6.9,9,-.75]]},lean:{officer:[[.3,.7,1.8,2.6,-.045]]},
   pose:[['officer','left',hand([3.11,1.37,2.14],[-.10,.97,.10],[-.96,-.08,.22],[3.32,1.12,2.22]),[-1,-.4,4.0,4.8]],['officer','left',hand([3.12,1.235,2.07],[-.90,-.22,.20],[.05,-.96,-.10],[3.46,1.08,2.12]),[6.0,6.5,7.4,8.4]]]},
  [custody]:{shot:[['standoff',0],['kade',1.68],['standoff',4.45]],look:{kade:[[0,'officer'],[1.0,'kez'],[1.75,'officer']],officer:[[0,'kade'],[.9,'kez'],[1.9,'kade']]},
   nod:{kade:[[.1,.35,.5,.9,-.05],[1.9,2.15,2.4,2.8,-.05],[3.0,3.25,3.5,4.0,-.055],[4.7,4.95,5.15,5.6,-.06]],officer:[[4.9,5.2,5.4,5.9,.04]]},
   brow:{kade:[[0,.3,1.6,2.2,-.85],[2.7,3.1,4.0,4.5,.4],[4.5,4.8,6.4,8,-.9]],officer:[[1.6,2.1,4,5,-.4],[4.8,5.2,7,9,.45]]},lean:{kade:[[-.2,.5,2.4,3.2,-.05],[4.4,4.9,6.5,8,-.07]],officer:[[.05,.6,60,61,.075],[4.8,5.4,7,9,.035]]},
   pose:[['kade','left',hand([2.725,1.29,1.73],[.30,.93,.06],[.94,-.24,.05],[2.44,1.16,1.62]),[-.2,.55,60,61]],['kade','right',hand([2.62,1.10,2.28],[.86,.12,-.30],[-.08,.95,.20],[2.28,1.06,2.34]),[4.5,4.95,5.9,7.0]]]},
  [orders]:{shot:[['officer',0],['standoff',2.5]],look:{officer:[[0,'kade'],[.95,'pilot'],[1.9,'kade']],kade:[[0,'officer'],[1.25,'pilot'],[2.1,'officer']]},
   nod:{officer:[[.3,.55,.75,1.1,-.05],[1.95,2.15,2.35,2.7,-.06]],kade:[[2.6,2.9,3.2,3.8,.045]]},brow:{officer:[[0,.3,1.7,2.0,-.9],[1.9,2.2,3.2,5,-.7]],kade:[[.7,1.2,1.9,2.4,.6],[2.3,2.7,5,7,-.95]]},
   lean:{officer:[[-2,-1,1.7,2.1,.06],[1.7,2.1,3.4,5,-.05]],kade:[[2.4,2.9,6,8,-.06]]},
   pose:[['kade','left',hand([2.725,1.29,1.73],[.30,.93,.06],[.94,-.24,.05],[2.44,1.16,1.62]),[-2,-1,60,61]],['officer','right',hand([3.06,1.12,1.52],[-.80,-.20,.40],[.10,-.94,.05],[3.50,1.06,1.36]),[1.75,2.15,2.95,3.8]]]},
  [bag]:{shot:'meeting',look:{kade:[[0,'rook'],[1.5,'boats'],[2.4,'rook']],rook:[[0,'kade']]},nod:{kade:[[.2,.45,.6,1.0,-.05],[1.9,2.15,2.35,2.8,-.045]],rook:[[2.4,2.7,2.9,3.4,-.05]]},
   smile:{kade:[[1.2,1.8,3.0,4.0,.35]],rook:[[1.6,2.2,3.6,5,.45]]},brow:{kade:[[-.1,.3,1.2,1.8,.4]]}},
  [bench]:{shot:[['meeting',0],['kez',3.0],['rook',6.7]],look:{kez:[[0,'rook'],[2.9,'boats'],[3.9,'rook']],rook:[[0,'kez']]},nod:{kez:[[.3,.6,.8,1.2,-.05],[4.9,5.15,5.35,5.8,-.06],[7.2,7.5,7.7,8.2,-.045]],rook:[[5.4,5.7,5.9,6.4,-.06],[6.9,7.2,7.4,7.9,-.05]]},
   brow:{kez:[[1.0,1.5,3.0,3.8,.55],[4.7,5.0,6.0,6.8,.7]],rook:[[.1,.6,3.6,4.6,-.45],[4.9,5.4,7.6,9,.8]]},smile:{kez:[[3.6,4.3,6.6,8,.55]],rook:[[5.3,6.1,8.4,10,.75]]},lean:{kez:[[4.6,5.0,5.8,6.6,.03]]}},
  [coat]:{shot:[['rook',0],['meeting',2.5]],look:{rook:[[0,'kez'],[.5,'lining'],[1.4,'kez'],[2.8,'burn'],[4.0,'kez']],kez:[[0,'rook'],[3.1,'burn'],[4.1,'rook']]},nod:{rook:[[.2,.45,.65,1.1,-.05],[1.8,2.05,2.25,2.7,-.05]],kez:[[1.9,2.2,2.4,2.9,-.045]]},
   brow:{rook:[[0,.4,1.6,2.4,.5],[2.6,3.0,5,6,.85]],kez:[[3.2,3.7,5,6,-.4]]},smile:{rook:[[-.2,.1,1.7,2.6,.6]],kez:[[.4,1.0,2.4,3.2,.45]]},
   pose:[['rook','right',hand([1.23,1.05,2.72],[.94,.10,-.10],[-.05,.95,-.20],[1.10,1.08,2.82]),[2.4,3.0,4.2,5.2]]]},
  [brake]:{shot:[['kez',0],['coat',2.3],['kez',5.0]],look:{kez:[[0,'burn'],[1.3,'rook'],[2.4,'far'],[3.6,'burn'],[5.0,'rook'],[6.7,'lining']],rook:[[0,'burn'],[1.9,'kez'],[3.4,'burn'],[5.0,'kez']]},
   nod:{kez:[[.2,.5,.7,1.2,-.05],[3.4,3.7,3.95,4.5,-.055],[6.3,6.6,6.9,7.5,-.06]],rook:[[4.4,4.7,4.95,5.5,-.05]]},brow:{kez:[[2.2,2.7,4.4,5.2,.65],[5.4,5.9,8,9,-.45]],rook:[[.2,.8,4,5,.75]]},lean:{kez:[[4.9,5.5,7.4,8.4,-.03]]},
   pose:[['kez','left',hand([1.69,1.27,2.79],[-.30,.92,-.10],[-.88,-.26,-.30],[1.98,1.08,2.99]),[.15,.85,4.6,5.5]]]},
  [lining]:{shot:[['coat',0],['kez',5.2]],look:{kez:[[0,'lining'],[1.9,'gift'],[3.2,'rook'],[5.2,'gift'],[6.2,'rook']],rook:[[0,'lining'],[2.0,'gift'],[5.4,'kez'],[7.6,'gift']]},nod:{kez:[[.3,.6,.9,1.5,-.05],[4.3,4.6,4.8,5.3,-.05],[7.1,7.4,7.6,8.2,-.045]]},
   brow:{kez:[[4.4,4.8,6.0,6.8,.5]],rook:[[1.2,1.8,4.4,5.4,.9]]},smile:{kez:[[4.6,5.3,7.8,9.4,.5]]},
   pose:[['kez','left',hand([1.80,1.20,2.92],[-.10,.40,-.86],[.80,-.10,-.36],[2.06,1.10,3.04]),[.1,.6,2.6,3.5]],['kez','right',hand([1.79,1.15,2.73],[.20,.30,.90],[.86,-.10,-.30],[2.00,1.02,2.47]),[.25,.8,1.2,1.75]],
    ['kez','right',hand([1.70,1.12,2.62],[-.92,.06,.20],[.06,1,.02],[1.99,1.06,2.48]),[1.2,1.85,60,61]]]},
  [blame]:{shot:'rook',look:{rook:[[0,'gift'],[.7,'kez'],[2.5,'gift'],[3.2,'kez']],kez:[[0,'rook']]},nod:{rook:[[.4,.65,.85,1.3,-.05],[2.2,2.45,2.65,3.1,-.05]],kez:[[3.0,3.3,3.5,4.1,-.06]]},brow:{rook:[[-.2,.2,2.4,3.2,-.6],[2.2,2.6,4,5,.75]],kez:[[.5,1,4,5,.4]]}},
  [tailor]:{shot:[['kez',0],['rook',3.9],['meeting',6.9]],look:{kez:[[0,'rook'],[2.0,'far'],[3.5,'rook'],[5.2,'lining'],[6.6,'rook']],rook:[[0,'kez'],[5.0,'lining'],[6.4,'kez'],[8.9,'gift']]},nod:{kez:[[.3,.55,.75,1.2,-.045],[4.1,4.4,4.65,5.2,-.05],[8.1,8.4,8.6,9.2,-.055]],rook:[[4.6,4.9,5.1,5.7,-.04]]},
   brow:{kez:[[1.8,2.3,4.6,5.6,-.55],[6.8,7.2,9,10.5,.6]],rook:[[1.7,2.3,5,6,.45],[6.9,7.4,10,12,-.5]]},
   pose:[['kez','left',hand([1.80,1.20,2.92],[-.10,.40,-.86],[.80,-.10,-.36],[2.06,1.10,3.04]),[4.6,5.2,6.4,7.4]]]},
  [askShip]:{shot:'rook',look:{rook:[[0,'kez']],kez:[[0,'rook']]},nod:{rook:[[.2,.4,.6,1.0,-.05]],kez:[[1.3,1.6,1.8,2.3,-.045]]},brow:{rook:[[-.1,.2,1.6,2.4,.6]]}},
  [rung]:{shot:[['kez',0],['meeting',3.0]],look:{kez:[[0,'rook'],[1.2,'rung'],[2.9,'rook'],[5.9,'lining']],rook:[[0,'kez'],[1.6,'rung'],[3.0,'kez']]},nod:{kez:[[.3,.55,.75,1.2,-.045],[3.2,3.5,3.7,4.3,-.05]],rook:[[6.2,6.5,6.7,7.3,-.05]]},
   brow:{kez:[[.9,1.3,2.6,3.4,.6]],rook:[[1.4,1.9,3,4,.6]]},smile:{kez:[[3.0,3.8,6.6,8,.7]],rook:[[4.8,5.6,7.6,9,.7]]},
   pose:[['kez','left',hand([1.62,1.16,2.92],[-.98,-.06,-.02],[.02,-.40,-.90],[1.97,1.12,3.03]),[.9,1.5,2.6,3.5]]]},
  [askBuyer]:{shot:'rook',look:{rook:[[0,'gift'],[.9,'kez']],kez:[[0,'rook']]},nod:{rook:[[.3,.55,.75,1.2,-.05],[1.8,2.05,2.2,2.6,-.04]]},brow:{rook:[[-.1,.3,2.4,3.4,-.45]]}},
  [ticket]:{shot:[['kez',0],['coat',3.0],['meeting',6.3]],look:{kez:[[0,'rook'],[2.0,'lining'],[3.4,'ticket'],[4.8,'rook'],[6.0,'ticket'],[7.2,'rook']],rook:[[0,'kez'],[3.4,'ticket'],[7.3,'kez']]},nod:{kez:[[.3,.6,.8,1.3,.045],[4.2,4.5,4.7,5.2,-.045],[7.2,7.5,7.7,8.3,-.06]],rook:[[8.0,8.3,8.5,9.1,-.05]]},
   brow:{kez:[[.2,.7,2,3,.55]],rook:[[3.2,3.7,6,7,.6]]},smile:{kez:[[6.8,7.4,8.6,10,.35]]},
   pose:[['kez','left',hand([1.80,1.20,2.92],[-.10,.40,-.86],[.80,-.10,-.36],[2.06,1.10,3.04]),[1.5,2.1,2.4,3.1]],['kez','left',hand([1.62,1.25,2.86],[-.92,.26,-.10],[.05,-.30,-.94],[1.97,1.11,3.02]),[2.4,3.1,60,61]],
    ['rook','right',hand([1.24,1.12,2.74],[.92,.28,-.08],[-.10,.92,-.30],[1.10,1.10,2.86]),[6.5,7.2,60,61]]]},
  [lighter]:{shot:[['rook',0],['meeting',3.4]],look:{rook:[[0,'kez'],[1.4,'boats'],[2.5,'kez']],kez:[[0,'rook'],[4.6,'boats'],[5.6,'rook']]},nod:{rook:[[.3,.55,.75,1.2,-.05],[3.6,3.9,4.1,4.6,-.05]],kez:[[2.4,2.7,2.9,3.5,-.05]]},brow:{rook:[[.1,.5,2,3,.6]],kez:[[1.2,1.7,4,5,.95]]},
   smile:{rook:[[1.6,2.3,5,7,.55]],kez:[[2.2,3.0,6,8,.9]]}},
  [medic]:{shot:[['care',0],['kneel',2.9]],look:{rook:[[0,'kez'],[.75,'kade'],[2.2,'kez']],kez:[[0,'rook'],[3.4,'far']],kade:[[0,'kez'],[1.3,'officer']],officer:[[0,'kez'],[2.2,'pilot']]},
   nod:{rook:[[.05,.25,.4,.8,.05],[1.0,1.25,1.45,1.9,-.05],[3.0,3.25,3.5,4.0,-.04],[4.6,4.9,5.2,5.8,.06]],kez:[[1.5,1.9,2.2,2.8,.05]]},
   brow:{rook:[[-.2,.2,2.2,2.8,.95],[2.8,3.3,7,9,.75]],kez:[[-1,-.5,4,6,.8]],kade:[[-.4,.2,4,6,-.6]],officer:[[-2,-1,6,8,-.8]]},lean:{rook:[[2.4,3.0,6,8,-.05]]},
   pose:[['rook','left',hand([1.42,.86,2.86],[.66,.52,.52],[.60,-.10,-.75],[1.42,.66,2.52]),[.55,1.0,1.9,2.6]],['kade','left',hand([2.725,1.29,1.73],[.30,.93,.06],[.94,-.24,.05],[2.44,1.16,1.62]),[1.4,2.0,60,61]]]},
  [shotHim]:{shot:'kneel',look:{rook:[[0,'body'],[1.0,'kade'],[2.9,'body'],[3.6,'kade']],kade:[[0,'body']],kez:[[0,'far']]},
   nod:{rook:[[.15,.4,.6,1.1,.045],[1.3,1.55,1.75,2.2,-.05],[2.6,2.85,3.1,3.6,-.045]]},brow:{rook:[[-.2,.3,5,7,.9]],kade:[[-1,0,6,8,-.5]]},lean:{rook:[[.8,1.3,5,7,.07]]},
   pose:[['rook','left',hand([1.44,.70,2.88],[.86,-.08,.50],[.10,.96,-.22],[1.42,.58,2.50]),[1.1,1.6,3.2,4.2]]]},
  [trained]:{shot:[['turned',0],['across',5.6]],look:{kade:[[0,'body'],[.9,'rook'],[1.9,'body'],[5.7,'kez'],[7.6,'rook']],rook:[[0,'kade'],[5.9,'kez']],kez:[[0,'far']]},
   nod:{kade:[[.2,.5,.75,1.2,-.05],[1.9,2.2,2.5,3.1,-.045],[3.6,3.9,4.3,5.0,-.05],[6.0,6.3,6.6,7.2,-.05]]},brow:{kade:[[-.3,.2,1.6,2.4,-.75],[2.2,2.8,5.0,5.8,.85],[5.8,6.2,8,10,.55]],rook:[[0,.6,5,6,.7]]},lean:{kade:[[1.6,2.4,5,6.2,-.05]]}},
  [named]:{shot:[['across',0],['kneel',2.2]],look:{rook:[[0,'kez'],[1.1,'kade'],[2.0,'kez'],[4.0,'knee'],[5.4,'kade']],kade:[[0,'kez'],[4.4,'knee']],kez:[[0,'far']]},
   nod:{rook:[[.3,.6,.9,1.4,-.045],[1.7,2.0,2.3,2.8,.05],[4.3,4.6,4.9,5.4,-.04]],kade:[[1.4,1.8,2.1,2.7,-.04]]},brow:{rook:[[-.3,.3,3.4,4.2,.95],[4.0,4.4,6,8,-.35]],kade:[[.4,1.0,5,7,.7]]},lean:{rook:[[1.7,2.2,3.4,4.2,-.05]]},
   pose:[['rook','left',hand([1.26,.30,2.70],[-.30,-.85,.35],[-.70,-.10,-.60],[1.50,.58,2.50]),[3.7,4.3,60,61]]]},
  [badlands]:{shot:[['crouch',0],['stone',1.9]],look:{kade:[[0,'palm'],[.8,'rook'],[3.4,'far'],[4.6,'rook'],[6.0,'palm'],[6.8,'rook']],rook:[[0,'palm'],[1.0,'kade'],[3.0,'palm'],[4.2,'kade']],kez:[[0,'far']]},
   nod:{kade:[[.1,.35,.5,.9,-.05],[1.7,2.0,2.3,2.8,-.045],[5.4,5.7,6.0,6.6,-.05]],rook:[[4.8,5.1,5.4,6,-.045]]},brow:{kade:[[-.2,.2,1.2,1.8,-.55],[3.2,3.7,5.0,5.8,.55]],rook:[[-.2,.3,4,6,.6]]},
   pose:[['kade','left',hand([1.60,.72,2.70],[-.86,-.16,.20],[-.10,-.96,-.10],[1.94,.72,2.82]),[.3,.8,1.8,2.6]]]},
  [wing]:{shot:'crouch',look:{rook:[[0,'palm'],[.5,'kez'],[1.1,'kade']],kade:[[0,'rook']],kez:[[0,'far']]},nod:{rook:[[.15,.4,.6,1.0,-.05],[1.2,1.5,1.7,2.2,-.05]],kade:[[1.8,2.1,2.3,2.9,-.05]]},
   brow:{rook:[[-.2,.3,1.2,2.0,.6],[1.2,1.6,3,5,-.5]],kade:[[.8,1.3,3,5,.4]]},lean:{rook:[[.8,1.4,4,6,.06]]},
   pose:[['rook','left',hand([1.28,.60,2.72],[.55,.30,.55],[-.40,.85,-.25],[1.42,.60,2.42]),[.9,1.5,60,61]]]}
 };
 const shots={
  witness:{two:{eye:[-.30,1.13,3.05],aim:[-.14,.81,0],fov:.53},witness:{eye:[-.50,1.20,1.50],aim:[.40,1.02,-.26],fov:.45},rook:{eye:[.52,1.18,1.62],aim:[-.46,1.01,-.26],fov:.45}},
  talk:{two:{eye:[-1.10,1.52,1.62],aim:[1.22,1.36,.22],fov:.54},lonner:{eye:[-.02,1.60,1.22],aim:[1.60,1.38,.50],fov:.50},rook:{eye:[1.42,1.62,1.66],aim:[.86,1.38,-.10],fov:.47}},
  // The deck has a picture for each of these cameras.
  apron:set.apronViews
 };
 // Before that, Kez finds Rook alone by the ladder. His burned left hand
 // stays close to his coat until he opens the lining.
 const waiting={belt:[.95,.915,2.45],face:[.95,.28],chest:[.10,.02],feet:[[.99,ankle,2.33],[.92,ankle,2.58]],phase:.11,
  right:hand([1.00,.89,2.68],[.10,-1,-.02],[-.10,0,-1],[.88,1.14,2.72]),
  left:hand([1.06,.89,2.25],[.10,-1,.02],[-.10,0,1],[.92,1.14,2.20])};
 blocking.wait={rook:waiting,kade:blocking.fallen.kade};
 blocking.kez={rook:waiting,
  kez:{belt:[2.05,.92,2.75],face:[-.95,-.25],chest:[-.08,.03],feet:[[2.01,ankle,2.89],[2.09,ankle,2.63]],phase:.72,
   right:hand([2.02,.89,2.51],[-.10,-1,.02],[.10,0,1],[2.14,1.14,2.47]),
   left:hand([1.80,1.10,2.80],[-.42,.16,-.86],[.88,-.10,-.42],[2.03,1.07,2.99])}};
 blocking.offered={rook:waiting,
  kez:{...blocking.kez.kez,right:hand([1.72,1.08,2.60],[-.92,.06,.20],[.06,1,.02],[2.00,1.04,2.48]),left:hand([2.00,.90,3.00],[-.10,-1,-.02],[.10,0,-1],[2.13,1.14,3.02])}};
 // Once the list has gone, Lonner's left hand holds his coat shut.
 const shut=hand([1.42,1.03,.60],[-.30,.30,-.90],[.92,.10,-.28],[1.74,.98,.90]);
 const stages={[halt]:'apron',[medic]:'care',[custody]:'apron',[orders]:'apron',[shotHim]:'fallen',[trained]:'fallen',[named]:'fallen',[badlands]:'stone',[wing]:'stone',[bag]:'wait',[bench]:'kez',[coat]:'kez',[brake]:'kez',[lining]:'kez',...Object.fromEntries([blame,tailor,askShip,rung,askBuyer,ticket,lighter].map(line=>[line,'offered']))};
 const stageOf=view=>stages[view.line]||(view.room==='witness'?'witness':'talk');
 const outside=room=>room==='officer'||room==='kez';
 const shotsOf=view=>shots[outside(view.room)?'apron':stageOf(view)];
 // Rook and Lonner come from their neutral studies, Rook from the pilots'.
 const still={thumb:[.10,.12,.10],index:[.10,.14,.10],middle:[.12,.16,.12],ring:[.14,.18,.14],little:[.16,.20,.16]};
 const pinch={thumb:[.16,.20,.16],index:[.42,.50,.26],middle:[.50,.55,.30],ring:[.56,.60,.34],little:[.60,.62,.36]};
 const open={thumb:[-.10,-.12,-.08],index:[-.14,-.22,-.12],middle:[-.10,-.20,-.12],ring:[-.06,-.16,-.10],little:[-.04,-.12,-.08]};
 const flat={thumb:[-.16,-.12,-.08,-.10],index:[-.24,-.34,-.18],middle:[-.24,-.34,-.18],ring:[-.24,-.34,-.18],little:[-.24,-.32,-.16]};
 const wrap={thumb:[.20,.30,.20],index:[.55,.62,.34],middle:[.62,.66,.36],ring:[.64,.66,.36],little:[.62,.62,.34]};
 const cupped={thumb:[.16,.18,.12],index:[.30,.36,.20],middle:[.32,.40,.22],ring:[.36,.42,.24],little:[.40,.42,.24]};
 const point={...wrap,thumb:[.06,.08,.06],index:[-.10,-.10,-.06]};
 const shapes={rook:{left:still,right:still},rookTalk:{left:wrap,right:still},witness:{left:still,right:pinch},lonner:{left:pinch,right:open},kade:{left:open,right:still},officer:{left:flat,right:still},kez:{left:open,right:cupped},rookKneel:{left:cupped,right:open},lonnerGrip:{left:open,right:wrap},doctor:{left:pinch,right:still},kezPoint:{left:point,right:still}};
 const pilots=new Set(['rook','kade','porter','clerk','fitter']);
 function joints(fitted){
  if(fitted.meta.hands)return fitted.meta.hands;
  const out={};
  for(const {side,w} of fitted.bones){
   const name=side<0?'left':'right';
   out[name]=[w,...['thumb','index','middle','ring','pinky'].flatMap(f=>fitted.meta.digits[name+'-'+f].map(q=>V.mul(q,.001)))];
  }
  return out;
 }
 // One company of actors working from a script's own marks and cues. The
 // arrivals hall uses it too.
 let companies=0;
 function company({blocking,eyes,places,names,cues,stageOf,present,shapeOf,rest,lying,settle}){
 // Two companies may pose the same person. Each copy needs its own name, or
 // the renderer keeps drawing whichever it saw first.
 const people=new Map(),troupe=' of company '+ ++companies;
 function model(role,stage){
  const source=pilots.has(role)?motorCast.standing(role):storyCast.get(role),key=shapeOf(role,stage);
  if(!source)return null;
  // The deck crews keep the loose hands of their neutral study.
  if(!source.meta.hands&&!source.meta.digits)return source;
  let cached=people.get(key);
  if(cached?.first!==source.first){
   people.set(key,cached=handPose.shaped(source,joints(source),shapes[key],shapes[key],key+troupe));
   settle?.(role,cached);
   // The pilots' bare hands were painted under a warmer lamp than their
   // faces. Correct this copy only.
   if(pilots.has(role)){
    cached.albedo=cached.albedo.slice();
    for(const j of cached.handPoints)for(let k=0;k<3;k++)cached.albedo[j+k]=Math.min(1,cached.albedo[j+k]*[1.12,1.28,1.42][k]);
   }
  }
  return cached;
 }
 const eyeOf=(role,stage)=>eyes[role][stage]||eyes[role];
 function facing(role,stage,place){
  const from=eyeOf(role,stage),d=V.sub(place,from),{face}=blocking[stage][role],home=set.facing(...face);
  const turn=clamp(normAngle(set.facing(d[0],d[2])-home),-1.35,1.35)*(blocking[stage][role].turn??.80);
  return [home+turn,clamp(.62*Math.atan2(d[1],Math.hypot(d[0],d[2])),-.42,.24)-.02,0];
 }
 function reactions(view){
  const cue=cues[view.line],t=view.lineAge,stage=stageOf(view),rows=(name,role)=>swell(cue[name]?.[role],t),out={};
  const spot=name=>names[name]||blocking[stage][name]?eyeOf(name,stage):places[name];
  for(const role of present(view)){
   const hands={};let busy=0;
   for(const side of ['left','right']){
    let at=rest?.(role,side,view)||blocking[stage][role][side];
    for(const [who,arm,goal,[a,b,c,d],round] of cue.pose||[])if(who===role&&arm===side){
     const k=smooth(t,a,b)*(1-smooth(t,c,d));if(k){at=mix(at,goal,k);busy=Math.max(busy,k)}
     // A hand coming off the back of the neck goes around the shoulder.
     if(k&&round)at={...at,wrist:V.add(at.wrist,V.mul(round,4*k*(1-k)))};
    }
    hands[side]=at;
   }
   out[role]={busy,look:glance(cue.look[role],t,name=>world(spot(name)),0,.15),head:glance(cue.look[role],t,name=>facing(role,stage,spot(name)),.05,.70),
    nod:rows('nod',role),brow:rows('brow',role),smile:rows('smile',role),lean:rows('lean',role),...hands};
  }
  return out;
 }
 function actor(role,view,play){
  const stage=stageOf(view),seat=blocking[stage][role],fitted=model(role,stage),t=view.clock,{phase}=seat;
  if(seat.flat)return lying(role,view,seat,fitted,play);
  const breath=Math.sin(t*1.47+phase*9),drift=Math.sin(t*.61+phase*17),talking=names[view.speaker]===role,mouth=talking?speech(view):null,[swing,tip,tilt]=castFace.posture(t,phase).map(v=>v*(1-play.busy)); // nobody resettles in the middle of a reach
  const home=set.facing(...seat.face),chest=[home+.18*normAngle(play.head[0]-home)+.008*drift+.034*swing,seat.chest[0]+.0045*breath+.012*tip+play.lean,seat.chest[1]+.006*drift+.012*tilt];
  // Somebody at ease keeps the hanging arms of the neutral study.
  const arms=seat.easy?[]:['left','right'].map(side=>({elbow:world(play[side].elbow),clavicle:[0,0]}));
  const a={role,fitted,feet:seat.feet.map(world),ankles:seat.ankles,pos:world([0,0,0]),yaw:home,restHands:true,press:0,phase,bareHands:.9,
   marks:{belt:world(seat.belt),chest,neck:[0,0,0],arms,head:[play.head[0]+.012*Math.sin(t*.83+phase*23),play.head[1]+.008*breath+play.nod+(mouth?.022*mouth.jaw:0),.012*Math.sin(t*.47+phase*31)+.03*play.smile+.02*normAngle(play.head[0]-home)]},
   hands(side){const h=play[side<0?'left':'right'];return {wrist:world(h.wrist),fingers:turned(h.fingers),palm:turned(h.palm),weight:seat.easy?0:1}},
   look:play.look,brow:play.brow,smile:play.smile*(talking?.85:1.35),jaw:0};
  if(mouth){
   a.speech=mouth;a.jaw=mouth.jaw;
   // Her jaw hinge travels less for the same opening.
  }
  return a;
 }
 return {model,reactions,actor};
 }
 const {model,reactions,actor}=company({blocking,eyes,places,names,cues,stageOf:view=>stageOf(view),present:view=>present(view),lying,
  shapeOf:(role,stage)=>role!=='rook'?role:stage==='talk'?'rookTalk':stage==='witness'?'rook':'rookKneel',
  rest:(role,side,view)=>role==='lonner'&&side==='left'&&view.room==='after'&&shut});
 // On his back the whole figure tips over. He watches Rook until the last
 // of his breath goes, and does not move after that.
 function lying(role,view,seat,fitted,play){
  const gone=stageOf(view)!=='care',breath=gone?0:Math.sin(view.clock*1.47+seat.phase*9);
  const up=turned([-1,0,0]),front=turned([0,1,0]),frame=[V.cross(up,front),up,front],t=view.lineAge,still=gone?0:1;
  const arms=['left','right'].map(side=>({elbow:world(play[side].elbow),clavicle:[0,0]}));
  return {role,fitted,frame,feet:seat.feet.map(world),ankles:seat.ankles,pos:world(seat.flat),yaw:0,restHands:true,press:0,phase:seat.phase,bareHands:.9,
   marks:{belt:V.add(world(seat.flat),V.mul(up,.93)),chest:[0,.010*breath,0],neck:[0,0,0],arms,head:[still?.34*smooth(t,.1,.7)*(1-smooth(t,3.3,4.3))-.10:-.10,.30+.06*still*(1-smooth(t,3.3,4.3))+play.nod,.05]},
   hands(side){const h=play[side<0?'left':'right'];return {wrist:world(h.wrist),fingers:turned(h.fingers),palm:turned(h.palm)}},
   look:play.look,brow:play.brow,smile:0,jaw:.10+.12*still*Math.max(0,breath),closed:still?.45*smooth(t,2.8,4.4):1};
 }
 function shotFor(view){
  const {shot}=cues[view.line];
  return typeof shot==='string'?shot:shot.findLast(([,at])=>view.lineAge>=at)[0];
 }
 function cameraFor(view,quiet){
  const surface=renderer.canvas,shot=shotsOf(view)[shotFor(view)],{eye}=shot,{aim,fov}=surface?.clientHeight<=560&&shot.low||shot;
  const aspect=surface?.clientWidth/Math.max(1,surface?.clientHeight)||16/9,framing=Math.max(1,Math.min(1.46,1.6/aspect));
  const push=quiet?0:.04*(1-Math.exp(-view.lineAge/9));
  return Object.assign(lookAt(world(V.mix(eye,aim,push)),world(aim),2*Math.atan(Math.tan(fov/2)*framing)),{enclosedWorkroom:true,closeupDetail:true});
 }
 // Who has the boarding list, and when it changes hands.
 function holder(view){
  const t=view.lineAge;
  if(outside(view.room))return null;
  if(view.room==='witness')return view.line===cart&&t>6.45?['rook','left']:['witness','right'];
  if(view.room==='after')return ['rook','right'];
  return view.line===wrist&&t>3.25?['rook','right']:['lonner','left'];
 }
 // Kez keeps hold of the stone until he is gone. Rook finds it on the deck.
 function stoneHolder(view){
  const stage=stageOf(view);
  return view.line===lining?view.lineAge>1.05?['kez','right']:null:stage==='offered'?['kez','right']:view.line===medic?['kez','right']:view.line===named&&view.lineAge>4.35||stage==='stone'?['rook','left']:null;
 }
 // Lonner has gone by the time Rook calls after him. The officer comes out
 // onto the apron before Kade can reach him.
 const present=view=>view.room==='kez'?view.line===bag?['kade','rook']:['rook','kez']:view.room==='officer'?view.line===halt?['officer']:stageOf(view)==='apron'?['kade','officer']:view.line===medic?['rook','kez','kade','officer']:['rook','kez','kade']:
  rooms[view.room].filter(role=>!(role==='lonner'&&view.line===wait));
 function party(view,quiet=false){
  let play=reactions(view);
  if(view.from&&view.turnAge<.6)play=mix(view.from,play,smooth(view.turnAge,0,.6));
  view.play=play;
  const cast=present(view).map(role=>actor(role,view,play[role]));
  return {cast,camera:cameraFor(view,quiet),paper:holder(view),stone:stoneHolder(view),ticket:view.line===ticket&&view.lineAge>2.35};
 }
 // The boarding copy, folded once, with a soft bend across the fold.
 let sheet;
 function packet(){
  if(sheet)return sheet;
  const m=sheet={p:[],n:[],c:[],e:[],uv:[],surfaceAtlas:'paper/ashby-manifest/back',closedSolids:true},nx=10,ny=12,w=.128,h=.168,thick=.0011;
  const at=(u,v,side)=>[(u-.5)*w,(v-.5)*h,.010*Math.sin(Math.PI*u)-.006*Math.sin(2.4*Math.PI*v)*u+side*thick];
  const tri=(a,b,c,ua,ub,uc,tone)=>{
   const n=V.unit(V.cross(V.sub(b,a),V.sub(c,a)));
   for(const [q,uv] of [[a,ua],[b,ub],[c,uc]]){m.p.push(...q);m.n.push(...n);m.c.push(tone,tone*.96,tone*.86);m.e.push(0);m.uv.push(...uv)}
  };
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)for(const side of [1,-1]){
   const q=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([a,b])=>[a/nx,b/ny]),p=q.map(([u,v])=>at(u,v,side)),uv=q.map(([u,v])=>[side>0?.3+.6*u:.1+.6*u,.95-.5*v]);
   for(const [a,b,c] of side>0?[[0,1,2],[0,2,3]]:[[0,2,1],[0,3,2]])tri(p[a],p[b],p[c],uv[a],uv[b],uv[c],.80);
  }
  const rim=[...Array(nx).keys()].map(i=>[i/nx,0]).concat([...Array(ny).keys()].map(j=>[1,j/ny]),[...Array(nx).keys()].map(i=>[1-i/nx,1]),[...Array(ny).keys()].map(j=>[0,1-j/ny]));
  rim.forEach((a,i)=>{const b=rim[(i+1)%rim.length],p=[at(...a,-1),at(...b,-1),at(...b,1),at(...a,1)],k=[.5,.5];tri(p[0],p[1],p[2],k,k,k,.55);tri(p[0],p[2],p[3],k,k,k,.55)});
  return m;
 }
 // It sits between the thumb and the first two fingers of whoever holds it.
 function heldAt(a,side){
  const {fitted}=a,right=side==='right',f=fitted.frames[right?10:4],posed=fitted.gripPoint??={},s=right?1:-1;
  if(!posed[side]){
   const j=handPose.landmarks(joints(fitted)[side],(shapes[a.role==='rook'&&right?'witness':a.role])[side]);
   posed[side]={at:V.mix(j[4],V.mix(j[8],j[12],.4),.5),along:V.unit(V.sub(j[8],j[5]))};
  }
  const root=V.basis(a.yaw),out=q=>[0,1,2].map(k=>root[0][k]*q[0]+root[1][k]*q[1]+root[2][k]*q[2]);
  const turn=q=>out([0,4,8].map(i=>f[i]*q[0]+f[i+1]*q[1]+f[i+2]*q[2])),{at}=posed[side];
  const pos=V.add(a.pos,out([0,4,8].map(i=>f[i]*at[0]+f[i+1]*at[1]+f[i+2]*at[2]+f[i+3])));
  const z=V.unit(turn([-s*.78,.58,.22])),y0=turn([-s*.62,-.10,.78]),y=V.unit(V.sub(y0,V.mul(z,V.dot(y0,z)))),x=V.cross(y,z);
  return {pos:V.add(pos,V.mul(y,.062)),axes:[x,y,z]};
 }
 function dress(stage,view){
  const r=renderer;
  for(const a of stage.cast){a.eye=stage.camera.eye;motorCast.draw(a,view.clock,r)}
  const a=stage.paper&&stage.cast.find(({role})=>role===stage.paper[0]);
  if(a){const {pos,axes}=heldAt(a,stage.paper[1]);r.mesh('boarding copy in the hand',packet,pos,1,axes,30)}
  // Half a tailor's ticket, the size of a luggage label.
  if(stage.ticket){const {pos,axes}=heldAt(stage.cast.find(({role})=>role==='kez'),'left'),up=axes[1],flat=turned([-.5,.1,1]),face=V.unit(V.sub(flat,V.mul(up,V.dot(flat,up))));r.mesh('tailor ticket in the hand',packet,V.sub(pos,V.mul(up,.035)),.42,[V.cross(up,face),up,face],30)}
  const b=stage.stone&&stage.cast.find(({role})=>role===stage.stone[0]);
  if(b){
   // The stone lies in the hollow of the palm, under the bent fingers.
   const h=b.hands(stage.stone[1]==='right'?1:-1),palm=V.unit(h.palm),along=V.unit(h.fingers);
   r.mesh('Kez stone in the hand',Landmarks.kezStone,V.add(h.wrist,V.add(V.mul(along,.082),V.mul(palm,.040))),1,[V.cross(along,palm),along,palm],30);
  }
 }
 // Soft contacts under the boots and under anybody sitting on the treads.
 function spots(view){
  const out=[];
  for(const role of present(view)){
   const {feet,belt,flat}=blocking[stageOf(view)][role];
   if(flat){out.push([1.30,3.11,.74,.39,.94],[.76,3.08,.15,.13,.90],[1.90,3.11,.42,.29,.88],[2.10,2.98,.24,.085,.80],[2.08,3.21,.24,.085,.80],[2.31,2.94,.075,.07,.92],[2.28,3.26,.075,.07,.92],[1.20,3.45,.30,.15,.86]);continue}
   for(const [x,,z] of feet)out.push([x,z+.05,.10,.17,.62]);
   if(view.room==='witness')out.push([belt[0],belt[2]+.02,.27,.21,.72]);else out.push([belt[0],belt[2]+.05,.34,.30,.30]);
  }
  return out;
 }
 const plateOf=view=>{
  const officer=view.room==='officer',i=departureTalk[officer?'officer':'witness'].findIndex(([,line])=>line===view.line);
  return departureShot(officer?'officer':'witness',i<0?6:i);
 };
 const plate=view=>'art/'+(view.room==='witness'?'hearth-witness':outside(view.room)?'hearth-'+plateOf(view):'hearth-service-stairs')+'.webp';
 function render(view,dt){
  step(view,dt);
  if(!ready(view.room))return renderer.storyFrame(plate(view));
  const stage=party(view,!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  show(view,stage);
 }
 const show=(view,stage)=>set.render(stage.camera,view.clock,()=>dress(stage,view),spots(view),place(view.room));
 const place=room=>outside(room)?'officer':room;
 // A pilot who came back to a line partway through gets the same take.
 function start(room,speaker,line,previous){
  const view={scene:stairsTalk,room,speaker,line,lineAge:0,turnAge:0,clock:previous?.clock??0,from:null};
  if(previous?.play&&stageOf(previous)===stageOf(view)&&present(previous).join()===present(view).join())view.from=previous.play;
  return view;
 }
 const guests=room=>outside(room)?['officer','kez']:[room==='witness'?'witness':'lonner'],leads=room=>outside(room)?['kade','rook']:['rook'];
 const pictures=['art/ashby-paper.webp'];
 function preload(room){roomShader.prepare(renderer,'hearth');motorCast.preload(leads(room));guests(room).forEach(storyCast.preload);set.preload(place(room));pictures.forEach(path=>Art.cache(path))}
 const ready=room=>leads(room).every(motorCast.has)&&guests(room).every(storyCast.ready)&&set.ready(place(room))&&pictures.every(path=>!!Art.image(path));
 return {open:start,party,show,render,preload,ready,plate,present,acted:line=>!!cues[line],cues,blocking,places,shots,holder,model,company,packet,heldAt,shapes};
})();
