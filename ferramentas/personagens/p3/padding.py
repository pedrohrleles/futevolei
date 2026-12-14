"""Corrige as "costuras" da textura do Tripo: o fundo preto entre as ilhas da textura vaza nas bordas (pontinhos e listras escuras).
Preenche o fundo com a cor da ilha mais próxima (e tira 3 px da borda de cada ilha, que já vem escurecida),
faz o mesmo no mapa de relevo e na máscara de roupa, e troca as imagens dentro do .glb do jogo."""
import json, struct, io, sys
import numpy as np
from PIL import Image
from scipy import ndimage
base = np.array(Image.open('/tmp/t/hd/p3_basecolor.png').convert('RGB'))
nrm = np.zeros_like(base)
# o fundo desta textura é cinza (não preto): as ilhas saem dos triângulos desenhados no UV
import cv2
T = np.load('/tmp/t/p3/tri.npy'); S = base.shape[0]; cov = np.zeros((S, S), np.uint8)
for r in T: cv2.fillConvexPoly(cov, np.array([[r[0]*S,(1-r[1])*S],[r[2]*S,(1-r[3])*S],[r[4]*S,(1-r[5])*S]], np.int32), 1)
valid = cov > 0
valid = ndimage.binary_opening(valid, iterations=1)
core = ndimage.binary_erosion(valid, iterations=6)
_, (iy, ix) = ndimage.distance_transform_edt(~core, return_indices=True)
def pad(a): return a[iy, ix]
B = pad(base); N = pad(nrm)
# pontinhos: o Tripo deixa sujeirinhas na textura (escuras na regata branca, claras na bermuda cinza, escuras na pele).
# Cada pixel muito diferente da mediana da vizinhança (9x9) vira a mediana.
Bf = B.astype(np.float32)
med = np.stack([ndimage.median_filter(Bf[..., c], size=9) for c in range(3)], -1)
Lb = Bf @ [.299, .587, .114]; Lm = med @ [.299, .587, .114]
roupa = np.array(Image.open('/home/claude/futevolei/p3_reg.png').convert('RGB').resize((4096, 4096), Image.BILINEAR))[..., :2].max(-1) > 80
spk = (np.abs(Lb - Lm) > 38) & roupa   # só na roupa: no rosto a mediana apagaria olhos e sobrancelhas
spk = ndimage.binary_dilation(spk, iterations=2)
print('pixels de sujeira corrigidos', int(spk.sum()))
B = np.where(spk[..., None], med, Bf)
# na roupa o tecido é liso: suaviza tudo (mantém dobras, que são grandes) e some com qualquer pontinho que tenha sobrado
med7 = np.stack([ndimage.median_filter(B[..., c], size=7) for c in range(3)], -1)
w = ndimage.gaussian_filter(roupa.astype(np.float32), 2)[..., None]
B = B * (1 - w) + med7 * w
# pontinhos escuros que sobraram no tecido: nenhum pixel de roupa fica muito mais escuro que a média em volta (dobras largas continuam)
Lr = B @ [.299, .587, .114]; rw = roupa.astype(np.float32)
Lbl = ndimage.gaussian_filter(Lr * rw, 10) / np.maximum(ndimage.gaussian_filter(rw, 10), 1e-3)
fac = np.where(roupa, np.clip(0.85 * Lbl / np.maximum(Lr, 1), 1, 4), 1)
print('pixels de roupa clareados', int((fac > 1.01).sum()))
B = np.clip(B * fac[..., None], 0, 255).astype(np.uint8)
print('fundo preenchido', round(1 - core.mean(), 3))
def jpg(a, q):
    b = io.BytesIO(); Image.fromarray(a).save(b, 'JPEG', quality=q, subsampling=0); return b.getvalue()
import os
TEXSZ=int(os.environ.get('TEXSZ','4096'))
if TEXSZ!=B.shape[0]: B=np.array(Image.fromarray(B).resize((TEXSZ,TEXSZ),Image.LANCZOS))
newB, newN = jpg(B, 93), jpg(np.full((4, 4, 3), (128, 128, 255), np.uint8), 90)  # relevo desligado (marcava as costuras)
# máscara de roupa com o mesmo preenchimento
reg = np.array(Image.open('/home/claude/futevolei/p3_reg.png').convert('RGB').resize((4096, 4096), Image.BILINEAR))
Image.fromarray(pad(reg)).resize((2048, 2048), Image.BILINEAR).save('/home/claude/futevolei/p3_reg.png', optimize=True)
# troca as imagens no glb
src, out = sys.argv[1], sys.argv[2]
d = open(src, 'rb').read()
jl = struct.unpack('<I', d[12:16])[0]; J = json.loads(d[20:20 + jl]); binp = 20 + jl
bl = struct.unpack('<I', d[binp:binp + 4])[0]; BIN = d[binp + 8:binp + 8 + bl]
m = J['materials'][0]
ib = J['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source']
repl = {J['images'][ib]['bufferView']: newB}
J['images'][ib]['mimeType'] = 'image/jpeg'
m.pop('normalTexture', None)
nb = bytearray()
for k, bv in enumerate(J['bufferViews']):
    data = repl.get(k, BIN[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']])
    while len(nb) % 4: nb += b'\0'
    bv['byteOffset'] = len(nb); bv['byteLength'] = len(data); nb += data
while len(nb) % 4: nb += b'\0'
J['buffers'][0]['byteLength'] = len(nb)
js = json.dumps(J, separators=(',', ':')).encode()
while len(js) % 4: js += b' '
o = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(nb)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(nb), 0x004E4942) + bytes(nb)
open(out, 'wb').write(o); print('ok', len(o))
