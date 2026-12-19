// Online: salas (lista com senha), até 4 pessoas por partida e sincronização pelo servidor de São Paulo
// (parte 13 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

// ===================== ONLINE: até 4 pessoas; cada uma escolhe uma das 4 posições e a CPU fica com as que sobrarem =====================
// As 4 posições: A-esq, A-dir, B-esq, B-dir (esquerda/direita de quem olha para a rede). Cada navegador vê a partida
// do seu lado (você sempre embaixo, como 'p').
// Cada pessoa na sala tem um nome curto: 'host' (quem criou) e 'g1', 'g2', 'g3' (quem entrou). O servidor carimba em
// cada mensagem quem mandou ("de").
// Cada boneco tem um "dono": o seu é seu; uma CPU é da pessoa do mesmo time (a primeira, se forem duas) ou, se o time
// não tiver ninguém, do dono da sala. O dono de cada boneco o controla e manda a posição (20x/s) e os toques na bola.
// O JUIZ (no servidor) é o dono da bola e dos pontos: confere cada toque e decide quando a bola cai.
const VERSAO='2026-12-19c'; // muda a cada envio: todas as telas precisam estar iguais
const SERVIDOR_ONLINE='wss://132-226-252-59.sslip.io'; // servidor em São Paulo (máquina da Oracle, com cadeado pelo Caddy)
const SLOTS=['A-esq','A-dir','B-esq','B-dir'],IDS=['host','g1','g2','g3'];
const ONL={on:false,ws:null,papel:null,cod:'',aplicando:false,rtt:80,alvo:{},rel:{},envT:0,pingT:0,
  gente:{},slots:{},obj:{},dono:{},hx0:null,boff:{x:0,y:0,z:0},colo:'',juiz:false,est:{},ausente:false,ultAtiv:0,
  // as salas ficam no servidor do jogo em São Paulo (Oracle); testando no próprio computador, num servidor local
  url(c,criar){const base=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?'ws://localhost:8080':SERVIDOR_ONLINE;return base+'/sala/'+c+(criar?'?criar=1':'')},
  mandaWS(o){try{if(this.ws&&this.ws.readyState===1)this.ws.send(JSON.stringify(o))}catch(e){}},
  manda(o){this.mandaWS(o)},
  get direto(){return false},
  get meuT(){return(this.slots[this.papel]||'A')[0]},
  // quem está na sala (eu incluído), em ordem: dono da sala primeiro
  get ids(){return IDS.filter(i=>this.gente[i])},
  idDe(k){return this.ids.find(i=>this.slots[i]===k)||null},           // quem (pessoa) está nessa posição
  humanosNoTime(T){return this.ids.filter(i=>this.slots[i]&&this.slots[i][0]===T)},
  // todas as pessoas no mesmo time (contra 2 CPUs)
  get coop(){const h=this.ids.filter(i=>this.slots[i]);return h.length>1&&h.every(i=>this.slots[i][0]===this.slots[h[0]][0])},
  get remoto(){const id=this.ids.find(i=>i!==this.papel);return id?this.gente[id]:null}, // (o 1º amigo: usado no fim da partida)
  nick(id){const g=this.gente[id];return g&&g.nick?g.nick:id==='host'?'Dono da sala':'Jogador '+(IDS.indexOf(id)+1)},
  // dados: {nome, senha, arena} — vão na primeira mensagem (a senha nunca vai no endereço)
  conecta(c,criar,dados){
    this.fecha();this.cod=c;this.dados=dados||{};this.recusado=false;this.fechada=false;this.naFim=false;this.fimMsg='';this.papel=null;this.gente={};this.slots={};this.rel={};
    let ws;try{ws=new WebSocket(this.url(c,criar))}catch(e){return onTela('erro','O online só funciona no site do jogo, não aqui dentro do Claude.')}
    this.ws=ws;let abriu=false;
    ws.onopen=()=>{abriu=true;this.mandaWS({t:'abre',...this.dados})};
    ws.onerror=()=>{if(!abriu)onTela('erro','Não consegui falar com o servidor do jogo em São Paulo. Tente de novo em alguns segundos.')};
    ws.onclose=()=>{if(this.ws!==ws)return;this.ws=null;if(this.recusado)return;/* a sala recusou (senha, cheia…): a tela já explicou */
      if(abriu&&this.on){this.on=false;fimOnline('A conexão caiu.')}else if(abriu&&!$('onDlg').classList.contains('off')&&onEst!=='erro')onTela('erro','A conexão com a sala caiu.')};
    ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(er){return}this.recebe(m)};
  },
  fecha(){const w=this.ws;this.ws=null;if(w)try{w.close()}catch(e){}},
  meuOi(){return{look:lookRede(lookOn()),lq:lookRede(LOOK.Q),v:VERSAO,nick:typeof CONTA!=='undefined'&&CONTA.nick?String(CONTA.nick).slice(0,16):'',cl:typeof clubeOi==='function'?clubeOi():null}},
  oi(){const o=this.meuOi();this.gente[this.papel]=o;this.manda({t:'oi',...o})},
  mandaSlots(){const map={};for(const i of this.ids)map[i]=this.slots[i]||null;this.manda({t:'slots',map,a:this.cfg.arena,bo:this.cfg.bola,pt:this.cfg.pts,st:this.cfg.sets})},
  pegaMapa(map){if(!map||typeof map!=='object')return false;const novo={},usados=new Set();
    for(const i of IDS){const s=map[i];if(s==null)continue;if(!SLOTS.includes(s)||usados.has(s))return false;usados.add(s);novo[i]=s}
    this.slots=novo;return true},
  // arena e bola da sala: quem cria escolhe, e vale para todos (cada um volta para as suas depois da partida)
  cfg:{arena:'dia',bola:'classica',pts:WIN,sets:1},
  pegaCfg(m){if(ARENAS.some(a=>a.id===m.a))this.cfg.arena=m.a;if(Number.isInteger(m.pt))this.cfg.pts=ptsOk(m.pt);if([1,3,5].includes(m.st))this.cfg.sets=m.st;if(typeof m.bo==='string'&&BOLAS.some(b=>b.id===m.bo))this.cfg.bola=m.bo},
  recebe(m){
    const de=IDS.includes(m.de)?m.de:null; // quem mandou (o servidor carimba)
    if(m.t==='erro'){this.recusado=true;if(m.motivo==='em_uso')return this.conecta(codigoNovo(),true,this.dados);
      if(m.motivo==='senha')return onTela('senha','Senha errada. Confira os 4 números com quem criou a sala.');
      return onTela('inicio',m.motivo==='nao_existe'?'Essa sala não existe mais.':m.motivo==='cheia'?'Essa sala já está cheia (4 pessoas).':m.motivo==='em_jogo'?'Essa sala já começou a partida.':m.motivo==='tentativas'?'Muitas tentativas de senha. Espere 1 minuto.':'Erro na sala.')}
    if(m.t==='bemvindo'){this.papel=IDS.includes(m.papel)?m.papel:'g1';this.juiz=!!m.juiz;if(this.papel==='host')this.cfg=this.cfgIni?{...this.cfgIni}:{arena:arenaAtual(),bola:bolaAtual,pts:WIN,sets:1};
      this.colo=typeof m.colo==='string'?m.colo.slice(0,5):'';this.oi();onTela(this.papel==='host'?'esperando':'conectando');return}
    // eu acabei de entrar: quem já estava na sala (eles também mandam o "oi" deles quando ficam sabendo de mim)
    if(m.t==='membros'){for(const i of(Array.isArray(m.ids)?m.ids:[]))if(IDS.includes(i)&&!this.gente[i])this.gente[i]={};this.oi();if(!this.on)onTela('pronto');return}
    if(m.t==='entrou'){const i=IDS.includes(m.id)?m.id:null;if(i&&!this.gente[i])this.gente[i]={};this.oi();if(this.papel==='host')this.mandaSlots();if(!this.on)onTela('pronto');return}
    if(m.t==='oi'){if(!de)return;this.gente[de]={look:m.look,lq:m.lq,v:m.v,nick:typeof m.nick==='string'?m.nick.slice(0,16):'',cl:typeof clubeOk==='function'?clubeOk(m.cl):null};if(!this.on&&(onEst==='esperando'||onEst==='conectando'||onEst==='pronto'))onTela('pronto');return}
    if(m.t==='saiu'){const i=IDS.includes(m.id)?m.id:null;if(!i)return;if(this.on&&this.gente[i]){this.gente[i].saiu=true;return}const nome=this.nick(i);delete this.gente[i];delete this.slots[i];
      if(i==='host'){this.fecha();return onTela('erro','O dono da sala saiu. A sala fechou.')}
      if(this.papel==='host')this.mandaSlots();onTela(this.ids.length>1?'pronto':'esperando');return}
    if(m.t==='fechou'){this.fechada=true;this.fecha();if(!this.on)onTela('erro','O dono da sala saiu. A sala fechou.');return}
    if(m.t==='pong'){const r=performance.now()-m.c;if(r>=0&&r<5000)this.rtt=this.rtt*.7+r*.3;rotuloPing();return}
    // escolha das posições: o dono da sala confere (posição livre?) e avisa todos
    if(m.t==='quero'&&this.papel==='host'&&!this.on&&de){if(SLOTS.includes(m.s)&&!this.ids.some(i=>i!==de&&this.slots[i]===m.s))this.slots[de]=m.s;this.mandaSlots();onTela('pronto');return}
    if(m.t==='slots'&&this.papel!=='host'&&!this.on){this.pegaMapa(m.map);this.pegaCfg(m);onTela('pronto');return}
    if(m.t==='comeca'&&this.papel!=='host'){if(this.pegaMapa(m.map)&&this.slots[this.papel]){this.pegaCfg(m);this.pid=typeof m.pid==='string'&&/^[A-Za-z0-9-]{6,40}$/.test(m.pid)?m.pid:'';comecaOnline()}return}
    if(!this.on)return;
    const vira=m.T!==this.meuT; // veio do outro time: o lado dele é o outro lado da quadra
    if(m.t==='st'){if(!de||!m.e||typeof m.e!=='object'||!isFinite(m.ts))return;
      // relógio de quem mandou -> o meu: fica com o menor atraso visto; o que passar disso é "oscilação" da internet dele
      const r=this.rel[de]||(this.rel[de]={off:null,jit:15}),d=performance.now()-m.ts;
      if(r.off==null||d<r.off)r.off=d;else r.off+=(d-r.off)*.002;
      r.jit+=(Math.min(400,d-r.off)-r.jit)*.08;
      for(const k of SLOTS){const a=m.e[k];if(!Array.isArray(a)||a.length!==4||a.some(v=>typeof v!=='number'||!isFinite(v))||this.dono[k]!==de)continue;
        const f=vira?-1:1,b=this.alvo[k]||(this.alvo[k]=[]);if(b.length&&m.ts<=b[b.length-1].ts)continue;b.push({ts:m.ts,x:f*a[0],z:f*a[1],vx:f*a[2],vz:f*a[3]});if(b.length>40)b.shift()}return}
    // aba escondida (alt-tab / minimizado): o jogo daqui está parado; não mexe na bola nem nas animações.
    // Ao voltar, pede ao servidor o estado inteiro da partida e continua dali (ver 'sync')
    if(document.hidden&&(m.t==='toque'||m.t==='golpe'||m.t==='nega'))return;
    if(m.t==='sync')return aplicaSync(m);
    // o servidor diz que a partida acabou: acaba aqui também, mesmo com a aba minimizada
    if(m.t==='fim'){pegaPlacar(m);pegaSets(m.st);pegaParciais(m.ps);if(isFinite(m.tm))S.tempo=+m.tm;if(document.hidden||S.state!=='point'||(S.timer||0)>1)fimPartidaOnline();return}
    if(m.t==='toque')return toqueRemoto(m,vira);
    if(m.t==='golpe'){const pl=this.obj[m.s];if(!pl||this.dono[m.s]===this.papel||typeof m.an!=='string'||!CONTACT[m.an])return;
      startSwing(pl,{mv:m.mv,an:m.an,tc:clamp(+m.tc||.3,.02,2),speed:clamp(+m.sp||1,.3,3),whiff:true,semBola:!!m.w});
      pl.swing.t=Math.min(pl.swing.tc,this.rtt/2000);pl.golpeT=S.clk;return} // já começou há meio ping
    // o servidor diz quem controla cada boneco agora (alguém minimizou, ficou parado ou saiu: a CPU joga no lugar)
    if(m.t==='donos'){if(!m.d||typeof m.d!=='object')return;
      for(const k of SLOTS){const n=m.d[k];if(!IDS.includes(n)||n===this.dono[k])continue;const pl=this.obj[k],eraMeu=this.dono[k]===this.papel;
        this.dono[k]=n;this.alvo[k]=[]; // o relógio de quem manda agora é outro: começa a fila de posições do zero
        if(pl&&(eraMeu||n===this.papel)){pl.swing=null;pl.animHold=false;if(pl===P){P.pend=null;P.charge=0;P.cset=0;P.csh=0}}}
      for(const e of Array.isArray(m.ev)?m.ev:[]){if(!e||!IDS.includes(e.id))continue;const nm=escH(String(e.n||'')||this.nick(e.id)).slice(0,40),eu=e.id===this.papel;
        if(e.k==='cpu')onFeed(eu?'A CPU está jogando por você':`CPU substituiu <b>${nm}</b>`,'sis');
        else if(e.k==='on')onFeed(eu?'Você voltou ao jogo':`<b>${nm}</b> voltou ao jogo`,'sis');
        else if(e.k==='saiu')onFeed(`<b>${nm}</b> saiu · CPU no lugar`,'sis')}
      ausenteUI();return}
    if(m.t==='ponto'){if(m.W!=='A'&&m.W!=='B')return;this.aplicando=true;
      if(!document.hidden&&(S.state==='serve'||S.state==='play')){S.state='play';point(m.W===this.meuT?'p':'c',textoPonto(m.por,outroT(m.W)))}
      this.aplicando=false;pegaSacador(m.sv);if(isFinite(m.tm))S.tempo=+m.tm; // o relógio da partida é o do servidor // quem saca agora: o servidor manda (todas as telas iguais)
      // placar oficial do juiz (se alguma tela tivesse se perdido, volta a bater)
      if(Array.isArray(m.pl)&&m.pl.length===2&&m.pl.every(v=>Number.isInteger(v)&&v>=0&&v<99)){const [a,b]=m.pl;S.ps=this.meuT==='A'?a:b;S.cs=this.meuT==='A'?b:a;hud()}
      feedPonto(m);
      if(m.set){this.parciais.push([S.ps,S.cs]);pegaSets(m.st);if(this.cfg.sets>1&&max2(S.sets)<precisaSets())onFeed(`Fim do ${this.parciais.length}º set: <i>${S.ps} x ${S.cs}</i>`,S.ps>S.cs?'bom':'ruim')}
      else pegaSets(m.st);return}
    // set novo (o servidor manda): placar zerado, sets e quem saca
    if(m.t==='set'){pegaSets(m.st);pegaParciais(m.ps);pegaPlacar(m);const a=S.server+S.srv[S.server];pegaSacador(m.sv);if(S.state==='serve'&&a!==S.server+S.srv[S.server])serveSetup();setsHud();return}
    // o juiz recusou o meu toque (ou eu fiquei com a bola errada): a bola volta a ser a dele, deslizando na tela
    if(m.t==='nega'){if(!Array.isArray(m.b)||m.b.length!==6||m.b.some(v=>typeof v!=='number'||!isFinite(v)))return;
      const ox=B.x,oy=B.y,oz=B.z;[B.x,B.y,B.z,B.vx,B.vy,B.vz]=m.b;B.live=!!m.live;B.hold=false;
      const d=Math.hypot(ox-B.x,oy-B.y,oz-B.z);if(d<4){const o=ONL.boff;ONL.boff={x:o.x+ox-B.x,y:o.y+oy-B.y,z:o.z+oz-B.z};ONL.boffK=7}
      if(m.lado==='A'||m.lado==='B')S.side=m.lado===this.meuT?'p':'c';if(Number.isInteger(m.n))S.touches=clamp(m.n,0,4);
      if(typeof m.ult==='string'&&this.obj[m.ult])S.lastPl=this.obj[m.ult];hud();return}
  },
  meu(pl){return this.on&&this.dono[slotDe(pl)]===this.papel},
  // apertou uma tecla (ou tocou na tela): está jogando; se a CPU estava no lugar, pede o boneco de volta
  mexeu(){this.ultAtiv=performance.now();if(this.ausente){this.ausente=false;this.manda({t:'volta'});ausenteUI()}},
  // sem juiz (servidor antigo): quem decide o ponto de cada metade é uma pessoa daquele time (ou o dono da sala)
  cuidaDe(T){return this.humanosNoTime(T)[0]||'host'},
  toque(pl,mv,an,saque){this.manda({t:'toque',T:this.meuT,s:slotDe(pl),mv,an,saque,b:[B.x,B.y,B.z,B.vx,B.vy,B.vz].map(v=>+v.toFixed(3)),n:S.touches})},
  tick(dt){
    {const ag=performance.now();if(this.ultTick&&ag-this.ultTick>1500){if(ag-this.ultTick>4000&&!this.ausente){this.ausente=true;ausenteUI()}this.manda({t:'sync',T:this.meuT})}this.ultTick=ag} // o jogo ficou travado/escondido: volta "fora" até apertar uma tecla
    if((this.envT-=dt)<=0){this.envT=.05;const e={};for(const k of SLOTS)if(this.dono[k]===this.papel){const p=this.obj[k];e[k]=[+p.x.toFixed(2),+p.z.toFixed(2),+p.vx.toFixed(2),+p.vz.toFixed(2)]}// parado há 15 s (ou aba minimizada): avisa o servidor, que passa o boneco para a CPU até apertar uma tecla
      if(!this.ausente&&(document.hidden||performance.now()-this.ultAtiv>15000)){this.ausente=true;ausenteUI()}
      this.manda(this.ausente?{t:'st',T:this.meuT,ts:Math.round(performance.now()),o:1,e}:{t:'st',T:this.meuT,ts:Math.round(performance.now()),e})}
    if((this.pingT-=dt)<=0){this.pingT=2;this.manda({t:'ping',c:performance.now()})}
    // BONECOS DOS OUTROS (jogo liso): cada um é mostrado um tiquinho "no passado", entre duas posições que já chegaram.
    // Esse atraso se ajusta à internet de quem manda: estável = ~60 ms; oscilando (4G) = mais folga, para não dar tranco.
    const agora=performance.now();
    for(const k of SLOTS){const dn=this.dono[k];if(dn===this.papel)continue;const pl=this.obj[k],b=this.alvo[k],r=this.rel[dn];if(!b||!b.length||!pl||!r||r.off==null)continue;
      const rt0=agora-r.off,atraso=clamp(55+2.2*r.jit,60,260);
      const rt=pl.swing?rt0-25:rt0-atraso; // no meio de uma jogada: a posição mais nova, para o corpo bater com a bola
      let x,z,vx,vz;const u=b[b.length-1];
      if(rt>=u.ts){const e=Math.min(rt-u.ts,200)/1000,f=e>.1?Math.max(0,1-(e-.1)/.1):1;x=u.x+u.vx*e*f;z=u.z+u.vz*e*f;vx=u.vx*f;vz=u.vz*f} // pacote atrasado: segue andando um pouco e freia
      else{let i=b.length-1;while(i>0&&b[i-1].ts>rt)i--;const a=b[Math.max(0,i-1)],c=b[i],w=c.ts>a.ts?clamp((rt-a.ts)/(c.ts-a.ts),0,1):1;
        x=a.x+(c.x-a.x)*w;z=a.z+(c.z-a.z)*w;vx=a.vx+(c.vx-a.vx)*w;vz=a.vz+(c.vz-a.vz)*w}
      if(Math.hypot(x-pl.x,z-pl.z)>3){pl.x=x;pl.z=z}else{const k2=1-Math.exp(-dt*18);pl.x+=(x-pl.x)*k2;pl.z+=(z-pl.z)*k2}
      pl.vx=vx;pl.vz=vz}
  },
  sair(){this.manda({t:'tchau'});this.on=false;this.fecha();$('ping').classList.add('off');restauraCPU()},
  fimPartida(){$('ping').classList.add('off');$('score').classList.remove('dupla');this.on=false;restauraCPU();
    for(const i of Object.keys(this.gente))if(this.gente[i].saiu){delete this.gente[i];delete this.slots[i]}
    if(!this.gente.host)this.fimMsg='O dono da sala saiu. A sala fechou.'}
};
function rotuloPing(){$('ping').textContent='Online · '+Math.round(ONL.rtt)+' ms · via servidor'+(ONL.colo?' '+ONL.colo:'')+(ONL.juiz?' (juiz)':'')+' · v'+VERSAO.slice(-3)}
const outroT=T=>T==='A'?'B':'A';
// motivo do ponto que o juiz mandou, contado do meu lado da quadra ("perde" = time que perdeu o ponto)
function textoPonto(por,perde){const eu=perde===ONL.meuT,eles=ONL.humanosNoTime(outroT(ONL.meuT)).length?'do adversário':'da CPU';
  if(por==='dentro')return eu?'A bola caiu no seu campo':'A bola caiu no campo '+eles;
  if(por==='fora'||por==='longe')return eu?'A bola da sua dupla saiu':'A bola '+eles+' saiu';
  if(por==='4toques')return'4 toques';return''}
