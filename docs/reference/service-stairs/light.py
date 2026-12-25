# Lighting pass for the service stair.
# Blender -b --factory-startup -P light.py -- set.json materials-folder backgrounds-prefix out-folder samples [bake|floor|look]...
import bpy,json,math,sys
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:]
source,mats,backs,out=args[:4];samples=int(args[4]);jobs=args[5:]
data=json.load(open(source));place=lambda q:(q[0],-q[2],q[1])
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene;scene.render.engine='CYCLES';c=scene.cycles
c.device='CPU';c.samples=samples;c.max_bounces=6;c.sample_clamp_indirect=4;c.use_denoising=True;c.caustics_reflective=False
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=.5

def image(path,colour=True):
    im=bpy.data.images.load(path,check_existing=True)
    if not colour:im.colorspace_settings.name='Non-Color'
    return im
class Mat:
    """A small shader builder: values are sockets or constants."""
    def __init__(self,name):
        self.m=bpy.data.materials.new(name);self.m.use_nodes=True;self.t=self.m.node_tree;self.n=self.t.nodes;self.n.clear()
        self.out=self.n.new('ShaderNodeOutputMaterial')
    def node(self,kind,props={},**inputs):
        n=self.n.new(kind)
        for k,v in props.items():setattr(n,k,v)
        for k,v in inputs.items():self.set(n.inputs[int(k[1:]) if k[0]=='i' and k[1:].isdigit() else k.replace('_',' ')],v)
        return n
    def set(self,socket,v):
        if isinstance(v,bpy.types.NodeSocket):self.t.links.new(v,socket)
        elif v is not None:socket.default_value=v
    def math(self,op,a,b=0,clamp=False):return self.node('ShaderNodeMath',dict(operation=op,use_clamp=clamp),i0=a,i1=b).outputs[0]
    def ramp(self,v,lo,hi,a=0,b=1):return self.node('ShaderNodeMapRange',dict(interpolation_type='SMOOTHSTEP'),i0=v,i1=lo,i2=hi,i3=a,i4=b).outputs[0]
    def mix(self,f,a,b,blend='MIX'):
        n=self.n.new('ShaderNodeMix');n.data_type='RGBA';n.blend_type=blend
        self.set(n.inputs[0],f);self.set(n.inputs[6],a);self.set(n.inputs[7],b);return n.outputs[2]
    def at(self,uv='metres',scale=(1,1,1),offset=(0,0,0)):
        v=self.node('ShaderNodeUVMap',dict(uv_map=uv)).outputs[0]
        return self.node('ShaderNodeMapping',i0=v,Scale=scale,Location=offset).outputs[0]
    def solid(self,scale=(1,1,1)):
        return self.node('ShaderNodeMapping',i0=self.node('ShaderNodeNewGeometry').outputs['Position'],Scale=scale).outputs[0]
    def tex(self,file,vector,extension='MIRROR'):
        n=self.node('ShaderNodeTexImage',i0=vector);n.image=image(mats+'/'+file);n.extension=extension;return n.outputs[0]
    def noise(self,vector,scale,detail=5,rough=.6):return self.node('ShaderNodeTexNoise',i0=vector,Scale=scale,Detail=detail,Roughness=rough).outputs[0]
    def edge(self,r):
        geo=self.node('ShaderNodeNewGeometry').outputs['Normal'];round=self.node('ShaderNodeBevel',dict(samples=6),Radius=r).outputs[0]
        d=self.node('ShaderNodeVectorMath',dict(operation='DOT_PRODUCT'),i0=geo,i1=round).outputs['Value']
        return self.ramp(d,.995,.86)
    def ao(self,d):return self.node('ShaderNodeAmbientOcclusion',dict(samples=8),Distance=d).outputs['AO']
    def finish(self,colour,rough,metal=0,height=None,bump=.3,bevel=.003,depth=.004,emit=None):
        n=self.node('ShaderNodeBevel',dict(samples=6),Radius=bevel).outputs[0]
        if height is not None:n=self.node('ShaderNodeBump',Strength=bump,Distance=depth,Height=height,Normal=n).outputs[0]
        s=self.node('ShaderNodeBsdfPrincipled',Base_Color=colour,Roughness=rough,Metallic=metal,Normal=n)
        if emit:self.set(s.inputs['Emission Color'],emit[0]);self.set(s.inputs['Emission Strength'],emit[1])
        self.t.links.new(s.outputs[0],self.out.inputs[0]);return self.m
