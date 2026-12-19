# Futevôlei 3D

Jogo de futevôlei 2x2 em 3D que roda no navegador (JavaScript + Three.js r128). Tem lobby, Partida rápida, Carreira (Brasileirão), Copa do Mundo, treinos, progressão (XP, nível, moedas e atributos), coleção de bolas e arenas e um modo online por código de sala.

## Como rodar no computador

Os modelos são carregados por `fetch`, então o jogo precisa de um servidor local (abrir o arquivo direto no navegador não funciona):

```bash
cd jogo
python3 -m http.server 8000
# abra http://localhost:8000
```

## Como publicar (site online)

```bash
cd online
npx wrangler deploy
```

O mesmo endereço serve o jogo (a pasta `jogo/`) e as salas do modo online.

## Estrutura

```
jogo/                          tudo o que o navegador baixa
  index.html                   só a estrutura das telas (HTML) e a lista de arquivos a carregar
  dados/                       listas do jogo (sem lógica): um arquivo por liga; para mexer num clube, edite aqui
    00-ligas.js                as ligas (Brasileirão, Bundesliga, La Liga, Premier League, Serie A, Ligue 1),
                               as copas (Libertadores, Champions League) e os nomes dos estaduais
    01-selecoes.js             as 8 seleções da Copa do Mundo (cores e força)
    clubes-brasil.js           os 12 do Brasileirão (com o estado, para o Estadual)
    clubes-alemanha.js ...     12 clubes por liga europeia (alemanha, espanha, inglaterra, italia, franca)
    clubes-libertadores.js     clubes de outros países da América do Sul: só disputam a Libertadores
  css/
    estilo.css                 o visual do jogo inteiro (modo escuro), num arquivo só, dividido em seções:
                               base, placar, hud da partida, controles de toque, lobby e telas, padrão da casa,
                               janelas, escolha de lado, tela de resultado, coleção, tema escuro e carreira
  js/                          o jogo, em partes; o index.html carrega na ordem dos números
    01-config-e-cena.js        medidas da quadra e da bola, renderizador, cena e câmera
    02-estadio.js              areia, quadra, rede, placas, arquibancada, torcida e cobertura
    03-bolas.js                estilos de bola
    04-som-e-musica.js         som da torcida, toques e música do lobby
    05-partida.js              placar, trajetória da bola, pontos, saque e toques
    06-progressao.js           nível, XP, moedas, atributos e recompensas
    07-tela-resultado.js       tela de resultado (fim de partida ou de treino)
    08-treino.js               treinos de ataque, defesa, passe e fôlego
    09-copa.js                 Copa do Mundo
    10-carreira.js             Carreira: Brasileirão, calendário, tabela, energia e entrosamento
    11-colecao.js              Coleção (arenas e bolas)
    12-lobby.js                lobby: abas, perfil, fotos da arena e mosaico
    13-online.js               modo online (salas e ligação direta entre os navegadores)
    14-lado-e-arenas.js        escolha do lado, início da partida e arenas dia/noite
    15-meu-craque.js           editor do jogador e uniforme (clube ou personalizável)
    16-teclas-e-controles.js   teclas configuráveis e controles de toque
    17-jogadores.js            jogadores, posições, fôlego e movimentos
    18-ficha-e-visual.js       ficha de cada jogador e aplicação de cores e uniformes
    19-escudos.js              seleções, clubes e escudos
    20-modelos-3d.js           material do corpo, esqueleto, animações e carregamento dos modelos
    21-cpu-e-fisica.js         animação, movimento, inteligência da CPU e física (step)
    22-loop.js                 laço principal (desenha cada quadro) e início do jogo
  assets/
    modelos/                   personagens e torcedor (.json = .glb em base64)
      jogador_lo.json          personagem 1, versão leve (partida: 20 mil triângulos, textura 2K)
      jogador.json             personagem 1, versão completa (editor e telas de perto)
      jogador2_lo.json / jogador2.json   personagem 2
      jogador3_lo.json / jogador3.json   personagem 3
      torcida.json             torcedor (220 triângulos)
    texturas/
      p1_reg.png, p2_reg.png, p3_reg.png   máscaras de roupa (vermelho = camisa, verde = bermuda)
      placa_*.png              placas de publicidade (VERSE, IP Control, Polaris RH)
    escudos/                   escudos dos clubes (fla.png, pal.png...) e bandeiras (bra.png, arg.png...)

online/                        servidor do modo online (Cloudflare Worker + Durable Object "Sala")
  src/index.js                 salas /sala/FUT-XXXX; o resto do endereço serve a pasta jogo/
  wrangler.toml                configuração da Cloudflare

ferramentas/                   scripts do Blender e Python para preparar os personagens
  medir_base.py                normaliza o modelo do Tripo (1,85 m, pés no chão) e mede o corpo
  reduzir.py                   reduz os triângulos (une as costuras antes, para não abrir frestas)
  montar.py                    esqueleto, pesos e animações
  jogadas.py                   animações próprias (shark, pingo, levantada...)
  torcida.py / placas.py       torcedor e imagens das placas
  personagens/p1, p2, p3/      por personagem: limpar.py, padding.py e as medidas (cfg*.json)
```

