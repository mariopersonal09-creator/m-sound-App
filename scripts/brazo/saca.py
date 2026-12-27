# Blender sin ventana: saca la malla de los dos cuerpos realistas de «Human Base Meshes» (CC0).
# blender -b human_base_meshes_bundle.blend --python saca.py -- <carpeta>
import bpy,json,sys
for n in ('male','female'):
    o=bpy.data.objects['GEO-body_%s_realistic'%n]
    for m in o.modifiers: m.levels=1
    dg=bpy.context.evaluated_depsgraph_get(); dg.update(); me=o.evaluated_get(dg).to_mesh()
    json.dump({'v':[[round(c,5) for c in v.co] for v in me.vertices],'f':[list(p.vertices) for p in me.polygons]},open(sys.argv[-1]+'/'+n+'.json','w')); print('LISTO',n,len(me.vertices))