def grey(m,colour):return m.node('ShaderNodeRGBToBW',i0=colour).outputs[0]
def shade(m,colour,v):return m.mix(1,colour,m.node('ShaderNodeCombineColor',i0=v,i1=v,i2=v).outputs[0],'MULTIPLY')
RUST=(.115,.040,.014,1);GRIME=(.012,.010,.009,1);STEEL=(.17,.165,.16,1)

def worn(name,file,tile,tint=(1,1,1,1),rough=(.35,.7),metal=.3,edge=.004,rust=.5,bump=.25,dirt=.5):
    m=Mat(name);base=m.mix(1,m.tex(file,m.at(scale=(1/tile,1/tile,1))),tint,'MULTIPLY')
    big=m.noise(m.solid(),2.3);fine=m.noise(m.solid(),19)
    spots=m.ramp(m.math('ADD',m.math('MULTIPLY',big,.55),m.math('MULTIPLY',fine,.45)),.56,.68)
    base=m.mix(m.math('MULTIPLY',spots,rust),base,RUST)
    wear=m.math('MULTIPLY',m.edge(edge),m.ramp(fine,.40,.56));base=m.mix(wear,base,STEEL)
    hollow=m.ramp(m.ao(.12),.25,.95);base=m.mix(m.math('MULTIPLY',m.math('SUBTRACT',1,hollow),dirt),base,GRIME)
    g=grey(m,base);r=m.math('ADD',rough[0],m.math('MULTIPLY',m.ramp(fine,.35,.7),rough[1]-rough[0]))
    return m.finish(base,r,metal,g,bump,edge)
def wall():
    m=Mat('wall');p=m.solid();base=m.tex('galv.png',m.at(scale=(1/1.7,1/1.7,1)))
    base=m.mix(1,base,(.62,.60,.56,1),'MULTIPLY')
    drip=m.noise(m.node('ShaderNodeMapping',i0=p,Scale=(9,9,.55)).outputs[0],1.6,6,.65)
    z=m.node('ShaderNodeSeparateXYZ',i0=p).outputs[2]
    base=m.mix(m.ramp(drip,.55,.74,0,.62),base,(.050,.026,.014,1));base=m.mix(m.ramp(z,.75,.0,0,.6),base,GRIME)
    seams=m.node('ShaderNodeTexBrick',dict(offset=0,squash=1),i0=m.at(),Scale=1,Mortar_Size=.004,Mortar_Smooth=.4,Brick_Width=.80,Row_Height=1.225,Color1=(1,1,1,1),Color2=(1,1,1,1),Mortar=(0,0,0,1))
    line=seams.outputs[0];base=m.mix(1,base,m.mix(1,line,(.32,.30,.28,1),'ADD'),'MULTIPLY')
    cells=m.node('ShaderNodeTexVoronoi',dict(feature='F1'),i0=m.at(),Scale=1/.20,Randomness=0).outputs[0]
    grid=m.node('ShaderNodeVectorMath',dict(operation='FRACTION'),i0=m.at(scale=(1/.8,1/1.225,1))).outputs[0]
    xy=m.node('ShaderNodeSeparateXYZ',i0=grid);e=m.math('MINIMUM',m.math('MINIMUM',xy.outputs[0],m.math('SUBTRACT',1,xy.outputs[0])),m.math('MULTIPLY',m.math('MINIMUM',xy.outputs[1],m.math('SUBTRACT',1,xy.outputs[1])),1.53))
    band=m.math('MULTIPLY',m.ramp(e,.045,.035),1)
    dots=m.node('ShaderNodeVectorMath',dict(operation='FRACTION'),i0=m.at(scale=(8,8,1))).outputs[0]
    d=m.node('ShaderNodeVectorMath',dict(operation='DISTANCE'),i0=dots,i1=(.5,.5,0)).outputs['Value']
    rivet=m.ramp(d,.10,.05);base=m.mix(m.math('MULTIPLY',rivet,.4),base,STEEL)
    h=m.math('ADD',m.math('MULTIPLY',grey(m,base),.25),m.math('ADD',m.math('MULTIPLY',grey(m,line),.5),m.math('MULTIPLY',rivet,.35)))
    return m.finish(base,m.math('ADD',.36,m.math('MULTIPLY',drip,.35)),.35,h,.55,.004,.006)
