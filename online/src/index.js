// Servidor do Futevôlei (Cloudflare Worker): as salas do modo online (Durable Object), a API das contas
// e dos dados dos jogadores (src/api.js, banco Postgres no Neon) e os arquivos do jogo (pasta ../jogo).
import { api } from "./api.js";

// Salas do Futevôlei online (Durable Object).
// Cada sala é um objeto próprio, achado pelo código (ex.: FUT-K7Q2). Ela aceita 2 jogadores
// (quem cria é o "host", quem entra é o "guest") e repassa as mensagens de um para o outro.
// O jogo em si (física, bola, pontos) roda em cada navegador; o servidor só liga os dois,
// mede o ping e avisa quando alguém entra ou sai.

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const m = url.pathname.match(/^\/sala\/([A-Z0-9-]{4,12})$/);
    if (m) {
      if (req.headers.get("Upgrade") !== "websocket") return new Response("use WebSocket", { status: 426 });
      // locationHint "sam": cria a sala num servidor da América do Sul (menos ping para quem joga do Brasil)
      const sala = env.SALAS.get(env.SALAS.idFromName(m[1]), { locationHint: "sam" });
      return sala.fetch(req);
    }
    // contas e dados dos jogadores (banco de dados)
    if (url.pathname.startsWith("/api/")) return api(req, env);
    // qualquer outro endereço: os arquivos do jogo (index.html, modelos, imagens)
    return env.ASSETS ? env.ASSETS.fetch(req) : new Response("Não encontrado", { status: 404 });
  },
};

export class Sala {
  constructor(state) {
    this.state = state;
    this.colo = "";
  }

  // em qual cidade da Cloudflare esta sala está rodando (ex.: GRU = São Paulo): aparece ao lado do ping
  async onde() {
    if (this.colo) return this.colo;
    try {
      const t = await (await fetch("https://cloudflare.com/cdn-cgi/trace")).text();
      const m = t.match(/colo=([A-Z]+)/);
      this.colo = m ? m[1] : "?";
    } catch (e) { this.colo = "?"; }
    return this.colo;
  }

  jogadores() {
    return this.state.getWebSockets();
  }

  async fetch(req) {
    const url = new URL(req.url);
    const criar = url.searchParams.get("criar") === "1";
    const atuais = this.jogadores();
    const par = new WebSocketPair();
    const [cliente, servidor] = Object.values(par);
    this.state.acceptWebSocket(servidor);
    const recusa = (motivo) => {
      servidor.send(JSON.stringify({ t: "erro", motivo }));
      servidor.close(4000, motivo);
      return new Response(null, { status: 101, webSocket: cliente });
    };
    if (criar && atuais.length > 0) return recusa("em_uso");   // código já existe: o jogo sorteia outro
    if (!criar && atuais.length === 0) return recusa("nao_existe");
    if (atuais.length >= 2) return recusa("cheia");
    const papel = criar ? "host" : "guest";
    servidor.serializeAttachment({ papel });
    servidor.send(JSON.stringify({ t: "bemvindo", papel, colo: await this.onde() }));
    for (const ws of atuais) ws.send(JSON.stringify({ t: "entrou" }));
    if (!criar) servidor.send(JSON.stringify({ t: "entrou" })); // quem entra já encontra o host lá
    return new Response(null, { status: 101, webSocket: cliente });
  }

  webSocketMessage(ws, msg) {
    if (typeof msg !== "string" || msg.length > 16000) return;
    if (msg.startsWith('{"t":"ping"')) { ws.send(msg.replace('"ping"', '"pong"')); return; } // mede o atraso
    for (const outro of this.jogadores()) if (outro !== ws) { try { outro.send(msg); } catch (e) {} }
  }

  webSocketClose(ws) {
    for (const outro of this.jogadores()) if (outro !== ws) { try { outro.send(JSON.stringify({ t: "saiu" })); } catch (e) {} }
  }

  webSocketError(ws) { this.webSocketClose(ws); }
}
