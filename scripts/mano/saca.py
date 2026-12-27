# Blender sin ventana: saca la mano realista de «Human Base Meshes» (CC0) en sus dos niveles y mide la luz que le llega a cada punto.
# blender -b human_base_meshes_bundle.blend --python saca.py -- mano.json
import bpy,json,sys,math,random
from mathutils import Vector
from mathutils.bvhtree import BVHTree
o=bpy.data.objects['Hand  - Realistic']; r={}
for nivel in (0,1):
    for m in o.modifiers: m.levels=nivel
    dg=bpy.context.evaluated_depsgraph_get(); dg.update(); me=o.evaluated_get(dg).to_mesh()
    r[nivel]={'v':[[round(c,6) for c in v.co] for v in me.vertices],'n':[[round(c,4) for c in v.normal] for v in me.vertices],'f':[list(p.vertices) for p in me.polygons]}
V=[Vector(v) for v in r[1]['v']]; N=[Vector(n) for n in r[1]['n']]; arbol=BVHTree.FromPolygons(V,r[1]['f']); random.seed(3); luz=[]
rayos=[]
for i in range(160):
    z=math.sqrt(1-(i+.5)/160); a=i*2.399963; s=math.sqrt(1-z*z); rayos.append((s*math.cos(a),s*math.sin(a),z))
for v,n in zip(V,N):
    t=n.orthogonal().normalized(); b=n.cross(t); libre=0
    for x,y,z in rayos:
        d=arbol.ray_cast(v+n*4e-4,t*x+b*y+n*z,.035)[3]; libre+=1 if d is None else (d/.035)**.8
    luz.append(round(libre/160,4))
r['luz']=luz; json.dump(r,open(sys.argv[-1],'w')); print('LISTO',len(V),min(luz),max(luz))