### Regras para mexer no código

- Os arquivos de `js/` dividem o mesmo espaço de nomes: uma função criada num arquivo pode ser usada em qualquer outro.
- **A ordem importa na hora de carregar**: um arquivo só pode *usar na carga* algo de um arquivo de número menor. Dentro de funções (botões, partidas, telas), pode usar qualquer coisa.
- Arquivo novo de js: criar em `js/` e adicionar a linha `<script src="js/...">` no `index.html`, na posição certa.
- Clube novo: uma linha no arquivo da liga, em `dados/` (o `00-ligas.js` explica cada campo).
- Escudo ou bandeira novos: salvar em `assets/escudos/` com o `id` do clube (`fla.png`, `bayern.png`, `boca.png`, `bra.png`...). Sem o arquivo, o jogo desenha um escudo genérico com a sigla.
- CSS: tudo fica em `css/estilo.css`. Quando duas regras iguais brigam, vale a que vem **depois**; ajuste novo vai no fim da seção certa.
- Mude a constante `VERSAO` (em `js/13-online.js`) a cada entrega: no online, os dois jogadores precisam estar na mesma versão.

## Padrão visual (vale para toda tela nova)

- **Modo escuro em tudo**: cards `#0e1319`, blocos internos `#171e26`, texto `#eef3f8`, texto apagado `#8e9bab`, azul de destaque `#2f6fe0` / `#4f86ff`. Só os cards com foto do menu (Carreira, Partida rápida, Treino, Online) mantêm a imagem.
- **Fontes**: Barlow Condensed em maiúsculas para títulos e abas; Saira nas janelas e na tela de resultado. Nada de fonte esticada demais ou pesada demais nos textos.
- **Abas**: caixas lado a lado, a ativa em azul, **sem linha colorida por baixo**.
- **Cards**: cantos pouco arredondados, **sem faixas ou bordas coloridas** (em cima, embaixo ou do lado).
- **Hover**: um brilho azul escuro em volta do card. Nada de luz branca, borda azul ou aumentar de tamanho (isso fazia os cards pularem e criava barra de rolagem).
- **Escudos**: sempre a imagem original, sem esticar nem cortar (`object-fit: contain`), com respiro em volta do texto.
- **Tamanho fixo**: placar, abas e cabeçalhos não podem mudar de tamanho ou de lugar quando o conteúdo muda.
- **Nada cortado**: se não couber na tela, dividir em abas em vez de espremer.
- Destaques de área na quadra (treino, escolha de lado): verde forte `#9be61e`.

## Personagem novo

1. Imagem no ChatGPT: corpo inteiro, pose A (braços ~45° para baixo), camisa e bermuda brancas lisas, descalço, fundo branco.
2. Tripo AI, Image to 3D: textura 4K, "Remove Lighting" ligado, PBR desligado, ~300 mil polígonos; exportar GLB.
3. `medir_base.py` → `personagens/pX/limpar.py` → `reduzir.py` (45 mil e 20 mil triângulos) → `montar.py` → `personagens/pX/padding.py`.
4. Converter o `.glb` para `.json` (base64), salvar em `jogo/assets/modelos/` e adicionar em `PERS` (`js/18-ficha-e-visual.js`).

## Comandos (padrão; dá para trocar em Ajustes)

