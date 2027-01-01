import json,sys,os,numpy as np
o,d,paso,defs=sys.argv[1],sys.argv[2],float(sys.argv[3]),sys.argv[4]=='1'
J=json.load(open(o+'/personaje.json')); B=open(o+'/modelo.bin','rb').read(); out=bytearray(); tot=[0,0]
def mete(a):
    while len(out)%4: out.append(0)
    p=len(out); out.extend(a.tobytes()); return p
for p in J['partes']:
    n=p['n']; rd=lambda off,t,k:np.frombuffer(B,t,n*k,off).reshape(n,k)
    P=rd(p['pos'],'<f4',3); I=np.frombuffer(B,'<u4',p['i'],p['ind']).reshape(-1,3)
    _,idx,inv=np.unique(np.round(P/paso).astype(int),axis=0,return_index=True,return_inverse=True); inv=inv.ravel()
    T=inv[I]; T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]; T=np.unique(T,axis=0)
    tot[0]+=len(I); tot[1]+=len(T)
    q={k:v for k,v in p.items()}; N=rd(p['nor'],'i1',3); C=rd(p['col'],'u1',3)
    q['n']=len(idx); q['i']=T.size; q['pos']=mete(P[idx]); q['nor']=mete(N[idx]); q['col']=mete(C[idx]); q['ind']=mete(T.astype('<u4'))
    if p.get('hue') is not None: q['hue']=mete(rd(p['hue'],'u1',4)[idx]); q['pes']=mete(rd(p['pes'],'u1',4)[idx])
    q['defs']=[{**f,'pos':mete(rd(f['pos'],'<i2',3)[idx]),'nor':mete(rd(f['nor'],'i1',3)[idx])} for f in p['defs'] if defs or f['nombre'] in('parpado50','parpado100')]
    J_=q; p.clear(); p.update(q)
while len(out)%4: out.append(0)
os.makedirs(d,exist_ok=True); open(d+'/modelo.bin','wb').write(out); json.dump(J,open(d+'/personaje.json','w')); print(o.split('/')[-1],tot,len(out)>>10,'KB')
