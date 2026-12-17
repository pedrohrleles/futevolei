// Partida: placar, avisos, trajetória da bola, pontos, saque e toques
// (parte 5 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

// HUD
let bannerT=0;
function banner(t,s,d){$('bt').textContent=t;$('bs').textContent=s||'';$('banner').classList.add('on');bannerT=d||1.6}
function popPart(t){const e=$('part');e.textContent=t;e.classList.remove('go');void e.offsetWidth;e.classList.add('go')}
function server(){
  if(ONL.on){const T=S.server==='p'?ONL.meuT:(ONL.meuT==='A'?'B':'A');return ONL.obj[T+'-'+(S.srv[S.server]?'dir':'esq')]} // online: a ordem do saque é a mesma nas duas telas
  return TEAM[S.server][S.srv[S.server]]}
// placar: a cor da camisa de cada dupla e, na Copa e na Carreira, o escudo
// imagem do escudo para as telas: o arquivo original (qualidade total) quando existe; senão, o desenho em alta resolução
const ESC_IMG={};const escImgC=i=>i>=20&&typeof SLOT_K!=='undefined'&&SLOT_K[i]!=null?escUrlK(SLOT_K[i]):(typeof ESC_ARQ!=='undefined'&&ESC_ARQ[i])?ESC_ARQ[i].src:ESC_IMG[i]||(ESC_IMG[i]=escudoImg(i,192));
function placarTimes(){for(const [pl,c,im] of [[P,'hcp','hep'],[C1,'hcc','hec']]){const L=pl.lookAtual||{};$(c).style.background=L.camisa||'#888';
  const e=$(im);if(L.esc!=null){const src=escImgC(L.esc);if(e.getAttribute('src')!==src)e.src=src;e.classList.add('on')}else e.classList.remove('on')}}
const advN=()=>ONL.on&&!ONL.coop?'Adversário':CR.jogo?T(CR.adv).nome:'CPU';
// nomes no telão: seleções (Copa), clubes (Carreira) ou você x CPU
function nomesPlacar(){if(TOR_.on)return[SELECOES[TOR_.meu].nome,SELECOES[TOR_.adv].nome];if(CR.jogo)return[T(CR.eu??CAR.clube).nome,T(CR.adv).nome];return['Você',ONL.on&&!ONL.coop?'Amigo':'CPU']}
function hud(){
  placarTimes();
  $('ps').textContent=S.ps;$('cs').textContent=S.cs;
  // toques de cada equipe: as bolinhas de quem está com a bola enchem a cada toque
  const np=S.state==='play'&&S.side==='p'?S.touches:0,nc=S.state==='play'&&S.side==='c'?S.touches:0;
  [...$('tqp').children].forEach((d,i)=>d.classList.toggle('on',i<np));[...$('tqc').children].forEach((d,i)=>d.classList.toggle('on',i<nc));
}

// trajetória até um ponto no chão com altura máxima "apex"
function shoot(fx,fy,fz,tx,tz,apex){
  apex=Math.max(apex,fy+.4);let v;
  for(let i=0;i<15;i++){
    const vy=Math.sqrt(2*G*(apex-fy)),T=vy/G+Math.sqrt(2*(apex-R)/G);
    v={vx:(tx-fx)/T,vy,vz:(tz-fz)/T};
    if((fz>0)!==(tz>0)){const tc=-fz/v.vz,yc=fy+vy*tc-G/2*tc*tc;if(yc<NET+.4){apex+=.3;continue}}
    break;
  }
  return v;
}
// ataque por tempo de voo: a bola pode sair para baixo (chute de cima), só fica mais lenta se precisar passar a rede
function shootT(fx,fy,fz,tx,tz,T){
  let v;
  for(let i=0;i<30;i++,T+=.05){
    v={vx:(tx-fx)/T,vy:(R-fy)/T+G*T/2,vz:(tz-fz)/T};
    if((fz>0)!==(tz>0)){const tc=-fz/v.vz,yc=fy+v.vy*tc-G/2*tc*tc;if(yc<NET+.3)continue}
    break;
  }
  return v;
}
function predict(yt){
  const d=B.vy*B.vy+2*G*(B.y-yt);if(d<0)return null;
  const t=(B.vy+Math.sqrt(d))/G;return{x:B.x+B.vx*t,z:B.z+B.vz*t,t};
}
const sideOf=pl=>pl.team==='p'?1:-1;
const reach=pl=>B.live&&Math.hypot(B.x-pl.x,B.z-pl.z)<1.15&&B.y<2.75&&B.z*sideOf(pl)>-.25;
// regra: o mesmo jogador não pode tocar duas vezes seguidas
const blocked=pl=>S.lastPl===pl&&S.side===pl.team;

