// The service camera and painting share an optical centre. Survey coordinates
// are pixels in the 1672 x 941 painting. Each ray meets its fixture in metres.
function buildTobinServiceWall({mesh,quad}){
 const m=mesh(),cam=lookAt([-3.12,1.53,.81],[-3.80,1.295,-.064],.69);
 const lens=Math.tan(cam.fov/2),[right,up,forward]=cam.basis;
 m.surfaceAtlas='art/tobin-back-door.webp';
 function at(x,y,axis,plane){
  const ray=V.add(forward,V.add(V.mul(right,(2*x-1672)*lens/941),V.mul(up,(941-2*y)*lens/941)));
  return V.add(cam.eye,V.mul(ray,(plane-cam.eye[axis])/ray[axis]));
 }
 // Separate planes along the cabinet face, valve box and sidelight allow
 // parallax through the entry move. Relief is measured towards the room.
 function patch(xs,ys,axis,surface,material=(x,y)=>[x,y]){
  const vertices=ys.map(y=>xs.map(x=>at(x,y,axis,surface(x,y))));
  const inside=V.sub(vertices[0][0],V.mul(V.sub(cam.eye,vertices[0][0]),5));
  for(let j=0;j<ys.length-1;j++)for(let i=0;i<xs.length-1;i++){
   const start=m.p.length;
   quad(m,vertices[j][i],vertices[j+1][i],vertices[j+1][i+1],vertices[j][i+1],'#5f5043',0,inside);
   mapSurfaceTriangles(m,start,m.p.length,(x,y,z)=>{
    const offset=V.sub([x,y,z],cam.eye),depth=V.dot(offset,forward);
    const px=836+470.5*V.dot(offset,right)/(depth*lens),py=470.5-470.5*V.dot(offset,up)/(depth*lens);
    const uv=material(px,py);
    return [clamp(uv[0],.5,1671.5)/1672,clamp(uv[1],.5,940.5)/941];
   });
  }
 }
 const samples=(a,b,step)=>Array.from({length:Math.ceil((b-a)/step)+1},(_,i)=>Math.min(b,a+i*step));
 const round=(v,center,r)=>Math.sqrt(Math.max(0,1-((v-center)/r)**2));
 // The pressure vessel and gland, spun brass lamp and gauge stand out from
 // the recessed wall. Profile steps preserve the end caps and reducer collars.
 function plumbing(x,y){
  let depth=-.78;
  const tankRadius=y<85?22:y<116?31:y<269?47:y<295?32:18;
  if(y<354)depth+=.115*round(x,165,tankRadius);
  if(y<254){
   const hood=y<40?32:y<95?69:y<201?62:y<241?55-(y-201)*.62:22;
   depth+=.17*round(x,313,hood);
  }
  depth+=.075*Math.sqrt(Math.max(0,1-((x-239)/30)**2-((y-340)/42)**2));
  // Stacked lidded zinc cases and the tray of fractured mineral on top.
  if(x<115&&y>261&&y<602)depth+=y>454?.17:.115;
  if(x>112&&x<302&&y>547&&y<606)depth+=.135;
  if(y>461&&y<557)depth+=.11*Math.sqrt(Math.max(0,1-((x-197)/82)**2-((y-528)/66)**2));
  return depth;
 }
 patch(samples(-18,391,8),samples(-12,608,7),2,plumbing);
 // Drawer fronts and their rolled card pulls. Each row slopes slightly
 // with perspective. Their projected rust, cards and scratches share the
 // fixed tungsten lighting of the mineral tray above them.
 patch(samples(-18,386,7),samples(593,971,6),2,(x,y)=>{
  const h=y+.062*x,top=h<636?.026:0;
  const row=(h-640)%97,face=h>=640&&row>7&&row<92?.009:0;
  const handle=(round(x,98,32)+round(x,275,27))*round(row,52,16);
  return -.588+top+face+.020*handle;
 });
 // Stile on the dry side of the rain glass and the lower kick panel.
 // Glass behind Senet is filled from an unobstructed pane of the same sash.
 const glassUV=(x,y)=>{
  // Above the survey the frame carries clear glass. Borrow the centre of
  // the wet pane so a second, upside-down transom never appears above it.
  if(y<0)return [431+Math.abs((x-383)%82-41),168-y*.85];
  if(x<=475)return [x,y];
  const mirrored=427+Math.abs((x-475)%96-48);
  // Continue the perspective of each mullion as it crosses a mirrored pane.
  const slope=y<180?.17:y<430?.065:-.028;
  return [mirrored,y+(x-mirrored)*slope];
 };
 // The painted head hides the last handspan of window. Continue it
 // behind the actor to the right stile so the neck turn cannot reveal
 // an untextured strip of the room.
 patch(samples(383,742,9),samples(-146,971,10),0,(x,y)=>{
  const rail=y>588&&y<643||Math.abs(y-(352-x*.04))<11||Math.abs(y-(140-x*.12))<9;
  return -3.83+(x<430||rail?.031:0);
 },glassUV);
 patch([738,742,749,754,761,765],samples(-12,971,9),0,
  x=>-3.827+.029*round(x,752,14),(x,y)=>[427-(x-738),y]);
 // A continuous sawn metal jamb borders the outside of the opening. The
 // cast strike plate, bolts and pull project into the actual doorway.
 patch(samples(1548,1700,4),samples(-20,965,6),0,(x,y)=>{
  const bolt=(round(x,1574,10)*round(y,290,12)+round(x,1577,7)*round(y,633,10))*.008;
  const strike=x>1559&&x<1607&&y>605&&y<881?.014:0;
  const rib=.009*round(x,1562,6)+.017*round(x,1648,9);
  return -3.805+strike+bolt+rib;
 });
 patch(samples(1527,1548,3),[591,599,623,793,820,838],0,(x,y)=>-3.804+.042*round(x,1537,11)*round(y,710,128));
 return m;
}
