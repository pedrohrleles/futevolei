// O JUIZ da partida online: o servidor é o único dono da bola e dos pontos.
// Cada jogador continua mexendo o próprio boneco na hora (sem esperar a rede) e, quando toca na bola,
// avisa o servidor. O juiz confere o toque (era a vez daquela dupla? a bola estava mesmo ali?), passa a bola
// "oficial" para todos e decide sozinho quando ela cai: ponto de quem, por quê. Assim, a internet ruim de um
// jogador só atrasa a vida dele — a bola e o placar dos outros não dependem dele.
//
// Lado da quadra: o juiz usa o "lado do time A" (o time A no z positivo). Quem é do time B vê tudo espelhado
// (x e z com o sinal trocado) — o mesmo que o jogo já fazia entre os dois navegadores.
'use strict';

const SLOTS = ['A-esq', 'A-dir', 'B-esq', 'B-dir'];
const outro = T => (T === 'A' ? 'B' : 'A');
const PASSO = 1 / 60;            // o juiz anda a bola em passos de 1/60 s (3 passinhos dentro de cada um, como o jogo)
const JANELA_QUEDA = 0.15;       // depois que a bola cai, espera um tiquinho por um toque que ainda está chegando
const TOLERANCIA = 2.5;          // distância (m) aceita entre a bola do juiz e a bola de quem diz que tocou
const ESPERA_SAQUE = 1.5;        // depois do ponto, a partir de quando o juiz aceita o próximo saque (o jogo espera 1,9 s)

class Juiz {
  constructor(N, avisa) {
    this.N = N;                  // o núcleo da partida (física e regras)
    this.avisa = avisa;          // avisa(mensagem, paraQuem|null): null = para todos
    this.zera(null);
  }

  // partida nova: placar zerado, saca o time do dono da sala
  zera(timeQueSaca) {
    this.estado = timeQueSaca ? 'saque' : 'parado';
    this.placar = { A: 0, B: 0 };
    this.sets = { A: 0, B: 0 };  // sets ganhos por cada time (partida de 1, 3 ou 5 sets: "melhor de")
    this.parciais = [];          // o placar de cada set que terminou: [[A, B], ...]
    this.fimSet = null;          // o último ponto fechou um set: quem ganhou o set ('A' ou 'B')
    this.saca = timeQueSaca || 'A';
    this.srv = { A: 0, B: 0 };  // quem da dupla saca (0 = esquerda, 1 = direita): troca quando o time recupera o saque (igual ao jogo)
    this.b = { x: 0, y: this.N.R, z: 0, vx: 0, vy: 0, vz: 0, live: false };
    this.lado = null; this.toques = 0; this.ultimo = null;
    this.ultDe = {};             // último toque de cada time neste ponto: { s: posição, mv: jogada, saque } (para dizer quem fez o ponto)
    this.hist = [];              // posições recentes da bola (para conferir toques que chegam atrasados)
    this.queda = null;           // bola caiu e o ponto está para ser marcado (espera a JANELA_QUEDA)
    this.t = 0; this.tEstado = 0;
  }

