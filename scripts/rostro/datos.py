# Del mapa de distancias a los datos de la app: rellena la oreja, une el cuello, mide párpados y comprime.
import numpy as np,sys,base64
from scipy.sparse import lil_matrix,csr_matrix
from scipy.sparse.linalg import spsolve
from scipy.ndimage import grey_closing,gaussian_filter,gaussian_filter1d,binary_dilation
from scipy.sparse import identity
from PIL import Image
S,sal=sys.argv[1:3]; PASO=8e-6
paso=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def cuello(T,A,radio):
    # Tronco redondeado del cuello, de la camisa a la nuca.
    d=np.stack([np.sin(T)[:,None]*np.sin(A),-np.sin(T)[:,None]*np.cos(A),np.repeat(np.cos(T)[:,None],len(A),1)],-1); r=np.full(d.shape[:2],.02)
    a=np.array([0,.035,1.44]); b=np.array([0,.020,1.600]); u=b-a
    def f(r):
        p=d*r[...,None]+[0,0,1.635]; k=np.clip(((p-a)@u)/(u@u),0,1); return np.linalg.norm(p-a-k[...,None]*u,axis=-1)-(radio+.008*(1-k))
    lo=np.full(d.shape[:2],.01); hi=np.full(d.shape[:2],.26)
    for _ in range(40): m=(lo+hi)/2; g=f(m)<0; lo=np.where(g,m,lo); hi=np.where(g,hi,m)
    return (lo+hi)/2
