# Escultura del rostro de M-Sound sobre «Human Base Meshes» (Blender Studio, CC0).
import bpy,sys,math,numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Matrix,Vector
a=sys.argv[sys.argv.index("--")+1:]; S=a[0]; sal=a[1]; solo=a[2] if len(a)>2 else "ver"; angs=[float(q) for q in (a[3] if len(a)>3 else "0,40,90").split(",")]
esc=float(a[4]) if len(a)>4 else .25; cz=float(a[5]) if len(a)>5 else 1.63
paso=lambda a,b,x:(lambda t:t*t*t*(t*(6*t-15)+10))(np.clip((x-a)/(b-a),0,1))
camp=lambda x,s:np.exp(-(x/s)**2)
G=dict(
 hombre=dict(s=.975,dy=.0459,z=[(0,1.75),(110.7,1.6365),(145,1.6085),(159,1.5950),(183,1.5695),(209,1.5435),(230,1.5270),(300,1.459)],
   nariz=.86,quijada=.90,ojo=1.21,menton=.88,boca=1.5695),
 mujer=dict(s=.95,dy=.0430,z=[(0,1.75),(107,1.6365),(138,1.6085),(156,1.5935),(175,1.5745),(202,1.5490),(221,1.5320),(300,1.457)],
   nariz=.84,quijada=.87,ojo=1.27,menton=.80,boca=1.5745))
def pch(xs,ys,x):
    from bisect import bisect
    xs=np.array(xs,float); ys=np.array(ys,float); h=np.diff(xs); d=np.diff(ys)/h; m=np.empty(len(xs)); m[0]=d[0]; m[-1]=d[-1]
    w1=2*h[1:]+h[:-1]; w2=h[1:]+2*h[:-1]; m[1:-1]=(w1+w2)/(w1/d[:-1]+w2/d[1:])
    i=np.clip(np.searchsorted(xs,x)-1,0,len(h)-1); t=(x-xs[i])/h[i]
    r=(2*t**3-3*t**2+1)*ys[i]+(t**3-2*t**2+t)*h[i]*m[i]+(-2*t**3+3*t**2)*ys[i+1]+(t**3-t**2)*h[i]*m[i+1]
    r=np.where(x<xs[0],ys[0]+(x-xs[0])*m[0],r); return np.where(x>xs[-1],ys[-1]+(x-xs[-1])*m[-1],r)
def alinear(p,g,top):
    zs=[k[0] for k in g["z"]]; zt=[k[1] for k in g["z"]]
    return np.stack([p[:,0]*g["s"],p[:,1]*g["s"]+g["dy"],pch(zs,zt,(top-p[:,2])*1000)],1)
def dorso(v,zs):
    m=v[(abs(v[:,0])<.0022)&(v[:,1]<-.06)]; r=[]
    for z in zs:
        c=m[abs(m[:,2]-z)<.0012][:,1]; r.append(c.min() if len(c) else np.nan)
    r=np.array(r); k=np.isnan(r); r[k]=np.interp(zs[k],zs[~k],r[~k]); return r
