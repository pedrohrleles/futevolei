// Servidor do Futevôlei online, rodando na máquina da Oracle em São Paulo.
// Cuida das salas (quem cria, quem entra, quem sai), mede o ping, repassa as mensagens entre os jogadores
// e é o JUIZ da partida (juiz.js): dono da bola e dos pontos, usando o núcleo da partida (nucleo.js).
//
// O Caddy (já instalado na máquina) recebe as conexões com cadeado em https://132-226-252-59.sslip.io
// e repassa para este programa na porta 8080 (só aceita conexões da própria máquina).
const http = require('http');
const { WebSocketServer } = require('ws');

// o núcleo da partida: o mesmo arquivo do jogo (jogo/js/00-nucleo.js), enviado junto como nucleo.js
let N = null;
try { N = require('./nucleo.js'); } catch (e) { try { N = require('../jogo/js/00-nucleo.js'); } catch (e2) {} }

const { Juiz, PASSO } = require('./juiz.js');

const PORTA = +process.env.PORTA || 8080;
const VERSAO = '2026-12-19-1';
const MAX_POR_SALA = 4;          // até 4 pessoas por sala (cada uma escolhe 1 das 4 posições; a CPU fica com o resto)
const IDS = ['host', 'g1', 'g2', 'g3'];
const salas = new Map();         // código (ex.: FUT-K7Q2) -> { jog: [conexões], criada }
const inicio = Date.now();

// endereço normal (sem WebSocket): /salas = a lista de salas abertas (para o jogo mostrar);
// qualquer outro = uma página simples para saber se o servidor está no ar
const ARENAS = { dia: 'Arena Sol', noite: 'Arena Noite', praia: 'Praia', condominio: 'Condomínio' };
function listaSalas() {
  const L = [];
  for (const [cod, s] of salas) if (s.jog.length) L.push({ id: cod, nome: s.nome || 'Sala', senha: !!s.senha, n: s.jog.length, max: MAX_POR_SALA,
    jogo: !!s.emJogo, arena: ARENAS[s.arena] || '', ar: s.arena || 'dia', criada: s.criada,
    // quem está na sala (para a lista mostrar os "bonequinhos"): apelido, cor da camisa e se é o dono
    jog: s.jog.map(o => ({ n: o.nick || '', c: o.cor || '', h: o.papel === 'host', ...(o.cl ? { k: o.cl } : {}) })) });
  return L.sort((a, b) => (a.jogo - b.jogo) || (b.criada - a.criada)).slice(0, 50);
}
const srv = http.createServer((req, res) => {
  if (req.url.split('?')[0] === '/salas') {
    res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*', 'cache-control': 'no-store' });
    return res.end(JSON.stringify({ salas: listaSalas() }));
  }
  const pessoas = [...salas.values()].reduce((n, s) => n + s.jog.length, 0);
  res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'access-control-allow-origin': '*', 'cache-control': 'no-store' });
  res.end(`Servidor do Futevôlei online (São Paulo) — versão ${VERSAO}\n` +
          `No ar há ${Math.round((Date.now() - inicio) / 60000)} min · ${salas.size} sala(s) · ${pessoas} jogador(es)\n` +
          `Núcleo da partida: ${N ? 'carregado' : 'não encontrado'}\n`);
});

const wss = new WebSocketServer({ noServer: true, maxPayload: 16000 });

srv.on('upgrade', (req, sock, head) => {
  const u = new URL(req.url, 'http://localhost');
  const m = u.pathname.match(/^\/sala\/([A-Z0-9-]{4,12})$/);
  if (!m) { sock.destroy(); return; }
  const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  wss.handleUpgrade(req, sock, head, ws => abre(ws, m[1], u.searchParams.get('criar') === '1', ip));
});

// a primeira mensagem do jogo traz o nome da sala e a senha (se tiver); quem não mandar em 1,5 s entra sem senha
function abre(ws, cod, criar, ip) {
  let feito = false;
  const vai = d => { if (feito) return; feito = true; clearTimeout(t); ws.off('message', primeira); entra(ws, cod, criar, d || {}, ip); };
  const primeira = (data, bin) => { let m = null; try { m = JSON.parse(data.toString()); } catch (e) {} vai(m && m.t === 'abre' ? m : {}); };
  const t = setTimeout(() => vai({}), 1500);
  ws.on('message', primeira);
  ws.on('error', () => {});
}