  // relógio do juiz (segundos)
  passo(dt) {
    const N = this.N;
    this.t += dt; this.tEstado += dt;
    if (this.estado === 'ponto' && this.tEstado >= ESPERA_SAQUE) {
      this.tEstado = 0;
      const ganhouSet = this.fimSet; this.fimSet = null;
      if (!ganhouSet) this.estado = 'saque';
      else if (this.sets[ganhouSet] >= this.precisa()) {
        // acabou: avisa TODO mundo (inclusive quem está com a aba minimizada), com o placar, os sets e o tempo de jogo
        this.estado = 'fim';
        this.avisa({ t: 'fim', pl: [this.placar.A, this.placar.B], st: [this.sets.A, this.sets.B], ps: this.parciais, tm: +this.t.toFixed(1) }, null);
      } else {
        // set novo: placar zerado; saca quem perdeu o set
        this.estado = 'saque';
        this.placar = { A: 0, B: 0 }; this.saca = outro(ganhouSet);
        this.avisa({ t: 'set', n: this.parciais.length + 1, pl: [0, 0], st: [this.sets.A, this.sets.B], ps: this.parciais, sv: this.sacador(), tm: +this.t.toFixed(1) }, null);
      }
    }
    if (this.estado !== 'jogo') return;
    const b = this.b, h = dt / 3;
    for (let i = 0; i < 3; i++) {
      N.bolaPasso(b, h);
      if (b.live && N.bolaLonge(b)) { b.live = false; this.marcaQueda(this.ultimo ? this.ultimo[0] : (b.z > 0 ? 'A' : 'B'), 'longe'); }
      if (b.y <= N.R) {
        if (b.live) {
          b.live = false;
          if (N.noCampo(b)) this.marcaQueda(b.z > 0 ? 'A' : 'B', 'dentro');            // caiu no campo de quem perde
          else this.marcaQueda(this.ultimo ? this.ultimo[0] : (b.z > 0 ? 'A' : 'B'), 'fora'); // saiu: perde quem tocou por último
        }
        N.quica(b);
      }
    }
    this.hist.push({ t: this.t, x: b.x, y: b.y, z: b.z });
    while (this.hist.length > 90) this.hist.shift();             // ~1,5 s de história
    if (this.queda && this.t >= this.queda.prazo) { const q = this.queda; this.queda = null; this.ponto(outro(q.perde), q.por); }
  }

  marcaQueda(perde, por) { if (!this.queda) this.queda = { perde, por, t: this.t, prazo: this.t + JANELA_QUEDA + (this.atrasoMax || 0) }; }

  ponto(ganha, por, quemErrou) {
    if (this.estado !== 'jogo') return;
    this.placar[ganha]++;
    this.estado = 'ponto'; this.tEstado = 0; this.b.live = false; this.queda = null;
    if (this.saca !== ganha) { this.srv[ganha] ^= 1; this.saca = ganha; } // recuperou o saque: troca quem saca
    if (this.placar[ganha] >= (this.win || this.N.WIN)) { this.sets[ganha]++; this.parciais.push([this.placar.A, this.placar.B]); this.fimSet = ganha; }
    // quem fez o ponto (a bola caiu no campo do outro: o último toque de quem ganhou) ou quem errou
    // (mandou para fora / na arquibancada / deu o 4º toque); "ace" = saque que caiu sem ninguém do outro lado tocar
    const perde = outro(ganha), u = this.ultDe[ganha], e = this.ultDe[perde], o = { t: 'ponto', W: ganha, por, pl: [this.placar.A, this.placar.B], sv: this.sacador(), tm: +this.t.toFixed(1), st: [this.sets.A, this.sets.B] };
    if (this.fimSet) o.set = 1;   // este ponto fechou um set
    if (por === 'dentro') { if (u) { o.quem = u.s; o.mv = u.mv; if (u.saque && !e) o.ace = 1; } }
    else { o.erro = por === '4toques' ? quemErrou || null : (this.ultimo && this.ultimo[0] === perde ? this.ultimo : null); if (o.erro && e && e.saque && e.s === o.erro) o.es = 1; }
    this.avisa(o, null);
  }

  // onde a bola do juiz estava há "atras" segundos
  bolaHa(atras) {
    const alvo = this.t - atras;
    let m = this.hist[this.hist.length - 1];
    for (let i = this.hist.length - 1; i >= 0; i--) { m = this.hist[i]; if (this.hist[i].t <= alvo) break; }
    return m || this.b;
  }