| Tecla | Ação |
|---|---|
| WASD / setas | mover |
| Z | levantada / passe (segurar = mais alto) |
| X | shark attack (segurar = mais forte; toque curto = pingo) |
| C | cabeçada (toque = pingo, segurar = fundo) |
| M | ligar/desligar som |
| Esc | voltar ao lobby |


## Contas e banco de dados

No site publicado, primeiro abre a **página de login** (`jogo/login.html` + `js/login.js`, leve, sem 3D, com a foto
`assets/login-fundo.jpg` ao fundo); o jogo (`index.html`) só abre depois de entrar. Sem login, o `index.html` manda para
o `login.html` antes de carregar o 3D. A parte comum às duas páginas fica em `js/conta-base.js`.
Na prévia do Claude (sem servidor), não há login: o jogo abre direto.
O login pede nickname e senha. Tudo do jogador fica num banco **Postgres** no **Neon**
(plano grátis, projeto `futevolei`, região São Paulo): nível, XP, moedas, atributos, aparência, carreira e preferências.

- O servidor (`online/src/api.js`) cria as tabelas sozinho na primeira vez:
  - `jogadores`: conta, nível, XP, moedas, atributos (`atr_ataque`, `atr_defesa`, `atr_passe`, `atr_folego`), aparência, carreira (JSON);
  - `sessoes`: quem está logado (`manter` = marcou "Manter conectado": vale 90 dias; sem marcar, 12 horas e some ao fechar a aba);
  - `craques`: o nome que o jogador deu a cada personagem no Meu craque (`personagem` 0, 1, 2...);
  - `partidas`: cada partida (`pt_jogador` x `pt_adversario`, `competicao`, `temporada`, `adversario`, XP e moedas ganhos);
  - `carreiras`: resumo de cada carreira (clube, liga, temporada, salário, reputação, totais de jogos/vitórias/pontos/aces/defesas; `ativa` = a atual);
  - `temporadas`: uma linha por temporada terminada (clube, posição, Estadual, Libertadores/Champions, Copa do Mundo, estatísticas, prêmios);
  - `titulos`: títulos e prêmios da carreira (Brasileirão, Libertadores, Bola de Ouro...);
  - `movimentos`: extrato de tudo que mexeu em moedas, XP ou atributos.
- **Moedas, XP, nível e atributos são calculados pelo servidor** (rota `/api/evento`). O jogo só conta o que aconteceu
  (ex.: "partida rápida, 5 x 3"); mudar o valor no Console do navegador não muda o banco.
  As regras do servidor repetem as do jogo (`js/06-progressao.js`, `js/08-treino.js`, `js/10-carreira.js`):
  **mudou um prêmio ou fórmula no jogo? Mude igual no `api.js`** (constantes `PREMIO_COPA`, `PREMIO_IND`, `LIMITE`...).
- Limites contra trapaça (em `LIMITE` no `api.js`): partida em menos de 10 s, salário acima de 120, placar absurdo,
  título sem ter jogado a competição etc. são recusados; o mesmo acontecimento nunca paga duas vezes.
- O endereço do banco (com a senha) fica num **segredo** da Cloudflare, nunca no código:
  `npx wrangler secret put DATABASE_URL` (dentro da pasta `online`). Para trocar o banco, é só rodar de novo.
- As senhas dos jogadores ficam protegidas (pbkdf2): nem quem abre o banco consegue ler.
- O jogo (`jogo/js/23-conta.js`) guarda uma cópia no navegador para abrir rápido e manda cada mudança para o banco.
- Onde não há servidor (a prévia no Claude ou o arquivo aberto direto), o jogo funciona sem conta, como antes.

Depois de mexer no servidor: `cd online`, `npm install` (só quando mudar o package.json) e `npx wrangler deploy`.

## Créditos

- Coqueiro 3D: "Palm Tree Realistic" de 00amza (https://sketchfab.com/00amza), licença Creative Commons Attribution (CC BY 4.0). Usado na arena Praia (`jogo/assets/modelos/coqueiro.json`; a textura foi reduzida para ficar mais leve).
- Árvores 3D: "Tree Animate" de RandyGF (https://sketchfab.com/RandyGF), licença Creative Commons Attribution (CC BY 4.0). Usadas na arena Condomínio (`jogo/assets/modelos/arvores.json`; as 3 árvores foram separadas, simplificadas e com texturas reduzidas).
