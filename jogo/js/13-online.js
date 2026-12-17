// Online: salas, ligação direta (WebRTC) e sincronização com o amigo
// (parte 13 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

// ===================== ONLINE (protótipo: 2 pessoas, cada uma escolhe uma das 4 posições; a CPU fica com o resto) =====================
// As 4 posições: A-esq, A-dir, B-esq, B-dir (esquerda/direita de quem olha para a rede). Os dois podem ser adversários (cada um com
// a CPU de parceiro) ou parceiros contra 2 CPUs. Cada navegador vê a partida do seu lado (você sempre embaixo, como 'p').
// Cada boneco tem um "dono": o seu é seu; a CPU parceira de alguém é desse alguém; CPU sem humano no time é do dono da sala.
// O dono de cada boneco o controla e manda a posição (20x/s, suavizada na outra tela) e cada toque na bola (a trajetória
// é calculada igual nos dois). O ponto é decidido por quem cuida daquela metade da quadra.
const VERSAO='2026-12-17i'; // muda a cada envio: as duas telas precisam estar iguais
const SERVIDOR_ONLINE='wss://132-226-252-59.sslip.io'; // servidor em São Paulo (máquina da Oracle, com cadeado pelo Caddy)
const SLOTS=['A-esq','A-dir','B-esq','B-dir'],ATRASO_VIS=110; // no máximo, ms que o boneco do amigo fica "no passado" para andar liso (rede boa: ~40 ms)
const ONL={on:false,ws:null,papel:null,cod:'',par:false,aplicando:false,rtt:80,alvo:{},envT:0,pingT:0,remoto:null,
  slots:{host:null,guest:null},obj:{},dono:{},hx0:null,off:null,pc:null,dc:{},candPend:[],boff:{x:0,y:0,z:0},colo:'',
  // as salas ficam no servidor do jogo em São Paulo (Oracle); testando no próprio computador, num servidor local
  url(c,criar){const base=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?'ws://localhost:8080':SERVIDOR_ONLINE;return base+'/sala/'+c+(criar?'?criar=1':'')},
  // envio: pela ligação direta (P2P) quando ela estiver aberta; senão, pelo servidor
  mandaWS(o){try{if(this.ws&&this.ws.readyState===1)this.ws.send(JSON.stringify(o))}catch(e){}},
  manda(o){const ch=o.t==='st'||o.t==='ping'?this.dc.rapido:this.dc.certo;
    if(ch&&ch.readyState==='open'){try{ch.send(JSON.stringify(o));return}catch(e){}}this.mandaWS(o)},
  get direto(){return!!(this.dc.certo&&this.dc.certo.readyState==='open')},
  // ===== ligação direta (WebRTC): o servidor só passa os "endereços" de um para o outro; depois os dados vão direto =====
  rtcIni(){
    if(this.pc||typeof RTCPeerConnection==='undefined')return;
    let pc;try{pc=new RTCPeerConnection({iceServers:[{urls:['stun:stun.cloudflare.com:3478','stun:stun.l.google.com:19302']}]})}catch(e){return}
    this.pc=pc;this.candPend=[];
    pc.onicecandidate=e=>{if(e.candidate)this.mandaWS({t:'rtc',cand:e.candidate.toJSON()})};
    pc.ondatachannel=e=>this.liga(e.channel);
    pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'||pc.connectionState==='closed'){this.dc={};rotuloPing()}};
    if(this.papel==='host'){
      this.liga(pc.createDataChannel('certo'));                                    // toques, pontos, início: sempre chegam e em ordem
      this.liga(pc.createDataChannel('rapido',{ordered:false,maxRetransmits:0})); // posições: a mais nova vale, perdida não faz falta
      pc.createOffer().then(o=>pc.setLocalDescription(o)).then(()=>this.mandaWS({t:'rtc',sdp:pc.localDescription.toJSON()})).catch(()=>{});
    }
  },
  liga(ch){
    ch.onopen=()=>{this.dc[ch.label]=ch;rotuloPing()};
    ch.onclose=()=>{if(this.dc[ch.label]===ch)delete this.dc[ch.label];rotuloPing()};
    ch.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(er){return}
      if(m.t==='ping'){try{ch.send(JSON.stringify({t:'pong',c:m.c}))}catch(er){}return}
      this.recebe(m)};
  },
  rtcSinal(m){
    if(!this.pc)this.rtcIni();const pc=this.pc;if(!pc)return;
    if(m.sdp&&typeof m.sdp==='object'){
      pc.setRemoteDescription(m.sdp).then(()=>m.sdp.type==='offer'?pc.createAnswer().then(a=>pc.setLocalDescription(a)).then(()=>this.mandaWS({t:'rtc',sdp:pc.localDescription.toJSON()})):0)
        .then(()=>{for(const c of this.candPend)pc.addIceCandidate(c).catch(()=>{});this.candPend=[]}).catch(()=>{});
    }else if(m.cand&&typeof m.cand==='object'){if(pc.remoteDescription)pc.addIceCandidate(m.cand).catch(()=>{});else this.candPend.push(m.cand)}
  },
  get outro(){return this.papel==='host'?'guest':'host'},
  get meuT(){return(this.slots[this.papel]||'A')[0]},
  get coop(){const h=this.slots.host,g=this.slots.guest;return!!h&&!!g&&h[0]===g[0]},
  conecta(c,criar){
    this.fecha();this.cod=c;this.papel=null;this.par=false;this.slots={host:null,guest:null};this.remoto=null;
    let ws;try{ws=new WebSocket(this.url(c,criar))}catch(e){return onTela('erro','O online só funciona no site do jogo, não aqui dentro do Claude.')}
    this.ws=ws;let abriu=false;
    ws.onopen=()=>{abriu=true};
    ws.onerror=()=>{if(!abriu)onTela('erro','Não consegui falar com o servidor do jogo em São Paulo. Tente de novo em alguns segundos.')};
    ws.onclose=()=>{if(this.ws!==ws)return;this.ws=null;if(abriu&&this.on){this.on=false;fimOnline('A conexão caiu.')}else if(abriu&&!$('onDlg').classList.contains('off')&&onEst!=='erro')onTela('erro','A conexão com a sala caiu.')};
    ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(er){return}this.recebe(m)};
  },
  fecha(){const w=this.ws;this.ws=null;if(w)try{w.close()}catch(e){}
    const pc=this.pc;this.pc=null;this.dc={};if(pc)try{pc.close()}catch(e){}},
  oi(){this.manda({t:'oi',look:lookRede(myLook),lq:lookRede(LOOK.Q),v:VERSAO,nick:typeof CONTA!=='undefined'&&CONTA.nick?String(CONTA.nick).slice(0,16):''})},
  mandaSlots(){this.manda({t:'slots',h:this.slots.host,g:this.slots.guest})},
  recebe(m){
    if(m.t==='erro'){if(m.motivo==='em_uso')return this.conecta(codigoNovo(),true);
      return onTela('erro',m.motivo==='nao_existe'?'Não achei essa sala. Confira o código.':m.motivo==='cheia'?'Essa sala já tem dois jogadores.':'Erro na sala.')}
    if(m.t==='bemvindo'){this.papel=m.papel;this.colo=typeof m.colo==='string'?m.colo.slice(0,5):'';onTela(m.papel==='host'?'esperando':'conectando');return}
    if(m.t==='entrou'){this.par=true;this.oi();if(this.papel==='host'){if(this.pc){try{this.pc.close()}catch(e){}this.pc=null;this.dc={}}this.rtcIni()}if(this.papel==='host')this.mandaSlots();if(!this.on)onTela('pronto');return}
    if(m.t==='oi'){this.remoto=m;if(!this.on)onTela('pronto');return}
    if(m.t==='saiu'){this.par=false;if(this.pc){try{this.pc.close()}catch(e){}this.pc=null;this.dc={}}this.slots[this.outro]=null;if(this.on){this.on=false;fimOnline('Seu amigo saiu da partida.')}else onTela(this.papel==='host'?'esperando':'erro','Seu amigo saiu da sala.');return}
    if(m.t==='rtc')return this.rtcSinal(m);
    if(m.t==='pong'){const r=performance.now()-m.c;if(r>=0&&r<5000)this.rtt=this.rtt*.7+r*.3;rotuloPing();return}
    // escolha das posições: o dono da sala confere e avisa os dois
    if(m.t==='quero'&&this.papel==='host'&&!this.on){if(SLOTS.includes(m.s)&&m.s!==this.slots.host)this.slots.guest=m.s;this.mandaSlots();onTela('pronto');return}
    if(m.t==='slots'&&this.papel==='guest'&&!this.on){const ok=v=>v==null||SLOTS.includes(v);if(ok(m.h)&&ok(m.g)){this.slots.host=m.h;this.slots.guest=m.g}onTela('pronto');return}
    if(m.t==='comeca'&&this.papel==='guest'){if(SLOTS.includes(m.h)&&SLOTS.includes(m.g)&&m.h!==m.g){this.slots.host=m.h;this.slots.guest=m.g;comecaOnline()}return}
    if(!this.on)return;
    const vira=m.T!==this.meuT; // veio do outro time: o lado dele é o outro lado da quadra
    if(m.t==='st'){if(!m.e||typeof m.e!=='object'||!isFinite(m.ts))return;
      // relógio do amigo -> o meu: fica com o menor atraso visto (o resto é oscilação da internet)
      const d=performance.now()-m.ts;if(this.off==null||d<this.off)this.off=d;else this.off+=(d-this.off)*.002;
      for(const k of SLOTS){const a=m.e[k];if(!Array.isArray(a)||a.length!==4||a.some(v=>typeof v!=='number'||!isFinite(v))||this.dono[k]===this.papel)continue;
        const f=vira?-1:1,b=this.alvo[k]||(this.alvo[k]=[]);if(b.length&&m.ts<=b[b.length-1].ts)continue;b.push({ts:m.ts,x:f*a[0],z:f*a[1],vx:f*a[2],vz:f*a[3]});if(b.length>30)b.shift()}return}
    if(m.t==='toque')return toqueRemoto(m,vira);
    if(m.t==='golpe'){const pl=this.obj[m.s];if(!pl||this.dono[m.s]===this.papel||typeof m.an!=='string'||!CONTACT[m.an])return;
      startSwing(pl,{mv:m.mv,an:m.an,tc:clamp(+m.tc||.3,.02,2),speed:clamp(+m.sp||1,.3,3),whiff:true,semBola:!!m.w});
      pl.swing.t=Math.min(pl.swing.tc,this.rtt/2000);pl.golpeT=S.clk;return} // já começou há meio ping
    if(m.t==='ponto'){if(m.W!=='A'&&m.W!=='B')return;this.aplicando=true;if(S.state==='serve'||S.state==='play'){S.state='play';point(m.W===this.meuT?'p':'c','')}this.aplicando=false;return}
  },
  meu(pl){return this.on&&this.dono[slotDe(pl)]===this.papel},
  // quem cuida de cada metade: o humano daquele time (dono da sala se forem os dois, ou se não houver humano)
  cuidaDe(T){const h=this.slots.host[0],g=this.slots.guest[0];return h===T?'host':g===T?'guest':'host'},
  toque(pl,mv,an,saque){this.manda({t:'toque',T:this.meuT,s:slotDe(pl),mv,an,saque,b:[B.x,B.y,B.z,B.vx,B.vy,B.vz].map(v=>+v.toFixed(3)),n:S.touches})},
  tick(dt){
    if((this.envT-=dt)<=0){this.envT=.05;const e={};for(const k of SLOTS)if(this.dono[k]===this.papel){const p=this.obj[k];e[k]=[+p.x.toFixed(2),+p.z.toFixed(2),+p.vx.toFixed(2),+p.vz.toFixed(2)]}this.manda({t:'st',T:this.meuT,ts:Math.round(performance.now()),e})}
    if((this.pingT-=dt)<=0){this.pingT=2;this.manda({t:'ping',c:performance.now()})}
    // bonecos dos outros: vão suavemente até onde deveriam estar agora (última posição + velocidade x tempo)
    const rt0=performance.now()-(this.off||0),rtS=rt0-clamp(this.rtt*.5+30,35,ATRASO_VIS);
    for(const k of SLOTS){if(this.dono[k]===this.papel)continue;const pl=this.obj[k],b=this.alvo[k];if(!b||!b.length||!pl)continue;
      const rt=pl.swing?rt0:rtS; // no meio de uma jogada: a posição mais nova, para o corpo bater com a bola
      let x,z,vx,vz;const u=b[b.length-1];
      if(rt>=u.ts){const e=Math.min(rt-u.ts,150)/1000;x=u.x+u.vx*e;z=u.z+u.vz*e;vx=u.vx;vz=u.vz} // pacote atrasado: segue andando um pouco
      else{let i=b.length-1;while(i>0&&b[i-1].ts>rt)i--;const a=b[Math.max(0,i-1)],c=b[i],w=c.ts>a.ts?clamp((rt-a.ts)/(c.ts-a.ts),0,1):1;
        x=a.x+(c.x-a.x)*w;z=a.z+(c.z-a.z)*w;vx=a.vx+(c.vx-a.vx)*w;vz=a.vz+(c.vz-a.vz)*w}
      if(Math.hypot(x-pl.x,z-pl.z)>3){pl.x=x;pl.z=z}else{const k2=Math.min(1,dt*25);pl.x+=(x-pl.x)*k2;pl.z+=(z-pl.z)*k2}
      pl.vx=vx;pl.vz=vz}
  },
  sair(){this.manda({t:'tchau'});this.on=false;this.fecha();$('ping').classList.add('off');restauraCPU()},
  fimPartida(){$('ping').classList.add('off');this.on=false;this.fecha();restauraCPU()}
};
function rotuloPing(){$('ping').textContent='Online · '+Math.round(ONL.rtt)+' ms · '+(ONL.direto?'ligação direta':'via servidor'+(ONL.colo?' '+ONL.colo:''))+' · v'+VERSAO.slice(-3)}
const slotDe=pl=>{for(const k in ONL.obj)if(ONL.obj[k]===pl)return k;return null};
const lookRede=L=>{const o={};for(const k of['pers','pele','estilo','corCabelo','camisa','bermuda','olhos','nariz','boca','corOlhos'])if(typeof L[k]==='string')o[k]=L[k].slice(0,20);return o};
const lookLimpo=(L,base)=>{const o={...base};if(L&&typeof L==='object')for(const k in base)if(typeof L[k]==='string'&&/^[#\w-]{1,20}$/.test(L[k]))o[k]=L[k];if(!PERS[+o.pers])o.pers='0';return o};
function restauraCPU(){
  if(ONL.hx0){[P.hx,Q.hx,C1.hx,C2.hx]=ONL.hx0;ONL.hx0=null}
  for(const [p,L] of[[Q,LOOK.Q],[C1,LOOK.C1],[C2,LOOK.C2]])if(p.pers!==+L.pers)montaJogador(p,L);
  uniformesNormais();
}
function veste(pl,L){if(pl.pers!==+L.pers)montaJogador(pl,L);applyLook(pl,L)}
// monta a partida a partir das posições escolhidas: quem é quem na minha tela, onde fica e de quem é cada boneco
function montaOnline(){
  const eu=ONL.slots[ONL.papel],ele=ONL.slots[ONL.outro],T=eu[0],par=T+'-'+(eu.endsWith('esq')?'dir':'esq'),U=T==='A'?'B':'A';
  ONL.obj={[eu]:P,[par]:Q,[U+'-esq']:C1,[U+'-dir']:C2};
  ONL.dono={};for(const k of SLOTS){const t=k[0];ONL.dono[k]=k===ONL.slots.host?'host':k===ONL.slots.guest?'guest':ONL.slots.host[0]===t?'host':ONL.slots.guest[0]===t?'guest':'host'}
  ONL.hx0=[P.hx,Q.hx,C1.hx,C2.hx];
  for(const k of SLOTS)ONL.obj[k].hx=(k[0]===T?1:-1)*(k.endsWith('dir')?1:-1)*2.3*F;
  // visual: o seu time com o seu uniforme; o outro com o do amigo (ou o da CPU), trocando para o reserva se ficar parecido
  const rl=lookLimpo(ONL.remoto&&ONL.remoto.look,LOOK.C1),rq=lookLimpo(ONL.remoto&&ONL.remoto.lq,LOOK.C2);
  const meu={camisa:myLook.camisa,bermuda:myLook.bermuda};
  if(ONL.coop){
    veste(Q,{...rl,...meu});veste(C1,LOOK.C1);veste(C2,LOOK.C2);
  }else{
    veste(Q,{...LOOK.Q,...meu});
    let cor={camisa:rl.camisa,bermuda:rl.bermuda};
    if(parecido(cor.camisa,myLook.camisa))cor=parecido(myLook.camisa,'#ff5a36')?{camisa:'#1fa84f',bermuda:'#f4f4f4'}:{camisa:'#ff5a36',bermuda:'#f4f4f4'};
    veste(ONL.obj[ele],{...rl,...cor});veste(ONL.obj[ele[0]+'-'+(ele.endsWith('esq')?'dir':'esq')],{...rq,...cor});
  }
  applyLook(P,myLook);
}
function toqueRemoto(m,vira){
  if(!SLOTS.includes(m.s)||!Array.isArray(m.b)||m.b.length!==6||m.b.some(v=>typeof v!=='number'||!isFinite(v)))return;
  const pl=ONL.obj[m.s],f=vira?-1:1,[x,y,z,vx,vy,vz]=m.b,ox=B.x,oy=B.y,oz=B.z;
  B.x=f*x;B.y=y;B.z=f*z;B.vx=f*vx;B.vy=vy;B.vz=f*vz;B.live=true;B.hold=false;
  // o toque aconteceu há meio ping: adianta a bola esse tempinho (sem esperar a rede)
  {let r=Math.min(.15,ONL.rtt/2000);const h=1/120;while(r>0){B.vy-=G*h;B.x+=B.vx*h;B.y+=B.vy*h;B.z+=B.vz*h;r-=h}if(B.y<R)B.y=R}
  {const d=Math.hypot(ox-B.x,oy-B.y,oz-B.z);if(d<1.5&&!m.saque)ONL.boff={x:ox-B.x,y:oy-B.y,z:oz-B.z}}
  if(m.saque&&S.state==='serve')S.state='play';
  if(S.state!=='play')return;
  S.side=pl.team;S.touches=clamp(+m.n||1,1,4);S.lastPl=pl;S.hitT=S.clk;thump(120);
  for(const o of TEAM[other(pl.team)]){o.ex=rnd(-.35,.35);o.ez=rnd(-.35,.35)}
  if(pl.swing||S.clk-(pl.golpeT||-9)<1.2){pl.swing=null;pl.animHold=false}else if(typeof m.an==='string'&&CONTACT[m.an])startSwing(pl,{mv:m.mv,an:m.an,tc:.05,whiff:true,solto:true});
  hud();
}
function comecaOnline(){
  $('onDlg').classList.add('off');montaOnline();ONL.on=true;ONL.alvo={};ONL.off=null;
  try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(mudo)ac.suspend();else ac.resume()}catch(e){}
  torcidaSom();
  // saca primeiro o time do dono da sala, começando por quem está na esquerda
  S.ps=S.cs=0;S.server=ONL.slots.host[0]===ONL.meuT?'p':'c';S.srv={p:0,c:0};$('menu').classList.add('off');serveSetup();
  $('ping').classList.remove('off');$('nps').textContent=ONL.coop?'Vocês':'Você';$('ncs').textContent=ONL.coop?'CPU':'Amigo';
}
function fimOnline(msg){
  $('ping').classList.add('off');
  if(S.state==='play'||S.state==='serve'||S.state==='point'){S.state='menu';B.live=false;noLobby()}
  ONL.fecha();restauraCPU();onTela('erro',msg);
}
const codigoNovo=()=>'FUT-'+Array.from({length:4},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random()*32|0]).join('');
let onEst='inicio';
// quadra para escolher a posição: time B em cima (de costas para você), time A embaixo
function quadraHtml(){
  const quem=k=>k===ONL.slots[ONL.papel]?['eu','Você']:k===ONL.slots[ONL.outro]?['ele','Amigo']:['cpu','CPU'];
  const cel=(k,lab)=>{const [c,n]=quem(k);return`<button class="qs ${c}" data-s="${k}"><b>${n}</b><small>${lab}</small></button>`};
  return`<div class="quad"><div class="qt">Time B</div><div class="qr">${cel('B-dir','direita')}${cel('B-esq','esquerda')}</div><div class="qn"></div>
    <div class="qr">${cel('A-esq','esquerda')}${cel('A-dir','direita')}</div><div class="qt">Time A</div></div>`;
}
function onTela(est,msg){
  onEst=est;const b=$('onBox');$('onDlg').classList.remove('off');
  const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  if(est==='inicio')b.innerHTML=`<h3>Online</h3><p>Jogue com um amigo: um cria a sala e passa o código; o outro entra com ele. Depois cada um escolhe a sua posição na quadra e a CPU fica com as que sobrarem.</p>
    <div class="lin"><button class="pri" data-o="criar">Criar sala</button></div>
    <p style="margin-top:18px">Recebeu um código?</p><div class="lin"><input id="oncod" maxlength="8" placeholder="FUT-XXXX" autocomplete="off" spellcheck="false"><button data-o="entrar">Entrar</button></div>
    <div class="err">${msg?esc(msg):''}</div><div class="lin" style="justify-content:flex-end"><button class="sec" data-o="fechar">Voltar</button></div>`;
  else if(est==='conectando')b.innerHTML=`<h3>Entrando…</h3><p>Sala ${esc(ONL.cod)}</p><div class="st"><i></i>Conectando</div><div class="lin" style="justify-content:flex-end"><button class="sec" data-o="cancelar">Cancelar</button></div>`;
  else if(est==='esperando')b.innerHTML=`<h3>Sua sala</h3><p>Passe este código para o seu amigo:</p><div class="cod">${esc(ONL.cod)}</div>
    <div class="st"><i></i>${msg?esc(msg)+' · ':''}Esperando o amigo entrar…</div><div class="lin" style="justify-content:flex-end"><button class="sec" data-o="cancelar">Cancelar</button></div>`;
  else if(est==='pronto'){const s=ONL.slots,ok=!!s.host&&!!s.guest,host=ONL.papel==='host';
    const modo=!ok?'':s.host[0]===s.guest[0]?'Vocês dois juntos contra 2 CPUs':'Um contra o outro, cada um com a CPU de parceiro';
    b.innerHTML=`<h3>${host?'Sua sala':'Sala do amigo'} <span style="color:#4f86ff">${esc(ONL.cod)}</span></h3>
    <div class="st"><i class="ok"></i>Amigo conectado${ONL.remoto&&ONL.remoto.nick?': <b>'+esc(ONL.remoto.nick)+'</b>':''}${ONL.remoto?' · joga com o personagem '+(+lookLimpo(ONL.remoto.look,LOOK.C1).pers+1):''}</div>${ONL.remoto&&ONL.remoto.v!==VERSAO?'<div class="err">Vocês estão com versões diferentes do jogo. Os dois precisam recarregar a página com Ctrl+F5.</div>':''}
    <p>${s[ONL.papel]?'Clique em outra posição se quiser trocar.':'Escolha a sua posição na quadra.'}</p>${quadraHtml()}
    <p style="min-height:1.2em;color:#c9d3df">${ok?modo+(host?'':' · esperando o dono da sala começar…'):!s[ONL.outro]?'Esperando o amigo escolher…':''}</p>
    <div class="lin" style="justify-content:flex-end"><button class="sec" data-o="cancelar">Sair</button>${host?`<button class="pri" data-o="comecar"${ok?'':' disabled style="opacity:.4;cursor:default"'}>Começar partida ▸</button>`:''}</div>`}
  else b.innerHTML=`<h3>Online</h3><div class="err">${esc(msg||'Algo deu errado.')}</div><div class="lin" style="justify-content:flex-end"><button class="sec" data-o="fechar">Fechar</button><button data-o="inicio">Tentar de novo</button></div>`;
  const i=$('oncod');if(i)setTimeout(()=>i.focus(),30);
}
$('onl').addEventListener('click',()=>onTela('inicio'));
$('onBox').addEventListener('click',e=>{
  const q=e.target.closest('.qs');
  if(q){const k=q.dataset.s;if(k===ONL.slots[ONL.outro])return;
    if(ONL.papel==='host'){ONL.slots.host=k;ONL.mandaSlots()}else{ONL.slots.guest=k;ONL.manda({t:'quero',s:k})}
    return onTela('pronto')}
  const o=e.target.closest('button')&&e.target.closest('button').dataset.o;if(!o)return;
  if(o==='criar'){ONL.conecta(codigoNovo(),true);onTela('conectando')}
  else if(o==='entrar'){const c=($('oncod').value||'').toUpperCase().replace(/[^A-Z0-9]/g,'');const cod=c.startsWith('FUT')?'FUT-'+c.slice(3):'FUT-'+c;
    if(cod.length!==8)return onTela('inicio','O código tem 4 letras ou números depois de FUT-.');ONL.conecta(cod,false);onTela('conectando')}
  else if(o==='comecar'){const s=ONL.slots;if(!ONL.par||!s.host||!s.guest||s.host===s.guest)return;ONL.oi();ONL.manda({t:'comeca',h:s.host,g:s.guest});comecaOnline()}
  else if(o==='cancelar'){ONL.fecha();onTela('inicio')}
  else if(o==='inicio')onTela('inicio');
  else if(o==='fechar'){ONL.fecha();$('onDlg').classList.add('off')}});
document.addEventListener('keydown',e=>{if($('onDlg').classList.contains('off'))return;e.stopPropagation();
  if(e.code==='Escape'){ONL.fecha();$('onDlg').classList.add('off')}
  else if(e.code==='Enter'&&e.target.id==='oncod'){e.preventDefault();$('onBox').querySelector('[data-o=entrar]').click()}},true);
