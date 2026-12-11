"""Bake the existing STL normals and index triangles, without changing positions.
Only writes derived experiment assets. No Blender/site source is modified.
"""
from pathlib import Path
import json, struct, math, collections

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'experiments/mobile-loading'
NAMES = ['link_base','link1','link2','link3','link4','link5','link6','vacuum_gripper_lite']
doc = {'asset': {'version': '2.0', 'generator': 'Studio offline normal bake'},
       'scene': 0, 'scenes': [{'nodes': list(range(8))}], 'nodes': [],
       'meshes': [], 'accessors': [], 'bufferViews': [], 'buffers': []}
blob = bytearray()
def sub(a,b): return tuple(x-y for x,y in zip(a,b))
def dot(a,b): return sum(x*y for x,y in zip(a,b))
def unit(v):
    length=math.sqrt(dot(v,v))
    return tuple(x/(length or 1) for x in v)
def key(v): return tuple(math.floor(x*1e6+.5) for x in v)
def accessor(data, component, count, shape, bounds=None):
    blob.extend(b'\0' * (-len(blob)%4))
    view=len(doc['bufferViews'])
    doc['bufferViews'].append({'buffer':0,'byteOffset':len(blob),'byteLength':len(data)})
    blob.extend(data)
    item={'bufferView':view,'componentType':component,'count':count,'type':shape}
    if bounds: item.update(min=bounds[0],max=bounds[1])
    doc['accessors'].append(item)
    return len(doc['accessors'])-1

report=[]
for name in NAMES:
    source=(ROOT/f'models/lite6/{name}.stl').read_bytes()
    count=struct.unpack_from('<I',source,80)[0]
    triangles=[]; adjacency=collections.defaultdict(list)
    for i in range(count):
        raw=struct.unpack_from('<12fH',source,84+50*i)
        points=[tuple(raw[3+j*3:6+j*3]) for j in range(3)]
        u=sub(points[1],points[0]); v=sub(points[2],points[0])
        normal=unit((u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]))
        triangles.append((points,normal))
        for j,p in enumerate(points):
            weight=math.acos(max(-1,min(1,dot(unit(sub(points[(j+1)%3],p)),unit(sub(points[(j+2)%3],p))))))
            adjacency[key(p)].append((normal,weight))
    vertices=[]; normals=[]; indices=[]; lookup={}
    for points,face in triangles:
        for p in points:
            neighbors=[(n,w) for n,w in adjacency[key(p)] if dot(face,n)>math.cos(math.pi/3)]
            normal=unit(tuple(sum(n[j]*w for n,w in neighbors) for j in range(3)))
            packed=struct.pack('<6f',*p,*normal)
            if packed not in lookup:
                lookup[packed]=len(vertices); vertices.append(p); normals.append(normal)
            indices.append(lookup[packed])
    # Every expanded position remains byte-for-byte equal to the STL position.
    expected=b''.join(struct.pack('<3f',*p) for pts,_ in triangles for p in pts)
    actual=b''.join(struct.pack('<3f',*vertices[i]) for i in indices)
    assert actual==expected
    bounds=([min(v[j] for v in vertices) for j in range(3)], [max(v[j] for v in vertices) for j in range(3)])
    pos=accessor(b''.join(struct.pack('<3f',*v) for v in vertices),5126,len(vertices),'VEC3',bounds)
    norm=accessor(b''.join(struct.pack('<3f',*v) for v in normals),5126,len(normals),'VEC3')
    small=len(vertices)<65536
    ind=accessor(struct.pack('<'+('H' if small else 'I')*len(indices),*indices),5123 if small else 5125,len(indices),'SCALAR')
    doc['nodes'].append({'name':name,'mesh':len(doc['meshes'])})
    doc['meshes'].append({'primitives':[{'attributes':{'POSITION':pos,'NORMAL':norm},'indices':ind}]})
    report.append({'name':name,'triangles':count,'vertices':len(vertices),'stlBytes':len(source)})
blob.extend(b'\0' * (-len(blob)%4))
doc['buffers']=[{'byteLength':len(blob)}]
encoded=json.dumps(doc,separators=(',',':')).encode()
encoded+=b' ' * (-len(encoded)%4)
glb=struct.pack('<III',0x46546c67,2,28+len(encoded)+len(blob))+struct.pack('<II',len(encoded),0x4e4f534a)+encoded+struct.pack('<II',len(blob),0x004e4942)+blob
(OUT/'arm.glb').write_bytes(glb)
stats={'sourceBytes':sum(r['stlBytes'] for r in report),'derivedBytes':len(glb),'meshes':report}
(OUT/'arm-report.json').write_text(json.dumps(stats,indent=2))
print(json.dumps(stats))