// tentativas de senha errada: no máximo 6 por minuto de cada internet (para ninguém ficar chutando)
const erros = new Map();
const bloqueado = ip => { const e = erros.get(ip); return !!e && e.n >= 6 && Date.now() - e.t < 60000; };
const errou = ip => { const e = erros.get(ip); if (!e || Date.now() - e.t > 60000) erros.set(ip, { n: 1, t: Date.now() }); else e.n++; };
const limpaNome = v => String(v || '').replace(/[<>&"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);

const manda = (ws, o) => { try { if (ws.readyState === 1) ws.send(typeof o === 'string' ? o : JSON.stringify(o)); } catch (e) {} };

// ===== QUEM CONTROLA CADA BONECO (durante a partida) =====
// A partida não pode depender de uma pessoa só. Cada boneco é controlado pelo jogo de alguém que está ATIVO
// (com a aba aberta e mexendo nas teclas). Se a pessoa minimiza, fica parada muito tempo ou sai, a CPU joga no lugar
// dela — rodando no jogo de outra pessoa ativa (de preferência do mesmo time). Quando ela aperta uma tecla, volta a jogar.
const SLOTS = ['A-esq', 'A-dir', 'B-esq', 'B-dir'];
const SEM_SINAL = 3000;          // sem receber a posição dos bonecos por 3 s (aba minimizada, jogo travado) = ausente
const ativo = ws => ws.readyState === 1 && !ws.ocioso && Date.now() - (ws.ultSt || 0) < SEM_SINAL;
function reveDonos(s, primeira) {
  if (!s.mapa) return;
  const vivos = IDS.map(i => s.jog.find(o => o.papel === i)).filter(Boolean), ativos = vivos.filter(ativo);
  const ant = s.donos || {}, d = {}, meioPonto = !!(s.juiz && s.juiz.estado === 'jogo');
  for (const k of SLOTS) {
    const id = Object.keys(s.mapa).find(i => s.mapa[i] === k), w = id && vivos.find(o => o.papel === id);
    let quem;
    if (w && ativo(w)) quem = w;                                       // a pessoa da posição, ativa
    else quem = ativos.find(o => (s.mapa[o.papel] || '')[0] === k[0])   // CPU no lugar: no jogo de alguém ativo do mesmo time…
      || ativos[0] || vivos.find(o => o.papel === ant[k]) || vivos[0]; // …ou de qualquer um ativo; ninguém ativo: fica como está
    // com a bola em jogo, um boneco só troca de mãos se quem cuida dele agora sumiu: quem voltou assume no próximo ponto
    // (trocar no meio da jogada fazia a CPU "esquecer" a bola)
    const atual = ant[k] && vivos.find(o => o.papel === ant[k]);
    if (meioPonto && atual && ativo(atual) && quem && quem.papel !== ant[k]) { d[k] = ant[k]; continue; }
    if (quem) d[k] = quem.papel;
  }
  // o que mudou para cada pessoa da partida: jogando / CPU no lugar / saiu
  const ev = [], est = s.estados || (s.estados = {});
  for (const id of Object.keys(s.mapa)) {
    const w = vivos.find(o => o.papel === id), agora = !w ? 'saiu' : d[s.mapa[id]] === id ? 'on' : 'cpu';
    if (!primeira && est[id] && est[id] !== agora) ev.push({ k: agora, id, n: (w && w.nick) || (s.nicks && s.nicks[id]) || '' });
    est[id] = agora;
  }
  const mudou = SLOTS.some(k => d[k] !== ant[k]);
  s.donos = d;
  if (primeira || mudou || ev.length) { const txt = JSON.stringify({ t: 'donos', d, ev }); for (const o of s.jog) manda(o, txt); }
}

// a partida começou: guarda quem está em cada posição; todo mundo começa ativo (com 4 s de folga para o jogo carregar)
function comecaDonos(s, map) {
  s.mapa = {}; s.estados = {}; s.donos = null; s.nicks = {};
  if (map && typeof map === 'object') for (const id of IDS) if (SLOTS.includes(map[id]) && s.jog.some(o => o.papel === id)) s.mapa[id] = map[id];
  for (const o of s.jog) { o.ocioso = false; o.ultSt = Date.now() + 4000; s.nicks[o.papel] = o.nick || ''; }
  reveDonos(s, true);
}
// a partida acabou: a sala continua aberta (dá para jogar de novo e entrar gente nova).
// Se o dono saiu no meio da partida, a sala fecha agora.
function fimDaPartida(cod, s) {
  s.emJogo = false; s.mapa = null; s.donos = null; s.estados = null;
  if (!s.jog.some(o => o.papel === 'host')) fechaSala(cod, s);
}
function fechaSala(cod, s) {
  salas.delete(cod);
  for (const o of s.jog) { manda(o, { t: 'fechou' }); try { o.close(4001, 'fechou'); } catch (e) {} }
  s.jog = [];
}
function entra(ws, cod, criar, d, ip) {
  const s0 = salas.get(cod), atuais = s0 ? s0.jog : [];
  const recusa = motivo => { manda(ws, { t: 'erro', motivo }); try { ws.close(4000, motivo); } catch (e) {} };
  if (criar && atuais.length) return recusa('em_uso');      // código já existe: o jogo sorteia outro
  if (!criar && !atuais.length) return recusa('nao_existe');
  if (atuais.length >= MAX_POR_SALA) return recusa('cheia');
  if (s0 && s0.emJogo) return recusa('em_jogo');
  if (s0 && s0.senha) {                                            // sala com cadeado: confere a senha
    if (bloqueado(ip)) return recusa('tentativas');
    if (String(d.senha || '') !== s0.senha) { errou(ip); return recusa('senha'); }
  }
  const s = s0 || { jog: [], criada: Date.now() };
  if (!s0) {
    s.nome = limpaNome(d.nome) || 'Sala';
    s.senha = /^\d{4}$/.test(String(d.senha || '')) ? String(d.senha) : null; // 4 números, ou sem senha
    s.arena = ARENAS[d.arena] ? d.arena : 'dia';
    salas.set(cod, s);
    // o juiz da sala: avisa todo mundo (para=null) ou um jogador só
    s.juiz = N && process.env.JUIZ !== '0' ? new Juiz(N, (o, para) => { const txt = JSON.stringify(o); for (const w of para ? [para] : s.jog) manda(w, txt); if (o.t === 'fim') fimDaPartida(cod, s); }) : null;
  }
  // cada pessoa ganha um nome curto: quem cria é 'host'; quem entra, a 1ª vaga livre entre g1, g2 e g3
  ws.papel = criar ? 'host' : IDS.find(i => i !== 'host' && !s.jog.some(o => o.papel === i));
  ws.vivo = true;
  const antes = s.jog.map(o => o.papel);
  s.jog.push(ws);
  manda(ws, { t: 'bemvindo', papel: ws.papel, colo: 'SP', juiz: !!s.juiz });   // "SP" aparece ao lado do ping no jogo
  for (const o of s.jog) if (o !== ws) manda(o, { t: 'entrou', id: ws.papel });
  if (!criar) manda(ws, { t: 'membros', ids: antes });            // quem entra fica sabendo quem já está lá

  ws.on('pong', () => { ws.vivo = true; ws.falhas = 0; if (ws.pingT) { const r = Date.now() - ws.pingT; ws.rtt = ws.rtt ? ws.rtt * .7 + r * .3 : r; ws.pingT = 0; } });
  ws.on('message', (data, binario) => {
    if (binario) return;
    const msg = data.toString();
    if (msg.length > 16000) return;
    if (msg.startsWith('{"t":"ping"')) { manda(ws, msg.replace('"ping"', '"pong"')); return; } // mede o atraso
    const j = s.juiz;
    if (j && (msg.startsWith('{"t":"toque"') || msg.startsWith('{"t":"comeca"') || msg.startsWith('{"t":"ponto"'))) {
      let m; try { m = JSON.parse(msg); } catch (e) { return; }
      if (m.t === 'ponto') return;                                  // quem marca ponto é o juiz
      if (m.t === 'comeca') { if (ws.papel === 'host' && typeof m.h === 'string') { j.win = Number.isInteger(m.pt) ? Math.min(18, Math.max(3, m.pt)) : N.WIN; j.nSets = [1, 3, 5].includes(m.st) ? m.st : 1; j.zera(m.h[0] === 'B' ? 'B' : 'A'); s.emJogo = true; comecaDonos(s, m.map); } }
      if (m.t === 'toque') {
        j.atrasoMax = Math.min(.15, Math.max(0, ...s.jog.map(o => (o.rtt || 80) / 2000)));
        const r = j.toque(m, Math.min(.2, (ws.rtt || 80) / 2000));   // atraso de ida desse jogador (metade do ping)
        if (r === false) { if (j.estado === 'jogo' || j.estado === 'ponto') manda(ws, j.bolaPara(m.T === 'B' ? 'B' : 'A')); return; }
        if (r === 'ponto') return;                                  // 4 toques: o juiz já avisou o ponto
        m.de = ws.papel;
        const txt = JSON.stringify(m);                              // segue para os outros com a contagem de toques do juiz
        for (const o of s.jog) if (o !== ws) manda(o, txt);
        return;
      }
    }
    if (msg.startsWith('{"t":"oi"')) { try { const m = JSON.parse(msg); ws.nick = limpaNome(m.nick).slice(0, 16);
      const c = m.look && m.look.camisa; ws.cor = typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c) ? c : '';
      // clube da pessoa: as duas cores (o ícone dela na lista de salas fica listrado)
      const k = m.cl, ok = v => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);
      ws.cl = k && ok(k.c1) && ok(k.c2) ? [k.c1, k.c2] : null; } catch (e) {} }
    if (ws.papel === 'host' && msg.startsWith('{"t":"slots"')) { try { const m = JSON.parse(msg); if (ARENAS[m.a]) s.arena = m.a; } catch (e) {} }
    if (!j && ws.papel === 'host' && msg.startsWith('{"t":"comeca"')) { s.emJogo = true; try { comecaDonos(s, JSON.parse(msg).map); } catch (e) {} }
    // posição dos bonecos (20x por segundo): a pessoa está com o jogo aberto; "o":1 = está parada há muito tempo
    if (msg.startsWith('{"t":"st"')) { ws.ultSt = Date.now(); const oc = msg.includes('"o":1'); if (oc !== !!ws.ocioso) { ws.ocioso = oc; reveDonos(s); } }
    // voltou de outra aba / destravou: manda o estado inteiro da partida, para continuar de onde o servidor está
    if (msg.startsWith('{"t":"sync"')) { if (j) { let T = 'A'; try { T = JSON.parse(msg).T === 'B' ? 'B' : 'A'; } catch (e) {} manda(ws, j.estadoPara(T)); } return; }
    if (msg.startsWith('{"t":"aus"')) { ws.ocioso = true; reveDonos(s); return; }        // minimizou a aba
    if (msg.startsWith('{"t":"volta"')) { ws.ocioso = false; ws.ultSt = Date.now(); reveDonos(s); return; } // apertou uma tecla
    // repassa para os outros, carimbando quem mandou ("de")
    const txt = msg[0] === '{' && msg.length > 2 ? '{"de":"' + ws.papel + '",' + msg.slice(1) : msg;
    for (const o of s.jog) if (o !== ws) manda(o, txt);
  });
  ws.on('close', () => {
    s.jog = s.jog.filter(o => o !== ws);
    for (const o of s.jog) manda(o, { t: 'saiu', id: ws.papel });
    if (!s.jog.length) { salas.delete(cod); return; }
    // no meio da partida: ela continua, com a CPU no lugar de quem saiu (se foi o dono, a sala fecha quando a partida acabar)
    if (s.emJogo && s.mapa && (!s.juiz || s.juiz.estado !== 'fim')) { reveDonos(s); return; }
    // fora da partida: o dono saiu = a sala fecha para todo mundo
    if (ws.papel === 'host') { fechaSala(cod, s); return; }
    if (s.juiz && s.juiz.estado !== 'fim') s.juiz.zera(null);         // (partida que acabou: guarda o placar final)
    s.emJogo = false; s.mapa = null; s.donos = null;
  });
  ws.on('error', () => {});
}

