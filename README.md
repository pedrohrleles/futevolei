# Futevôlei 3D

Jogo de futevôlei 2x2 em 3D que roda no navegador (Three.js r128), com lobby, Copa do Mundo, treinos, progressão (XP, nível, moedas e atributos) e personagens gerados no Tripo AI.

## Como rodar

O jogo é uma página só. Os modelos são carregados por `fetch`, então ele precisa de um servidor local (abrir o arquivo direto no navegador não funciona):

```bash
cd jogo
python3 -m http.server 8000
# abra http://localhost:8000
```

## Estrutura

```
jogo/
  index.html          o jogo inteiro: estádio, torcida, regras, IA, animações, lobby, Copa, treinos e progressão
  jogador_lo.json     personagem 1 (Rafael), versão leve usada na partida (20 mil triângulos, textura 2K)
  jogador.json        personagem 1, versão completa (45 mil triângulos, textura 4K) para o editor e as telas de perto
  jogador2_lo.json    personagem 2 (Júlia), versão leve
  jogador2.json       personagem 2, versão completa
  torcida.json        torcedor (220 triângulos) com as poses sentado, em pé e agachado
  p1_reg.png          máscara de roupa do personagem 1 (vermelho = regata, verde = bermuda)
  p2_reg.png          máscara de roupa do personagem 2
  placa_*.png         placas de publicidade (VERSE, IP Control, Polaris RH)

ferramentas/          scripts do Blender (rodam sem interface: blender -b -P script.py)
  medir_base.py       normaliza o modelo do Tripo (1,85 m, pés no chão) e mede o corpo
  personagens/pX/limpar.py   solda vértices, tira "espinhos" e normais com ruído (e alisa os olhos da Júlia)
  reduzir.py          reduz os triângulos mantendo UV e textura
  montar.py           monta o esqueleto, liga a malha e junta as animações
  jogadas.py          animações próprias feitas pose a pose (shark, pingo, levantada de cabeça, atenção...)
  personagens/pX/padding.py  limpa costuras e sujeiras da textura e embute no .glb
  personagens/pX/cfg*.json   medidas do corpo de cada personagem (ombro, quadril, joelho, braços...)
  torcida.py          gera o torcedor simplificado
  placas.py           gera as imagens das placas
```

Os arquivos `.json` dos personagens são o `.glb` em base64 (o jogo converte de volta ao carregar).

## Pipeline de um personagem novo

1. Imagem no ChatGPT: corpo inteiro, pose A, de frente, regata branca e bermuda cinza lisas.
2. Tripo AI, modelo H2.5, com a textura refeita em 4K e "Remove Lighting"; exportar GLB.
3. `medir_base.py` → `limpar.py` → `reduzir.py` (45 mil e 20 mil triângulos) → `montar.py` (com o `cfg.json` do personagem) → `padding.py`.
4. Converter o `.glb` para `.json` (base64) e adicionar em `PERS` no `index.html`.

## Comandos

| Tecla | Ação |
|---|---|
| WASD | mover (perto da bola, vira mira) |
| J | levantar/passe; segurar = passe mais alto |
| K | shark attack |
| L | cabeçada; toque = pingo, segurar = fundo |
| Esc | voltar ao lobby |
| M | ligar/desligar som |

## Observação de teste

`WIN=1` no `index.html` (partida termina no 1º ponto) está ligado só para testes. Para o jogo normal, volte para `WIN=12`.