def tread():
    m=Mat('tread');base=m.tex('tread.png',m.at(scale=(1/.40,1/.40,1)));g=grey(m,base)
    base=m.mix(1,base,(1.25,1.25,1.25,1),'MULTIPLY');wet=m.noise(m.solid(),3.1)
    hollow=m.ramp(m.ao(.10),.3,.95);base=m.mix(m.math('MULTIPLY',m.math('SUBTRACT',1,hollow),.7),base,GRIME)
    return m.finish(base,m.math('SUBTRACT',m.ramp(wet,.40,.62,.58,.22),m.math('MULTIPLY',g,.2)),.55,g,.6,.003,.004)
def lift():
    m=Mat('lift');v=m.at(scale=(267/1672,267/941,1));base=m.tex('lift.png',v,'EXTEND')
    return m.finish(shade(m,base,.62),.42,.1,grey(m,base),.35,.004,.004,(base,.42))
def glass():
    m=Mat('glass');glow=m.node('ShaderNodeEmission',Color=(1,.36,.06,1),Strength=3.2).outputs[0]
    clear=m.node('ShaderNodeBsdfTransparent').outputs[0];path=m.node('ShaderNodeLightPath').outputs['Is Shadow Ray']
    mix=m.node('ShaderNodeMixShader',i0=path,i1=glow,i2=clear);m.m.cycles.emission_sampling='NONE';m.t.links.new(mix.outputs[0],m.out.inputs[0]);return m.m
def plain(name,colour,rough,metal=0,scale=60):
    m=Mat(name);n=m.noise(m.solid(),scale);base=shade(m,colour,m.ramp(n,.25,.75,.55,1.25))
    hollow=m.ramp(m.ao(.08),.2,.95);base=m.mix(m.math('MULTIPLY',m.math('SUBTRACT',1,hollow),.6),base,GRIME)
    return m.finish(base,rough,metal,n,.2,.003)
def deck(wet=True):
    m=Mat('deck wet' if wet else 'deck');p=m.solid();base=m.tex('concrete.png',m.node('ShaderNodeMapping',i0=p,Scale=(1/2.6,1/2.6,1)).outputs[0])
    big=m.noise(p,.42,4,.55);mid=m.noise(p,2.1,5,.6);fine=m.noise(p,38,3,.6)
    grid=m.node('ShaderNodeVectorMath',dict(operation='FRACTION'),i0=m.node('ShaderNodeMapping',i0=p,Scale=(1/3,1/3,1),Location=(.22,.31,0)).outputs[0]).outputs[0]
    xy=m.node('ShaderNodeSeparateXYZ',i0=grid);joint=m.math('MAXIMUM',m.ramp(xy.outputs[0],.004,.0015),m.ramp(xy.outputs[1],.004,.0015))
    pool=m.ramp(m.math('ADD',m.math('MULTIPLY',big,.65),m.math('MULTIPLY',mid,.35)),.44,.56)
    base=shade(m,base,m.math('SUBTRACT',.52,m.math('MULTIPLY',pool,.24)));base=m.mix(m.math('MULTIPLY',joint,.8),base,GRIME)
    # Yellow lane edge toward the lift, scuffed by the carts.
    q=m.node('ShaderNodeSeparateXYZ',i0=p);line=m.math('MULTIPLY',m.ramp(m.math('ABSOLUTE',m.math('ADD',q.outputs[0],1.86)),.052,.046),m.math('MULTIPLY',m.ramp(q.outputs[1],-.3,-.2),m.ramp(mid,.40,.50)))
    side=m.math('MULTIPLY',m.ramp(m.math('ABSOLUTE',m.math('SUBTRACT',q.outputs[1],-.10)),.052,.046),m.math('MULTIPLY',m.ramp(q.outputs[0],2.9,3.0),m.ramp(mid,.42,.52)))
    base=m.mix(m.math('MULTIPLY',m.math('MAXIMUM',line,side),.75),base,(.42,.22,.018,1))
    rough=m.math('ADD',m.math('MULTIPLY',m.math('SUBTRACT',1,pool),.30),m.math('MULTIPLY',fine,.10)) if wet else .5
    h=m.math('ADD',m.math('MULTIPLY',mid,.10),m.math('SUBTRACT',m.math('MULTIPLY',fine,.05),joint))
    return m.finish(base,m.math('ADD',rough,.055),0,h,.16,.0,.02)
