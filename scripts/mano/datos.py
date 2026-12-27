# De la malla de la mano a los datos de la app: articulaciones, pesos de cada dedo, uñas y sombra suave. python datos.py mano.json salida.ts
import numpy as np,json,sys,base64
from scipy.sparse import coo_matrix,diags
from scipy.sparse.linalg import spsolve
from scipy.interpolate import RBFInterpolator
r=json.load(open(sys.argv[1])); V=np.array(r['1']['v']); N=np.array(r['1']['n']); F0=r['0']['f']; F1=r['1']['f']; luz=np.array(r['luz']); n0=len(r['0']['v'])
# Numeración propia del segundo nivel: puntos, aristas y caras en el orden en que aparecen.
E={}
for q in F0:
    for a,b in zip(q,q[1:]+q[:1]): E.setdefault((min(a,b),max(a,b)),len(E))
vec={}
for q in F1:
    k=[i for i,x in enumerate(q) if x<n0]; assert len(k)==1; k=k[0]; vec.setdefault(q[k],[]).append((q[(k+1)%4],q[(k+2)%4],q[(k+3)%4]))
arista={}; centro={}
de={}
for v,l in vec.items():
    for a,c,b in l: de.setdefault(a,set()).add(v); de.setdefault(b,set()).add(v); centro.setdefault(c,set()).add(v)
for a,s in de.items(): arista[tuple(sorted(s))]=a
caraDe={frozenset(s):c for c,s in centro.items()}
orden=list(range(n0))+[arista[e] for e in E]+[caraDe[frozenset(q)] for q in F0]
assert sorted(orden)==list(range(len(V))); V=V[orden]; N=N[orden]; luz=luz[orden]; e0=n0; c0=n0+len(E)
Q=[]
for i,q in enumerate(F0):
    m=[e0+E[(min(a,b),max(a,b))] for a,b in zip(q,q[1:]+q[:1])]
    for k in range(len(q)): Q.append((q[k],m[k],c0+i,m[k-1]))
# Articulaciones medidas en los pliegues de la malla: nudillo, media, última y punta. El pulgar empieza en el carpo.
J={'indice':[(.0345,-.0025,-.1000),(.0455,-.0002,-.1445),(.0512,.0072,-.1685),(.0538,.0120,-.1896)],
   'medio':[(.0110,-.0030,-.1030),(.0142,-.0008,-.1525),(.0172,.0078,-.1800),(.0183,.0140,-.2047)],
   'anular':[(-.0105,.0000,-.0985),(-.0134,.0027,-.1445),(-.0128,.0130,-.1715),(-.0110,.0238,-.1925)],
   'menique':[(-.0310,.0040,-.0930),(-.0432,.0108,-.1268),(-.0480,.0155,-.1460),(-.0533,.0206,-.1657)],
   'pulgar':[(.0270,.0100,-.0230),(.0570,.0167,-.0595),(.0745,.0227,-.0885),(.0935,.0245,-.1122)]}
J={k:np.array(v) for k,v in J.items()}; uni=lambda v:v/np.linalg.norm(v)
# Grafo de la malla con peso inverso a la distancia.
a=np.array([(x,y) for q in Q for x,y in zip(q,q[1:]+q[:1])]); a=np.vstack([a,a[:,::-1]]); d=np.linalg.norm(V[a[:,0]]-V[a[:,1]],axis=1); n=len(V)
W=coo_matrix((1/d,(a[:,0],a[:,1])),shape=(n,n)).tocsr(); L=(diags(np.asarray(W.sum(1)).ravel())-W).tocsr()
def dedoDe(z):
    # Componentes sueltos por debajo de una altura: cada dedo por separado.
    ok=V[:,2]<z; p=list(range(n))
    def f(x):
        while p[x]!=x: p[x]=p[p[x]]; x=p[x]
        return x
    for x,y in a:
        if ok[x] and ok[y]: p[f(x)]=f(y)
    return np.array([f(i) if ok[i] else -1 for i in range(n)])
nombres=['indice','medio','anular','menique','pulgar']; libre={}
for nom,z in zip(nombres,(-.1275,-.1275,-.1255,-.1175,-.0800)):
    g=dedoDe(z); punta=int(np.argmin(np.linalg.norm(V-J[nom][3],axis=1))); libre[nom]=g==g[punta]; assert 60<libre[nom].sum()<900,(nom,libre[nom].sum())
pesos=[]
for nom in nombres:
    c,m=J[nom][0],J[nom][1]; eje=uni(m-c); s=(V-c)@eje; lat=np.linalg.norm(V-c-np.outer(s,eje),axis=1)
    if nom=='pulgar':
        largo=np.linalg.norm(m-c); uno=libre[nom]|((s>largo*.86)&(lat<.021)&(V[:,0]>.040)); cero=(s<-.008)|(V[:,0]<.004)|((lat>.030)&~uno)|(V[:,2]<-.100)&~libre[nom]
    else:
        uno=libre[nom]; cero=s<-.013
        for otro in nombres:
            if otro!=nom: cero=cero|libre[otro]
        cero=cero|(lat>.024)
    cero&=~uno; fijo=uno|cero; x=uno.astype(float); q=~fijo
    # Dos pasadas: el laplaciano doble deja la piel del nudillo sin quiebre.
    B=(L@diags(1/np.asarray(W.sum(1)).ravel())@L); M=.0*L+B; x[q]=spsolve(M[q][:,q].tocsc(),-(M[q][:,fijo]@x[fijo])); pesos.append(np.clip(x,0,1))
