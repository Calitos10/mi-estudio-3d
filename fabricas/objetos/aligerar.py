"""Versión ligera de un objeto de la biblioteca, para verlo de lejos con la misma luz horneada.
Uso: .cache/blender/bin/python fabricas/objetos/aligerar.py <objeto> <proporción>. Crea lejos.glb y lo apunta en objeto.json."""
import bpy, bmesh, json, os, sys
n, r = sys.argv[1], float(sys.argv[2]); b = os.path.join(os.path.dirname(__file__), '../../biblioteca/objetos', n); f = os.path.join(b, 'objeto.json'); d = json.load(open(f))
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.join(b, d['modelo']))
for o in [o for o in bpy.data.objects if o.type == 'MESH']:
    bpy.context.view_layer.objects.active = o; [q.select_set(q == o) for q in bpy.data.objects]; a = len(o.data.polygons)
    # Las piezas pequeñas (cajas) se quedan igual; solo se simplifica lo que tiene muchas caras
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.mesh.separate(type='LOOSE'); bpy.ops.object.mode_set(mode='OBJECT'); T = [q for q in bpy.context.selected_objects if q.type == 'MESH']
    for q in T:
        c = len(q.data.polygons)
        if c <= 40: continue
        if sorted(q.dimensions)[1] > .9 and c > 300: # plancha con agujero: solo la cara que se ve (+z)
            bm = bmesh.new(); bm.from_mesh(q.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.y > -.5], context='FACES'); bm.to_mesh(q.data); bm.free()
        bpy.context.view_layer.objects.active = q; m = q.modifiers.new('d', 'DECIMATE')
        if sorted(q.dimensions)[1] > .9 and c > 300: m.decimate_type = 'DISSOLVE'; m.angle_limit = .12; m.use_dissolve_boundaries = True # planchas con agujero: solo se unen caras planas
        else: m.ratio = max(r, 10 / c)
        bpy.ops.object.modifier_apply(modifier='d'); print('  pieza', c, '->', sum(len(f.vertices) - 2 for f in q.data.polygons))
    bpy.context.view_layer.objects.active = o; bpy.ops.object.join(); o.data.polygons.foreach_set('use_smooth', [False] * len(o.data.polygons)); print(n, o.name, a, '->', len(o.data.polygons), 'atributos', [k.name for k in o.data.color_attributes])
bpy.ops.export_scene.gltf(filepath=os.path.join(b, 'lejos.glb'), export_format='GLB', export_materials='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=True, export_normals=True, export_yup=True)
d['lejos'] = 'lejos.glb'; json.dump(d, open(f, 'w'), ensure_ascii=False, indent=1)
