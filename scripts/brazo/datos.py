# De los cuerpos a la tabla de la app: radio del brazo y del antebrazo por altura y por ángulo anatómico.
# python datos.py <carpeta con male.json y female.json> ../../frontend/stage-plot-brazo-datos.ts
import json,sys,base64,numpy as np
from scipy.ndimage import gaussian_filter
D,SAL=sys.argv[1],sys.argv[2]; uni=lambda v:v/np.linalg.norm(v)
# Articulaciones del brazo izquierdo con el cuerpo llevado a 1,75 m: hombro, codo (entre los epicóndilos) y pliegue de la muñeca.
J={'male':[(.158,.006,1.385),(.302,.006,1.134),(.3895,-.070,.900)],'female':[(.171,.017,1.390),(.2565,.031,1.119),(.368,-.029,.910)]}
# Lado ancho de la muñeca, hacia el pulgar.
PULGAR={'male':(-.27,-.93,.25),'female':(-.13,-.94,.31)}
A,B,N=13,21,32; filas=[]
for n in ('male','female'):
    r=json.load(open(f'{D}/{n}.json')); V=np.array(r['v']); V*=1.75/np.ptp(V[:,2]); V[:,2]-=V[:,2].min()
    T=np.array([(q[0],q[i],q[i+1]) for q in r['f'] for i in range(1,len(q)-1)]); T=T[(V[T][:,:,0]>.10).all(1)&(V[T][:,:,2]>.84).all(1)&(V[T][:,:,2]<1.47).all(1)]; P0=V[T[:,0]]; E1=V[T[:,1]]-P0; E2=V[T[:,2]]-P0
    H,C,M=(np.array(p) for p in J[n]); u1,u2=uni(C-H),uni(M-C)
    def rayo(o,d):
        p=np.cross(d,E2); det=(E1*p).sum(1); ok=np.abs(det)>1e-14; inv=np.where(ok,1/np.where(ok,det,1),0); s=o-P0; a=(s*p).sum(1)*inv; q=np.cross(s,E1); b=q@d*inv; t=(E2*q).sum(1)*inv
        m=ok&(a>=-1e-6)&(b>=-1e-6)&(a+b<=1+1e-6)&(t>.004); return t[m].min() if m.any() else np.nan
    # Hacia dónde se dobla el codo: ahí queda el pliegue; al otro lado, el olécranon.
    ant=uni(u2-u1*(u2@u1)); ant2=uni(ant-u2*(ant@u2)); lat=lambda t,a:np.cross(a,t)  # brazo izquierdo
    h=np.array(PULGAR[n]); h=uni(h-u2*(h@u2)); palma=np.cross(u2,h); tau=np.arctan2(palma@lat(u2,ant2),palma@ant2)
    if tau>np.pi/2: tau-=2*np.pi
    print(n,'brazo',round(np.linalg.norm(C-H),3),'antebrazo',round(np.linalg.norm(M-C),3),'doblez',round(np.degrees(np.arccos(u1@u2)),1),'pronación',round(np.degrees(tau),1))
    ang=np.arange(N)*2*np.pi/N; R=np.zeros((A+B,N))
    for k in range(A):
        c=H+(C-H)*k/(A-1); R[k]=[rayo(c,ant*np.cos(a)+lat(u1,ant)*np.sin(a)) for a in ang]
    for k in range(B):
        x=k/(B-1); c=C+(M-C)*x; R[A+k]=[rayo(c,ant2*np.cos(a+tau*x)+lat(u2,ant2)*np.sin(a+tau*x)) for a in ang]
    # Arriba el rayo cruza la axila hacia el torso: ahí se deja la forma del brazo libre.
    tope=np.nanmax(R[7]); R=np.where(np.isnan(R)|(R>max(tope*1.12,.05)),np.nan,R)
    for k in range(A-1,-1,-1):
        m=np.isnan(R[k]); R[k][m]=R[k+1][m]
    for k in range(7): R[k]=R[7]*(1+.006*(7-k))
    R[:A]=gaussian_filter(R[:A],(.5,.8),mode=('nearest','wrap')); R[A:]=gaussian_filter(R[A:],(.4,.6),mode=('nearest','wrap'))
    m=(R[A-1]+R[A])/2; R[A-1]=R[A]=m
    for k in (0,4,8,10,12,13,16,20,24,28,32,33): print(k,'cm',' '.join('%.1f'%(x*100) for x in R[k][::4]),'contorno %.1f'%(100*np.linalg.norm(np.diff(np.c_[R[k]*np.cos(ang),R[k]*np.sin(ang)][list(range(N))+[0]],axis=0),axis=1).sum()))
    filas.append(R)
b=np.round(np.array(filas)*3000).astype(int); assert b.min()>20 and b.max()<256,b.max()
open(SAL,'w',encoding='utf8',newline='\n').write('\n'.join(['// Generado por scripts/brazo/datos.py. No se edita a mano.',
 '// Forma del brazo de los cuerpos realistas de «Human Base Meshes» (Blender Studio, CC0), con 1,75 m de estatura.',
 '// Radios en tercios de milímetro, hombre y mujer: filas del hombro al codo y del codo a la muñeca; columnas desde el pliegue del codo (o la palma) hacia el lado del pulgar.',
 f'export const FILAS_BRAZO = {A}, FILAS_ANTEBRAZO = {B}, COLUMNAS_BRAZO = {N};','export const RADIOS_BRAZO = "'+base64.b64encode(bytes(b.ravel().tolist())).decode()+'";','']))
