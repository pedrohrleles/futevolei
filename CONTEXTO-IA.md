# Contexto para a próxima IA — Futevôlei 3D

> Anotação de passagem (17/12/2026). Resume o projeto, as regras combinadas com o usuário, tudo o que foi feito e o que falta.
> Última versão entregue: `VERSAO='2026-12-16q'` (em `jogo/js/13-online.js`).

## 1. Quem é o usuário e como trabalhar com ele
- Brasileiro, **não é programador**. Quer tudo feito por você, passo a passo, gastando o mínimo. Responder em **português do Brasil**.
- Ele testa no jogo e manda prints; é exigente com visual ("o MAIS BONITO POSSÍVEL").
- **Logins:** a IA **nunca** digita senha nem faz login por ele (Tripo, Cloudflare, GitHub, Neon). Ele faz todos os logins.
- **Nunca pedir** para colar a string de conexão / senha do Postgres (Neon) no chat. Ele já colou uma vez; foi recomendado **trocar a senha do Neon** — ainda pendente.
- **Não sobrescrever arquivos antigos dele** (ex.: pasta Downloads, que é só leitura).
- **A cada entrega:** mudar `VERSAO` em `jogo/js/13-online.js` (formato `'AAAA-MM-DDx'`, a próxima seria `'2026-12-16r'` ou uma data nova).
- Ele publica assim: VS Code → **Commit e Sync**; depois `cd online && npx wrangler deploy`. Site: `futevolei.pedrohrleles.workers.dev`. No PC novo precisou de `npm install` em `online` antes do primeiro deploy.
- **Padrão visual** (também no README): modo escuro em tudo; abas sem sublinhado colorido; cards sem faixas/bordas coloridas; hover = brilho azul escuro; nada cortado na tela; tamanhos fixos.
- Ele NÃO quer nenhuma ligação com os nomes antigos de personagem (Rafael, Júlia, Thiago) — já removidos de tudo.
- Projeto no PC dele: `C:\Users\newpe\futevolei\futevolei` (clone git).

## 2. Estrutura do jogo
- Three.js **r128**, scripts clássicos com namespace compartilhado (sem módulos):
  - `jogo/dados/` (ligas, seleções, clubes), `jogo/js/01..23-*.js`, `js/conta-base.js`, `js/login.js`, um único `css/estilo.css`.
  - `jogo/index.html` (jogo) e `jogo/login.html` (página de login separada; o Cloudflare serve `/login.html` em `/login`).
  - No `<head>` do index: sem token → XHR síncrono para `/api/ping` → `location.replace('login.html')`.
- Arquivos principais citados abaixo:
  - `05-partida.js` (LEITURA da CPU), `10-carreira.js` (carreira, negociação), `12-lobby.js` (lobby, fotos/retrato),
  - `13-online.js` (online, VERSAO), `15-meu-craque.js`, `18-ficha-e-visual.js` (PERS, nomes de craque),
  - `19-escudos.js` (PARTES: máscara da roupa e escudo por personagem), `20-modelos-3d.js` (carregamento dos modelos, shader, animações),
  - `21-cpu-e-fisica.js` (IA da CPU), `23-conta.js` (conta/eventos).
- Modelos: `jogo/assets/modelos/jogador.json` (+`_lo`) = Craque 1, `jogador2.json` (+`_lo`) = Craque 2, `jogador3.json` (+`_lo`) = Craque 3.
  Formato `{"formato":"glb-base64","glb":...}`. O `_lo` (≈20k triângulos, textura 2048) é usado em jogo; o hi (≈55k, textura 4096) no editor e no retrato.
- Máscaras de roupa: `jogo/assets/texturas/p1_reg.png`, `p2_reg.png`, `p3_reg.png` (vermelho = camisa/regata, verde = bermuda/short, em espaço UV).

## 3. Servidor e banco
- Cloudflare Worker em `online/src/api.js` + Postgres no **Neon**. Testes: `online/teste/api.test.mjs` (62 passando), servidor de teste `teste/servidor.mjs`.
- Tabelas: `jogadores`, `sessoes`, `partidas` (com `competicao`, `temporada`, `adversario`, `pt_jogador`, `pt_adversario`), `craques` (nomes dos craques), `titulos`, `movimentos`, `carreiras`, `temporadas`.
- `/api/evento` é autoritativo no servidor para moedas/XP/atributos (com limites). `/api/ping` não usa o banco.
- Login: página própria, opção "Manter conectado" (sessão de 90 dias; senão 12 horas).
- Ele usa DBeaver e o painel do Neon para ver as tabelas.

