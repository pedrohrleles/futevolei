# Ferramentas dos personagens (versão 2 — Craques 1 e 2 refeitos em dez/2026)

Scripts usados para montar os Craques 1 e 2 a partir dos GLB do Tripo. Rodam com **bpy 5.1** (Blender como módulo Python):
`pip install bpy --break-system-packages` e cada script de Blender roda com `python3 roda.py script.py args...`
(`roda.py` é só um embrulho runpy). Os scripts de textura usam numpy, scipy, opencv, Pillow.

Sistema de coordenadas: no Blender o boneco olha para **-Y**, Z é para cima; no glTF/jogo olha para **+Z**, Y é para cima.
Altura normalizada: 1,85 m (topo da cabeça).

## Pasta `blender/`
| script | o que faz |
|---|---|
| `medir_base.py glb_tripo base_norm.glb medidas.json` | normaliza escala (1,85 m), vira de frente |
| `limpar_p1.py` / `limpar_p2.py base_norm.glb base_limpa.glb` | une pedaços soltos, corrige espinhos |
| `alisa.py '[[x,z,rx,rz],...]' entrada saida` | alisa relevo defeituoso (só profundidade, só superfície de frente). Usado na sobrancelha da Craque 2 |
| `forma.py 'JSON' entrada saida` | centraliza cabeça (`dx`), simetria (`sim`, NÃO usar: o usuário não gostou), afinar faixas (`afina`), reduzir papada (`papada`) |
| `reduzir.py alvo entrada saida` | reduz triângulos. Com `CABECA=1.52 B0=0.01` protege a cabeça (modelo detalhado: 55k, cabeça ~17k) |
| `medir.py corpo.glb saida_cfg.json cfg_base.json` | mede ombro/braço/perna da pose A e grava o cfg |
| `montar2.py` | monta o esqueleto antigo (do jogador*.json velho, com as 14 animações) no corpo novo. Ver variáveis abaixo |
| `posa.py rig.glb acao fracao saida.npz` | exporta a malha numa pose (para conferir) |
| `cabeca.py rig.glb` | mostra inclinação da cabeça na animação idle (para escolher o quadro do retrato) |
| `ciclo_animacoes.py arquivos...` | mede o "salto" fim→início das corridas |

### Variáveis do `montar2.py`
- `ESQUELETO=velho_hi.glb` (glb decodificado do jogador*.json ANTIGO — fonte do esqueleto e das 14 animações)
- `CFG=cfg_pX.json` (versão _lo usa o hi como proxy de pesos)
- `CAB0`, `CAB1`: faixa (altura) onde o peso passa do pescoço para a cabeça (rosto/crânio rígidos). Na frente começa 1,2 cm mais baixo.
- `CAB_NUCA`: atrás, a cabeça começa X m mais alto (linha do cabelo).
- `FITA=0.12`: corta fitas compridas (mão grudada na coxa na pose A). `LADOS_FURO=12`: tamanho máx. dos furos que fecha.
- `PAPADA=...`: divisão de pesos embaixo do queixo — **NÃO usar** (cria uma borda/dente no maxilar no retrato).

### Comandos exatos usados
**Craque 1** (`glb_personagem1.glb`):
```
python3 roda.py medir_base.py novo.glb base_norm.glb medidas.json
python3 roda.py limpar_p1.py base_norm.glb base_limpa.glb
python3 roda.py forma.py '{"dx":0,"dx_z0":1.40,"dx_z1":1.49,"sim":0,"sim_z0":1.53,"sim_z1":1.58,"afina":[],"papada":[1.605,0.007,0.007,0.09]}' base_limpa.glb base_forma1.glb
B0=0.01 CABECA=1.52 python3 roda.py reduzir.py 55000 base_forma1.glb base_hi.glb
python3 roda.py reduzir.py 20000 base_forma1.glb base_lo.glb
ESQUELETO=velho_hi.glb CFG=cfg_p1.json python3 roda.py montar2.py rig_hi.glb
ESQUELETO=velho_lo.glb CFG=cfg_p1_lo.json python3 roda.py montar2.py rig_lo.glb
```
(CAB0/CAB1 padrão = 1.592/1.625.)

**Craque 2** (`glb_personagem2.glb`):
```
python3 roda.py medir_base.py novo.glb base_norm.glb medidas.json
python3 roda.py limpar_p2.py base_norm.glb base_limpa.glb
python3 roda.py alisa.py '[[-0.072,1.69,0.02,0.026],[0.046,1.69,0.02,0.026]]' base_limpa.glb base_alisada.glb
python3 roda.py forma.py '{"dx":0.0125,"dx_z0":1.40,"dx_z1":1.49,"sim":0,"sim_z0":1.53,"sim_z1":1.58,"afina":[[1.53,1.56,1.595,1.635,0.94]],"papada":[1.556,0.015,0.013,0.072]}' base_alisada.glb base_forma1.glb
B0=0.01 CABECA=1.52 python3 roda.py reduzir.py 55000 base_forma1.glb base_hi.glb
python3 roda.py reduzir.py 20000 base_forma1.glb base_lo.glb
export CAB0=1.567 CAB1=1.60 CAB_NUCA=0.045 FITA=0.12 LADOS_FURO=12
ESQUELETO=velho_hi.glb CFG=cfg_p2.json python3 roda.py montar2.py rig_hi.glb
ESQUELETO=velho_lo.glb CFG=cfg_p2_lo.json python3 roda.py montar2.py rig_lo.glb
```

## Pasta `textura/` (a textura vive no espaço UV: mudar a forma depois NÃO estraga a textura)
1. `pad.py pasta tex_rig.png tex_pad.png` — preenche o fundo entre as ilhas (precisa de P.npy/UV.npy/T.npy da pasta, tirados do rig_hi com `vista.carrega`).
   Cobertura desenhada triângulo a triângulo (fillPoly com tudo junto apagava ilhas sobrepostas).
2. `fazer_rosto.py config/cfg_rosto_pX.json` — vista de frente → olho/sobrancelha espelhados, manchas (inpaint), narinas, nivelamento de emendas, tom de pele (tira vermelhidão), limpeza da roupa, máscara `pX_reg.png` e refCam/refBer.
   Coordenadas do cfg são pixels da vista de frente (X -0,13..0,13 m em 1300 px; Y padrão 1,55..1,87, Craque 2 usa 1,50..1,82). Valem para a malha de ANTES do `forma.py`.
3. `lados_fix_p2.py` — manchas nas laterais da cabeça (vistas giradas ±65°).
4. `embala.py tex_final.png pasta_w jogador.json jogador_lo.json` — põe a textura nos rig_hi/rig_lo, suaviza normais nas emendas e grava o JSON do jogo (glb base64; hi JPEG q90 4096, lo 2048 q88).