P=np.array(pesos); tot=P.sum(0); P=np.where(tot>1,P/np.maximum(tot,1e-9),P)
# Uñas: placa sobre la última falange, medida desde la punta.
placas=[]; dorso={}; yema={}
for nom in nombres:
    dip,tip=J[nom][2],J[nom][3]; eje=uni(tip-dip); l=np.linalg.norm(tip-dip); s=(V-dip)@eje
    guia=np.array([1,-.15,.25]) if nom=='pulgar' else np.array([0,-1,0.]); guia=uni(guia-eje*(guia@eje))
    for _ in range(4 if nom=='pulgar' else 0):
        m=(libre[nom])&(s>l*.45)&(s<l*.92)&(N@guia>.80); g=N[m].mean(0); guia=uni(g-eje*(g@eje))
    dorso[nom]=guia; ancho=np.cross(eje,guia); sec=libre[nom]&(s>l*.5)&(s<l*.9); w=np.ptp(V[sec]@ancho)/2; cx=((V[sec]@ancho).max()+(V[sec]@ancho).min())/2
    # Placa de 9 × 11 puntos pegada a la piel: cutícula redonda, lados casi rectos y borde libre que asoma.
    sup=libre[nom]&(s>l*.15)&(N@guia>.12); alto=RBFInterpolator(np.c_[V[sup]@ancho,s[sup]],(V[sup]-dip)@guia,smoothing=2e-7,kernel='thin_plate_spline')
    mitad=w*(.80 if nom=='pulgar' else .76); y0,y1=l*(.46 if nom=='pulgar' else .49),l*1.0; G=[]
    for a in np.linspace(0,1,11):
        # Media elipse en la cutícula; el borde libre es un arco suave.
        for b in np.linspace(-1,1,9):
            y=y0+(y1-y0)*(a+(1-a)*.26*(1-np.sqrt(max(0,1-(abs(b)*.97)**2)))-a*.13*b*b); x=cx+mitad*b*(.90+.10*np.sin(np.pi*min(1,a*1.2))); h=float(alto(np.array([[x,min(y,l*.93)]]))[0]); borde=max(abs(b),1-a*1.0 if a<.12 else 0)
            G.append(dip+eje*y+ancho*(x-dip@ancho)+guia*(h+(.00045 if abs(b)<1 and 0<a else -.0002)-.0012*max(0,(y-l*.93)/(l*.07))**2))
    placas.append(np.array(G))
    # Yema: piel de la cara palmar a 7 mm de la punta.
    m=libre[nom]&(np.abs(s-(l-.0065))<.0035)&(N@-guia>.75); p=V[m].mean(0); yema[nom]=p; print(nom,'dorso',guia.round(3),'yema',p.round(4),'uña mm',round(mitad*2e3,1),round((y1-y0)*1e3,1),'largo',[round(float(np.linalg.norm(J[nom][k+1]-J[nom][k])),4) for k in range(3)],'peso medio',int(((P[nombres.index(nom)]>.02)&(P[nombres.index(nom)]<.98)).sum()))
palma=(np.abs(V[:,0]-.004)<.012)&(np.abs(V[:,2]+.088)<.006)&(N[:,1]>.7); print('palma',V[palma].mean(0).round(4))
# Empaquetado: enteros en zigzag de siete bits.
sal=bytearray()
def pon(x):
    x=int(x); x=x*2 if x>=0 else -2*x-1
    while x>127: sal.append(x&127|128); x>>=7
    sal.append(x)
prev=0
for q in F0:
    pon(len(q)-4)
    for i in q: pon(i-prev); prev=i
X=np.round(V/1e-5).astype(int); prev=np.zeros(3,int)
for i in range(n0):
    for k in range(3): pon(X[i,k]-prev[k])
    prev=X[i]
for (x,y),i in E.items():
    for k in range(3): pon(X[e0+i,k]-(X[x,k]+X[y,k])//2)
for i,q in enumerate(F0):
    for k in range(3): pon(X[c0+i,k]-sum(int(X[j,k]) for j in q)//len(q))
for p in P:
    b=np.round(p*200).astype(int); i=0
    while i<n:
        j=i
        while j<n and b[j]==b[i]: j+=1
        pon(j-i); pon(b[i]); i=j
    
tono=np.round((luz-luz.min())/(luz.max()-luz.min())*40).astype(int); prev=0
for t in tono: pon(t-prev); prev=t
for G in placas:
    prev=np.zeros(3,int)
    for q in np.round(G/1e-5).astype(int):
        for k in range(3): pon(q[k]-prev[k])
        prev=q
f=lambda v:'['+','.join(('%.4f'%x).replace('0.','.',1) if abs(x)<1 else '%.4f'%x for x in v)+']'
ts=['// Generado por scripts/mano/datos.py. No se edita a mano.','// Mano realista de «Human Base Meshes» de Blender Studio, CC0: mano derecha en reposo, dedos hacia −z, palma hacia +y',
 '// y pulgar hacia +x, con la muñeca en el origen. Metros; la malla va en pasos de 10 µm.',f'export const PUNTOS = {n0}, ARISTAS = {len(E)}, CARAS = {len(F0)};',
 '/** Nudillo, media, última y yema de índice, medio, anular, meñique y pulgar; y hacia dónde mira la uña. */','export const DEDOS = ['+',\n  '.join('{ huesos: ['+', '.join(f(J[m][k]) for k in range(3))+', '+f(yema[m])+'], dorso: '+f(dorso[m])+' }' for m in nombres)+'] as const;',
 'export const MALLA = "'+base64.b64encode(bytes(sal)).decode()+'";','']
open(sys.argv[2],'w',encoding='utf8',newline='\n').write('\n'.join(ts)); print('bytes',len(sal),'texto',len(ts[-2]))
np.savez(sys.argv[1].replace('.json','.npz'),V=V,Q=np.array(Q),P=P,placas=np.array(placas),luz=luz,N=N)