## 4. O que foi feito (resumo)
### Antes (já entregue e testado)
- Contas/login/sessões, tabelas de carreira/temporadas/partidas, eventos com validação no servidor.
- Nome escolhido pelo usuário para cada craque (tabela `craques`), nick no topo e no online.
- Negociação de contrato: "mais curto" some com 1 ano, "mais longo" some com ≥4 anos; símbolo de moeda na multa.
- IA da CPU: `IA={pingoAtras:.6,fundoPerto:.65,shark:.2,defZ:4*F,defX:.55}` (21) e `LEITURA={pingo:.3,fundo:.6,shark:.3,atraso:[.22,.38]}` (05). A CPU defende mais pingos, toma mais ataques de fundo e também ataca de pingo.
- Fotos do lobby fixas (pose congelada, mesma roupa do time): `POSE_FOTO` e `comPose` em `12-lobby.js`. Retrato de alta qualidade com fundo de arena desfocado (`RETRATO`, `fundoDaArena`).
- Craque 3: olho refeito (espelhado), emendas do rosto niveladas, normais suavizadas.

### Nesta última sessão (personagens)
- **Craque 1 novo** (Tripo `glb_personagem1.glb`):
  - Montado no esqueleto antigo com as 14 animações (atento, back, cabset, chapa, fundo, header, idle, left, peito, pingo, right, run, serve, shark).
  - Rosto: olho espelhado, sem vermelhidão, narinas suaves, pinta ao lado do nariz removida, tom igual ao pescoço.
  - Cabeça com mais detalhe; regata e bermuda brancas que pegam as cores do time.
  - `PARTES.p1 = {refCam:.81, refBer:.81, esc:[.08,1.40,.05], escS:.095}`.
- **Craque 2 nova** (Tripo `glb_personagem2.glb`):
  - Rosto: olho/cílios e sobrancelha corrigidos. O risco da sobrancelha também estava **esculpido na malha** e foi alisado.
  - Nariz, narinas e emendas corrigidos; manchas das laterais apagadas.
  - Cabeça e pescoço estavam deslocados 1,25 cm para o lado e foram centralizados. Maxilar 6% mais fino (versão "leve" escolhida por ele); papada reduzida na forma.
  - ⚠️ Ele **rejeitou** versões com simetria forçada e rosto muito afinado ("pareciam extraterrestres"). Mexer no rosto só de leve e mostrar opções antes.
  - `PARTES.p2 = {refCam:.66, refBer:.64, esc:[.072,1.345,.05], escS:.08}`.
- **Pescoço dos dois:**
  - articulação do pescoço na base (Craque 1 Neck 1,545 / Head 1,665; Craque 2 Neck 1,495 / Head 1,625);
  - só rosto/crânio presos à cabeça; o pescoço mantém a dobra suave;
  - na Craque 2 a nuca começa na linha do cabelo.
- **Retrato do "Meu craque"** (`12-lobby.js`):
  - usa o modelo detalhado (hi), carregado em segundo plano;
  - quadro do idle com a cabeça reta: `POSE_FOTO.craque={p1:.2,p2:.2,p3:.6}`;
  - luz "rebatedor" de baixo no estúdio.
- **Corrida sem "tranco"** (`20-modelos-3d.js`, `fechaCiclo`):
  - as animações run/back/left/right não fechavam o ciclo (salto de até 24° do último quadro para o primeiro);
  - ao carregar, a diferença é distribuída ao longo do passo e um quadro final igual ao primeiro fecha o ciclo;
  - vale para os 3 personagens.
- Ferramentas usadas: salvas em `ferramentas/personagem-v2/` (ver `COMANDOS.md` lá).

## 5. Onde paramos / pendências
- O usuário **aprovou** Craque 1 e Craque 2 ("ficou TOP"). O Craque 3 ele considera ok.
- Pendente (pedido antigo dele): **sincronizar o olhar dos 3 personagens** (olhos centralizados, olhando para frente, consistentes).
- Pendente/opcional:
  - trocar a senha do Neon (exposta no chat);
  - anti-cheat extra (ele adiou);
  - lógica de partidas mais fáceis/difíceis ("depois pensamos");
  - atualizar a seção "Personagem novo" do README com o pipeline v2 (montar2/forma/alisa/textura).
- O `README.md` do projeto tem o pipeline antigo de personagem (ChatGPT → Tripo com textura 4K, "Remove Lighting" ligado, PBR desligado, ~300k polígonos → scripts).