const slotDe=pl=>{for(const k in ONL.obj)if(ONL.obj[k]===pl)return k;return null};
const lookRede=L=>{const o={};for(const k of['pers','pele','estilo','corCabelo','camisa','bermuda','olhos','nariz','boca','corOlhos'])if(typeof L[k]==='string')o[k]=L[k].slice(0,20);return o};
const lookLimpo=(L,base)=>{const o={...base};if(L&&typeof L==='object')for(const k in base)if(typeof L[k]==='string'&&/^[#\w-]{1,20}$/.test(L[k]))o[k]=L[k];if(!PERS[+o.pers])o.pers='0';return o};
function restauraCPU(){
  if(ONL.hx0){[P.hx,Q.hx,C1.hx,C2.hx]=ONL.hx0;ONL.hx0=null}
  if(ONL.minha){setArena(ONL.minha.arena,false);ballM.material.map=bolaTexDe(ONL.minha.bola);ballM.material.needsUpdate=true;ONL.minha=null} // volta a arena e a bola de cada um
  for(const [p,L] of[[Q,LOOK.Q],[C1,LOOK.C1],[C2,LOOK.C2]])if(p.pers!==+L.pers)montaJogador(p,L);
  uniformesNormais();
}
function veste(pl,L){if(pl.pers!==+L.pers)montaJogador(pl,L);applyLook(pl,L)}
// monta a partida a partir das posições escolhidas: quem é quem na minha tela, onde fica e de quem é cada boneco
function montaOnline(){
  const eu=ONL.slots[ONL.papel],T=eu[0],par=T+'-'+(eu.endsWith('esq')?'dir':'esq'),U=outroT(T);
  ONL.obj={[eu]:P,[par]:Q,[U+'-esq']:C1,[U+'-dir']:C2};
  // dono: a pessoa da posição; CPU = a 1ª pessoa do mesmo time; time sem ninguém = dono da sala
  ONL.dono={};for(const k of SLOTS)ONL.dono[k]=ONL.idDe(k)||ONL.humanosNoTime(k[0])[0]||'host';
  ONL.hx0=[P.hx,Q.hx,C1.hx,C2.hx];
  for(const k of SLOTS)ONL.obj[k].hx=(k[0]===T?1:-1)*(k.endsWith('dir')?1:-1)*2.3*F;
  // visual: cada pessoa com o SEU uniforme e personagem, igual em todas as telas. A CPU veste o uniforme de quem cuida
  // dela (a pessoa do mesmo time); as CPUs de um time sem ninguém usam o visual padrão delas.
  const meuL=lookOn(),meu={camisa:meuL.camisa,bermuda:meuL.bermuda};
  for(const k of SLOTS){if(k===eu)continue;const pl=ONL.obj[k],occ=ONL.idDe(k);
    if(occ){veste(pl,lookLimpo(ONL.gente[occ]&&ONL.gente[occ].look,LOOK.C1));continue}
    const dn=ONL.dono[k];
    if(ONL.slots[dn]&&ONL.slots[dn][0]===k[0]){
      if(dn===ONL.papel)veste(pl,{...LOOK.Q,...meu});
      else{const g=ONL.gente[dn]||{},lk=lookLimpo(g.look,LOOK.C1);veste(pl,{...lookLimpo(g.lq,LOOK.C2),camisa:lk.camisa,bermuda:lk.bermuda})}
    }else veste(pl,k.endsWith('esq')?LOOK.C1:LOOK.C2);
  }
  applyLook(P,meuL);
  // dupla do mesmo clube: os dois entram com o uniforme do clube (camisa = cor 1, bermuda = cor 2)
  // (com a logo do clube no peito: a minha eu já tenho; a de outro clube vem do servidor)
  const comLogo=(pl,lg)=>{if(lg&&ONL.on)applyLook(pl,{...(pl.lookAtual||LOOK.C1),esc:null,logo:lg})};
  for(const t of['A','B']){const c=clubeDoTime(t);if(!c)continue;
    for(const k of[t+'-esq',t+'-dir']){const pl=ONL.obj[k];applyLook(pl,{...(pl.lookAtual||LOOK.C1),camisa:c.c1,bermuda:c.c2});
      if(typeof logoDoClube==='function')logoDoClube(c.id).then(lg=>comLogo(pl,lg))}}
  // quem escolheu o uniforme do próprio clube no Meu craque (mesmo sem a dupla): também com a logo
  for(const k of SLOTS){const i=ONL.idDe(k),c=i&&clDe(i),pl=ONL.obj[k],L=pl.lookAtual||{};
    if(c&&!clubeDoTime(k[0])&&L.camisa===c.c1&&L.bermuda===c.c2&&typeof logoDoClube==='function')logoDoClube(c.id).then(lg=>comLogo(pl,lg))}
}
function toqueRemoto(m,vira){
  if(!SLOTS.includes(m.s)||!Array.isArray(m.b)||m.b.length!==6||m.b.some(v=>typeof v!=='number'||!isFinite(v)))return;
  const pl=ONL.obj[m.s],f=vira?-1:1,[x,y,z,vx,vy,vz]=m.b,ox=B.x,oy=B.y,oz=B.z;
  B.x=f*x;B.y=y;B.z=f*z;B.vx=f*vx;B.vy=vy;B.vz=f*vz;B.live=true;B.hold=false;
  // o toque aconteceu há meio ping: adianta a bola esse tempinho (sem esperar a rede)
  {let r=Math.min(.15,ONL.rtt/2000);const h=1/120;while(r>0){B.vy-=G*h;B.x+=B.vx*h;B.y+=B.vy*h;B.z+=B.vz*h;r-=h}if(B.y<R)B.y=R}
  // a bola "certa" chegou: o desenho da bola desliza da posição que estava na minha tela até ela (~0,2 s), sem salto
  {const d=Math.hypot(ox-B.x,oy-B.y,oz-B.z);if(d<3&&!m.saque){const o=ONL.boff;ONL.boff={x:o.x+ox-B.x,y:o.y+oy-B.y,z:o.z+oz-B.z};ONL.boffK=7}}
  if(m.saque&&S.state==='serve')S.state='play';
  if(S.state!=='play')return;
  S.side=pl.team;S.touches=clamp(+m.n||1,1,4);S.lastPl=pl;S.lastMv=typeof m.mv==='string'?m.mv:null;S.hitT=S.clk;thump(120);
  for(const o of TEAM[other(pl.team)]){o.ex=rnd(-.35,.35);o.ez=rnd(-.35,.35)}
  if(pl.swing||S.clk-(pl.golpeT||-9)<1.2){pl.swing=null;pl.animHold=false}else if(typeof m.an==='string'&&CONTACT[m.an])startSwing(pl,{mv:m.mv,an:m.an,tc:.05,whiff:true,solto:true});
  hud();
}
// nomes no placar: "Você"/"Vocês" e, do outro lado, o nome de quem joga (ou CPU)
function nomesOnline(){const T=ONL.meuT,U=outroT(T),eu=ONL.slots[ONL.papel],par=T+'-'+(eu&&eu.endsWith('esq')?'dir':'esq'),cT=clubeDoTime(T),cU=clubeDoTime(U);
  // dupla do mesmo clube: o nome do clube no lugar dos nomes
  return[cT?cT.n:[eu||T+'-esq',par].map(nomeSlot).join(' e '),cU?cU.n:[U+'-esq',U+'-dir'].map(nomeSlot).join(' e ')]} // ex.: "Pedro e Tati" | "theick e CPU" (eu primeiro)
function comecaOnline(){
  $('onDlg').classList.add('off');$('fimDlg').classList.add('off');ONL.naFim=false;ONL.fimMsg='';montaOnline();ONL.on=true;ONL.alvo={};ONL.est={};S.sets={p:0,c:0};ONL.parciais=[];ONL.ausente=false;ONL.ultAtiv=performance.now();ONL.ultTick=0;
  for(const k of SLOTS)ONL.est[k]={pts:0,ace:0,err:0,nome:nomeSlot(k)};
  $('onFeed').innerHTML='';ausenteUI();onFeed('A partida começou','sis');
  for(const i in ONL.rel)ONL.rel[i]={off:null,jit:15};
  // arena e bola escolhidas por quem criou a sala (sem mexer nas preferências de ninguém)
  ONL.minha={arena:arenaAtual(),bola:bolaAtual};setArena(ONL.cfg.arena,false);ballM.material.map=bolaTexDe(ONL.cfg.bola);ballM.material.needsUpdate=true;
  S.tempo=0; // o relógio começa quando a partida começa (não quando a sala foi criada)
  try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(mudo)ac.suspend();else ac.resume()}catch(e){}
  torcidaSom();
  // saca primeiro o time do dono da sala, começando por quem está na esquerda
  S.ps=S.cs=0;S.server=(ONL.slots.host||'A')[0]===ONL.meuT?'p':'c';S.srv={p:0,c:0};$('menu').classList.add('off');serveSetup();
  const [n1,n2]=nomesOnline();$('score').classList.add('dupla');$('ping').classList.remove('off');$('nps').textContent=n1;$('ncs').textContent=n2;rotuloPing();setsHud();
}
// o dono começa a partida (botão da sala ou "Jogar de novo"): todo mundo precisa ter escolhido uma posição
function comecaSala(){const ids=ONL.ids;if(ONL.papel!=='host'||!ONL.ws||ids.length<2||ids.some(i=>!ONL.slots[i]))return false;ONL.oi();
  const map={};for(const i of ids)map[i]=ONL.slots[i];ONL.pid=ONL.cod+'-'+Date.now().toString(36);ONL.manda({t:'comeca',map,h:ONL.slots.host,a:ONL.cfg.arena,bo:ONL.cfg.bola,pt:ONL.cfg.pts,st:ONL.cfg.sets,pid:ONL.pid});comecaOnline();return true}
function fimOnline(msg){
  $('ping').classList.add('off');$('score').classList.remove('dupla');$('onFeed').innerHTML='';ONL.ausente=false;ausenteUI();
  if(S.state==='play'||S.state==='serve'||S.state==='point'){S.state='menu';B.live=false;noLobby()}
  ONL.fecha();restauraCPU();onTela('erro',msg);
}
// ===================== DURANTE A PARTIDA: o "console" do jogo (canto direito) =====================
// Mostra o que acontece: quem fez ponto e como, quem errou, quem saiu, quando a CPU entra no lugar de alguém.
{const f=document.createElement('div');f.id='onFeed';wrap.appendChild(f);
 const a=document.createElement('div');a.id='onAus';a.className='off';a.innerHTML='<b>A CPU está jogando por você</b><small>Aperte qualquer tecla para voltar</small>';wrap.appendChild(a)}
function onFeed(html,tipo){const f=$('onFeed');if(!f)return;const d=document.createElement('div');d.className='ln'+(tipo?' '+tipo:'');d.innerHTML=html;f.appendChild(d);
  while(f.children.length>6)f.firstChild.remove();setTimeout(()=>d.classList.add('sai'),9000);setTimeout(()=>d.remove(),9600)}
// nome de quem está na posição (o apelido da pessoa, ou CPU)
function nomeSlot(k){const i=ONL.idDe(k);return i?(i===ONL.papel?(ONL.meuOi().nick||'Você'):ONL.nick(i)):'CPU'}
const NOME_MV={shark:'shark',pingo:'pingo',fundo:'ataque de fundo',peito:'peito',cabeca:'cabeça',chapa:'chapa',saque:'saque'};
// a pessoa da posição está fora (a CPU joga por ela): o ponto/erro vai para "CPU no lugar de fulano", não para ela
function chaveEst(k){const i=ONL.idDe(k);if(!i||(ONL.dono[k]===i&&!(ONL.gente[i]&&ONL.gente[i].saiu)))return k;
  const c=k+'*';if(!ONL.est[c])ONL.est[c]={pts:0,ace:0,err:0,nome:'CPU no lugar de '+nomeSlot(k)};return c}
function feedPonto(m){const nm=c=>{const e=ONL.est[c];return`<b class="${c[0]===ONL.meuT?'meu':'eles'}">${escH(e?e.nome:'CPU')}</b>`};
  const pl=`<i>${S.ps} x ${S.cs}</i>`;let t='';
  if(SLOTS.includes(m.quem)){const c=chaveEst(m.quem),e=ONL.est[c];if(e){e.pts++;if(m.ace)e.ace++}
    t=m.ace?`${nm(c)} fez ponto de saque (ace)`:`${nm(c)} fez ponto de ${NOME_MV[m.mv]||'jogada'}`}
  else if(SLOTS.includes(m.erro)){const c=chaveEst(m.erro),e=ONL.est[c];if(e)e.err++;m.erro=c;
    t=m.por==='4toques'?`${nm(m.erro)} deu o 4º toque`:m.es?`${nm(m.erro)} errou o saque`:m.por==='longe'?`${nm(m.erro)} mandou na arquibancada`:`${nm(m.erro)} mandou pra fora`}
  else t=m.por==='4toques'?'4 toques':'Ponto';
  onFeed(t+' '+pl,m.W===ONL.meuT?'bom':'ruim')}
// aviso na minha tela enquanto a CPU joga por mim
function ausenteUI(){const a=$('onAus');if(!a)return;const fora=ONL.on&&ONL.slots[ONL.papel]&&ONL.dono[ONL.slots[ONL.papel]]!==ONL.papel;a.classList.toggle('off',!fora);
  if(fora)a.innerHTML=ONL.ausente?'<b>A CPU está jogando por você</b><small>Aperte qualquer tecla para voltar</small>':'<b>Você volta no próximo ponto</b><small>A CPU termina esta jogada</small>'}
// minimizou a aba: avisa na hora (o jogo para de rodar escondido); ao voltar, continua "fora" até apertar uma tecla
addEventListener('visibilitychange',()=>{if(!ONL.on)return;if(document.hidden){ONL.ausente=true;ONL.manda({t:'aus'})}else ONL.manda({t:'sync',T:ONL.meuT})});
// quem saca (posição como 'A-esq'), do jeito que o servidor conta
// SETS: S.sets = sets ganhos {p: meu time, c: o outro}; ONL.parciais = placar de cada set que terminou, do meu lado
const max2=o=>Math.max(o.p||0,o.c||0),precisaSets=()=>Math.ceil((ONL.cfg.sets||1)/2);
function pegaSets(st){if(!Array.isArray(st)||st.length!==2||!st.every(v=>Number.isInteger(v)&&v>=0&&v<9))return;const [a,b]=st;S.sets={p:ONL.meuT==='A'?a:b,c:ONL.meuT==='A'?b:a};setsHud()}
function pegaParciais(ps){if(!Array.isArray(ps)||ps.length>9)return;const L=[];for(const x of ps){if(!Array.isArray(x)||x.length!==2||!x.every(v=>Number.isInteger(v)&&v>=0&&v<99))return;L.push(ONL.meuT==='A'?[x[0],x[1]]:[x[1],x[0]])}ONL.parciais=L}
// fim do tempo entre pontos: o set acabou? 'fim' = acabou a partida; 'set' = começa outro set; null = segue o set
function checaSetOnline(){const a=ptsAlvo();if(S.ps<a&&S.cs<a)return null;return max2(S.sets)>=precisaSets()?'fim':'set'}
// set novo na minha tela (se o aviso do servidor ainda não chegou): placar zerado e saca quem perdeu o set
function novoSetOnline(){const u=ONL.parciais[ONL.parciais.length-1]||[S.ps,S.cs];S.ps=S.cs=0;S.server=u[0]>u[1]?'c':'p';hud();setsHud();
  const b=$('banner');if(b){b.textContent=(ONL.parciais.length+1)+'º SET';b.classList.add('on');setTimeout(()=>b.classList.remove('on'),1400)}}
// os sets no placar (só em partida de 3 ou 5 sets)
function setsHud(){let e=$('onSets');if(!e){e=document.createElement('div');e.id='onSets';document.querySelector('#score .pl').appendChild(e)} // embaixo dos números (não do placar inteiro)
  const on=ONL.on&&(ONL.cfg.sets||1)>1;e.classList.toggle('off',!on);if(on)e.innerHTML=`<small>Sets</small><b>${S.sets.p||0}</b><i>–</i><b>${S.sets.c||0}</b>`}
function pegaSacador(sv){if(!SLOTS.includes(sv))return;S.server=sv[0]===ONL.meuT?'p':'c';S.srv[S.server]=sv.endsWith('dir')?1:0}
// o estado inteiro da partida que o servidor mandou: placar, quem saca, a bola e em que momento está (jogo / ponto / saque).
// Animações antigas (de quando a aba estava escondida) são descartadas; os bonecos dos outros chegam pela rede.
function pegaPlacar(m){if(Array.isArray(m.pl)&&m.pl.length===2&&m.pl.every(v=>Number.isInteger(v)&&v>=0&&v<99)){const [a,b]=m.pl;S.ps=ONL.meuT==='A'?a:b;S.cs=ONL.meuT==='A'?b:a;hud()}}
function aplicaSync(m){if(!ONL.on||!Array.isArray(m.b)||m.b.length!==6||m.b.some(v=>typeof v!=='number'||!isFinite(v)))return;
  if(m.est==='parado')return; // (o servidor ainda não tem partida: nada para acertar)
  pegaPlacar(m);pegaSets(m.st);pegaParciais(m.ps);if(isFinite(m.tm))S.tempo=+m.tm;
  if(m.est==='fim')return fimPartidaOnline();
  pegaSacador(m.sv);
  for(const pl of ALL){pl.swing=null;pl.animHold=false}P.pend=null;P.charge=0;B.hold=false;ONL.boff={x:0,y:0,z:0};$('banner').classList.remove('on');
  if(m.est==='jogo'){S.state='play';[B.x,B.y,B.z,B.vx,B.vy,B.vz]=m.b;B.live=!!m.live;
    if(m.lado==='A'||m.lado==='B')S.side=m.lado===ONL.meuT?'p':'c';if(Number.isInteger(m.n))S.touches=clamp(m.n,0,4);S.lastPl=ONL.obj[m.ult]||null}
  else if(m.est==='saque')serveSetup();
  else{S.state='point';B.live=false;S.timer=Math.max(.2,1.9-(+m.tE||0))} // entre um ponto e outro: o relógio do jogo continua dali
  hud()}
addEventListener('pointerdown',()=>{if(ONL.on&&!(typeof PAUSA!=='undefined'&&PAUSA.on))ONL.mexeu()},true);
// fim da partida online: tela de resultado com o placar geral (chamado pelo jogo ou pelo aviso do servidor)
function fimPartidaOnline(){if(!ONL.on)return;S.state='over';B.live=false;
  const [n1,n2]=nomesOnline(),ns=ONL.cfg.sets||1,comSets=ns>1,sp=S.sets.p||0,sc=S.sets.c||0;
  const ganhou=comSets?sp>sc:S.ps>S.cs,meus=comSets?sp:S.ps,deles=comSets?sc:S.cs;
  // o que vai para o histórico: as duplas (como estavam na quadra), o placar de cada set e a sala
  const T=ONL.meuT,U=outroT(T),dupla=t=>[t+'-esq',t+'-dir'].map(nomeSlot);
  const hist={nos:dupla(T),eles:dupla(U),sets:ONL.parciais.length?ONL.parciais:[[S.ps,S.cs]],ns,pts:ptsAlvo(),sala:ONL.nomeSala||''};
  {const cT=clubeDoTime(T),cU=clubeDoTime(U);if(cT||cU)hist.cn=[cT?cT.n:null,cU?cU.n:null];
   if(cT&&cU&&cT.id!==cU.id&&ONL.pid)hist.cc={meu:cT.id,adv:cU.id,pid:ONL.pid}}
  {const e=ONL.est[ONL.slots[ONL.papel]];hist.mp=e?e.pts|0:0} // os pontos que eu fiz (para as contas do clube) // clube x clube: vai também para o histórico do clube
  const r=recompensa(meus,deles,null,'online',ONL.remoto&&ONL.remoto.nick,{on:hist}),tab=tabelaOnline();
  // placar da tela final (antes de devolver os uniformes): dupla de clube = bolinha listrada com as cores do clube
  const pl=plcAtual(n1,n2),lis=c=>`repeating-linear-gradient(90deg,${c.c1} 0 20%,${c.c2} 20% 40%)`;
  {const cT=clubeDoTime(T),cU=clubeDoTime(U);if(cT)pl.ca=lis(cT);if(cU)pl.cb=lis(cU)}
  ONL.fimPartida();$('onFeed').innerHTML='';ausenteUI();setsHud();noLobby();
  if(comSets){pl.pa=sp;pl.pb=sc}
  const st=[['Tempo de jogo',mmss(S.tempo||0)]];if(comSets)st.unshift(['Sets',ONL.parciais.map(x=>x[0]+'-'+x[1]).join(' · ')]);
  // a sala continua aberta: o dono pode começar outra; todos podem voltar para a sala ou sair para o menu
  const btns=[['Sair da sala',()=>{ONL.naFim=false;ONL.sair();onTela('inicio');$('onDlg').classList.add('off');noLobby()}],['Continuar',()=>voltaSala(),true]]; // continuar = volta para a sala
  ONL.naFim=true;
  telaFim({tipo:'Online'+(comSets?' · melhor de '+ns:''),tit:ganhou?'Vitória!':'Derrota',ok:ganhou,plc:pl,stats:st,extra:tab,r,btns})}
// do fim da partida de volta para a sala (se ela ainda existe)
function voltaSala(){ONL.naFim=false;const m=ONL.fimMsg;ONL.fimMsg='';
  if(!ONL.ws||ONL.fechada)return onTela('erro',m||'A sala fechou.');
  onTela(ONL.ids.length>1?'pronto':'esperando')}
// placar geral do fim da partida: cada pessoa (e CPU) com pontos, aces e erros
function tabelaOnline(){const linha=k=>{const e=ONL.est[k]||{pts:0,ace:0,err:0,nome:nomeSlot(k)},eu=ONL.slots[ONL.papel]===k;
    return`<div class="ol${eu?' eu':''}"><span>${escH(e.nome)}${eu?' <em>você</em>':''}</span><b>${e.pts}</b><b>${e.ace}</b><b>${e.err}</b></div>`};
  const grupo=(T,tit)=>{const ks=Object.keys(ONL.est).filter(k=>k[0]===T&&(SLOTS.includes(k)||ONL.est[k].pts+ONL.est[k].err>0)).sort((a,b)=>ONL.est[b].pts-ONL.est[a].pts);return`<div class="og"><h5>${tit}</h5>${ks.map(linha).join('')}</div>`};
  return`<section class="tabOn"><h4>Placar geral</h4><div class="ol cab"><span></span><small>Pontos</small><small>Aces</small><small>Erros</small></div>${grupo(ONL.meuT,'Sua dupla')}${grupo(outroT(ONL.meuT),'Adversários')}</section>`}

// ===================== LOBBY ONLINE (telas) =====================
// Salas: cards com a foto da arena, quem está dentro (bolinhas com a cor da camisa) e o cadeado.
// Criar sala: nome, arena (fotos), bola (imagens) e pública/privada (PIN de 4 números).
// Sala: a quadra vista de cima com as 4 posições; cada pessoa aparece com a cor da camisa e o apelido.
const BASE_HTTP=()=>/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?'http://localhost:8080':SERVIDOR_ONLINE.replace(/^wss:/,'https:');
const escH=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const corOk=c=>typeof c==='string'&&/^#[0-9a-fA-F]{6}$/.test(c)?c:'#5b6b7d';
const ARENA_NOME=Object.fromEntries(ARENAS.map(a=>[a.id,a.nome]));
const fotoArena=a=>FOTOS['ar_'+arenaOk(a)]||'';
const fotoBola=id=>{try{return bolaImgs()[id]||''}catch(e){return''}};
// bolinha de jogador: cor da camisa + inicial do apelido (coroa para o dono da sala)
// (pessoa de clube: listrada com as duas cores do clube)
function avatar(nick,cor,dono,tam,cl){const ini=(String(nick||'?').trim()[0]||'?').toUpperCase(),lis=Array.isArray(cl)&&cl.length===2&&cl.every(v=>/^#[0-9a-fA-F]{6}$/.test(v));
  return`<span class="av${tam?' '+tam:''}${lis?' lis':''}" style="--c:${corOk(cor)}${lis?`;background:repeating-linear-gradient(90deg,${cl[0]} 0 20%,${cl[1]} 20% 40%)`:''}">${escH(ini)}${dono?'<i class="cr">👑</i>':''}</span>`}
// o clube de cada pessoa da sala (eu: o meu; os outros: o que veio no "oi" deles)
// o meu visual no online: com o uniforme do meu clube, se escolhi ele no Meu craque (o da carreira não vale no online)
function lookOn(){return typeof usaTime==='function'&&usaTime()?kitTime(myLook):myLook}
function clDe(i){return i===ONL.papel?(typeof clubeOi==='function'?clubeOi():null):(ONL.gente[i]&&ONL.gente[i].cl)||null}
const corCl=i=>{const c=clDe(i);return c?[c.c1,c.c2]:null};
// a dupla do time T é de um clube só (as duas pessoas no mesmo clube)? devolve o clube
function clubeDoTime(T){const h=ONL.humanosNoTime(T);if(h.length!==2)return null;const a=clDe(h[0]),b=clDe(h[1]);return a&&b&&a.id===b.id?a:null}
let salasT=0;
function buscaSalas(){if(onEst!=='inicio'||$('onDlg').classList.contains('off'))return;
  fetch(BASE_HTTP()+'/salas',{cache:'no-store'}).then(r=>r.json()).then(d=>{ONL.lista=Array.isArray(d.salas)?d.salas:[];ONL.listaErro=false;desenhaSalas()})
    .catch(()=>{ONL.listaErro=true;desenhaSalas()})}
function desenhaSalas(){const el=$('onSalas');if(!el)return;
  const temSala=(ONL.lista||[]).some(x=>x&&typeof x.id==='string');el.classList.toggle('semSala',!temSala); // sem salas: o aviso fica no meio da janela
  if(ONL.listaErro&&!(ONL.lista||[]).length){el.innerHTML=`<div class="vazio"><div class="ic">📡</div><b>Sem conexão com o servidor</b><small>Tentando de novo…</small></div>`;return}
  if(ONL.lista==null){el.innerHTML=`<div class="vazio"><div class="spin"></div></div>`;return}
  const L=(ONL.lista||[]).filter(x=>x&&typeof x.id==='string'&&/^[A-Z0-9-]{4,12}$/.test(x.id));
  if(!L.length){el.innerHTML=`<div class="vazio"><img src="${fotoBola(bolaAtual)}" alt=""><b>Nenhuma sala aberta</b><small>Crie a primeira e chame a galera</small>
    <button class="pri" data-o="novaSala">＋ Criar sala</button></div>`;return}
  el.innerHTML=L.map(x=>{const n=+x.n||0,max=+x.max||4,cheia=n>=max,jogo=!!x.jogo,pode=!cheia&&!jogo,jog=Array.isArray(x.jog)?x.jog:[];
    const bol=[];for(let i=0;i<max;i++){const j=jog[i];bol.push(j?avatar(j.n||'?',j.c,j.h,'p',j.k):'<span class="av p vz"></span>')}
    const img=fotoArena(x.ar);
    return`<button class="sala${pode?'':' off'}${x.ar==='noite'?' noite':''}" ${pode?'':'disabled'} data-o="entrar" data-c="${escH(x.id)}" data-s="${x.senha?1:0}" data-n="${escH(x.nome||'Sala')}">
      <span class="bg"${img?` style="background-image:url(${img})"`:''}></span>
      <span class="tp"><span class="st ${jogo?'jogo':cheia?'cheia':'aberta'}">${jogo?'Em jogo':cheia?'Cheia':'Esperando'}</span>${x.senha?'<span class="lk">🔒</span>':''}</span>
      <span class="nm">${escH(x.nome||'Sala')}</span>
      <span class="rd"><span class="bols">${bol.join('')}</span><span class="ct">${n}/${max}</span></span></button>`}).join('')}
// HISTÓRICO do online: as últimas partidas da conta (vem do banco), com o placar, vitória/derrota e quem jogou
function buscaHist(){const el=$('onHist');if(!el)return;
  const semConta=`<div class="vazio"><div class="ic">🔒</div><b>Entre na sua conta</b><small>O histórico fica guardado na sua conta.</small></div>`;
  // quem está logado tem o código da sessão guardado no navegador (não depende de a conta já ter terminado de carregar)
  if(typeof contaToken!=='function'||!contaToken()){el.innerHTML=semConta;return}
  el.innerHTML=`<div class="vazio"><div class="spin"></div></div>`;
  contaApi('historico').then(d=>desenhaHist(Array.isArray(d.partidas)?d.partidas:[])).catch(e=>{const h=$('onHist');if(!h)return;
    if(e.status===401){h.innerHTML=semConta;return}
    const fora=!/^https?:$/.test(location.protocol)||e.status===404||!e.status; // sem a API (prévia do Claude, arquivo local, servidor desatualizado)
    h.innerHTML=`<div class="vazio"><div class="ic">📡</div><b>Não consegui carregar o histórico</b><small>${fora?'O histórico só aparece no site do jogo.':escH(e.message||'')}</small><button class="sec" data-o="aba" data-v="hist">Tentar de novo</button></div>`})}
// a minha dupla no histórico: eu primeiro, como "Você" (ex.: "Você e CPU")
function minhaDupla(nos){const eu=String((typeof CONTA!=='undefined'&&CONTA.nick)||'').toLowerCase(),i=eu?nos.findIndex(n=>String(n).toLowerCase()===eu):-1;
  return i<0?nos:['Você',...nos.filter((n,k)=>k!==i)]}
function desenhaHist(L){const el=$('onHist');if(!el)return;
  if(!L.length){el.innerHTML=`<div class="vazio"><img src="${fotoBola(bolaAtual)}" alt=""><b>Nenhuma partida online ainda</b><small>Jogue uma partida e ela aparece aqui</small></div>`;return}
  const vit=L.filter(p=>p.v).length,dupla=n=>(Array.isArray(n)&&n.length?n:['?']).map(x=>`<b>${escH(x)}</b>`).join(' <i>e</i> ');
  const quando=t=>{try{return new Date(t).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}).replace(',',' ·')}catch(e){return''}};
  el.innerHTML=`<div class="resumo"><span><b>${L.length}</b> partidas</span><span><b>${vit}</b> vitórias</span><span><b>${L.length-vit}</b> derrotas</span></div>`+L.map(p=>{const o=p.on||{},ns=o.ns||1,sets=Array.isArray(o.sets)?o.sets:[];
    const cn=Array.isArray(o.cn)?o.cn:[],tagC=n=>n?`<span class="tclb">${escH(n)}</span> `:'';
    const quem=o.nos?`${tagC(cn[0])}${dupla(minhaDupla(o.nos))} <em>vs</em> ${tagC(cn[1])}${dupla(o.eles)}`:`<b>Você</b> <em>vs</em> <b>${escH(p.adv||'Adversários')}</b>`;
    const det=ns>1&&sets.length?`<small>${sets.map(x=>x[0]+'-'+x[1]).join(' · ')}</small>`:'';
    return`<div class="hl ${p.v?'v':'d'}"><span class="res">${p.v?'V':'D'}</span><div class="mt"><div class="du">${quem}</div><small>${o.sala?escH(o.sala)+' · ':''}${ns>1?'Melhor de '+ns+' · ':''}${quando(p.em)}</small></div>
      <div class="pc"><b>${+p.pj||0} <i>x</i> ${+p.pa||0}</b>${ns>1?'<small class="u">sets</small>':''}${det}</div></div>`}).join('')}
const codigoNovo=()=>'FUT-'+Array.from({length:4},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random()*32|0]).join('');
let onEst='inicio';
// caixinhas do PIN (4 números): o que se digita numa caixa pula para a próxima
const pinHtml=id=>`<div class="pin" data-pin="${id}">${[0,1,2,3].map(i=>`<input inputmode="numeric" maxlength="1" autocomplete="off" data-i="${i}">`).join('')}</div>`;
const pinVal=id=>[...document.querySelectorAll(`[data-pin="${id}"] input`)].map(i=>i.value).join('');
// a quadra da sala vista de cima (na tela: "Time A" em cima, "Time B" embaixo; os códigos internos não mudam)
function quadraHtml(){const host=ONL.papel==='host';
  const cel=(k,lado)=>{const i=ONL.idDe(k);
    if(!i)return`<button class="pos livre" data-s="${k}"><span class="av g">🤖</span><b>CPU</b><small class="jg">Jogar aqui</small><em>${lado}</em></button>`;
    const g=ONL.gente[i]||{},cor=i===ONL.papel?lookOn().camisa:g.look&&g.look.camisa,nk=i===ONL.papel?(ONL.meuOi().nick||'Você'):ONL.nick(i);
    return`<button class="pos ${i===ONL.papel?'eu':'ocup'}" data-s="${k}">${avatar(nk,cor,i==='host','g',corCl(i))}<b>${escH(nk)}</b>${i===ONL.papel?'<small class="tg">Você</small>':'<small>&nbsp;</small>'}<em>${lado}</em></button>`};
  return`<div class="corte"><span class="time b">Time A</span><div class="lado">${cel('B-dir','Direita')}${cel('B-esq','Esquerda')}</div>
    <div class="rede"></div><div class="lado">${cel('A-esq','Esquerda')}${cel('A-dir','Direita')}</div><span class="time a">Time B</span></div>`}