def esculpir(v,E,g,sx):
    f=sx=="mujer"; v=v.copy(); x,y,z=v.T
    ax=lambda:abs(v[:,0])
    # 1. Puente romano: del entrecejo a la punta en una línea casi recta.
    zs=np.arange(1.600,1.672,.001); p=dorso(v,zs); zt=zs[p.argmin()]; yt=p.min(); zr=1.6565; yr=np.interp(zr,zs,p)
    u=np.clip((zr-zs)/(zr-zt),0,1); recta=yr+(yt-yr)*u**1.12+.0011*np.sin(np.pi*np.clip(u*1.7,0,1))*(1-u)
    quiere=np.where((zs>zt)&(zs<zr),recta-p,0)*paso(0,.12,u); k=np.ones(7)/7; quiere=np.convolve(np.pad(quiere,3,"edge"),k,"valid")
    v[:,1]+=np.interp(v[:,2],zs,quiere,left=0,right=0)*camp(ax(),.0085+.004*paso(1.63,1.65,v[:,2]))*paso(-.070,-.085,v[:,1])
    # 2. Nariz más angosta y aletas recogidas.
    w=paso(.033,.015,ax())*paso(1.586,1.596,v[:,2])*paso(1.652,1.628,v[:,2])*paso(-.074,-.086,v[:,1]); v[:,0]*=1-(1-g["nariz"])*w
    # 3. Quijada que se afina hacia el mentón.
    w=paso(1.622,1.545,v[:,2])*paso(1.470,1.525,v[:,2])*paso(.032,-.012,v[:,1]); v[:,0]*=1-(1-g["quijada"])*w
    w=paso(1.588,1.536,v[:,2])*paso(1.495,1.525,v[:,2])*paso(-.020,-.078,v[:,1]); v[:,0]*=1-(1-g["menton"])*w
    # Comisuras: suben un poco para que el reposo no se lea triste.
    v[:,2]+=(.0022 if f else .0017)*paso(.006,.024,ax())*paso(.040,.028,ax())*camp(v[:,2]-g["boca"],.010)*paso(-.050,-.070,v[:,1])
    # Borde de la mandíbula más definido: la piel de abajo se recoge.
    yb=np.interp(v[:,1],[-.09,-.02,.012],[1.535,1.549,1.574]); w=camp(v[:,2]-(yb-.010),.0085)*paso(.020,.045,ax())*paso(.020,-.002,v[:,1]); v[:,0]*=1-.055*w
    # Punta: un poco más definida y levantada.
    w=camp(v[:,0],.011)*camp(v[:,2]-zt,.007)*paso(-.096,-.106,v[:,1]); v[:,1]-=.0016*w; v[:,2]+=.0008*w
    # Bolsa bajo el ojo y surco junto a la nariz: más suaves.
    # 4. Ojos un poco más grandes, sin mover su centro.
    E=E.copy()
    for e in E:
        lado=np.sign(e[0]); d=np.hypot(v[:,0]-e[0],v[:,2]-e[2]); v[:,0]+=lado*.0007*paso(.034,.014,d)*paso(-.050,-.062,v[:,1]); e[0]+=lado*.0007
        d=np.sqrt((v[:,0]-e[0])**2+((v[:,2]-e[2])*1.25)**2); w=(1+(g["ojo"]-1)*paso(.030,.012,d)*paso(-.050,-.062,v[:,1]))
        for c in (0,1,2): v[:,c]=e[c]+(v[:,c]-e[c])*w
        e[3]*=g["ojo"]
    if f:
        # 5. Rasgos propios de la mujer. Frente alta, vertical y redonda; entrecejo y arco de la ceja sin saliente.
        fr=paso(-.045,-.065,v[:,1]); v[:,1]-=.0030*camp(v[:,2]-1.6935,.0165)*camp(v[:,0],.036)*fr
        v[:,1]+=.0005*camp(v[:,2]-1.6600,.0065)*camp(v[:,0],.013)*fr
        v[:,1]+=.0013*camp(np.hypot((ax()-.0290)*.5,v[:,2]-1.6530),.0065)*fr
        # Mejilla llena, sin hueco, y quijada en óvalo: el ángulo sube hacia la oreja.
        s=np.sign(v[:,0]); v[:,0]+=s*.0010*camp(np.hypot(v[:,2]-1.5850,(v[:,1]+.052)*.6),.0150)*paso(.020,.036,ax())
        w=paso(1.594,1.548,v[:,2])*paso(1.515,1.532,v[:,2])*paso(.012,-.014,v[:,1])*paso(-.082,-.040,v[:,1]); v[:,0]*=1-.05*w
        # Mentón pequeño y redondo.
        w=paso(1.588,1.542,v[:,2])*paso(1.510,1.528,v[:,2])*paso(-.030,-.070,v[:,1]); v[:,0]*=1-.07*w; v[:,2]+=.0024*w*camp(ax()-.0165,.0085)
    return v,E
def malla(n,v,q):
    me=bpy.data.meshes.new(n); me.from_pydata(v.tolist(),[],q.tolist()); return me
def esfera(e):
    import bmesh; b=bmesh.new(); bmesh.ops.create_uvsphere(b,u_segments=64,v_segments=40,radius=e[3]); bmesh.ops.translate(b,verts=b.verts,vec=e[:3]); me=bpy.data.meshes.new("o"); b.to_mesh(me); b.free(); return me
bpy.ops.wm.read_factory_settings(use_empty=True); res={}
for sx in ("hombre","mujer"):
    D=np.load(f"{S}/{sx}.npz"); g=G[sx]; v=alinear(D["v"],g,float(D["top"])); E=np.c_[alinear(D["ojos"][:,:3],g,float(D["top"])),D["ojos"][:,3]*g["s"]]
    v,E=esculpir(v,E,g,sx); res[sx]=(v,D["q"],E)
    zs=np.arange(1.530,1.672,.006); print("DORSO",sx," ".join(f"{z:.3f}:{y*1000:.1f}" for z,y in zip(zs,dorso(v,zs)))); print("DORSO ojos",E[0].round(4))
    np.savez(f"{S}/{sx}_final.npz",v=v,q=D["q"],ojos=E)