library=dict(tread=tread,wall=wall,lift=lift,glass=glass,
 nose=lambda:worn('nose','yellow.png',.55,(.80,.72,.62,1),(.30,.62),.25,.006,.35,.4,.55),
 riser=lambda:worn('riser','brushed.png',.9,(.42,.41,.40,1),(.34,.66),.45,.004,.45,.3,.75),
 skirt=lambda:worn('skirt','brushed.png',1.3,(.42,.41,.40,1),(.36,.70),.45,.005,.55,.3,.6),
 steel=lambda:worn('steel','brushed.png',.8,(.40,.38,.36,1),(.32,.62),.5,.004,.55,.3,.6),
 pipe=lambda:worn('pipe','brushed.png',.7,(.44,.40,.37,1),(.26,.52),.6,.003,.6,.25,.5),
 rail=lambda:worn('rail','yellow.png',.42,(.72,.66,.58,1),(.22,.46),.55,.003,.20,.25,.3),
 yellow=lambda:worn('yellow','yellow.png',.9,(.80,.72,.60,1),(.34,.6),.2,.005,.25,.3,.6),
 red=lambda:worn('red','red.png',.55,(.95,.85,.82,1),(.24,.5),.2,.004,.12,.3,.6),
 box=lambda:worn('box','galv.png',.9,(.60,.61,.57,1),(.35,.6),.35,.004,.4,.25,.55),
 canvas=lambda:plain('canvas',(.50,.36,.19,1),.85,0,9),hose=lambda:plain('hose',(.40,.115,.020,1),.42,0,55),rubber=lambda:plain('rubber',(.016,.016,.017,1),.6),
 deck=lambda:deck(False))

names=sorted({f['material'] for f in data['survey']});points=[];tris=[];index=[];swatches={}
for f in data['survey']:
    # A bake lights the side its winding shows, so wind each face with its normals.
    a,b,d=(Vector(q) for q in f['points'])
    if (b-a).cross(d-a).dot(Vector(f['normals'][0]))<0:
        for k in('points','uv','at','normals'):f[k]=[f[k][0],f[k][2],f[k][1]]
    # Repeats of the open deck swatch must not write over its one lit tile.
    if f['material']=='deck':
        laid=swatches.setdefault(f['chart'],[]);laid.append(1)
        if len(laid)>2:f['uv']=[[-2+u,-2+v] for u,v in f['uv']]
    k=len(points);points+=[place(q) for q in f['points']];tris.append((k,k+1,k+2));index.append(names.index(f['material']))
mesh=bpy.data.meshes.new('stairs');mesh.from_pydata(points,[],tris);mesh.update()
sheet=mesh.uv_layers.new(name='sheet');metres=mesh.uv_layers.new(name='metres');normals=[]
for p,f in zip(mesh.polygons,data['survey']):
    p.material_index=names.index(f['material']);seed=f['chart']*2.399 if f['material']!='lift' and f['material']!='wall' else 0
    if f['material'] in('tread','deck'):seed=round(seed)
    for loop,uv,at,n in zip(p.loop_indices,f['uv'],f['at'],f['normals']):
        sheet.data[loop].uv=(uv[0],1-uv[1]);metres.data[loop].uv=(at[0]+seed%7,at[1]+(seed*1.7)%5);normals.append(place(n))
