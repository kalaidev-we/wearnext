import numpy as np
from pathlib import Path
folder=Path('.work/mpfb/src/mpfb/data')
pts=[];faces={};part=''
for line in open(folder/'3dobjs/base.obj'):
 p=line.split()
 if not p:continue
 if p[0]=='v':pts.append(list(map(float,p[1:4])))
 if p[0]=='g':part=p[1];faces[part]=[]
 if p[0]=='f':faces[part].append([int(i.split('/')[0])-1 for i in p[1:]])
def make(girl,young):
 a=np.array(pts)
 for age,wt in [('child',.73 if young else .12),('young',.27 if young else .88)]:
  for race,w in [('asian',.41),('african',.24),('caucasian',.35)]:
   data=np.loadtxt(folder/'targets/macrodetails'/f'{race}-{"female" if girl else "male"}-{age}.target.gz')
   a[data[:,0].astype(int)]+=data[:,1:]*(wt*w)
 return a