if solo=="muestra":
    # Distancia a la piel en cada dirección desde el centro del cráneo. Filas y columnas más juntas sobre el rostro.
    def nodos(n,fin,rho):
        q=np.linspace(0,fin,8001); c=np.concatenate([[0],np.cumsum((rho(q[1:])+rho(q[:-1]))/2)]); return np.interp(np.linspace(0,c[-1],n),c,q)
    A=nodos(200,math.pi,lambda a:1+6.5*paso(1.35,.62,a)); T=nodos(364,3.12,lambda t:1+3.4*(paso(1.02,1.30,t)-paso(2.44,2.62,t)))
    C=Vector((0,0,1.635))
    for sx in res:
        v,q,E=res[sx]; ne=len(v); vs=[v]; qs=q.tolist()
        for e in E:
            me=esfera(e); n0=sum(len(k) for k in vs); vs.append(np.array([w.co for w in me.vertices])); qs+=[[n0+i for i in f.vertices] for f in me.polygons]
        nq=len(q); B=BVHTree.FromPolygons(np.concatenate(vs).tolist(),qs)
        R=np.full((len(T),len(A)),np.nan); O=np.zeros_like(R)
        for i,t in enumerate(T):
            for j,az in enumerate(A):
                d=Vector((math.sin(t)*math.sin(az),-math.sin(t)*math.cos(az),math.cos(t)))
                if t>2.25: h=B.ray_cast(C+d*.155,-d,.155)
                else: h=B.ray_cast(C+d*.19,-d,.19)
                if h[0] is not None: R[i,j]=(h[0]-C).length; O[i,j]=h[2]>=nq
        xs=np.arange(0,.0601,.0003); zf=np.arange(1.520,1.6702,.0003); F=np.full((len(zf),len(xs)),np.nan); FO=np.zeros_like(F)
        for i,zz in enumerate(zf):
            for j,xx in enumerate(xs):
                h=B.ray_cast(Vector((xx,-.2,zz)),Vector((0,1,0)),.25)
                if h[0] is not None: F[i,j]=h[0].y; FO[i,j]=h[2]>=nq
        np.savez(f"{S}/{sx}_F.npz",F=F,FO=FO,xs=xs,zf=zf)
        np.savez(f"{S}/{sx}_R.npz",R=R,O=O,A=A,T=T,E=E); print("DORSO muestra",sx,np.isnan(R).sum(),np.diff(A).min(),np.diff(T).min())
if solo=="ver":
    s=bpy.context.scene; m=bpy.data.materials.new("arc"); p=m.node_tree.nodes["Principled BSDF"]; p.inputs["Base Color"].default_value=(.42,.36,.33,1); p.inputs["Roughness"].default_value=.55
    for i,sx in enumerate(res):
        v,q,E=res[sx]; ms=[malla(sx,v,q)]+[esfera(e) for e in E]
        for me in ms:
            me.materials.append(m); me.shade_smooth()
            for j,g in enumerate(angs):
                ob=bpy.data.objects.new("o",me); s.collection.objects.link(ob); ob.matrix_world=Matrix.Translation((j*3,0,-i*3))@Matrix.Rotation(math.radians(-g),4,"Z")
    cam=bpy.data.objects.new("c",bpy.data.cameras.new("c")); s.collection.objects.link(cam); s.camera=cam; cam.data.type="ORTHO"; cam.data.ortho_scale=esc; cam.rotation_euler=(math.pi/2,0,0); cam.data.clip_start=.01
    for r,e in (((55,0,-40),2.6),((70,0,55),.5),((-60,0,170),.7)):
        l=bpy.data.objects.new("l",bpy.data.lights.new("l","SUN")); l.data.energy=e; l.data.angle=.15; l.rotation_euler=[math.radians(x) for x in r]; s.collection.objects.link(l)
    w=bpy.data.worlds.new("w"); s.world=w; w.node_tree.nodes["Background"].inputs[0].default_value=(.16,.17,.19,1)
    s.render.engine="BLENDER_EEVEE"; s.eevee.taa_render_samples=12; s.view_settings.view_transform="Standard"; s.render.resolution_x=s.render.resolution_y=420; s.render.image_settings.file_format="PNG"
    for i in range(2):
        for j,g in enumerate(angs): cam.location=(j*3-(.03 if esc>.2 else .075)*math.sin(math.radians(g)),-1.2,cz-i*3); s.render.filepath=f"{sal}_{i}_{j}.png"; bpy.ops.render.render(write_still=True)
