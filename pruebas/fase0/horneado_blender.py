import bpy,sys,time,math
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
def mat(n,c,r=.6,m=0,e=0):
    M=bpy.data.materials.new(n);M.use_nodes=True;b=[x for x in M.node_tree.nodes if x.type=='BSDF_PRINCIPLED'][0]
    b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=m
    if e:b.inputs['Emission Color'].default_value=(*c,1);b.inputs['Emission Strength'].default_value=e
    return M
def box(n,c,s,M,bev=.01):
    bpy.ops.mesh.primitive_cube_add(size=1,location=c);o=bpy.context.object;o.name=n;o.scale=s
    bpy.ops.object.transform_apply(location=False,scale=True)
    if bev:
        b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=4
        bpy.ops.object.modifier_apply(modifier='b')
    bpy.ops.object.shade_smooth_by_angle(angle=.6)
    o.data.materials.append(M);return o
def cyl(n,c,r,d,M,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=r,depth=d,location=c,rotation=rot);o=bpy.context.object;o.name=n
    b=o.modifiers.new('b','BEVEL');b.width=r*.2;b.segments=3;bpy.ops.object.modifier_apply(modifier='b')
    bpy.ops.object.shade_smooth_by_angle(angle=.6);o.data.materials.append(M);return o
P=mat('pared',(.10,.12,.30));D=mat('puerta',(.13,.15,.38),.45);B=mat('laton',(.75,.42,.16),.28,.9);W=mat('madera',(.22,.09,.04),.5);K=mat('negro',(.01,.01,.02),.3);SC=mat('pantalla',(.03,.12,.28),.3,0,1.2)
box('suelo',(0,-1.5,-.05),(2.4,5,.1),W,0);box('techo',(0,-1.5,2.75),(2.4,5,.1),P,0)
for x in(-1.2,1.2):box('lado',(x,-1.5,1.35),(.1,5,2.8),P,0)
for x in(-.86,.86):box('muro',(x,.05,1.35),(.7,.12,2.8),P,0)
box('dintel',(0,.05,2.45),(1.1,.12,.7),P,0)
for x in(-.52,.52):box('marco',(x,-.03,1.05),(.09,.12,2.1),D,.02)
box('marcos',(0,-.03,2.12),(1.14,.12,.09),D,.02)
box('hoja',(0,.02,1.07),(.94,.05,2.06),D,.01)
for x in(-.22,.22):
    for z,h in((.52,.72),(1.45,.9)):
        box('m',(x,-.012,z),(.36,.03,h),D,.014);box('p',(x,-.022,z),(.27,.03,h-.09),D,.014)
cyl('roseta',(.38,-.03,1.02),.045,.03,B,(math.pi/2,0,0));cyl('cuello',(.38,-.06,1.02),.018,.07,B,(math.pi/2,0,0));cyl('manilla',(.32,-.09,1.02),.017,.15,B,(0,math.pi/2,0))
box('placa',(.36,-.02,1.62),(.2,.025,.09),B);cyl('cerrojo',(.38,-.05,1.62),.018,.24,B,(0,math.pi/2,0));cyl('ojo',(.38,-.03,.9),.022,.02,B,(math.pi/2,0,0))
t=box('movil',(-.13,-1.62,1.12),(.15,.012,.31),K,.005);t.rotation_euler=(-.25,.12,.1)
q=box('pant',(-.13,-1.6285,1.12),(.138,.003,.295),SC,.001);q.rotation_euler=(-.25,.12,.1)
def luz(t,n,l,e,c,rot=(0,0,0),**k):
    d=bpy.data.lights.new(n,t);d.energy=e;d.color=c
    for a,v in k.items():setattr(d,a,v)
    o=bpy.data.objects.new(n,d);o.location=l;o.rotation_euler=rot;S.collection.objects.link(o)
luz('AREA','bajo',(0,.35,.12),60,(1,.38,.08),(math.radians(-80),0,0),size=.9)
luz('AREA','luna',(-.8,-2.6,2.5),28,(.35,.45,1),(math.radians(40),0,math.radians(-20)),size=.4)
luz('AREA','relleno',(.8,-3,1.5),5,(.5,.45,.9),(math.radians(80),0,.3),size=1.5)
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.02,.025,.07,1)
c=bpy.data.cameras.new('c');c.sensor_fit='VERTICAL';c.angle=math.radians(62);o=bpy.data.objects.new('c',c);o.location=(.02,-2.15,1.38);S.collection.objects.link(o);S.camera=o
o.rotation_euler=(Vector((.02,0,.95))-o.location).to_track_quat('-Z','Y').to_euler()
S.render.resolution_x=1080;S.render.resolution_y=1920
bpy.ops.export_scene.gltf(filepath='/home/claude/banco/web/esc.glb',export_lights=False,export_cameras=False)
def r(n):
    t=time.time();S.render.filepath=f'/home/claude/banco/{n}.png';bpy.ops.render.render(write_still=True);print('TIEMPO',n,round(time.time()-t,1),flush=True)
S.render.engine='CYCLES';S.cycles.samples=64;S.cycles.use_denoising=True;S.cycles.max_bounces=4
S.view_settings.view_transform='AgX'
bpy.ops.object.select_all(action='DESELECT')
br=[o for o in S.objects if o.type=='MESH' and o.data.materials[0] is B];mv=[bpy.data.objects['movil'],bpy.data.objects['pant']]
for o in mv:o.hide_render=True
est=[o for o in S.objects if o.type=='MESH' and o not in br and o not in mv]
for o in est:o.select_set(True)
bpy.context.view_layer.objects.active=est[0];bpy.ops.object.join();J=bpy.context.object
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.003);bpy.ops.object.mode_set(mode='OBJECT')
im=bpy.data.images.new('luz',2048,2048,float_buffer=True)
for m in J.data.materials:
    n=m.node_tree.nodes.new('ShaderNodeTexImage');n.image=im;m.node_tree.nodes.active=n
t=time.time();bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT','COLOR'},margin=8);print('TIEMPO horneado',round(time.time()-t,1))
im.filepath_raw='/home/claude/banco/web/luz.hdr';im.file_format='HDR';im.save()
nm=bpy.data.materials.new('horneado');J.data.materials.clear();J.data.materials.append(nm);J.name='estatico'
bpy.ops.export_scene.gltf(filepath='/home/claude/banco/web/hib.glb',export_lights=False,export_cameras=False)