mesh.normals_split_custom_set(normals)
for n in names:mesh.materials.append(library[n]())
stairs=bpy.data.objects.new('stairs',mesh);scene.collection.objects.link(stairs)

def plane(name,corners,material,cam=True):
    m=bpy.data.meshes.new(name);m.from_pydata([place(q) for q in corners],[],[(0,1,2,3)]);uv=m.uv_layers.new(name='metres')
    for i,q in enumerate([(0,0),(1,0),(1,1),(0,1)]):uv.data[i].uv=q
    m.materials.append(material);o=bpy.data.objects.new(name,m);scene.collection.objects.link(o);return o
floor=plane('floor',[(-90,-.001,90),(90,-.001,90),(90,-.001,-90),(-90,-.001,-90)],deck())
# Slotted drain across the bay mouth and one along the outer apron edge.
def drain(x0,z0,x1,z1,w):
    a,b=Vector((x0,0,z0)),Vector((x1,0,z1));d=(b-a);L=d.length;d/=L;s=Vector((-d.z,0,d.x))*w/2;v=[];q=[]
    def bar(p0,p1,p2,p3,h):
        k=len(v);v.extend(place(p) for p in(p0,p1,p2,p3));v.extend(place(p+Vector((0,h,0))) for p in(p0,p1,p2,p3))
        q.extend([(k+4,k+5,k+6,k+7),(k,k+1,k+5,k+4),(k+1,k+2,k+6,k+5),(k+2,k+3,k+7,k+6),(k+3,k,k+4,k+7)])
    n=int(L/.045)
    for i in range(n):
        p=a+d*(i*.045);bar(p-s,p-s+d*.018,p+s+d*.018,p+s,.006)
    for e in(-1,1):
        o=s*e*1.12;bar(a+o-s*.1,b+o-s*.1,b+o+s*.1,a+o+s*.1,.007)
    m=bpy.data.meshes.new('drain');m.from_pydata(v,[],q);m.update();m.uv_layers.new(name='metres');m.materials.append(bpy.data.materials['steel'])
    g=bpy.data.objects.new('drain',m);scene.collection.objects.link(g)
    pit=plane('pit',[a-s*1.1+Vector((0,.001,0)),b-s*1.1+Vector((0,.001,0)),b+s*1.1+Vector((0,.001,0)),a+s*1.1+Vector((0,.001,0))],plain('pit',(.004,.004,.004,1),.9));return [g,pit]
decked=[floor]+drain(-9,-3.0,-1.45,-3.0,.26)+drain(2.6,1.05,24,1.05,.26)

def lamp(kind,at,power,colour,size=.05,toward=None,size_y=None):
    l=bpy.data.lights.new(kind,kind);l.energy=power;l.color=colour
    if kind=='AREA':
        l.size=size
        if size_y:l.shape='RECTANGLE';l.size_y=size_y
    else:l.shadow_soft_size=size
    o=bpy.data.objects.new(kind,l);o.location=place(at);scene.collection.objects.link(o)
    if toward:o.rotation_euler=(Vector(place(toward))-Vector(place(at))).to_track_quat('-Z','Y').to_euler()
    return o
WARM=(1,.44,.14)
for q,p in zip(data['bulbs'],[55,55,50,50]):lamp('POINT',q,p,WARM,.035)
lamp('AREA',(.2,4.4,3.2),140,(.90,.93,1),2.4,(0,.6,-.6),.35)
lamp('AREA',(2.3,2.7,2.4),62,(1,.62,.32),.45,(0,.5,-.6))
bay=lamp('AREA',(-9,3.2,1.5),260,(.40,.56,1),4,(-1,1,-3),3)
lamp('AREA',(6.5,4.6,5.5),170,(.45,.58,1),5,(4,.6,-1),3)
lamp('AREA',(-4.2,4.2,-5.2),70,(1,.86,.70),1.6,(-3.4,.4,-8.5),.3)
world=bpy.data.worlds.new('dusk');scene.world=world;world.use_nodes=True;bg=world.node_tree.nodes['Background'];bg.inputs[0].default_value=(.11,.17,.36,1);bg.inputs[1].default_value=.55

