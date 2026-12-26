import json,struct,numpy as np
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(p):
    b=open(p,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); bl=struct.unpack('<I',b[20+n:24+n])[0]; return j,b[28+n:28+n+bl]
def acc(j,bin_,i):
    a=j['accessors'][i]; bv=j['bufferViews'][a['bufferView']]; dt=np.dtype(CT[a['componentType']]); nc=NC[a['type']]
    o=bv.get('byteOffset',0)+a.get('byteOffset',0); return np.frombuffer(bin_,dt,a['count']*nc,o).reshape(-1,nc) if nc>1 else np.frombuffer(bin_,dt,a['count'],o)