// a cada 2 s mede o ping de cada jogador (o juiz usa para descontar o atraso de cada um);
// conexões que morreram sem avisar (internet caiu, aba fechada à força) caem depois de ~20 s sem resposta
setInterval(() => {
  for (const ws of wss.clients) {
    if ((ws.falhas = (ws.falhas || 0) + (ws.pingT ? 1 : 0)) > 10) { try { ws.terminate(); } catch (e) {} continue; }
    ws.pingT = Date.now();
    try { ws.ping(); } catch (e) {}
  }
}, 2000);

// 4 vezes por segundo: confere quem ficou sem dar sinal (aba minimizada) e passa os bonecos dele para a CPU
setInterval(() => { for (const s of salas.values()) if (s.emJogo && s.mapa) reveDonos(s); }, 250);

// o relógio dos juízes: anda a bola de todas as salas com partida rolando
let ultimo = Date.now();
setInterval(() => {
  const agora = Date.now(), dt = Math.min(.05, (agora - ultimo) / 1000); ultimo = agora;
  for (const s of salas.values()) if (s.juiz && s.juiz.estado !== 'parado' && s.juiz.estado !== 'fim') s.juiz.passo(dt);
}, PASSO * 1000);

srv.listen(PORTA, '127.0.0.1', () => console.log(`Futevôlei online: ouvindo na porta ${PORTA} (núcleo ${N ? 'ok' : 'ausente'})`));
