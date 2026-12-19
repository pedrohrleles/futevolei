// API do Futevôlei: contas (cadastro, login, sair) e os dados de cada jogador no banco Postgres (Neon).
// Todos os endereços começam com /api/. O endereço do banco fica no segredo DATABASE_URL da Cloudflare
// (guardado com: npx wrangler secret put DATABASE_URL), nunca no código.
//
// Tabelas (criadas sozinhas na primeira vez que a API é usada):
//   jogadores  conta e progresso: nickname, senha protegida, nível, XP, moedas, atributos, aparência, carreira (JSON)...
//   carreiras  resumo de cada carreira (clube, liga, temporada, salário, reputação, totais); ativa = a carreira atual
//   temporadas uma linha por temporada terminada (clube, posição, copas, estatísticas, prêmios)
//   sessoes    quem está logado em qual navegador (o navegador guarda só um código aleatório)
//   partidas   cada partida jogada (ou simulada na carreira): placar, XP e moedas que o servidor deu
//   craques    o nome do craque do jogador (um só, guardado como personagem 0; o visual pode mudar sem mudar o nome)
//   titulos    títulos e prêmios da carreira (Brasileirão, Libertadores, Bola de Ouro...)
//   movimentos extrato: tudo que mexeu em moedas, XP ou atributos (partida, treino, título, multa...)
//
// Quem calcula moedas, XP, nível e atributos é o SERVIDOR (rota /api/evento). O navegador só conta o que
// aconteceu (ex.: "terminei 5 x 3"); mudar o valor no Console do navegador não muda nada no banco.

import { neon } from "@neondatabase/serverless";