# What the engine draws behind the set, stood up where the deck can reflect it.
cards={}
for name,v in data['views'].items():
    eye,aim=Vector(v['eye']),Vector(v['aim']);f=(aim-eye).normalized();r=Vector((-f.z,0,f.x)).normalized();u=r.cross(f);D=34;k=math.tan(.6)*D
    m=Mat('card '+name);e=m.node('ShaderNodeEmission',Color=m.node('ShaderNodeTexImage',i0=m.at()).outputs[0],Strength=1.15)
    e.inputs[0].links[0].from_node.image=image(backs+name+'.jpg');m.t.links.new(e.outputs[0],m.out.inputs[0])
    m0=eye+f*D;cards[name]=plane('card '+name,[m0-r*k*1.6-u*k,m0+r*k*1.6-u*k,m0+r*k*1.6+u*k,m0-r*k*1.6+u*k],m.m)
    cards[name].visible_diffuse=False
def view(name,fov=None):
    v=data['views'][name];cam=bpy.data.cameras.new(name);cam.sensor_fit='VERTICAL';cam.angle=fov or v['fov'];o=bpy.data.objects.new(name,cam);scene.collection.objects.link(o)
    o.location=place(v['eye']);o.rotation_euler=(Vector(place(v['aim']))-Vector(place(v['eye']))).to_track_quat('-Z','Y').to_euler();scene.camera=o;return o
def only(name):
    for n,o in cards.items():o.hide_render=n!=name
def save(path,x,y,s=samples):
    r=scene.render;r.resolution_x=x;r.resolution_y=y;r.resolution_percentage=100;r.filepath=path;r.image_settings.file_format='PNG';r.image_settings.color_depth='16';c.samples=s;bpy.ops.render.render(write_still=True)
if 'look' in jobs:
    for name in ('witness','lonner'):view(name);only(name);save(out+'/look-'+name+'.png',960,600)
if 'floor' in jobs:
    sx,sy=data['wet']['span'];stairs.visible_camera=False
    for o in cards.values():o.visible_camera=False
    for name,v in data['views'].items():
        cam=view(name,2*math.atan(math.tan(v['fov']/2)*sy));only(name);bay.visible_glossy=name not in ('west','kade');save(out+'/floor-'+name+'.png',1600,round(1600*sy/sx))
    stairs.visible_camera=bay.visible_glossy=True
if 'bake' in jobs:
    view('witness');only('witness');sheet.active=True
    img=bpy.data.images.new('bake',2048,2048,float_buffer=True,alpha=False)
    for m in mesh.materials:
        n=m.node_tree.nodes.new('ShaderNodeTexImage');n.image=img;m.node_tree.nodes.active=n
    bpy.ops.object.select_all(action='DESELECT');stairs.select_set(True);bpy.context.view_layer.objects.active=stairs
    c.samples=samples;c.use_denoising=False
    # The plain deck patches lie just under the wet floor; lower it out of their way.
    floor.location.z=-.05
    for o in decked[1:]:o.hide_render=True
    b=scene.render.bake;b.margin=3;b.margin_type='EXTEND';b.view_from='ACTIVE_CAMERA';b.use_clear=True;mesh.uv_layers['sheet'].active_render=True
    bpy.ops.object.bake(type='COMBINED',uv_layer='sheet')
    img.filepath_raw=out+'/bake.exr';img.file_format='OPEN_EXR';img.save()
    g=bpy.data.node_groups.new('smooth','CompositorNodeTree');g.interface.new_socket('Image',in_out='OUTPUT',socket_type='NodeSocketColor')
    a=g.nodes.new('CompositorNodeImage');a.image=bpy.data.images.load(out+'/bake.exr');b=g.nodes.new('CompositorNodeDenoise');o=g.nodes.new('NodeGroupOutput')
    g.links.new(a.outputs[0],b.inputs[0]);g.links.new(b.outputs[0],o.inputs[0]);scene.compositing_node_group=g
    for ob in scene.objects:ob.hide_render=ob.type!='CAMERA'
    save(out+'/bake.png',2048,2048,1)
print('DONE')