// jogadas: lo/hi = faixa de altura da bola em que o toque sai bem feito
const MOVES={
  peito:{k:'set',lo:.8,hi:1.75,n:'Peito',a:'peito',up:1.8,s:110},
  cabeca:{k:'set',lo:1.45,hi:2.8,n:'Cabeça',a:'cabset',up:2.6,s:190},
  chapa:{k:'set',lo:0,hi:1.05,n:'Chapa',a:'chapa',up:2.6,s:150},
  shark:{k:'atk',lo:1.25,hi:2.8,n:'Shark attack',a:'shark',s:130},
  pingo:{k:'atk',lo:1.45,hi:2.8,n:'Pingo',a:'pingo',s:210},
  fundo:{k:'atk',lo:1.3,hi:2.8,n:'Ataque de fundo',a:'fundo',s:170}
};
const autoSet=()=>B.y<.9?'chapa':B.y<1.6?'peito':'cabeca';
const fits=(m,y)=>y>=m.lo&&y<=m.hi;
// mira: direções seguradas antes de travar na bola não contam até serem soltas
const stale={};
function aim(){const k=d=>K[d]&&!stale[d]?1:0;return{ax:k('right')-k('left'),az:k('up')-k('down')}}
// sem mira, a levantada vai no parceiro; com WASD, vai livre para a direção apertada (o parceiro corre atrás)
// o passe sempre vai para o parceiro; WASD só ajusta em volta dele (W = mais perto da rede, S = mais para trás, A/D = para os lados)
// 2º toque (levantada para a 3ª bola): o alvo padrão é perto da rede, na frente do parceiro (é dali que ele ataca).
// A mira ajusta: W = ainda mais colada na rede, S = passe de segurança mais atrás, A/D = para os lados
const SET_Z=2.3; // distância da rede (m) do passe "normal"
function setTarget(a,primeiro){
  if(primeiro){ // 1º toque (recepção): como antes, na direção do parceiro, mais no meio da quadra
    const bx=clamp(Q.x,-HW,HW),bz=clamp(Q.z-.5,1.5,HL);
    if(!a.ax&&!a.az)return{tx:bx,tz:bz};
    const l=Math.hypot(a.ax,a.az);
    return{tx:clamp(bx+a.ax/l*1.8,-HW+.3,HW-.3),tz:clamp(bz-a.az/l*1.8,1.2,HL)}}
  const bx=clamp(Q.x*.5+Q.hx*.5,-HW+.6,HW-.6),bz=SET_Z;
  return{tx:clamp(bx+a.ax*1.6,-HW+.3,HW-.3),tz:clamp(bz-a.az*(a.az>0?.9:2.2),1.2,HL)};
}
const PINGO=.2; // até 20% da barra (um toquinho) = pingo
// chance de a CPU "ler errado" cada tipo do SEU ataque (e quanto tempo ela demora para reagir quando erra)
const LEITURA={pingo:.3,fundo:.6,shark:.3,atraso:[.22,.38]};
const headMv=pow=>pow<PINGO?'pingo':'fundo';
function atkTarget(team,mv,pow,a){
  const dir=team==='p'?-1:1;let depth,apex,T=0;
  if(mv==='shark'&&pow!=null){ // shark com força: toquinho = pingo de shark (curto, na rede); segurando = mais fundo e mais rápido; no máximo pode sair
    if(pow<PINGO){depth=1.5+pow/PINGO*1.1;apex=NET+.45;T=0}
    else if(pow<=.9){const k=(pow-PINGO)/(.9-PINGO);depth=F*(3.6+k*5.2);apex=2.35;T=.95-.36*k}
    else{depth=F*(9.2+(pow-.9)*5);apex=2.35;T=.56}}
  else if(mv==='shark'){depth=(5.6+a.az*2.2)*F;apex=2.35;T=.62}
  else if(mv==='pingo'){depth=pow==null?2.3+a.az*.6:1.6+pow/PINGO*1.2;apex=NET+.5}
  else{depth=F*(pow==null?7.6+a.az*.8:pow<=.9?4.5+(pow-PINGO)/(.9-PINGO)*4.1:9.4+(pow-.9)*4);apex=2.75;T=.9}
  return{tx:clamp(a.ax*3.3*F,-HW+.3,HW-.3),tz:dir*depth,apex,T};
}

