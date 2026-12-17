// Servidor do Futevôlei online, rodando na máquina da Oracle em São Paulo.
// Etapa 1: cuida das salas (quem cria, quem entra, quem sai), mede o ping e repassa as mensagens
// entre os jogadores — o mesmo que a sala da Cloudflare fazia, só que aqui no Brasil (ping bem menor).
// Etapa 2 (próxima): vira o "juiz" da bola e dos pontos, usando o núcleo da partida (nucleo.js).
//
// O Caddy (já instalado na máquina) recebe as conexões com cadeado em https://132-226-252-59.sslip.io
// e repassa para este programa na porta 8080 (só aceita conexões da própria máquina).
const http = require('http');
const { WebSocketServer } = require('ws');

// o núcleo da partida: o mesmo arquivo do jogo (jogo/js/00-nucleo.js), enviado junto como nucleo.js
let N = null;
try { N = require('./nucleo.js'); } catch (e) { try { N = require('../jogo/js/00-nucleo.js'); } catch (e2) {} }

const PORTA = +process.env.PORTA || 8080;
const VERSAO = '2026-12-17-1';
const MAX_POR_SALA = 2;          // por enquanto o online é de 2 pessoas (cada uma escolhe 1 das 4 posições)
const salas = new Map();         // código (ex.: FUT-K7Q2) -> { jog: [conexões], criada }
const inicio = Date.now();

// endereço normal (sem WebSocket): uma página simples para saber se o servidor está no ar
const srv = http.createServer((req, res) => {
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
  wss.handleUpgrade(req, sock, head, ws => entra(ws, m[1], u.searchParams.get('criar') === '1'));
});

const manda = (ws, o) => { try { if (ws.readyState === 1) ws.send(typeof o === 'string' ? o : JSON.stringify(o)); } catch (e) {} };

function entra(ws, cod, criar) {
  const s0 = salas.get(cod), atuais = s0 ? s0.jog : [];
  const recusa = motivo => { manda(ws, { t: 'erro', motivo }); try { ws.close(4000, motivo); } catch (e) {} };
  if (criar && atuais.length) return recusa('em_uso');      // código já existe: o jogo sorteia outro
  if (!criar && !atuais.length) return recusa('nao_existe');
  if (atuais.length >= MAX_POR_SALA) return recusa('cheia');
  const s = s0 || { jog: [], criada: Date.now() };
  if (!s0) salas.set(cod, s);
  ws.papel = criar ? 'host' : 'guest';
  ws.vivo = true;
  s.jog.push(ws);
  manda(ws, { t: 'bemvindo', papel: ws.papel, colo: 'SP' });   // "SP" aparece ao lado do ping no jogo
  for (const o of s.jog) if (o !== ws) manda(o, '{"t":"entrou"}');
  if (!criar) manda(ws, '{"t":"entrou"}');                        // quem entra já encontra o dono da sala lá

  ws.on('pong', () => { ws.vivo = true; });
  ws.on('message', (data, binario) => {
    if (binario) return;
    const msg = data.toString();
    if (msg.length > 16000) return;
    if (msg.startsWith('{"t":"ping"')) { manda(ws, msg.replace('"ping"', '"pong"')); return; } // mede o atraso
    for (const o of s.jog) if (o !== ws) manda(o, msg);
  });
  ws.on('close', () => {
    s.jog = s.jog.filter(o => o !== ws);
    for (const o of s.jog) manda(o, '{"t":"saiu"}');
    if (!s.jog.length) salas.delete(cod);
  });
  ws.on('error', () => {});
}

// conexões que morreram sem avisar (internet caiu, aba fechada à força): derruba depois de ~30 s
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.vivo) { try { ws.terminate(); } catch (e) {} continue; }
    ws.vivo = false;
    try { ws.ping(); } catch (e) {}
  }
}, 15000);

srv.listen(PORTA, '127.0.0.1', () => console.log(`Futevôlei online: ouvindo na porta ${PORTA} (núcleo ${N ? 'ok' : 'ausente'})`));