  // um jogador diz que tocou na bola. Devolve true se o juiz aceitou (aí a mensagem segue para os outros),
  // 'ponto' se o toque acabou em ponto (4 toques) e false se o juiz recusou
  toque(m, atraso) {
    const N = this.N;
    if (!SLOTS.includes(m.s) || !Array.isArray(m.b) || m.b.length !== 6 || m.b.some(v => typeof v !== 'number' || !isFinite(v))) return false;
    const T = m.s[0], f = m.T === 'B' ? -1 : 1;                 // de que time é quem tocou; o "lado" de quem mandou
    const [x, y, z, vx, vy, vz] = m.b, nova = { x: f * x, y, z: f * z, vx: f * vx, vy, vz: f * vz };
    if (Math.abs(nova.x) > 40 || Math.abs(nova.z) > 40 || nova.y < 0 || nova.y > 30 || Math.hypot(nova.vx, nova.vy, nova.vz) > 45) return false;

    if (m.saque) {                                              // saque: só do time da vez, na hora do saque
      if (this.estado !== 'saque' || T !== this.saca) return false;
      this.estado = 'jogo'; this.tEstado = 0; this.queda = null; this.hist = [];
      this.lado = T; this.toques = 1; this.ultimo = m.s;
      this.ultDe = { [T]: { s: m.s, mv: 'saque', saque: true } };
    } else {
      if (this.estado !== 'jogo') return false;
      if (this.ultimo === m.s && this.lado === T) return false; // o mesmo jogador não toca duas vezes seguidas
      // a bola estava mesmo perto de onde ele diz que tocou? (conta o atraso da internet dele)
      const ant = this.bolaHa(atraso);
      if (Math.hypot(ant.x - nova.x, ant.y - nova.y, ant.z - nova.z) > TOLERANCIA) return false;
      // a bola já tinha caído? só vale se o toque aconteceu (descontando o atraso) até um tiquinho depois da queda
      if (this.queda) { if (this.t - atraso > this.queda.t + 0.03) return false; this.queda = null; }
      if (this.lado !== T) { this.lado = T; this.toques = 1; } else this.toques++;
      this.ultimo = m.s;
      if (this.toques > 3) { this.b.live = false; this.ponto(outro(T), '4toques', m.s); return 'ponto'; }
      this.ultDe[T] = { s: m.s, mv: typeof m.mv === 'string' ? m.mv.slice(0, 10) : '', saque: false };
    }
    // a bola oficial passa a ser a de quem tocou, adiantada o tempinho que a mensagem levou para chegar
    Object.assign(this.b, nova, { live: true, hold: false });
    for (let r = Math.min(atraso, 0.15); r > 1e-6; r -= 1 / 120) N.bolaPasso(this.b, Math.min(r, 1 / 120));
    if (this.b.y < N.R) this.b.y = N.R;
    m.n = this.toques;                                          // quantos toques a dupla já deu (conta do juiz)
    return true;
  }

  // sets que um time precisa ganhar: melhor de 1 = 1, de 3 = 2, de 5 = 3
  precisa() { return Math.ceil((this.nSets || 1) / 2); }

  sacador() { return this.saca + '-' + (this.srv[this.saca] ? 'dir' : 'esq'); }

  // TUDO da partida agora, no "lado" do time T: para quem volta de outra aba (ou travou) continuar exatamente daqui
  estadoPara(T) {
    const o = this.bolaPara(T);
    return Object.assign(o, { t: 'sync', pl: [this.placar.A, this.placar.B], st: [this.sets.A, this.sets.B], ps: this.parciais, sv: this.sacador(), tE: +this.tEstado.toFixed(2), tm: +this.t.toFixed(1) });
  }

  // a bola oficial agora, no "lado" do time T (para corrigir quem ficou com a bola errada)
  bolaPara(T) {
    const f = T === 'B' ? -1 : 1, b = this.b, r = v => +v.toFixed(3);
    return { t: 'nega', b: [r(f * b.x), r(b.y), r(f * b.z), r(f * b.vx), r(b.vy), r(f * b.vz)], live: !!b.live,
      lado: this.lado, n: this.toques, ult: this.ultimo, est: this.estado };
  }
}

module.exports = { Juiz, PASSO, SLOTS };