// a CPU olha a sua dupla: se vocês estão perto da rede, ataca no fundo; se estão lá atrás, larga curto;
// e mira o lado oposto ao defensor mais próximo
function cpuAim(){
  const zs=TEAM.p.map(o=>o.z),near=Math.min(...zs),far=Math.max(...zs);
  const az=far<4.5*F?1:near>6*F?-1:rnd(-.6,1);
  const gapX=Math.abs(P.x-Q.x)<2.5?-(P.x+Q.x)/2:(rnd(-1,1)<0?-1:1)*0; // se estão juntos, ataca o lado vazio
  const ax=clamp(gapX/HW*1.4+rnd(-.5,.5),-1,1);
  return{ax,az};
}
function hit(pl,mv,pow,good){
  const m=MOVES[mv],team=pl.team,dir=team==='p'?-1:1;
  const first=S.side!==team,vin=Math.hypot(B.vx,B.vy,B.vz);
  // DEFESA: ataque muito forte pode escapar no toque (quanto mais defesa, menos chance)
  if(first&&S.state==='play'&&vin>13&&Math.random()<clamp((vin-13)/9,0,.8)*(1-(a10(pl).def-1)/12))good=false;
  if(first){S.side=team;S.touches=1}else S.touches++;
  S.lastPl=pl;S.lastMv=mv;S.hitT=S.clk;pl.cd=.3;
  if(typeof CST!=='undefined'&&CST&&pl===P&&first&&S.state==='play'&&vin>9)CST.def++; // carreira: defesa (1º toque numa bola forte do adversário)
  thump(m.s);
  if(pl===P&&mv==='shark'&&P.csh>0&&S.side!==null)pow=P.csh;
  if(pl===P)popPart(!good?'Toque ruim':pow>.9?'Forte demais!':mv==='shark'&&pow<PINGO?'Pingo de shark':m.n);
  if(S.touches>3){B.vx=B.vz=0;B.vy=2;point(other(team),'4 toques');return}
  let tx,tz,apex,T=0,err=good?0:1.6;
  const a=pl===P?aim():pl.team==='c'?cpuAim():{ax:rnd(-1,1),az:rnd(-1,1)};
  if(m.k==='set'){
    if(pl===P)({tx,tz}=setTarget(a,first));
    else{
      const to=mate(pl); // levanta para o parceiro, um pouco mais perto da rede
      if(first){ // 1º toque: como antes, no parceiro, um pouco mais perto da rede
        tx=clamp(to.x*.8+rnd(-.3,.3),-HW+.5,HW-.5);
        tz=team==='p'?clamp(to.z-1,2.5,7*F):clamp(to.z+1,-7*F,-2.5);
      }else{ // 2º toque: perto da rede na faixa do parceiro; de vez em quando um passe de segurança mais atrás
        tx=clamp((to.x*.5+to.hx*.5)*.9+rnd(-.4,.4),-HW+.5,HW-.5);
        const fz=Math.random()<.18?rnd(3.4,5):rnd(1.7,3);
        tz=team==='p'?fz:-fz;}
    }
    // PASSE: quanto melhor, mais perto da rede e mais preciso (o bom levantamento no futevôlei é colado na rede)
    {const ps=a10(pl).pas,sd=sideOf(pl);tz-=sd*(ps-5)*.14;tz=sd>0?Math.max(tz,1.2):Math.min(tz,-1.2);
     tx+=rnd(-1,1)*Math.max(0,.55-.05*ps);tz+=rnd(-1,1)*Math.max(0,.45-.04*ps)}
    if(!good&&first){const e=clamp((vin-8)/8,.25,1);tx+=rnd(-2.6,2.6)*e;tz+=rnd(-2.2,2.2)*e} // toque ruim: sai torta (muito torta só em bola forte; bola fácil desvia pouco)
    apex=Math.max(mv==='peito'?2.8:3.2,B.y+m.up);
    if(pl===P){const pw=P.cset>0?P.cset:.4;apex=Math.max(B.y+.7,2.4+3.4*pw);P.cset=0;P.csetOn=false} // FORÇA NO PASSE: toque rápido = passe baixo e rápido; segurando = passe alto (dá tempo do parceiro chegar)
  }else{
    if(pl===P&&mv==='shark'){pow=P.csh>0?P.csh:.55;P.csh=0;P.cshOn=false}
    ({tx,tz,apex,T}=atkTarget(team,mv,pl===P?pow:null,a));
    if(first){err+=1.1;apex+=.9;T*=1.5}            // devolveu de primeira: fraco e impreciso
    else if(S.touches===3&&good){apex-=.25;T*=.88}  // 3º toque: mais forte
    if(!good)T*=1.4;
    if(T)T*=atqMul(pl); // ATAQUE: mais força = bola mais rápida
    tx+=rnd(-1,1)*(.35+err);tz+=rnd(-1,1)*(.3+err*.8);
    if(team==='c'&&Math.random()<.07)tx=(HW+rnd(.3,1.1))*(Math.random()<.5?-1:1);
    // a defesa adversária erra a leitura de vez em quando
    let miss=pl===P&&!first&&good?.16:team==='p'?.07:.03;
    {const dv=TEAM[other(team)].reduce((a,o)=>a+a10(o).def,0)/2;miss*=(1+(a10(pl).atq-5)*.08)/(1+(dv-5)*.08)}
    for(const o of TEAM[other(team)]){o.ex=rnd(-.35,.35);o.ez=rnd(-.35,.35)}
    // LEITURA da CPU (quando você ataca): às vezes ela aposta errado se vem bola curta ou funda e demora para reagir
    if(team==='p')for(const o of TEAM.c){const pe=LEITURA[mv]||0,errou=Math.random()<pe,curto=mv==='pingo'||(mv==='shark'&&pow!=null&&pow<PINGO);
      o.reage=errou?S.clk+rnd(LEITURA.atraso[0],LEITURA.atraso[1]):0;o.lx=0;o.lz=errou?(curto?sideOf(o):-sideOf(o))*.35:0} // bola curta lida como funda: recua; funda lida como curta: adianta
    if(Math.random()<miss){const o=TEAM[other(team)][Math.random()*2|0];o.ex=rnd(1.4,2)*(Math.random()<.5?-1:1)}
  }
  Object.assign(B,T?shootT(B.x,B.y,B.z,tx,tz,T):shoot(B.x,B.y,B.z,tx,tz,apex));
  hud();
  if(ONL.meu(pl))ONL.toque(pl,mv,MOVES[mv].a,false);
}

