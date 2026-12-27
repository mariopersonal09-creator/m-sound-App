import bpy,sys,numpy as np
S=sys.argv[-1]
for sx,n in (("hombre","GEO-body_male_realistic"),("mujer","GEO-body_female_realistic")):
    o=bpy.data.objects[n]
    sc=bpy.data.scenes.new("v"+sx); bpy.context.window.scene=sc
    c=o.copy(); c.data=o.data.copy(); sc.collection.objects.link(c)
    for m in c.modifiers:
        if m.type=="MULTIRES": m.levels=3
    bpy.context.view_layer.update()
    e=c.evaluated_get(bpy.context.evaluated_depsgraph_get()); me=bpy.data.meshes.new_from_object(e); me.transform(c.matrix_world)
    v=np.empty(len(me.vertices)*3); me.vertices.foreach_get("co",v); v=v.reshape(-1,3)
    q=np.empty(len(me.loops),dtype=np.int64); me.loops.foreach_get("vertex_index",q); q=q.reshape(-1,4)
    ojos=[]
    for l in "LR":
        k=bpy.data.objects[f"{n}.eye.{l}"]; w=np.array([k.matrix_world@x.co for x in k.data.vertices]); ojos.append((*((w.max(0)+w.min(0))/2),(w[:,2].max()-w[:,2].min())/2))
    top=v[:,2].max(); ok=v[:,2]>top-.36; cx=(ojos[0][0]+ojos[1][0])/2
    ok&=abs(v[:,0]-cx)<.17
    mapa=-np.ones(len(v),dtype=np.int64); mapa[ok]=np.arange(ok.sum()); q=q[ok[q].all(1)]
    v=v[ok]-[cx,0,0]; ojos=np.array(ojos)-[cx,0,0,0]
    np.savez(f"{S}/{sx}.npz",v=v,q=mapa[q],ojos=ojos,top=top)
    print("CAB",sx,len(v),len(q),"top",round(top,4)); print("CAB ojos",ojos.round(4).tolist())
    m=v[(abs(v[:,0])<.0006)&(v[:,1]<ojos[0][1]+.02)&(v[:,2]<ojos[0][2]+.05)]; m=m[np.argsort(-m[:,2])]
    print("PERFIL"," ".join(f"{(a[2]-top)*1000:.0f}:{a[1]*1000:.1f}" for a in m[::4]))