// quem entrou na sala e ainda não escolheu posição: fica nesta lista (embaixo da bola) até clicar numa posição da quadra
function naSalaHtml(semPos){if(!semPos.length)return'';
  const li=semPos.map(i=>{const g=ONL.gente[i]||{},eu=i===ONL.papel,cor=eu?lookOn().camisa:g.look&&g.look.camisa,nk=eu?(ONL.meuOi().nick||'Você'):ONL.nick(i);
    return`<div class="ns${eu?' eu':''}">${avatar(nk,cor,i==='host','p',corCl(i))}<b>${escH(nk)}</b>${eu?'<small>Escolha uma posição na quadra</small>':'<small>escolhendo…</small>'}</div>`}).join('');
  return`<div class="nasala"><h5>Na sala</h5>${li}</div>`}
// pontos para vencer a partida online: de 3 a 18 (padrão 5)
function ptsOk(n){n=Math.round(+n);return n>=3&&n<=18?n:n>18?18:n<3&&n>0?3:WIN}
function ptsAlvo(){return ONL.on?ptsOk(ONL.cfg.pts||WIN):WIN}
function ptsHtml(v,o){return`<button class="sa" data-o="${o}" data-d="-1"${v<=3?' disabled':''} aria-label="Menos">−</button><b>${v}</b><button class="sa" data-o="${o}" data-d="1"${v>=18?' disabled':''} aria-label="Mais">+</button>`}
// arena e bola da partida (o dono troca com as setas)
function cfgHtml(host){const a=ONL.cfg.arena,b=BOLAS.find(x=>x.id===ONL.cfg.bola)||BOLAS[0],ia=fotoArena(a);
  const set=(o,d)=>host?`<button class="sa" data-o="${o}" data-d="${d}" aria-label="${d<0?'Anterior':'Próxima'}">${d<0?'‹':'›'}</button>`:'';
  return`<div class="cfg2"><div class="tile arena${a==='noite'?' noite':''}"><span class="bg"${ia?` style="background-image:url(${ia})"`:''}></span>${set('arena',-1)}<span class="lb"><small>Arena</small><b>${ARENA_NOME[a]||'Arena Dia'}</b></span>${set('arena',1)}</div>
    <div class="par"><div class="tile mini bola"><small>Bola</small><div class="ln">${set('bola',-1)}<img src="${fotoBola(b.id)}" alt="">${set('bola',1)}</div><b>${escH(b.nome)}</b></div>
    <div class="tile mini pontos"><small>Partida</small>
      <div class="ln2"><em>Pontos</em>${set('pts',-1)}<span class="nr">${ONL.cfg.pts||WIN}</span>${set('pts',1)}</div>
      <div class="ln2"><em>Sets</em>${set('sets',-1)}<span class="nr">${ONL.cfg.sets||1}</span>${set('sets',1)}</div></div></div></div>`}