function point(w,why){
  if(ONL.on&&!ONL.aplicando){
    if(S.state!=='play')return;
    // decide quem cuida da metade onde a bola parou (a falta de 4 toques, quem viu o 4º toque)
    const T=B.z>0?ONL.meuT:(ONL.meuT==='A'?'B':'A');
    if(why!=='4 toques'&&ONL.cuidaDe(T)!==ONL.papel)return; // senão espera o veredito do amigo (chega em instantes)
    ONL.manda({t:'ponto',W:w==='p'?ONL.meuT:(ONL.meuT==='A'?'B':'A'),why});
  }
  if(S.state!=='play')return;
  S.state='point';S.timer=1.9;B.live=false;
  if(w==='p')S.ps++;else S.cs++;
  // carreira: o ponto é seu quando foi a sua bola que caiu no campo adversário (de saque, é ace)
  if(typeof CST!=='undefined'&&CST&&w==='p'&&S.lastPl===P&&/caiu no campo/.test(why||'')){CST.pts++;if(S.lastMv==='saque')CST.aces++}
  cheer=2.2;
  if(S.server!==w){S.srv[w]^=1;S.server=w} // recuperou o saque: troca quem saca
  banner(w==='p'?'Ponto da sua dupla!':'Ponto '+(advN()==='CPU'?'da CPU':'do adversário'),why);
  hud();
}
function serveSetup(){
  S.rcv=null;S.state='serve';S.side=null;S.touches=0;S.lastPl=null;B.live=false;B.vx=B.vy=B.vz=0;
  for(const pl of ALL){pl.x=pl.hx;pl.z=sideOf(pl)*6*F;pl.vx=pl.vz=0;pl.swing=null;pl.animHold=false;pl.st=pl.stMax??1}P.pend=null;B.hold=false;
  const sv=server();sv.z=sideOf(sv)*(HL+.8);sv.x=sv.hx*.6;
  S.timer=1.4;hud();
  if(sv===P)banner('Seu saque','Segure '+nomeTecla(TEC.shark)+' (força) e solte para sacar · '+nomeTecla(TEC.left)+'/'+nomeTecla(TEC.right)+' mira',2.4);
}
// alvo do seu saque: A/D escolhe o lado (sem tecla = meio); a força escolhe a profundidade (fraco = curto, forte = fundo; cheio demais sai)
function alvoSaque(pow){const a=aim(),p=pow==null?.55:pow;
  return{x:a.ax*3*F,z:-F*(p<=.9?3.3+p/.9*4.9:9.6)}}