// ---------- banco ----------
let pronto = null; // as tabelas só são conferidas uma vez por servidor ligado
async function banco(env) {
  if (!env.DATABASE_URL) throw new Erro(500, "O banco não está configurado (falta o segredo DATABASE_URL).");
  const sql = neon(env.DATABASE_URL);
  if (!pronto) pronto = criaTabelas(sql).catch((e) => { pronto = null; throw e; });
  await pronto;
  return sql;
}
async function criaTabelas(sql) {
  await sql.query(`CREATE TABLE IF NOT EXISTS jogadores (
    id            SERIAL PRIMARY KEY,
    nickname      TEXT NOT NULL,
    nickname_min  TEXT NOT NULL UNIQUE,              -- o nickname em minúsculas (para "Pedro" e "pedro" não existirem os dois)
    senha         TEXT NOT NULL,                     -- senha protegida (pbkdf2): não dá para ler a senha original
    nivel         INTEGER NOT NULL DEFAULT 1,
    xp            INTEGER NOT NULL DEFAULT 0,
    moedas        INTEGER NOT NULL DEFAULT 0,
    pontos_nivel  INTEGER NOT NULL DEFAULT 0,        -- pontos de atributo ainda não distribuídos
    atr_ataque    INTEGER NOT NULL DEFAULT 50,       -- atributos de 0 a 100
    atr_defesa    INTEGER NOT NULL DEFAULT 50,
    atr_passe     INTEGER NOT NULL DEFAULT 50,
    atr_folego    INTEGER NOT NULL DEFAULT 50,
    dia_vitoria   TEXT,                              -- dia da última "1ª vitória do dia" (AAAA-MM-DD)
    treino_dia    JSONB NOT NULL DEFAULT '{}',       -- quando cada treino deu +1 pela última vez
    visual        JSONB NOT NULL DEFAULT '{}',       -- aparência do Meu craque
    preferencias  JSONB NOT NULL DEFAULT '{}',       -- bola, arena, lado, teclas, treinos do dia
    carreira      JSONB,                             -- a carreira inteira (vazio = sem carreira)
    criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    ultimo_login  TIMESTAMPTZ
  )`);
  await sql.query(`CREATE TABLE IF NOT EXISTS sessoes (
    codigo      TEXT PRIMARY KEY,                    -- o código do navegador, também protegido
    jogador_id  INTEGER NOT NULL REFERENCES jogadores(id) ON DELETE CASCADE,
    criado_em   TIMESTAMPTZ NOT NULL DEFAULT now(),
    expira_em   TIMESTAMPTZ NOT NULL
  )`);
  await sql.query(`CREATE TABLE IF NOT EXISTS partidas (
    id          SERIAL PRIMARY KEY,
    jogador_id  INTEGER NOT NULL REFERENCES jogadores(id) ON DELETE CASCADE,
    tipo        TEXT NOT NULL,                       -- rapida, copa, online, carreira, carreira_simulada
    pt_jogador  INTEGER,                             -- pontos do time do jogador
    pt_adversario INTEGER,                           -- pontos do time adversário
    venceu      BOOLEAN,
    competicao  TEXT,                                -- na carreira: liga, est, lib, ucl, cdm (vazio fora da carreira)
    temporada   INTEGER,                             -- na carreira: T1, T2...
    adversario  TEXT,                                -- clube/seleção adversária, ou o nickname do amigo no online
    xp          INTEGER NOT NULL DEFAULT 0,
    moedas      INTEGER NOT NULL DEFAULT 0,
    detalhes    JSONB NOT NULL DEFAULT '{}',
    criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
  // bancos criados antes: renomeia meus/deles -> pt_jogador/pt_adversario
  await sql.query(`DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='partidas' AND column_name='meus') THEN
      ALTER TABLE partidas RENAME COLUMN meus TO pt_jogador; END IF;
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='partidas' AND column_name='deles') THEN
      ALTER TABLE partidas RENAME COLUMN deles TO pt_adversario; END IF;
  END $$`);
  // bancos criados antes: atributos saem do JSON e viram colunas
  await sql.query(`DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='jogadores' AND column_name='atributos') THEN
      ALTER TABLE jogadores ADD COLUMN IF NOT EXISTS atr_ataque INTEGER NOT NULL DEFAULT 50,
        ADD COLUMN IF NOT EXISTS atr_defesa INTEGER NOT NULL DEFAULT 50, ADD COLUMN IF NOT EXISTS atr_passe INTEGER NOT NULL DEFAULT 50,
        ADD COLUMN IF NOT EXISTS atr_folego INTEGER NOT NULL DEFAULT 50, ADD COLUMN IF NOT EXISTS dia_vitoria TEXT,
        ADD COLUMN IF NOT EXISTS treino_dia JSONB NOT NULL DEFAULT '{}';
      UPDATE jogadores SET atr_ataque = COALESCE((atributos->>'atq')::int, 50), atr_defesa = COALESCE((atributos->>'def')::int, 50),
        atr_passe = COALESCE((atributos->>'pas')::int, 50), atr_folego = COALESCE((atributos->>'fol')::int, 50),
        dia_vitoria = NULLIF(perfil->>'diaVitoria', '');
      ALTER TABLE jogadores DROP COLUMN atributos;
    END IF;
  END $$`);
  await sql.query(`ALTER TABLE jogadores DROP COLUMN IF EXISTS perfil`); // só tinha sobras de versões antigas
  // partidas: competição, temporada e adversário viram colunas (antes ficavam dentro de detalhes)
  await sql.query(`ALTER TABLE partidas ADD COLUMN IF NOT EXISTS competicao TEXT, ADD COLUMN IF NOT EXISTS temporada INTEGER, ADD COLUMN IF NOT EXISTS adversario TEXT`);
  await sql.query(`UPDATE partidas SET competicao = detalhes->>'comp', temporada = (detalhes->>'temporada')::int
    WHERE competicao IS NULL AND detalhes ? 'comp'`);
  await sql.query(`CREATE TABLE IF NOT EXISTS carreiras (
    id            SERIAL PRIMARY KEY,
    jogador_id    INTEGER NOT NULL REFERENCES jogadores(id) ON DELETE CASCADE,
    carreira_id   TEXT NOT NULL,                     -- o mesmo código das tabelas titulos e partidas
    ativa         BOOLEAN NOT NULL DEFAULT true,     -- false = carreira antiga (o jogador recomeçou do zero)
    clube         TEXT,                              -- clube atual
    liga          TEXT,                              -- liga atual
    temporada     INTEGER,                           -- temporada atual (T1, T2...)
    salario       INTEGER,                           -- salário por jogo no contrato atual
    reputacao     INTEGER,                           -- 0 a 100
    jogos         INTEGER NOT NULL DEFAULT 0,        -- totais da carreira inteira
    vitorias      INTEGER NOT NULL DEFAULT 0,
    pontos        INTEGER NOT NULL DEFAULT 0,
    aces          INTEGER NOT NULL DEFAULT 0,
    defesas       INTEGER NOT NULL DEFAULT 0,
    criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (jogador_id, carreira_id)
  )`);
  await sql.query(`CREATE TABLE IF NOT EXISTS temporadas (
    id            SERIAL PRIMARY KEY,
    jogador_id    INTEGER NOT NULL REFERENCES jogadores(id) ON DELETE CASCADE,
    carreira_id   TEXT NOT NULL,
    temporada     INTEGER NOT NULL,
    clube         TEXT,
    liga          TEXT,
    posicao       INTEGER,                           -- posição final na liga
    estadual      TEXT,                              -- ex.: "Mineiro: Campeão"
    copa          TEXT,                              -- ex.: "Libertadores: Semifinal"
    copa_mundo    TEXT,                              -- ex.: "Campeão" (só nas temporadas de Copa do Mundo)
    vitorias      INTEGER NOT NULL DEFAULT 0,
    derrotas      INTEGER NOT NULL DEFAULT 0,
    pontos        INTEGER NOT NULL DEFAULT 0,
    aces          INTEGER NOT NULL DEFAULT 0,
    defesas       INTEGER NOT NULL DEFAULT 0,
    premios       TEXT,                              -- ex.: "Bola de Ouro, Artilheiro"
    criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (jogador_id, carreira_id, temporada)
  )`);
  await sql.query(`ALTER TABLE sessoes ADD COLUMN IF NOT EXISTS manter BOOLEAN NOT NULL DEFAULT true`); // marcou "Manter conectado"?
  await sql.query(`CREATE TABLE IF NOT EXISTS craques (
    id            SERIAL PRIMARY KEY,
    jogador_id    INTEGER NOT NULL REFERENCES jogadores(id) ON DELETE CASCADE,
    personagem    INTEGER NOT NULL,                  -- 0, 1, 2... (a ordem dos personagens no Meu craque)
    nome          TEXT NOT NULL,                     -- o nome que o jogador escolheu
    criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (jogador_id, personagem)
  )`);
  await sql.query(`CREATE TABLE IF NOT EXISTS titulos (
    id          SERIAL PRIMARY KEY,
    jogador_id  INTEGER NOT NULL REFERENCES jogadores(id) ON DELETE CASCADE,
    competicao  TEXT NOT NULL,                       -- código: liga, est, lib, ucl, cdm, bola, craque, artilheiro, dupla
    nome        TEXT NOT NULL,                       -- ex.: Brasileirão, Libertadores, Bola de Ouro
    temporada   INTEGER NOT NULL,                    -- T1, T2...
    clube       TEXT,
    carreira_id TEXT NOT NULL,                       -- cada "recomeçar carreira" é uma carreira nova
    criado_em   TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (jogador_id, carreira_id, competicao, temporada)
  )`);
  await sql.query(`CREATE TABLE IF NOT EXISTS movimentos (
    id          SERIAL PRIMARY KEY,
    jogador_id  INTEGER NOT NULL REFERENCES jogadores(id) ON DELETE CASCADE,
    evento_id   TEXT NOT NULL,                       -- código do acontecimento (o mesmo nunca conta duas vezes)
    tipo        TEXT NOT NULL,                       -- partida, simulado, treino, titulo, colocacao, premio, atributo, multa
    descricao   TEXT NOT NULL,
    xp          INTEGER NOT NULL DEFAULT 0,
    moedas      INTEGER NOT NULL DEFAULT 0,          -- negativo = gasto
    criado_em   TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (jogador_id, evento_id)
  )`);
  await sql.query(`CREATE INDEX IF NOT EXISTS partidas_jogador ON partidas (jogador_id, criado_em DESC)`);
  // CLUBES: cada jogador está em no máximo um clube (dono, gerente ou membro)
  await sql.query(`CREATE TABLE IF NOT EXISTS clubes (
    id            SERIAL PRIMARY KEY,
    nome          TEXT NOT NULL,
    nome_min      TEXT NOT NULL UNIQUE,              -- o nome em minúsculas (não existem dois clubes com o mesmo nome)
    cor1          TEXT NOT NULL,                     -- cor principal do uniforme (#rrggbb): camisa
    cor2          TEXT NOT NULL,                     -- segunda cor (#rrggbb): bermuda e listras do ícone
    logo          TEXT,                              -- logo em PNG (data:image/png;base64,...), pequeno (128 px)
    criado_por    INTEGER REFERENCES jogadores(id) ON DELETE SET NULL,
    criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
  await sql.query(`CREATE TABLE IF NOT EXISTS clube_membros (
    jogador_id  INTEGER PRIMARY KEY REFERENCES jogadores(id) ON DELETE CASCADE, -- (um clube por jogador)
    clube_id    INTEGER NOT NULL REFERENCES clubes(id) ON DELETE CASCADE,
    papel       TEXT NOT NULL CHECK (papel IN ('dono', 'gerente', 'membro')),
    entrou_em   TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
  await sql.query(`CREATE TABLE IF NOT EXISTS clube_convites (
    id            SERIAL PRIMARY KEY,
    clube_id      INTEGER NOT NULL REFERENCES clubes(id) ON DELETE CASCADE,
    jogador_id    INTEGER NOT NULL REFERENCES jogadores(id) ON DELETE CASCADE, -- quem foi convidado
    convidado_por INTEGER REFERENCES jogadores(id) ON DELETE SET NULL,
    criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (clube_id, jogador_id)
  )`);
  // partidas online clube x clube (as duas duplas inteiras de um clube): uma linha por clube e partida
  await sql.query(`CREATE TABLE IF NOT EXISTS clube_partidas (
    id              SERIAL PRIMARY KEY,
    clube_id        INTEGER NOT NULL REFERENCES clubes(id) ON DELETE CASCADE,
    partida_id      TEXT NOT NULL,                   -- o código da partida (o mesmo para todos os jogadores dela)
    adversario_id   INTEGER REFERENCES clubes(id) ON DELETE SET NULL,
    adversario_nome TEXT,
    pt_clube        INTEGER NOT NULL,                -- placar (em sets, se a partida teve sets)
    pt_adversario   INTEGER NOT NULL,
    venceu          BOOLEAN NOT NULL,
    detalhes        JSONB NOT NULL DEFAULT '{}',     -- quem jogou, placar de cada set, sala
    criado_em       TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (clube_id, partida_id)
  )`);
  // quem jogou cada partida clube x clube pelo clube, e quantos pontos fez (contagem de jogos e pontos de cada membro)
  await sql.query(`CREATE TABLE IF NOT EXISTS clube_jogos (
    id          SERIAL PRIMARY KEY,
    clube_id    INTEGER NOT NULL REFERENCES clubes(id) ON DELETE CASCADE,
    partida_id  TEXT NOT NULL,
    jogador_id  INTEGER NOT NULL REFERENCES jogadores(id) ON DELETE CASCADE,
    pontos      INTEGER NOT NULL DEFAULT 0,          -- pontos que ele fez na partida
    venceu      BOOLEAN NOT NULL,
    criado_em   TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (clube_id, partida_id, jogador_id)
  )`);
  await sql.query(`CREATE INDEX IF NOT EXISTS clube_membros_clube ON clube_membros (clube_id)`);
  await sql.query(`CREATE INDEX IF NOT EXISTS clube_partidas_clube ON clube_partidas (clube_id, criado_em DESC)`);
}

// ---------- senha e sessão ----------
const ITER = 10000; // repetições do pbkdf2 (o plano grátis da Cloudflare limita o tempo de processamento de cada pedido)
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const aleatorio = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
async function pbkdf2(senha, sal, iter) {
  const chave = await crypto.subtle.importKey("raw", new TextEncoder().encode(senha), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(sal), iterations: iter }, chave, 256);
  return hex(bits);
}
async function protegeSenha(senha) {
  const sal = aleatorio(16);
  return `pbkdf2$${ITER}$${sal}$${await pbkdf2(senha, sal, ITER)}`;
}
async function confereSenha(senha, guardada) {
  const [, iter, sal, h] = String(guardada).split("$");
  const calc = await pbkdf2(senha, sal, +iter);
  let dif = calc.length ^ h.length; // compara sem "atalho", para não dar pista pelo tempo
  for (let i = 0; i < calc.length; i++) dif |= calc.charCodeAt(i) ^ (h.charCodeAt(i) || 0);
  return dif === 0;
}
const hashCodigo = async (c) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(c)));
// "Manter conectado" marcado: o login vale 90 dias. Desmarcado: 12 horas (e o navegador esquece ao fechar a aba).
const DURACAO_SESSAO = { manter: "90 days", normal: "12 hours" };
async function novaSessao(sql, jogadorId, manter) {
  const codigo = aleatorio(32);
  await sql.query(`INSERT INTO sessoes (codigo, jogador_id, manter, expira_em) VALUES ($1, $2, $3, now() + interval '${manter ? DURACAO_SESSAO.manter : DURACAO_SESSAO.normal}')`,
    [await hashCodigo(codigo), jogadorId, !!manter]);
  return codigo;
}
async function jogadorDaSessao(sql, req) {
  const m = (req.headers.get("Authorization") || "").match(/^Bearer ([a-f0-9]{64})$/);
  if (!m) throw new Erro(401, "Você não está logado.");
  const r = await sql.query(`SELECT j.* FROM sessoes s JOIN jogadores j ON j.id = s.jogador_id WHERE s.codigo = $1 AND s.expira_em > now()`, [await hashCodigo(m[1])]);
  if (!r.length) throw new Erro(401, "Sua sessão expirou. Entre de novo.");
  return r[0];
}

// ---------- validações ----------
class Erro extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const NICK = /^[A-Za-z0-9_.-]{3,16}$/;
const inteiro = (v, min, max) => Number.isFinite(+v) ? Math.max(min, Math.min(max, Math.round(+v))) : min;
const objeto = (v, maxBytes) => {
  if (v == null || typeof v !== "object" || Array.isArray(v)) return {};
  const s = JSON.stringify(v);
  if (s.length > maxBytes) throw new Erro(413, "Dados grandes demais.");
  return v;
};
// campos do perfil que só o servidor muda (o navegador não consegue gravar)
const PROTEGIDOS = ["nivel", "xp", "moedas", "pontos", "atr", "diaVitoria"];
const ATR_COL = { atq: "atr_ataque", def: "atr_defesa", pas: "atr_passe", fol: "atr_folego" };
function perfilDoCorpo(p) {
  p = objeto(p, 20000);
  const atr = objeto(p.atr, 500), a = {};
  for (const k in ATR_COL) a[k] = inteiro(atr[k] ?? 50, 0, 100);
  const resto = { ...p }; for (const k of PROTEGIDOS) delete resto[k];
  // limites para quem cria a conta levando o progresso do navegador
  return { nivel: inteiro(p.nivel ?? 1, 1, 60), xp: inteiro(p.xp ?? 0, 0, 5000), moedas: inteiro(p.moedas ?? 0, 0, 50000), pontos: inteiro(p.pontos ?? 0, 0, 60), atr: a, resto };
}
// o que o jogo recebe de volta
const perfilJogo = (j) => ({ v2: 1, nivel: j.nivel, xp: j.xp, moedas: j.moedas, pontos: j.pontos_nivel, diaVitoria: j.dia_vitoria || "",
  atr: { atq: j.atr_ataque, def: j.atr_defesa, pas: j.atr_passe, fol: j.atr_folego } });
const paraJogo = (j, craques) => ({
  nickname: j.nickname, perfil: perfilJogo(j), craques: craques || {},
  visual: j.visual || {}, preferencias: j.preferencias || {}, carreira: j.carreira ?? null,
});
// resumo da carreira (o jogo manda com os nomes prontos): tabelas carreiras e temporadas
async function salvaResumo(sql, id, r) {
  r = objeto(r, 60000);
  const car = texto(r.id, 40); if (!idOk(car)) return;
  const n = (v, max) => inteiro(v ?? 0, 0, max ?? 1e7), t = (v) => (v == null || v === "" ? null : texto(v, 80));
  await sql.query(`INSERT INTO carreiras (jogador_id, carreira_id, ativa, clube, liga, temporada, salario, reputacao, jogos, vitorias, pontos, aces, defesas)
      VALUES ($1, $2, true, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
    ON CONFLICT (jogador_id, carreira_id) DO UPDATE SET ativa = true, clube = $3, liga = $4, temporada = $5, salario = $6, reputacao = $7,
      jogos = $8, vitorias = $9, pontos = $10, aces = $11, defesas = $12, atualizado_em = now()`,
    [id, car, t(r.clube), t(r.liga), n(r.temporada, 9999), n(r.salario, 100000), n(r.reputacao, 100), n(r.jogos), n(r.vitorias), n(r.pontos), n(r.aces), n(r.defesas)]);
  await sql.query(`UPDATE carreiras SET ativa = false WHERE jogador_id = $1 AND carreira_id <> $2 AND ativa`, [id, car]);
  for (const s of (Array.isArray(r.temporadas) ? r.temporadas : []).slice(0, 500)) {
    if (!s || typeof s !== "object") continue;
    await sql.query(`INSERT INTO temporadas (jogador_id, carreira_id, temporada, clube, liga, posicao, estadual, copa, copa_mundo, vitorias, derrotas, pontos, aces, defesas, premios)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
      ON CONFLICT (jogador_id, carreira_id, temporada) DO NOTHING`,
      [id, car, n(s.temporada, 9999), t(s.clube), t(s.liga), s.posicao == null ? null : n(s.posicao, 99), t(s.estadual), t(s.copa), t(s.copa_mundo),
       n(s.vitorias), n(s.derrotas), n(s.pontos), n(s.aces), n(s.defesas), t(s.premios)]);
  }
}
// nome do craque: { "0": "Pedrão" } (contas antigas podiam ter um nome por personagem; o jogo agora usa um só)
const NOME_CRAQUE = /^[\p{L}\p{N}][\p{L}\p{N} ._'-]{0,14}[\p{L}\p{N}.]$/u;
async function craquesDe(sql, id) {
  const r = await sql.query(`SELECT personagem, nome FROM craques WHERE jogador_id = $1`, [id]), o = {};
  for (const c of r) o[c.personagem] = c.nome;
  return o;
}
async function salvaCraques(sql, id, cq) {
  cq = objeto(cq, 2000); const ok = [];
  for (const [k, v] of Object.entries(cq)) {
    const p = Number(k), nome = String(v ?? "").trim().replace(/\s+/g, " ");
    if (!Number.isInteger(p) || p < 0 || p > 20 || !nome) continue;
    if (!NOME_CRAQUE.test(nome)) throw new Erro(400, "Nome do craque inválido: use de 2 a 16 letras ou números.");
    ok.push(p);
    await sql.query(`INSERT INTO craques (jogador_id, personagem, nome) VALUES ($1, $2, $3)
      ON CONFLICT (jogador_id, personagem) DO UPDATE SET nome = EXCLUDED.nome, atualizado_em = now() WHERE craques.nome <> EXCLUDED.nome`, [id, p, nome]);
  }
  await sql.query(`DELETE FROM craques WHERE jogador_id = $1 AND NOT (personagem = ANY($2::int[]))`, [id, ok]); // nome apagado = volta ao padrão
}
// importar = só na criação da conta (leva o progresso do navegador, com limites); depois disso, moedas/XP/nível/atributos só mudam por /api/evento
async function salvaDados(sql, id, corpo, importar) {
  const sets = [], vals = [];
  const add = (col, v) => { vals.push(v); sets.push(`${col} = $${vals.length}`); };
  if (corpo.perfil && importar) { const p = perfilDoCorpo(corpo.perfil);
    { add("nivel", p.nivel); add("xp", p.xp); add("moedas", p.moedas); add("pontos_nivel", p.pontos); for (const k in ATR_COL) add(ATR_COL[k], p.atr[k]);
      const dv = String(corpo.perfil.diaVitoria || ""); add("dia_vitoria", /^\d{4}-\d{2}-\d{2}$/.test(dv) ? dv : null); } }
  if (corpo.craques) await salvaCraques(sql, id, corpo.craques);
  if (corpo.carreira === null) await sql.query(`UPDATE carreiras SET ativa = false WHERE jogador_id = $1 AND ativa`, [id]); // recomeçou do zero
  if (corpo.resumo) await salvaResumo(sql, id, corpo.resumo);
  if (corpo.visual) add("visual", JSON.stringify(objeto(corpo.visual, 20000)));
  if (corpo.preferencias) add("preferencias", JSON.stringify(objeto(corpo.preferencias, 20000)));
  if ("carreira" in corpo) add("carreira", corpo.carreira == null ? null : JSON.stringify(objeto(corpo.carreira, 900000)));
  if (!sets.length) return;
  vals.push(id);
  await sql.query(`UPDATE jogadores SET ${sets.join(", ")}, atualizado_em = now() WHERE id = $${vals.length}`, vals);
}

// ---------- eventos: o servidor calcula moedas, XP, nível e atributos ----------
// As regras são as mesmas do jogo (js/06-progressao.js, js/08-treino.js e js/10-carreira.js). Mudou lá? Mude aqui também.
const xpNivel = (n) => 100 + (n - 1) * 50;
const hojeUTC = () => new Date().toISOString().slice(0, 10);
const PREMIO_COPA = { est: { xp: 120, moedas: 100 }, lib: { xp: 300, moedas: 300 }, ucl: { xp: 350, moedas: 350 }, cdm: { xp: 400, moedas: 400 }, cdb: { xp: 250, moedas: 250 }, ver: { xp: 100, moedas: 150 } };
const PREMIO_IND = { bola: { xp: 300, moedas: 300 }, craque: { xp: 150, moedas: 150 }, artilheiro: { xp: 80, moedas: 80 }, dupla: { xp: 50, moedas: 50 } };
const ATR_NOME = { atq: "Ataque", def: "Defesa", pas: "Passe", fol: "Fôlego" };
const MODOS = { rapida: "Partida rápida", copa: "Copa", online: "Partida online", carreira: "Carreira" };
// limites contra trapaça (ajustáveis)
const LIMITE = {
  partidaSeg: 10,      // uma partida de verdade não termina em menos que isso
  treinoSeg: 10,       // idem, para um treino
  simuladosMin: 120,   // jogos simulados da carreira por minuto
  salarioMax: 120,     // salário máximo por jogo na carreira
  placarMax: 30,       // pontos máximos de um time numa partida
  ligaJogosMin: 3,     // jogos de liga registrados na temporada para receber colocação ou prêmio individual
};
const texto = (v, max) => String(v ?? "").slice(0, max);
const idOk = (v) => /^[A-Za-z0-9:_.-]{4,80}$/.test(String(v || ""));

async function contaPartidas(sql, j, tipos, segundos) {
  const r = await sql.query(`SELECT count(*)::int AS n FROM partidas WHERE jogador_id = $1 AND tipo = ANY($2) AND criado_em > now() - make_interval(secs => $3)`, [j.id, tipos, segundos]);
  return r[0].n;
}
async function jogosNaTemporada(sql, j, car, temp, comp) {
  const r = await sql.query(`SELECT count(*)::int AS n FROM partidas WHERE jogador_id = $1 AND detalhes->>'car' = $2 AND temporada = $3 AND competicao = $4`, [j.id, car, temp, comp]);
  return r[0].n;
}
function placar(ev) {
  const pj = Number.isInteger(ev.pj) ? ev.pj : NaN, pa = Number.isInteger(ev.pa) ? ev.pa : NaN;
  if (!(pj >= 0 && pa >= 0 && pj <= LIMITE.placarMax && pa <= LIMITE.placarMax) || pj === pa) throw new Erro(400, "Placar inválido.");
  return { pj, pa, venceu: pj > pa };
}
function infoCarreira(ev) {
  const car = texto(ev.car, 40), temporada = inteiro(ev.temporada, 1, 9999);
  if (!idOk(car)) throw new Erro(400, "Carreira inválida.");
  return { car, temporada, dia: inteiro(ev.dia, 0, 999), comp: texto(ev.comp, 10), clube: texto(ev.clube, 60) };
}

// partida online, para o HISTÓRICO: as duplas (nomes como estavam na quadra), o placar de cada set, quantos sets e pontos, e a sala
function detalhesOnline(o) {
  if (!o || typeof o !== "object" || Array.isArray(o)) return null;
  const nomes = (v) => (Array.isArray(v) ? v : []).slice(0, 2).map((n) => texto(n, 16).replace(/[<>&"'`]/g, "").trim() || "CPU");
  const sets = (Array.isArray(o.sets) ? o.sets : []).slice(0, 5)
    .filter((x) => Array.isArray(x) && x.length === 2 && x.every((v) => Number.isInteger(v) && v >= 0 && v <= LIMITE.placarMax));
  const r = { nos: nomes(o.nos), eles: nomes(o.eles), sets, ns: [1, 3, 5].includes(o.ns) ? o.ns : 1,
    pts: inteiro(o.pts ?? 5, 3, 18), sala: texto(o.sala, 24).replace(/[<>&"'`]/g, "") };
  // nomes dos clubes, quando a dupla era de um clube só (aparecem no histórico)
  if (Number.isInteger(o.mp)) r.mp = inteiro(o.mp, 0, 90); // pontos que o próprio jogador fez
  if (Array.isArray(o.cn) && o.cn.length === 2) r.cn = o.cn.map((n) => (n == null ? null : texto(n, 24).replace(/[<>&"'`]/g, "")));
  // partida clube x clube: os ids dos dois clubes e o código da partida
  const cc = o.cc;
  if (cc && typeof cc === "object" && Number.isInteger(cc.meu) && Number.isInteger(cc.adv) && cc.meu !== cc.adv && /^[A-Za-z0-9-]{6,40}$/.test(String(cc.pid || "")))
    r.cc = { meu: cc.meu, adv: cc.adv, pid: String(cc.pid) };
  return r;
}
// as últimas partidas online do jogador (aba Histórico do online)
async function historicoOnline(sql, j) {
  const r = await sql.query(`SELECT pt_jogador, pt_adversario, venceu, adversario, detalhes->'on' AS hist, criado_em
    FROM partidas WHERE jogador_id = $1 AND tipo = 'online' ORDER BY criado_em DESC LIMIT 40`, [j.id]);
  return r.map((p) => ({ pj: p.pt_jogador, pa: p.pt_adversario, v: !!p.venceu, adv: p.adversario || "", on: p.hist || null, em: p.criado_em }));
}

// ---------- CLUBES ----------
const COR = /^#[0-9a-fA-F]{6}$/;
const NOME_CLUBE = /^[\p{L}\p{N}][\p{L}\p{N} ._'&-]{1,22}[\p{L}\p{N}.]$/u;
const PAPEIS = ["dono", "gerente", "membro"];
function dadosClube(c, parcial) {
  c = objeto(c, 200000); const o = {};
  if (!parcial || c.nome != null) {
    const nome = String(c.nome ?? "").trim().replace(/\s+/g, " ");
    if (!NOME_CLUBE.test(nome)) throw new Erro(400, "Nome do clube: de 3 a 24 letras ou números.");
    o.nome = nome;
  }
  for (const k of ["cor1", "cor2"]) if (!parcial || c[k] != null) { if (!COR.test(String(c[k] || ""))) throw new Erro(400, "Cor inválida."); o[k] = String(c[k]).toLowerCase(); }
  if ("logo" in c) {
    if (c.logo == null || c.logo === "") o.logo = null;
    else { const l = String(c.logo);
      if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(l)) throw new Erro(400, "A logo precisa ser uma imagem PNG.");
      if (l.length > 160000) throw new Erro(413, "Logo grande demais.");
      o.logo = l; }
  }
  return o;
}
async function papelDe(sql, j) {
  const r = await sql.query(`SELECT clube_id, papel FROM clube_membros WHERE jogador_id = $1`, [j.id]);
  return r[0] || null;
}
async function alvoNoClube(sql, m, nick) {
  const r = await sql.query(`SELECT j.id, j.nickname, cm.papel FROM jogadores j JOIN clube_membros cm ON cm.jogador_id = j.id
    WHERE j.nickname_min = $1 AND cm.clube_id = $2`, [String(nick || "").toLowerCase(), m.clube_id]);
  if (!r.length) throw new Erro(404, "Esse jogador não está no clube.");
  return r[0];
}
// tudo do clube para a tela: o clube, os membros, os convites enviados e as últimas partidas
async function estadoClube(sql, j) {
  const m = await papelDe(sql, j);
  const convites = await sql.query(`SELECT cv.id, c.id AS clube_id, c.nome, c.cor1, c.cor2, c.logo, p.nickname AS por
    FROM clube_convites cv JOIN clubes c ON c.id = cv.clube_id LEFT JOIN jogadores p ON p.id = cv.convidado_por
    WHERE cv.jogador_id = $1 ORDER BY cv.criado_em DESC`, [j.id]);
  const out = { convites: convites.map((c) => ({ id: c.id, por: c.por || "", clube: { id: c.clube_id, nome: c.nome, cor1: c.cor1, cor2: c.cor2, logo: c.logo } })) };
  if (!m) return { ...out, clube: null };
  const c = (await sql.query(`SELECT id, nome, cor1, cor2, logo, criado_em FROM clubes WHERE id = $1`, [m.clube_id]))[0];
  // membros, com os jogos e pontos de cada um pelo clube (só partidas clube x clube)
  const membros = await sql.query(`SELECT j.nickname, j.nivel, cm.papel, cm.entrou_em,
      COALESCE(e.jogos, 0)::int AS jogos, COALESCE(e.vitorias, 0)::int AS vitorias, COALESCE(e.pontos, 0)::int AS pontos
    FROM clube_membros cm JOIN jogadores j ON j.id = cm.jogador_id
    LEFT JOIN (SELECT jogador_id, count(*) AS jogos, count(*) FILTER (WHERE venceu) AS vitorias, sum(pontos) AS pontos
      FROM clube_jogos WHERE clube_id = $1 GROUP BY jogador_id) e ON e.jogador_id = j.id
    WHERE cm.clube_id = $1 ORDER BY CASE cm.papel WHEN 'dono' THEN 0 WHEN 'gerente' THEN 1 ELSE 2 END, cm.entrou_em`, [m.clube_id]);
  const enviados = m.papel === "membro" ? [] : await sql.query(`SELECT j.nickname FROM clube_convites cv JOIN jogadores j ON j.id = cv.jogador_id
    WHERE cv.clube_id = $1 ORDER BY cv.criado_em DESC`, [m.clube_id]);
  const partidas = await sql.query(`SELECT adversario_nome, pt_clube, pt_adversario, venceu, detalhes, criado_em FROM clube_partidas
    WHERE clube_id = $1 ORDER BY criado_em DESC LIMIT 40`, [m.clube_id]);
  return { ...out, papel: m.papel, clube: { ...c, membros: membros.map((x) => ({ nick: x.nickname, nivel: x.nivel, papel: x.papel, jogos: x.jogos, vitorias: x.vitorias, pontos: x.pontos })),
    enviados: enviados.map((x) => x.nickname),
    partidas: partidas.map((p) => ({ adv: p.adversario_nome || "", pj: p.pt_clube, pa: p.pt_adversario, v: p.venceu, on: p.detalhes || {}, em: p.criado_em })) } };
}
async function acaoClube(sql, j, c) {
  c = objeto(c, 200000);
  const acao = String(c.acao || ""), m = await papelDe(sql, j), manda = m && (m.papel === "dono" || m.papel === "gerente");
  if (acao === "criar") {
    if (m) throw new Erro(400, "Você já está num clube. Saia dele antes de criar outro.");
    const d = dadosClube(c, false);
    const r = await sql.query(`INSERT INTO clubes (nome, nome_min, cor1, cor2, logo, criado_por) VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (nome_min) DO NOTHING RETURNING id`, [d.nome, d.nome.toLowerCase(), d.cor1, d.cor2, d.logo ?? null, j.id]);
    if (!r.length) throw new Erro(409, "Já existe um clube com esse nome.");
    await sql.query(`INSERT INTO clube_membros (jogador_id, clube_id, papel) VALUES ($1, $2, 'dono')`, [j.id, r[0].id]);
    await sql.query(`DELETE FROM clube_convites WHERE jogador_id = $1`, [j.id]);
  } else if (acao === "responder") {
    const cv = (await sql.query(`SELECT id, clube_id FROM clube_convites WHERE id = $1 AND jogador_id = $2`, [inteiro(c.convite, 0, 2e9), j.id]))[0];
    if (!cv) throw new Erro(404, "Esse convite não existe mais.");
    if (c.aceitar) {
      if (m) throw new Erro(400, "Você já está num clube. Saia dele antes de entrar em outro.");
      await sql.query(`INSERT INTO clube_membros (jogador_id, clube_id, papel) VALUES ($1, $2, 'membro')`, [j.id, cv.clube_id]);
      await sql.query(`DELETE FROM clube_convites WHERE jogador_id = $1`, [j.id]);
    } else await sql.query(`DELETE FROM clube_convites WHERE id = $1`, [cv.id]);
  } else {
    if (!m) throw new Erro(400, "Você não está em nenhum clube.");
    if (acao === "sair") {
      if (m.papel === "dono") throw new Erro(400, "O dono não pode sair: exclua o clube.");
      await sql.query(`DELETE FROM clube_membros WHERE jogador_id = $1`, [j.id]);
    } else if (acao === "excluir") {
      if (m.papel !== "dono") throw new Erro(403, "Só o dono pode excluir o clube.");
      await sql.query(`DELETE FROM clubes WHERE id = $1`, [m.clube_id]);
    } else {
      if (!manda) throw new Erro(403, "Só o dono e os gerentes podem fazer isso.");
      if (acao === "editar") {
        const d = dadosClube(c, true), sets = [], vals = [];
        for (const k of ["nome", "cor1", "cor2", "logo"]) if (k in d) { vals.push(d[k]); sets.push(`${k} = $${vals.length}`); }
        if (d.nome) { vals.push(d.nome.toLowerCase()); sets.push(`nome_min = $${vals.length}`); }
        if (sets.length) {
          vals.push(m.clube_id);
          try { await sql.query(`UPDATE clubes SET ${sets.join(", ")}, atualizado_em = now() WHERE id = $${vals.length}`, vals); }
          catch (e) { if (String(e && e.message).includes("nome_min")) throw new Erro(409, "Já existe um clube com esse nome."); throw e; }
        }
      } else if (acao === "convidar") {
        const a = (await sql.query(`SELECT id FROM jogadores WHERE nickname_min = $1`, [String(c.nick || "").trim().toLowerCase()]))[0];
        if (!a) throw new Erro(404, "Não existe jogador com esse nickname.");
        if ((await sql.query(`SELECT 1 FROM clube_membros WHERE jogador_id = $1`, [a.id])).length) throw new Erro(400, "Esse jogador já está num clube.");
        await sql.query(`INSERT INTO clube_convites (clube_id, jogador_id, convidado_por) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`, [m.clube_id, a.id, j.id]);
      } else if (acao === "cancelar") {
        await sql.query(`DELETE FROM clube_convites WHERE clube_id = $1 AND jogador_id = (SELECT id FROM jogadores WHERE nickname_min = $2)`,
          [m.clube_id, String(c.nick || "").toLowerCase()]);
      } else if (acao === "expulsar" || acao === "papel") {
        const a = await alvoNoClube(sql, m, c.nick);
        if (a.id === j.id) throw new Erro(400, "Você não pode fazer isso com você mesmo.");
        if (a.papel === "dono") throw new Erro(403, "Ninguém mexe no dono do clube.");
        if (acao === "expulsar") await sql.query(`DELETE FROM clube_membros WHERE jogador_id = $1`, [a.id]);
        else { const p = c.papel === "gerente" ? "gerente" : "membro"; await sql.query(`UPDATE clube_membros SET papel = $1 WHERE jogador_id = $2`, [p, a.id]); }
      } else throw new Erro(400, "Ação de clube desconhecida.");
    }
  }
  return estadoClube(sql, j);
}
// partida online clube x clube: confere que o jogador é mesmo do clube e grava (uma vez por clube e partida)
async function salvaPartidaClube(sql, j, partida) {
  const on = partida.detalhes.on, cc = on.cc, m = await papelDe(sql, j);
  if (!m || m.clube_id !== cc.meu) return;
  const adv = (await sql.query(`SELECT id, nome FROM clubes WHERE id = $1`, [cc.adv]))[0];
  if (!adv) return;
  const det = { nos: on.nos, eles: on.eles, sets: on.sets, ns: on.ns, pts: on.pts, sala: on.sala };
  await sql.query(`INSERT INTO clube_partidas (clube_id, partida_id, adversario_id, adversario_nome, pt_clube, pt_adversario, venceu, detalhes)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT (clube_id, partida_id) DO NOTHING`,
    [m.clube_id, cc.pid, adv.id, adv.nome, partida.pj, partida.pa, partida.venceu, JSON.stringify(det)]);
  await sql.query(`INSERT INTO clube_jogos (clube_id, partida_id, jogador_id, pontos, venceu) VALUES ($1, $2, $3, $4, $5)
    ON CONFLICT (clube_id, partida_id, jogador_id) DO NOTHING`, [m.clube_id, cc.pid, j.id, on.mp || 0, partida.venceu]);
}

async function evento(sql, j, ev) {
  ev = objeto(ev, 4000);
  const tipo = String(ev.tipo || "");
  if (!idOk(ev.id)) throw new Erro(400, "Evento sem código.");
  // código do acontecimento: na carreira é fixo (dia do calendário, título da temporada...), para nunca pagar duas vezes
  const c0 = (k) => `${k}:${texto(ev.car, 40)}:${inteiro(ev.temporada, 1, 9999)}`;
  const eventoId = tipo === "simulado" || (tipo === "partida" && ev.modo === "carreira") ? `${c0("jogo")}:${inteiro(ev.dia, 0, 999)}`
    : tipo === "titulo" ? `${c0("tit")}:${texto(ev.comp, 10)}` : tipo === "colocacao" ? c0("col") : tipo === "premio" ? `${c0("pre")}:${texto(ev.p, 12)}` : String(ev.id);
  if ((await sql.query(`SELECT 1 FROM movimentos WHERE jogador_id = $1 AND evento_id = $2`, [j.id, eventoId])).length) return { ok: true, repetido: true, perfil: perfilJogo(j) };
  const hoje = hojeUTC();
  const novo = { nivel: j.nivel, xp: j.xp, moedas: j.moedas, pontos: j.pontos_nivel, dia_vitoria: j.dia_vitoria, treino_dia: { ...(j.treino_dia || {}) },
    atr: { atq: j.atr_ataque, def: j.atr_defesa, pas: j.atr_passe, fol: j.atr_folego } };
  let xp = 0, moedas = 0, desc = "", partida = null, titulo = null;

  if (tipo === "partida") {
    const modo = MODOS[ev.modo] ? ev.modo : null; let comp = null, temp = null;
    if (!modo) throw new Erro(400, "Tipo de partida inválido.");
    const { pj, pa, venceu } = placar(ev), saldo = Math.max(0, pj - pa);
    if (await contaPartidas(sql, j, Object.keys(MODOS), LIMITE.partidaSeg)) throw new Erro(429, "Partida terminou rápido demais.");
    xp = 20 + (venceu ? 40 + saldo * 4 : 0); moedas = 10 + pj + (venceu ? 30 : 0);
    // campeão da Copa: só depois de pelo menos uma vitória de Copa nas últimas 3 horas (quartas/semifinal)
    if (modo === "copa" && ev.campeao && venceu) {
      const r = await sql.query(`SELECT count(*)::int AS n FROM partidas WHERE jogador_id = $1 AND tipo = 'copa' AND venceu AND criado_em > now() - interval '3 hours'`, [j.id]);
      if (r[0].n >= 1) { xp += 150; moedas += 150; }
    }
    if (venceu && novo.dia_vitoria !== hoje) { xp *= 2; moedas += 50; novo.dia_vitoria = hoje; } // 1ª vitória do dia
    let detalhes = {};
    if (modo === "online") { const on = detalhesOnline(ev.on); if (on) detalhes.on = on; } // para o histórico do online
    if (modo === "carreira") {
      const c = infoCarreira(ev); detalhes = { car: c.car, dia: c.dia }; comp = c.comp || null; temp = c.temporada;
      const sal = inteiro(ev.salario, 0, LIMITE.salarioMax); moedas += sal; detalhes.salario = sal;
    }
    partida = { tipo: modo, pj, pa, venceu, detalhes, comp, temp };
    desc = `${MODOS[modo]}: ${venceu ? "vitória" : "derrota"} ${pj} x ${pa}`;
  } else if (tipo === "simulado") {
    const { pj, pa, venceu } = placar(ev), c = infoCarreira(ev);
    if (await contaPartidas(sql, j, ["carreira_simulada"], 60) >= LIMITE.simuladosMin) throw new Erro(429, "Simulações rápidas demais.");
    const sal = inteiro(ev.salario, 0, LIMITE.salarioMax);
    xp = 10 + (venceu ? 20 : 0); moedas = 5 + (venceu ? 15 : 0) + sal;
    partida = { tipo: "carreira_simulada", pj, pa, venceu, detalhes: { car: c.car, dia: c.dia, salario: sal }, comp: c.comp || null, temp: c.temporada };
    desc = `Carreira (simulado): ${venceu ? "vitória" : "derrota"} ${pj} x ${pa}`;
  } else if (tipo === "treino") {
    const ex = ATR_NOME[ev.ex] ? ev.ex : null;
    if (!ex) throw new Erro(400, "Treino inválido.");
    const r = await sql.query(`SELECT count(*)::int AS n FROM movimentos WHERE jogador_id = $1 AND tipo = 'treino' AND criado_em > now() - make_interval(secs => $2)`, [j.id, LIMITE.treinoSeg]);
    if (r[0].n) throw new Erro(429, "Treino terminou rápido demais.");
    xp = 40; moedas = 20; desc = `Treino de ${ATR_NOME[ex].toLowerCase()}`;
    let evolui;
    if (ev.carreira) { // na carreira: +1 por dia de treino, e precisa ter jogado desde o último +1
      const ult = novo.treino_dia.carreira;
      evolui = !ult || (await sql.query(`SELECT count(*)::int AS n FROM partidas WHERE jogador_id = $1 AND tipo IN ('carreira','carreira_simulada') AND criado_em > $2`, [j.id, ult]))[0].n > 0;
      if (evolui) novo.treino_dia.carreira = new Date().toISOString();
    } else { // fora da carreira: +1 por treino por dia
      evolui = novo.treino_dia[ex] !== hoje;
      if (evolui) novo.treino_dia[ex] = hoje;
    }
    if (evolui && novo.atr[ex] < 100) { novo.atr[ex]++; desc += ` (${ATR_NOME[ex]} +1)`; }
  } else if (tipo === "titulo") {
    const c = infoCarreira(ev), p = PREMIO_COPA[c.comp];
    if (!p) throw new Erro(400, "Competição inválida.");
    if (!(await jogosNaTemporada(sql, j, c.car, c.temporada, c.comp))) throw new Erro(400, "Nenhum jogo registrado nessa competição.");
    ({ xp, moedas } = p);
    titulo = { competicao: c.comp, nome: texto(ev.nome, 60) || c.comp, temporada: c.temporada, clube: c.clube, car: c.car };
    desc = `Título: ${titulo.nome} (T${c.temporada})`;
  } else if (tipo === "colocacao") {
    const c = infoCarreira(ev), pos = inteiro(ev.pos, 1, 20);
    if (await jogosNaTemporada(sql, j, c.car, c.temporada, "liga") < LIMITE.ligaJogosMin) throw new Erro(400, "Poucos jogos de liga registrados nessa temporada.");
    [xp, moedas] = pos === 1 ? [300, 300] : pos <= 4 ? [150, 120] : [50, 40];
    const liga = texto(ev.nome, 60) || "Liga";
    if (pos === 1) titulo = { competicao: "liga", nome: liga, temporada: c.temporada, clube: c.clube, car: c.car };
    desc = `${liga} T${c.temporada}: ${pos}º lugar`;
  } else if (tipo === "premio") {
    const c = infoCarreira(ev), p = PREMIO_IND[ev.p];
    if (!p) throw new Erro(400, "Prêmio inválido.");
    if (await jogosNaTemporada(sql, j, c.car, c.temporada, "liga") < LIMITE.ligaJogosMin) throw new Erro(400, "Poucos jogos de liga registrados nessa temporada.");
    ({ xp, moedas } = p);
    titulo = { competicao: ev.p, nome: texto(ev.nome, 60) || ev.p, temporada: c.temporada, clube: c.clube, car: c.car };
    desc = `Prêmio: ${titulo.nome} (T${c.temporada})`;
  } else if (tipo === "atributo") {
    const a = ATR_NOME[ev.atr] ? ev.atr : null;
    if (!a) throw new Erro(400, "Atributo inválido.");
    if (novo.pontos < 1) throw new Erro(400, "Sem melhorias para escolher.");
    if (novo.atr[a] >= 100) throw new Erro(400, "Esse atributo já está no máximo.");
    novo.pontos--; novo.atr[a] = Math.min(100, novo.atr[a] + 4);
    desc = `Melhoria de nível: ${ATR_NOME[a]} +4`;
  } else if (tipo === "multa") {
    const v = inteiro(ev.valor, 0, 1e7);
    if (v < 1) throw new Erro(400, "Multa inválida.");
    if (v > novo.moedas) throw new Erro(400, "Moedas insuficientes para pagar a multa.");
    moedas = -v; desc = `Multa rescisória (${texto(ev.clube, 60) || "troca de clube"})`;
  } else throw new Erro(400, "Evento desconhecido.");

  // o mesmo acontecimento nunca conta duas vezes (ex.: internet caiu e o jogo mandou de novo)
  const m = await sql.query(`INSERT INTO movimentos (jogador_id, evento_id, tipo, descricao, xp, moedas) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING RETURNING id`,
    [j.id, eventoId, tipo, desc, xp, moedas]);
  if (!m.length) return { ok: true, repetido: true, perfil: perfilJogo(j) };

  novo.moedas += moedas; novo.xp += xp;
  let subiu = 0;
  while (novo.xp >= xpNivel(novo.nivel)) { novo.xp -= xpNivel(novo.nivel); novo.nivel++; novo.pontos++; subiu++; }
  const r = await sql.query(`UPDATE jogadores SET nivel = $1, xp = $2, moedas = $3, pontos_nivel = $4, atr_ataque = $5, atr_defesa = $6, atr_passe = $7, atr_folego = $8,
      dia_vitoria = $9, treino_dia = $10, atualizado_em = now() WHERE id = $11 RETURNING *`,
    [novo.nivel, novo.xp, novo.moedas, novo.pontos, novo.atr.atq, novo.atr.def, novo.atr.pas, novo.atr.fol, novo.dia_vitoria, JSON.stringify(novo.treino_dia), j.id]);
  if (partida) await sql.query(`INSERT INTO partidas (jogador_id, tipo, pt_jogador, pt_adversario, venceu, competicao, temporada, adversario, xp, moedas, detalhes)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [j.id, partida.tipo, partida.pj, partida.pa, partida.venceu, partida.comp, partida.temp, texto(ev.adv, 60) || null, xp, moedas, JSON.stringify(partida.detalhes)]);
  // partida clube x clube: vai também para o histórico do clube (uma vez por clube, mesmo que os dois da dupla mandem)
  if (partida && partida.tipo === "online" && partida.detalhes.on && partida.detalhes.on.cc) await salvaPartidaClube(sql, j, partida);
  if (titulo) await sql.query(`INSERT INTO titulos (jogador_id, competicao, nome, temporada, clube, carreira_id) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING`,
    [j.id, titulo.competicao, titulo.nome, titulo.temporada, titulo.clube || null, titulo.car]);
  return { ok: true, xp, moedas, subiu, perfil: perfilJogo(r[0]) };
}

// ---------- rotas ----------
const json = (dados, status = 200) => new Response(JSON.stringify(dados), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
async function corpoJson(req) { try { return await req.json(); } catch (e) { throw new Erro(400, "Pedido inválido."); } }

export async function api(req, env) {
  const url = new URL(req.url), rota = url.pathname.replace(/^\/api\//, "");
  try {
    // resposta rápida (sem banco): a página do jogo pergunta se existe servidor antes de abrir (para mandar ao login)
    if (rota === "ping") return json({ ok: true });
    // o jogo pergunta se o servidor e o banco estão no ar
    if (rota === "saude") { const sql = await banco(env); await sql.query("SELECT 1"); return json({ ok: true }); }
    if (req.method !== "POST" && req.method !== "GET") throw new Erro(405, "Método não permitido.");
    const sql = await banco(env);

    if (rota === "cadastro" && req.method === "POST") {
      const c = await corpoJson(req), nick = String(c.nickname || "").trim(), senha = String(c.senha || "");
      if (!NICK.test(nick)) throw new Erro(400, "O nickname precisa ter de 3 a 16 caracteres: letras, números, ponto, traço ou _.");
      if (senha.length < 6 || senha.length > 100) throw new Erro(400, "A senha precisa ter pelo menos 6 caracteres.");
      const existe = await sql.query(`SELECT 1 FROM jogadores WHERE nickname_min = $1`, [nick.toLowerCase()]);
      if (existe.length) throw new Erro(409, "Esse nickname já está em uso. Escolha outro.");
      const r = await sql.query(`INSERT INTO jogadores (nickname, nickname_min, senha, ultimo_login) VALUES ($1, $2, $3, now()) RETURNING id`, [nick, nick.toLowerCase(), await protegeSenha(senha)]);
      const id = r[0].id;
      if (c.importar) await salvaDados(sql, id, c.importar, true); // o progresso que já estava neste navegador vai para a conta nova
      const codigo = await novaSessao(sql, id, c.manter);
      const j = (await sql.query(`SELECT * FROM jogadores WHERE id = $1`, [id]))[0];
      return json({ sessao: codigo, ...paraJogo(j, await craquesDe(sql, id)) });
    }
    if (rota === "login" && req.method === "POST") {
      const c = await corpoJson(req), nick = String(c.nickname || "").trim().toLowerCase(), senha = String(c.senha || "");
      const r = await sql.query(`SELECT * FROM jogadores WHERE nickname_min = $1`, [nick]);
      if (!r.length || !(await confereSenha(senha, r[0].senha))) throw new Erro(401, "Nickname ou senha errados.");
      await sql.query(`UPDATE jogadores SET ultimo_login = now() WHERE id = $1`, [r[0].id]);
      await sql.query(`DELETE FROM sessoes WHERE expira_em < now()`); // limpeza das sessões vencidas
      return json({ sessao: await novaSessao(sql, r[0].id, c.manter), ...paraJogo(r[0], await craquesDe(sql, r[0].id)) });
    }
    if (rota === "eu" && req.method === "GET") { const j = await jogadorDaSessao(sql, req); return json(paraJogo(j, await craquesDe(sql, j.id))); }
    if (rota === "dados" && req.method === "POST") {
      const j = await jogadorDaSessao(sql, req);
      await salvaDados(sql, j.id, await corpoJson(req));
      return json({ ok: true });
    }
    if (rota === "evento" && req.method === "POST") {
      const j = await jogadorDaSessao(sql, req);
      return json(await evento(sql, j, await corpoJson(req)));
    }
    // logo de um clube (no online, a dupla de clube entra com a logo no peito)
    if (rota === "clube-logo" && req.method === "GET") {
      await jogadorDaSessao(sql, req);
      const r = await sql.query(`SELECT logo FROM clubes WHERE id = $1`, [inteiro(url.searchParams.get("id"), 0, 2e9)]);
      return json({ logo: (r[0] && r[0].logo) || null });
    }
    if (rota === "clube" && req.method === "GET") { const j = await jogadorDaSessao(sql, req); return json(await estadoClube(sql, j)); }
    if (rota === "clube" && req.method === "POST") { const j = await jogadorDaSessao(sql, req); return json(await acaoClube(sql, j, await corpoJson(req))); }
    if (rota === "historico" && req.method === "GET") {
      const j = await jogadorDaSessao(sql, req);
      return json({ partidas: await historicoOnline(sql, j) });
    }
    if (rota === "sair" && req.method === "POST") {
      const m = (req.headers.get("Authorization") || "").match(/^Bearer ([a-f0-9]{64})$/);
      if (m) await sql.query(`DELETE FROM sessoes WHERE codigo = $1`, [await hashCodigo(m[1])]);
      return json({ ok: true });
    }
    throw new Erro(404, "Endereço da API não existe.");
  } catch (e) {
    if (e instanceof Erro) return json({ erro: e.message }, e.status);
    console.error("Erro na API:", e && e.stack || e);
    return json({ erro: "Erro no servidor. Tente de novo em instantes." }, 500);
  }
}