function onTela(est,msg){
  // na tela de resultado: a sala continua mudando por trás (gente entrando, posições), mas só aparece quando a pessoa voltar
  if(ONL.naFim&&$('fimDlg')&&!$('fimDlg').classList.contains('off')){if(est==='erro')ONL.fimMsg=msg||ONL.fimMsg;else onEst=est;return}
  if(!FOTOS.ar_dia&&typeof fotosArena==='function'){try{fotosArena()}catch(e){}if(!onTela.f)onTela.f=setInterval(()=>{if(FOTOS['ar_'+ARENAS[ARENAS.length-1].id]){clearInterval(onTela.f);if(!$('onDlg').classList.contains('off')&&['inicio','criar','esperando','pronto'].includes(onEst))onTela(onEst)}},700)}
  onEst=est;const b=$('onBox');$('onDlg').classList.remove('off');b.className='olob';
  const err=msg?`<div class="aviso">${escH(msg)}</div>`:'';
  const topo=(tit,sub,dir='')=>`<div class="topo"><div><h2>${tit}</h2>${sub?`<div class="sub">${sub}</div>`:''}</div><div class="acoes">${dir}<button class="x" data-o="fechar" aria-label="Fechar">✕</button></div></div>`;
  const srv=`<span class="srv"><i></i>Servidor São Paulo</span>`;
  if(est==='inicio'){ONL.lista=ONL.lista||null;const aba=ONL.aba==='hist'?'hist':'salas';
    const abas=`<div class="abas"><button class="${aba==='salas'?'on':''}" data-o="aba" data-v="salas">Salas</button><button class="${aba==='hist'?'on':''}" data-o="aba" data-v="hist">Histórico</button></div>`;
    b.innerHTML=topo('Online',srv,aba==='salas'?`<button class="pri" data-o="novaSala">＋ Criar sala</button>`:'')+abas+err+(aba==='salas'?`<div class="grade" id="onSalas"></div>`:`<div class="hist" id="onHist"></div>`);
    clearInterval(salasT);if(aba==='salas'){desenhaSalas();buscaSalas();salasT=setInterval(buscaSalas,3000)}else buscaHist()}
  else if(est==='criar'){const F=ONL.form||(ONL.form={nome:'',arena:arenaAtual(),bola:bolaAtual,priv:false,pts:WIN,sets:1});
    const nick=ONL.meuOi().nick;if(!F.nome)F.nome=nick?'Sala de '+nick:'Minha sala';
    b.innerHTML=topo('Criar sala','',`<button class="sec" data-o="inicio">‹ Voltar</button>`)+err+`<div class="form">
      <label class="cp"><small>Nome</small><input id="onNome" maxlength="24" value="${escH(F.nome)}" autocomplete="off" spellcheck="false"></label>
      <div class="cp"><small>Arena</small><div class="esc arenas">${ARENAS.map(x=>x.id).map(a=>`<button class="ar${F.arena===a?' on':''}${a==='noite'?' noite':''}" data-o="fArena" data-v="${a}"><span class="bg"${fotoArena(a)?` style="background-image:url(${fotoArena(a)})"`:''}></span><b>${ARENA_NOME[a]}</b></button>`).join('')}</div></div>
      <div class="cp"><small>Bola</small><div class="esc bolas">${BOLAS.map(x=>`<button class="bo${F.bola===x.id?' on':''}" data-o="fBola" data-v="${escH(x.id)}" title="${escH(x.nome)}"><img src="${fotoBola(x.id)}" alt=""><b>${escH(x.nome)}</b></button>`).join('')}</div></div>
      <div class="cp2"><div class="cp"><small>Pontos por set</small><div class="pts">${ptsHtml(F.pts||WIN,'fPts')}</div></div>
        <div class="cp"><small>Sets</small><div class="seg sets">${[1,3,5].map(v=>`<button class="${(F.sets||1)===v?'on':''}" data-o="fSets" data-v="${v}">${v===1?'1 set':'Melhor de '+v}</button>`).join('')}</div></div>
      <div class="cp"><small>Acesso</small><div class="seg"><button class="${F.priv?'':'on'}" data-o="fPub">🌐 Pública</button><button class="${F.priv?'on':''}" data-o="fPriv">🔒 Privada</button></div>
        ${F.priv?`<div class="pinlin">${pinHtml('c')}<small>PIN de 4 números</small></div>`:''}</div></div>
    </div><div class="rodape"><button class="pri grande" data-o="criar">Criar sala ▸</button></div>`;
    if(F.priv)setTimeout(()=>{const i=document.querySelector('[data-pin="c"] input');if(i)i.focus()},30)}
  else if(est==='senha'){b.innerHTML=topo(escH(ONL.nomeSala||'Sala'),'')+`<div class="cadeado"><div class="ic">🔒</div><b>Sala privada</b>${pinHtml('e')}${err}
      <button class="pri grande" data-o="entrarSenha">Entrar ▸</button><button class="sec" data-o="inicio">‹ Voltar às salas</button></div>`;
    setTimeout(()=>{const i=document.querySelector('[data-pin="e"] input');if(i)i.focus()},30)}
  else if(est==='conectando')b.innerHTML=topo(escH(ONL.nomeSala||'Sala'),'')+`<div class="carrega"><div class="spin"></div><b>Entrando na sala…</b><button class="sec" data-o="cancelar">Cancelar</button></div>`;
  else if(est==='esperando'||est==='pronto'){const host=ONL.papel==='host',ids=ONL.ids,semPos=ids.filter(i=>!ONL.slots[i]),ok=ids.length>1&&!semPos.length;
    const difV=ids.some(i=>ONL.gente[i]&&ONL.gente[i].v&&ONL.gente[i].v!==VERSAO);
    const pin=host&&ONL.dados&&ONL.dados.senha?`<span class="pill pin2">🔒 PIN <b>${escH(ONL.dados.senha)}</b></span>`:ONL.dados&&ONL.dados.senha?'<span class="pill">🔒</span>':'';
    const nA=ONL.humanosNoTime('A').length,nB=ONL.humanosNoTime('B').length;
    // confronto com os nomes, na mesma ordem da quadra: linha de cima = time de cima, nomes da esquerda para a direita como aparecem
    const nomeEm=k=>{const i=ONL.idDe(k);if(!i)return'<b class="nm cpu">CPU</b>';const n=i===ONL.papel?(ONL.meuOi().nick||'Você'):ONL.nick(i);return`<b class="nm" title="${escH(n)}">${escH(n)}</b>`};
    const dupla=(k1,k2)=>{const c=clubeDoTime(k1[0]);return c?`<div class="dupla"><b class="nm" title="${escH(c.n)}">${escH(c.n)}</b></div>`:`<div class="dupla">${nomeEm(k1)} <i>e</i> ${nomeEm(k2)}</div>`}; // dupla do mesmo clube: o nome do clube
    const vs=ok?dupla('B-dir','B-esq')+'<div class="x">vs</div>'+dupla('A-esq','A-dir'):'';
    const pe=host?(ok?`<button class="pri grande" data-o="comecar">Começar partida ▸</button>`:`<button class="pri grande" disabled>${ids.length<2?'Esperando jogadores…':'Esperando posições…'}</button>`)
      :`<div class="espera"><div class="spin pq"></div>${ok?'Esperando o dono começar':'Escolha sua posição'}</div>`;
    b.innerHTML=topo(escH(ONL.nomeSala||'Sala'),`<span class="pill">${ids.length}/4</span>${pin}`,`<button class="sec" data-o="cancelar">Sair</button>`)
      +(difV?`<div class="aviso">Alguém está com outra versão do jogo · todos: Ctrl+F5</div>`:'')+err
      +`<div class="salaC"><div class="qd">${quadraHtml()}</div><div class="lado2">${cfgHtml(host)}${naSalaHtml(semPos)}<div class="confronto">${vs}</div>${pe}</div></div>`}
  else b.innerHTML=topo('Online','')+`<div class="carrega"><div class="ic">⚠️</div><b>${escH(msg||'Algo deu errado.')}</b><button class="pri" data-o="inicio">Voltar às salas</button></div>`;
  if(est!=='inicio')clearInterval(salasT);
}
// PIN: só números; ao digitar, pula para a próxima caixinha; apagar volta
$('onBox').addEventListener('input',e=>{const p=e.target.closest('.pin');if(!p)return;e.target.value=e.target.value.replace(/\D/g,'').slice(-1);
  if(e.target.value&&e.target.nextElementSibling)e.target.nextElementSibling.focus()});