function serve(pl,pow){
  S.state='play';S.side=pl.team;S.touches=1;S.lastPl=pl;S.lastMv='saque';B.live=true;pl.cd=.3;thump(150);
  let tx,tz;
  if(pl===P){
    const t=alvoSaque(pow);tx=clamp(t.x+rnd(-.5,.5),-HW+.4,HW-.4);tz=t.z+rnd(-.4,.4);
  }else{tx=rnd(-3.8,3.8)*F;tz=-sideOf(pl)*rnd(3,8.3)*F}
  for(const o of TEAM[other(pl.team)]){o.ex=rnd(-.4,.4);o.ez=rnd(-.4,.4)}
  Object.assign(B,shoot(B.x,B.y,B.z,tx,tz,4.3));
  hud();
  if(ONL.meu(pl))ONL.toque(pl,'saque','pe',true);
}
function press(a,pow){
  if(S.state==='serve'&&server()===P){if(a!=='set'&&!P.swing)startSwing(P,{serve:true,an:'pe',pow});return}
  P.pend=a;P.pow=pow;P.pendT=1;
}
// cabeçada: segurar carrega a força, soltar executa
const meuSaque=()=>S.state==='serve'&&server()===P&&!P.swing;
function chargeStart(){if(S.state==='play'||(S.state==='serve'&&server()===P))P.charge=.001}
function chargeEnd(){if(P.charge>0){const pw=Math.min(P.charge,1);P.charge=0;press('cab',pw)}}