out=[]
for sx in ("hombre","mujer"):
    D=np.load(f"{S}/{sx}_R.npz"); R=D["R"].copy(); A=D["A"]; T=D["T"]
    P=lambda R:(R*np.sin(T)[:,None]*np.sin(A),-R*np.sin(T)[:,None]*np.cos(A),1.635+R*np.cos(T)[:,None])
    N=cuello(T,A,.0443 if sx=="mujer" else .0525)
    x,y,z=P(np.nan_to_num(R,nan=.2)); az=A[None,:]*np.ones_like(R); tt=T[:,None]*np.ones_like(R); zn=P(N)[2]
    # La app pone su propia oreja: aquí se borra y se rellena la piel que hay detrás.
    falta=(((az-1.78)/.54)**2+((tt-1.82)/.60)**2<1)|np.isnan(R)
    # Bajo la quijada el cuello de la escultura pasa al tronco que entra en la camisa.
    abajo=tt>2.25; salto=np.zeros_like(falta); dR=np.abs(np.diff(np.nan_to_num(R,nan=9),axis=1))>.0045; salto[:,1:]|=dR; salto[:,:-1]|=dR
    falta|=abajo&(binary_dilation(salto,iterations=2)|(z<1.517)|((z<1.540)&(y>-.052)&(az<1.35))|((sx=='mujer')&(z<1.562-.30*np.maximum(0,-.016-y))&(y>-.034)&(y<.090)&(az<3.2))|(np.nan_to_num(R,nan=9)>.172))
    fijo=(zn<1.500)&(tt>2.40); R=np.where(fijo,N,R); falta&=~fijo
    n=R.size; h=np.arange(n).reshape(R.shape); nf,nc=R.shape
    # Relleno que conserva posición y pendiente en el borde (bilaplaciano).
    f1=[];c1=[];v1=[]
    vec=binary_dilation(falta,iterations=1)
    I,J=np.where(vec); esc=(np.gradient(T)[I]/ (np.gradient(A)[J]*np.maximum(.3,np.sin(T[I]))))**2
    for (di,dj,w) in ((-1,0,1),(1,0,1),(0,-1,None),(0,1,None),(0,0,0)):
        i2=np.clip(I+di,0,nf-1); j2=J+dj; j2=np.where(j2<0,1,np.where(j2>=nc,nc-2,j2)); f1.append(np.arange(len(I))); c1.append(h[i2,j2]); v1.append(np.ones(len(I)) if w==1 else esc if w is None else -(2+2*esc))
    M=csr_matrix((np.concatenate(v1),(np.concatenate(f1),np.concatenate(c1))),shape=(len(I),n)); u=falta.ravel(); k=~u; Rk=np.where(u,0,np.nan_to_num(R).ravel())
    Mu=M[:,np.where(u)[0]]; sol=spsolve((Mu.T@Mu+1e-9*identity(u.sum())).tocsc(),-(Mu.T@(M@Rk))); Rk[u]=sol; R=Rk.reshape(R.shape)
    im=np.clip((R-.06)/.14*255,0,255).astype(np.uint8); im=np.stack([im,np.where(falta,255,im),im],-1); Image.fromarray(im).resize((600,1080)).save(f"{S}/relleno_{sx}.png")
    R=gaussian_filter(R,.55,mode=('nearest','mirror'))
    # Detrás de la aleta la piel cae casi de canto: ahí se promedia a lo largo para no dejar rayas.
    dA=np.abs(np.gradient(R,A,axis=1)); w=gaussian_filter(paso(.10,.20,dA)*(np.cos(tt)<.1)*(az<.45),1.0); R=R*(1-w)+gaussian_filter(R,(2.4,1.3),mode=('nearest','mirror'))*w
    # Bajo la oreja, entre la quijada y el cuello, la unión se alisa.
    x,y,z=P(R); w=paso(1.600,1.585,z)*paso(1.528,1.542,z)*paso(-.034,-.012,y)*paso(.070,.052,y); 
    for _ in range(4): R=R*(1-w)+gaussian_filter(R,(2,2),mode=('nearest','mirror'))*w
    if sx=="mujer":
        # Cuello más delgado: se estrecha alrededor de su eje, ya unido, y la base sigue llenando la camisa.
        from scipy.ndimage import map_coordinates,spline_filter
        cf=spline_filter(R,3,mode='mirror'); g=lambda q:map_coordinates(cf,[np.interp(q[0],T,np.arange(len(T))),np.interp(q[1],A,np.arange(len(A)))],order=3,mode='mirror',prefilter=False); lo=np.full(R.shape,.02); hi=R+.002
        for _ in range(26):
            m=(lo+hi)/2; x,y,z=P(m); k=.0*paso(.006,.030,x)*paso(1.478,1.548,z)*paso(1.612,1.565,z)*paso(-.036,-.016,y); x=x/(1-k); z=z-1.635
            r=np.sqrt(x*x+y*y+z*z); dentro=r<g((np.arccos(np.clip(z/r,-1,1)),np.clip(np.arctan2(x,-y),A[0],A[-1]))); lo=np.where(dentro,m,lo); hi=np.where(dentro,hi,m)
        w=paso(1.605,1.585,P(R)[2])*(tt>1.5); d=((lo+hi)/2-R)*w; R=R+gaussian_filter(d,(5,5),mode=('nearest','mirror'))
        x,y,z=P(R); w=paso(1.606,1.594,z)*paso(1.562,1.580,z)*paso(-.074,-.058,y)*paso(.020,.034,x)*paso(.045,.020,y)
        for _ in range(2): R=R*(1-w)+gaussian_filter(R,(3.5,3.5),mode=('nearest','mirror'))*w
    # El hueco de la narina se deja casi a ras: tan hondo atrapa reflejos. Su color lo pone la app.
    x,y,z=P(R); zn=1.5980 if sx=="hombre" else 1.5975; cx,cz,rx,rz=(.0088,zn+.0022,.0062,.0062) if sx=='hombre' else (.0068,zn+.0040,.0052,.0050); cerca=paso(1.25,.85,np.hypot((x-cx)/rx,(z-cz)/rz))*(y<-.075)
    lleno=grey_closing(np.pad(R,((0,0),(24,0)),mode="reflect"),footprint=np.hypot(*np.mgrid[-11:12,-11:12])<11.5)[:,24:]; lleno=gaussian_filter(lleno,1.6,mode=('nearest','mirror')); hondo=(lleno-R)*cerca
    m=hondo>.0025; print("narina",m.sum(),"x",x[m].mean(),"y",(y[m]*lleno[m]/R[m]).mean(),"z",(1.635+(z[m]-1.635)*lleno[m]/R[m]).mean()-zn,"ancho",np.ptp(x[m]),"alto",np.ptp(z[m]))
    R=R+hondo*.93
    # Al reflejar media cara, el centro debe llegar con pendiente cero o queda un surco.
    x,y,z=P(R); w=paso(.10,.03,az)*paso(1.583,1.577,z); R=R*(1-w)+gaussian_filter(R,(0,3),mode=('nearest','mirror'))*w
    # La costura de los labios es un escalón para el mapa: se reparte en unas filas para que el borde no salga dentado.
    x,y,z=P(R); zb=1.5712 if sx=="hombre" else 1.5752; w=paso(.0036,.0014,np.abs(z-zb))*paso(.030,.025,x)*(y<-.06); w=gaussian_filter(w,1.0,mode=('nearest','mirror'))
    R=R*(1-w)+gaussian_filter(R,(2.0,2.5),mode=('nearest','mirror'))*w
    # Bolsas y ojeras de la escultura: se alisan sin tocar el borde del párpado, para que el rostro no se vea cansado.
    x,y,z=P(R); ex,ez=(.0331,1.6352) if sx=="hombre" else (.0321,1.6368); s=np.clip((x-ex)/.0165,-1,1); borde=ez-.0062*np.sqrt(1-s*s*.8)
    w=.85*paso(0,.0030,borde-.0008-z)*paso(1.603,1.613,z)*paso(.0185,.0290,x)*paso(.058,.047,x)*(y<-.03)
    R=R*(1-w)+gaussian_filter(R,8,mode=('nearest','mirror'))*w
    # Mentón un poco más firme: de perfil debe asomar delante del surco del labio.
    x,y,z=P(R); zc=1.5415 if sx=="hombre" else 1.5460; R=R+.0026*np.exp(-((z-zc)/.0075)**2-(x/.0150)**2)*paso(-.050,-.070,y)
    q=np.round(R/PASO).astype(int); pred=np.zeros_like(q); pred[0,0]=0; pred[0,1:]=q[0,:-1]; pred[1:,0]=q[:-1,0]; pred[1:,1:]=q[1:,:-1]+q[:-1,1:]-q[:-1,:-1]
    e=(q-pred).ravel(); zz=np.where(e>=0,2*e,-2*e-1); b=bytearray()
    for v in zz.tolist():
        while v>127: b.append(v&127|128); v>>=7
        b.append(v)
    F=np.load(f"{S}/{sx}_F.npz"); FO=F["FO"]>0; xs=F["xs"]; zf=F["zf"]; c=np.where(FO.any(0))[0]
    up=np.array([zf[np.where(FO[:,j])[0][-1]] for j in c]); lo=np.array([zf[np.where(FO[:,j])[0][0]] for j in c])
    x0,x1=(.0187,.0475) if sx=="hombre" else (.0172,.0470); cx=(x0+x1)/2; an=(x1-x0)/2; zc=1.6352 if sx=="hombre" else 1.6368
    ts=np.linspace(-1,1,21); X=np.r_[x0,xs[c][1:-1],x1]; mi=(up[1]+lo[1])/2-.0003; ma=(up[-2]+lo[-2])/2
    U=np.interp(cx+ts*an,X,gaussian_filter1d(np.r_[mi,up[1:-1],ma],2,mode="nearest"))-zc; L=np.interp(cx+ts*an,X,gaussian_filter1d(np.r_[mi,lo[1:-1],ma],2,mode="nearest"))-zc
    U[0]=L[0]=mi-zc; U[-1]=L[-1]=ma-zc
    print(sx,"bytes",len(b),"R",R.min(),R.max(),"ojo",cx,an,"U",U.max().round(5),"L",L.min().round(5))
    out.append(dict(mapa=base64.b64encode(bytes(b)).decode(),arriba=[round(v*1e6) for v in U],abajo=[round(v*1e6) for v in L]))
np.savez(f"{S}/listo.npz",A=A,T=T)
f=open(sal,"w",encoding="utf-8",newline="\r\n")
f.write("""// Generado por scripts/rostro/datos.py. No se edita a mano.
// Escultura propia sobre «Human Base Meshes» de Blender Studio (Dan Ulrich), CC0: distancia a la piel desde
// el centro del cráneo, en pasos de 8 µm, y bordes de los párpados en micras.
""")
f.write(f"export const AZIMUT = [{','.join(str(round(v*1e5)) for v in A)}];\nexport const INCLINA = [{','.join(str(round(v*1e5)) for v in T)}];\n")
for n,o in zip(("HOMBRE","MUJER"),out): f.write(f"export const {n} = {{\n  arriba: {o['arriba']},\n  abajo: {o['abajo']},\n  mapa: \"{o['mapa']}\",\n}};\n")
f.close()