function teclaPin(e){const p=e.target.closest&&e.target.closest('.pin');if(!p)return false;
  if(e.key==='Backspace'&&!e.target.value&&e.target.previousElementSibling){e.preventDefault();e.target.previousElementSibling.focus();e.target.previousElementSibling.value=''}
  if(e.key==='Enter'){e.preventDefault();const bt=$('onBox').querySelector(p.dataset.pin==='e'?'[data-o=entrarSenha]':'[data-o=criar]');bt&&bt.click()}
  return true}
$('onBox').addEventListener('paste',e=>{const p=e.target.closest('.pin');if(!p)return;const t=(e.clipboardData.getData('text')||'').replace(/\D/g,'').slice(0,4);if(!t)return;e.preventDefault();
  [...p.querySelectorAll('input')].forEach((i,k)=>i.value=t[k]||'')});
$('onl').addEventListener('click',()=>{ONL.lista=null;onTela('inicio')});
$('onBox').addEventListener('click',e=>{
  const q=e.target.closest('.pos');
  if(q){const k=q.dataset.s,i=ONL.idDe(k);if(i&&i!==ONL.papel)return; // posição de outra pessoa
    if(ONL.papel==='host'){ONL.slots.host=k;ONL.mandaSlots()}else{ONL.slots[ONL.papel]=k;ONL.manda({t:'quero',s:k})}
    return onTela('pronto')}
  const bt=e.target.closest('button'),o=bt&&bt.dataset.o;if(!o)return;
  const F=ONL.form||(ONL.form={nome:'',arena:arenaAtual(),bola:bolaAtual,priv:false,pts:WIN,sets:1}),guardaNome=()=>{const n=$('onNome');if(n)F.nome=n.value};
  if(o==='novaSala'){ONL.form=null;onTela('criar')}
  else if(o==='aba'){ONL.aba=bt.dataset.v==='hist'?'hist':'salas';onTela('inicio')}
  else if(o==='fArena'){guardaNome();F.arena=arenaOk(bt.dataset.v);onTela('criar')}
  else if(o==='fPts'){F.pts=ptsOk((F.pts||WIN)+(+bt.dataset.d||0));const c=bt.parentNode;if(c)c.innerHTML=ptsHtml(F.pts,'fPts')} // só troca o número (não apaga o PIN digitado)
  else if(o==='fBola'){guardaNome();if(BOLAS.some(x=>x.id===bt.dataset.v))F.bola=bt.dataset.v;onTela('criar')}
  else if(o==='fPub'){guardaNome();F.priv=false;onTela('criar')}
  else if(o==='fPriv'){guardaNome();F.priv=true;onTela('criar')}
  else if(o==='criar'){guardaNome();const nome=(F.nome||'').trim().slice(0,24)||'Sala',senha=F.priv?pinVal('c'):'';
    if(F.priv&&!/^\d{4}$/.test(senha))return onTela('criar','O PIN precisa ter 4 números.');
    ONL.nomeSala=nome;ONL.cfgIni={arena:F.arena,bola:F.bola,pts:ptsOk(F.pts||WIN),sets:[1,3,5].includes(F.sets)?F.sets:1};ONL.conecta(codigoNovo(),true,{nome,senha,arena:F.arena});onTela('conectando')}
  else if(o==='entrar'){const c=bt.dataset.c;if(!c)return;ONL.nomeSala=bt.dataset.n||'Sala';ONL.codSenha=c;
    if(bt.dataset.s==='1')return onTela('senha');ONL.conecta(c,false,{});onTela('conectando')}
  else if(o==='entrarSenha'){const senha=pinVal('e');if(!/^\d{4}$/.test(senha))return onTela('senha','Digite os 4 números do PIN.');
    ONL.conecta(ONL.codSenha,false,{senha});onTela('conectando')}
  else if(o==='comecar')comecaSala();
  else if(o==='fSets'){const v=+bt.dataset.v;if([1,3,5].includes(v)){F.sets=v;bt.parentNode.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===bt))}}
  else if(o==='sets'&&ONL.papel==='host'){const L=[1,3,5],i=L.indexOf(ONL.cfg.sets||1),d=+bt.dataset.d||1;ONL.cfg.sets=L[clamp(i+d,0,2)];ONL.mandaSlots();onTela(onEst)}
  else if(o==='pts'&&ONL.papel==='host'){ONL.cfg.pts=ptsOk((ONL.cfg.pts||WIN)+(+bt.dataset.d||0));ONL.mandaSlots();onTela(onEst)}
  else if(o==='arena'&&ONL.papel==='host'){const L=ARENAS.map(a=>a.id),n=L.length,i=L.indexOf(ONL.cfg.arena);ONL.cfg.arena=L[((i<0?0:i)+(+bt.dataset.d||1)+n)%n];ONL.mandaSlots();onTela(onEst)}
  else if(o==='bola'&&ONL.papel==='host'){const i=BOLAS.findIndex(x=>x.id===ONL.cfg.bola),n=BOLAS.length,d=+bt.dataset.d||1;ONL.cfg.bola=BOLAS[((i<0?0:i)+d+n)%n].id;ONL.mandaSlots();onTela(onEst)}
  else if(o==='cancelar'){ONL.fecha();ONL.lista=null;onTela('inicio')}
  else if(o==='inicio'){ONL.lista=null;onTela('inicio')}
  else if(o==='fechar'){ONL.fecha();clearInterval(salasT);$('onDlg').classList.add('off')}});
document.addEventListener('keydown',e=>{if($('onDlg').classList.contains('off'))return;e.stopPropagation(); // as teclas não vão para o jogo
  if(teclaPin(e))return;
  if(e.code==='Escape'){ONL.fecha();clearInterval(salasT);$('onDlg').classList.add('off')}
  else if(e.code==='Enter'&&e.target.id==='onNome'){e.preventDefault();$('onBox').querySelector('[data-o=criar]').click()}},true);
