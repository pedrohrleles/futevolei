// Animação, movimento, CPU e o passo da física (step)
// (parte 21 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

// animação dos bonecos
function animate(p,dt){
  const m=p.m,sp=Math.hypot(p.vx,p.vz);p.phase+=dt*sp*2.4;
  const sw=Math.sin(p.phase)*Math.min(1,sp/3)*.7;
  let lL=sw,lR=-sw,aL=-sw*.8,aR=sw*.8,jump=0,lean=0;
  if(p.act>0){
    const s=Math.sin((1-p.act/.35)*Math.PI),a=p.anim;
    if(a==='pe'){lR=-1.5*s;aL=-.7*s;aR=.7*s}
    else if(a==='chapa'){lR=-.9*s;lL=.15*s;lean=-.15*s;aL=-.9*s;aR=.9*s}
    else if(a==='shark'){jump=.6*s;lR=-2.4*s;lL=.4*s;lean=-.4*s;aL=-1.3*s;aR=1.3*s}
    else if(a==='peito'){lean=-.45*s;aL=aR=-1.1*s}
    else{jump=.45*s;lean=.3*s;aL=aR=.5*s}
    p.act-=dt;
  }
  if(p.rig){
    p.actT=(p.actN||0)!==p.jN?0:(p.actT||0)+dt;p.jN=p.actN||0;
    // altura do pulo pelo tempo da PRÓPRIA animação (se ela segura no contato, o pulo segura junto)
    const ac=CLIPS[p.anim]&&p.rig.acts[p.anim],alvo=jumpAt(p.anim,ac?ac.time:(p.actT||0)*(p.animSpeed||1));
    // nunca "teleporta" para o chão: se a jogada mudar no ar, o corpo cai com gravidade
    if(alvo>=(p.jh||0)){p.jh=alvo;p.jv=0}else{p.jv=(p.jv||0)-25*dt;p.jh=Math.max(alvo,p.jh+p.jv*dt)}
    return rigAnimate(p,dt,p.jh);
  }
  m.legL.rotation.x=lL;m.legR.rotation.x=lR;m.armL.rotation.x=aL;m.armR.rotation.x=aR;m.up.rotation.x=lean;
  m.g.position.set(p.x,jump,p.z);
}
function moveTo(p,tx,tz,speed,dt){if(caido(p)){p.vx*=.8;p.vz*=.8;return}speed*=folego(p);
  const dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);
  const s=d>.05?Math.min(speed,d*6):0;
  const tvx=d>.05?dx/d*s:0,tvz=d>.05?dz/d*s:0,k=Math.min(1,dt*12);
  p.vx+=(tvx-p.vx)*k;p.vz+=(tvz-p.vz)*k;p.x+=p.vx*dt;p.z+=p.vz*dt;
}

// quem da dupla vai na bola
function receiver(team,pr){
  const [a,b]=TEAM[team];
  if(blocked(a))return b;if(blocked(b))return a;
  if(team==='p')return P.locked||dist(Q,pr)>dist(P,pr)-.3?P:Q;
  // CPU: decide UMA vez por bola quem vai (antes, com a bola no meio, os dois ficavam trocando e ninguém ia)
  const key=S.hitT+':'+S.side+':'+S.touches;if(S.rcv&&S.rcv.key===key&&S.rcv.team===team)return S.rcv.pl;
  const pl=dist(a,pr)<=dist(b,pr)?a:b;S.rcv={key,team,pl};return pl;
}
// CPU no ataque: escolhe o tipo pela posição de quem defende (vocês lá atrás = pingo; perto da rede = fundo; às vezes shark)
const IA={pingoAtras:.6,fundoPerto:.65,shark:.2,defZ:4*F,defX:.55}; // defZ: distância da rede em que a CPU espera o seu ataque; defX: quanto abre para os lados (1 = posição normal)
function cpuEscolheAtaque(pl){
  const zs=TEAM.p.map(o=>o.z),near=Math.min(...zs),far=Math.max(...zs),r=Math.random(),cans=(pl.st??1)<.25;
  if(!cans&&r<IA.shark)return 'shark';
  if(near>5*F)return Math.random()<IA.pingoAtras?'pingo':'fundo';   // os dois lá atrás: larga curto
  if(far<4.5*F)return Math.random()<IA.fundoPerto?'fundo':'pingo'; // os dois perto da rede: bola funda
  return Math.random()<.5?'pingo':'fundo';
}
// decisão de um jogador da CPU (parceiro ou adversário) ao tocar
const SETS=['chapa','peito','cabeca'],ATKS=['shark','pingo','fundo'];
function aiCands(pl){
  const t=S.side===pl.team?S.touches:0;
  if(t>=2)return (pl.st??1)<.25?ATKS.filter(m=>m!=='shark'):ATKS;
  if(pl.team==='p')return SETS; // seu parceiro sempre levanta para você finalizar
  // recepção de SAQUE: sempre domina/levanta (nada de devolver de primeira, e muito menos de shark)
  if(t===0&&S.lastMv==='saque')return SETS;
  // a decisão (levantar ou devolver direto) é sorteada UMA vez por bola. Antes a chave não mudava de um ponto para o outro:
  // se o sorteio desse "devolver", a CPU tentava devolver todos os seus saques seguidos (e errava)
  const key=S.side+S.touches+':'+S.hitT;
  if(pl.plan==null||pl.planKey!==key){pl.planKey=key;pl.plan=Math.random()<(t===0?.12:.6)}
  return pl.plan?((pl.st??1)<.25||t===0?ATKS.filter(m=>m!=='shark'):ATKS):SETS; // de primeira, nunca shark
}
function ai(pl,dt){
  const s=sideOf(pl);
  let tx=pl.hx,tz=s*5.5*F;
  // defesa da CPU: com a bola do lado de vocês, ela adianta para o meio da quadra (alcança o pingo; o fundo fica mais difícil)
  if(pl.team==='c'&&S.state==='play'&&S.side==='p'){tz=s*IA.defZ;tx=pl.hx*IA.defX}
  if(S.state==='serve'){tx=pl.x;tz=pl.z;if(server()===pl)tz=s*(HL+.8)}
  else if(S.state==='play'&&B.live&&(B.z*s>0||B.vz*s>0)){
    const pr=predict(1.05);
    if(pr&&pr.z*s>.3){
      if(receiver(pl.team,pr)===pl){tx=pr.x+pl.ex;tz=pr.z+pl.ez+s*.15;pl.recv=true}
      else{tz=s*4.5*F;tx=clamp(pr.x>0?pr.x-3*F:pr.x+3*F,-3.5*F,3.5*F)} // abre espaço para o parceiro
    }
  }
  if(pl.team==='c'&&S.state==='play'&&S.clk<(pl.reage||0)&&!pl.swing){tx=pl.x+(pl.lx||0);tz=pl.z+(pl.lz||0)} // leu a jogada errado: dá um passo para o lado errado antes de reagir
  const sw=pl.swing;
  if(sw&&!sw.serve){const bp=ballAt(Math.max(0,sw.tc-sw.t)),o=worldOff(pl,sw.an);tx=bp.x-o.x;tz=bp.z-o.z} // ajeita o corpo para a bola
  moveTo(pl,tx,tz,sw?6:pl.team==='p'?5.6:5.3,dt);
  pl.x=clamp(pl.x,-HW-2.5,HW+2.5);pl.z=s>0?clamp(pl.z,.5,HL+3):clamp(pl.z,-HL-3,-.5);
  if(S.state==='play'&&livre(pl)&&pl.cd<=0&&B.live&&!blocked(pl)&&!(pl===Q&&(P.locked||P.swing))&&(B.z*s>0||B.vz*s>0)){
    const pr=predict(1.05);
    const land=predict(R),fora=S.side!==pl.team&&land&&(Math.abs(land.x)>HW+.5||Math.abs(land.z)>HL+.5); // bola que vai sair: deixa passar
    if(pr&&!fora&&!(mate(pl).swing&&!mate(pl).swing.serve)&&receiver(pl.team,pr)===pl&&!(pl.team==='c'&&S.clk<(pl.reage||0))){
      const cands=aiCands(pl);let pn=null,espera=false;
      if(pl.team==='c'&&cands===ATKS||pl.team==='c'&&cands.every(m=>ATKS.includes(m))){ // ataque da CPU: tenta primeiro o tipo escolhido
        const k=S.side+':'+S.touches+':'+S.hitT;if(pl.atkKey!==k){pl.atkKey=k;pl.atk=cpuEscolheAtaque(pl)}
        if(cands.includes(pl.atk)){pn=plan(pl,[pl.atk]);
          // a bola ainda está alta demais para esse ataque (o pingo toca mais baixo que o fundo): espera ela descer, sem trocar de ataque
          if(!pn){const an=MOVES[pl.atk].a,c=CONTACT[an],bp=ballAt(c.tc);if(bp.y>worldOff(pl,an).y+jumpAt(an,c.tc)+.15)espera=true}}}
      if(!pn&&!espera)pn=plan(pl,cands);
      if(pn)startSwing(pl,{mv:pn.mv,an:pn.an})}
  }
  if(S.state==='serve'&&server()===pl&&!pl.swing&&(S.timer-=dt)<=0)startSwing(pl,{serve:true,an:'pe'});
}

function step(dt){
  S.clk=(S.clk||0)+dt;
  if(S.state==='play')for(const pl of ALL){const sp=Math.hypot(pl.vx,pl.vz);if(pl.st==null)pl.st=1;
    pl.st=clamp(pl.st+(sp>2.5?-.07*sp/6*folMul(pl)*(TR.on&&TR.ex==='fol'?1.5:1):sp<1?.025:0)*dt,0,pl.stMax??1)} // correr cansa; parado respira
  {const jg=S.state==='play'||S.state==='serve'||S.state==='point',e=$('stam');e.style.display=jg?'block':'none';$('hud').style.display=jg&&!TR.on?'block':'none';if(jg){S.tempo=(S.tempo||0)+dt;const sg=S.tempo|0,tx=String(sg/60|0).padStart(2,'0')+':'+String(sg%60).padStart(2,'0');if(tx!==S.relTx){S.relTx=tx;$('relogio').textContent=tx}}
   const v=P.st==null?1:P.st,f=$('stamf');f.style.width=(v*100)+'%';f.style.background=v>.5?'#2fbf71':v>.25?'#ffd23f':'#ff5a36'}
  for(const pl of ALL)pl.cd-=dt;
  if(bannerT>0){bannerT-=dt;if(bannerT<=0)$('banner').classList.remove('on')}
  // trava na bola: dentro do círculo e com a bola chegando, o boneco se posiciona sozinho e WASD vira mira
  // online: se a CPU está jogando por mim (fiquei parado / minimizei), o meu boneco vem pela rede, de quem cuida dele agora
  const euP=!ONL.on||ONL.meu(P);
  let lp=null,locked=false;
  if(euP&&S.state==='play'&&B.live&&(B.z>0||B.vz>0)&&P.cd<=0&&!blocked(P)){
    lp=predict(1)||predict(.45);
    locked=!!lp&&lp.z>.3&&lp.t<.75&&Math.hypot(lp.x-P.x,lp.z-P.z)<1.1;
  }
  if(locked&&!P.locked)for(const d of['up','down','left','right'])if(K[d])stale[d]=true;
  if(!locked)for(const d in stale)delete stale[d];
  P.locked=locked;
  if(P.charge>0)P.charge=Math.min(1,P.charge+dt/(S.state==='serve'?.9:.5)); // barra cheia em meio segundo
  if(P.csetOn&&P.cset>0){P.cset=Math.min(1,P.cset+dt/.7);P.csetT=1.2} // passe: segurar J deixa a bola mais alta (cheio em 0,7 s)
  else if(P.cset>0&&(P.csetT-=dt)<=0)P.cset=0;
  if(P.cshOn&&P.csh>0){P.csh=Math.min(1,P.csh+dt/.7);P.cshT=1.2} // shark: barra cheia em 0,7 s
  else if(P.csh>0&&(P.cshT-=dt)<=0)P.csh=0;
  if(!euP){P.pend=null;P.charge=0}
  else if(caido(P)||(P.swing&&(P.swing.v0!=null||P.swing.corpo))){P.vx*=.8;P.vz*=.8} // no movimento: o corpo vai sozinho até a bola // no instante do contato o corpo para: a bola vem até ele
  else if(locked)moveTo(P,lp.x,lp.z+.15,7,dt);
  else if(S.state==='play'||S.state==='point'){
    let mx=(K.right?1:0)-(K.left?1:0),mz=(K.down?1:0)-(K.up?1:0);const l=Math.hypot(mx,mz)||1;
    const k=Math.min(1,dt*14),vm=6.2*folego(P);P.vx+=(mx/l*vm-P.vx)*k;P.vz+=(mz/l*vm-P.vz)*k;
    P.x+=P.vx*dt;P.z+=P.vz*dt;
  }else{P.vx*=.8;P.vz*=.8}
  if(euP){P.x=clamp(P.x,-HW-2.5,HW+2.5);P.z=clamp(P.z,.5,HL+3)}
  if(euP&&S.state==='serve'&&server()===P){P.z=HL+.8;P.x=P.hx*.6;P.vx=P.vz=0} // saque travado no seu lado
  if(vitrine()&&S.state!=='edit'&&S.state!=='copa'){P.x=0;P.z=6*F;P.vx=P.vz=0;if(P.swing)P.swing=null}
  // SAQUE: 10 s para sacar; nos 3 últimos aparece a contagem e, no zero, sai sozinho (com a força que estiver carregada)
  if(euP&&S.state==='serve'&&server()===P&&!P.swing&&!TR.on&&!vitrine()&&S.saqueT!=null){S.saqueT-=dt;const n=Math.ceil(S.saqueT);
    if(n<=3&&n>0&&n!==S.saqueAv){S.saqueAv=n;popPart('Saque automático em '+n)}
    if(S.saqueT<=0){S.saqueT=null;const pw=P.charge>0?Math.min(P.charge,1):.55;P.charge=0;startSwing(P,{serve:true,an:'pe',pow:pw})}}
  if(P.pend&&!P.swing){
    const ok=livre(P),pode=ok&&S.state==='play'&&B.live&&P.cd<=0&&!blocked(P);let pn=pode?planBox(P,P.pend,P.pow):null;
    // C (cabeçada) com a bola já baixa e caindo: não dá mais de cabeça, então vai de CHAPA para o outro lado —
    // um ataque ruim, com a bola bem alta (dá tempo do adversário chegar)
    // a cabeça sempre tem prioridade: só vai de chapa quando a bola, caindo, já está ABAIXO da altura mais baixa em que
    // ainda dá para cabecear (a altura da cabeça menos a folga do toque) — aí não tem mais como ir de cabeça
    if(!pn&&pode&&P.pend==='cab'&&B.vy<=0&&B.y<Math.min(worldOff(P,'pingo').y,worldOff(P,'fundo').y)-.45){const ch=planBox(P,'set');pn=ch&&ch.mv==='chapa'?{...ch,lob:true}:chapaDeAtaque(P)}
    // chapa às pressas com a bola já colada no pé (ela ia bater no chão antes do quadro do contato): o toque sai na hora
    if(pn&&pn.lob&&pn.tc<=.12){const o=worldOff(P,'chapa');if(Math.hypot(B.x-P.x-o.x,B.z-P.z-o.z)<.9&&B.y<o.y+.9){
      startSwing(P,{...pn,whiff:true,pow:P.pow});B.y=Math.max(B.y,R+.02);hit(P,'chapa',P.pow,false,true);P.pend=null;pn=null}}
    if(pn){startSwing(P,{...pn,pow:P.pow});P.pend=null;if(Q.swing&&!Q.swing.serve){Q.swing=null;Q.animHold=false;Q.actN=(Q.actN||0)+1;Q.anim='idle'}}
    else if((P.pendT-=dt)<=0){ // não deu tempo: faz o movimento mesmo assim, e erra
      if(ok&&S.state==='play'&&B.live&&dist(P,B)<3.5){const mv=P.pend==='set'?autoSet():P.pend==='cab'?headMv(P.pow):'shark';startSwing(P,{mv,an:MOVES[mv].a,whiff:true});popPart('Fora do tempo!')}
      P.pend=null;
    }
  }
  if(S.state!=='menu'&&S.state!=='edit'&&!TR.on)for(const pl of[Q,C1,C2])if(!ONL.on||ONL.meu(pl))ai(pl,dt);
  if(ONL.on)ONL.tick(dt);
  if(TR.on){for(const pl of[Q,C1,C2]){pl.vx*=.8;pl.vz*=.8}treinoTick(dt)}
  fantasmaTick(dt);
  // saque: bola no pé de quem saca
  if(S.state==='serve'){const sv=server(),o=worldOff(sv,'pe');B.x=sv.x+o.x;B.z=sv.z+o.z;B.y=R}
  // bola
  if(S.state==='play'||S.state==='point'){
    const n=3,h=dt/n;
    for(let i=0;i<n;i++){
      if(bolaPasso(B,h))thump(70); // física no núcleo: gravidade (menos na reta final até o corpo), movimento e rede
      if(TR.on&&B.live&&(B.y<=R||Math.abs(B.x)>HW+7||Math.abs(B.z)>HL+7)){treinoQueda(B.x,B.z);B.vx*=.3;B.vz*=.3}
      if(B.live&&bolaLonge(B)){ // foi parar na arquibancada
        B.live=false;B.hold=false;const lost=S.lastPl?S.lastPl.team:'c';point(other(lost),lost==='p'?'A bola da sua dupla saiu':'A bola da CPU saiu');
        B.vx*=.2;B.vz*=.2;
      }
      if(B.y<=R){
        B.y=R;
        if(B.live){
          B.live=false;
          const inside=noCampo(B);
          if(inside){const lost=B.z>0?'p':'c';point(other(lost),lost==='p'?'A bola caiu no seu campo':'A bola caiu no campo da CPU')}
          else{const lost=S.lastPl?S.lastPl.team:'c';point(other(lost),lost==='p'?'A bola da sua dupla saiu':'A bola da CPU saiu')}
        }
        quica(B);
      }
    }
  }
  if(S.state==='point'&&(S.timer-=dt)<=0){
    if(S.ps>=WIN||S.cs>=WIN){
      if(TOR_.on){S.state='over';torneioFim()}else if(CR.jogo){S.state='over';carreiraFim()}else{
      S.state='over';
      if(ONL.on)fimPartidaOnline();
      else{const r=recompensa(S.ps,S.cs,null,'rapida'),pl=plcAtual($('nps').textContent,$('ncs').textContent);
        telaFim({tipo:'Partida rápida',tit:S.ps>S.cs?'Vitória!':'Derrota',ok:S.ps>S.cs,plc:pl,stats:[['Tempo de jogo',mmss(S.tempo||0)],['Saldo',(S.ps-S.cs>0?'+':'')+(S.ps-S.cs)],['Pontos feitos',S.ps]],r,btns:[['Jogar de novo',()=>start()],['Continuar',()=>noLobby(),true]]})}}
    }else serveSetup();
  }
  for(const pl of ALL)animate(pl,dt);
  crowdTick(dt,performance.now()/1000);torcidaTick(dt);musicaTick();
  // contato: no quadro certo da animação, a bola sai da parte do corpo (se ela estiver ali)
  B.hold=false; // "sem gravidade" só enquanto alguém está de fato puxando a bola para o corpo (senão ela voava reto para longe)
  for(const pl of ALL){
    const sw=pl.swing;if(!sw)continue;sw.t+=dt;
    if(ONL.on&&!ONL.meu(pl)){ // jogada do amigo: a animação e a bola "indo" até ele; o toque em si vem pela rede
      const rem=sw.tc-sw.t;
      if(!sw.semBola&&!sw.solto&&rem>-.3&&rem<.5&&S.state==='play'&&B.live&&contactPoint(pl,sw.an).distanceTo(new THREE.Vector3(B.x,B.y,B.z))<3)puxaBola(pl,sw,rem,dt);
      // igual na tela dele: no quadro do contato o movimento "segura" até a bola encostar (o toque dele chega pela rede)
      if(sw.t>=sw.tc&&!sw.solto&&!sw.semBola&&sw.t<sw.tc+.35)pl.animHold=true;
      else if(sw.t>=sw.tc){pl.swing=null;pl.animHold=false}
      continue}
    const rem=sw.tc-sw.t;
    {const livreB=rem>-.3&&rem<.5&&!sw.serve&&!sw.whiff&&S.state==='play'&&B.live&&!(S.lastPl&&S.lastPl!==pl&&S.clk-(S.hitT||-9)<.4);
     if(livreB&&rem>0&&rem<.6)corpoAteBola(pl,sw,rem,dt); // o corpo vai até a bola desde o começo do movimento
     if(livreB&&inBox(pl,B,1.5)&&!sw.lob)puxaBola(pl,sw,rem,dt); // (a chapa às pressas não puxa a bola: puxar para o pé, rente ao chão, fazia ela cair antes)
     // seu ataque de cabeça (C) chegou tarde e a bola passou da cabeça: se ela ainda vai descer na altura da chapa
     // perto de você, vira a CHAPA para o outro lado (fraca e alta). Se passar até da chapa, aí sim "Passou!"
     if(pl===P&&sw.passou&&!sw.lob&&(sw.mv==='pingo'||sw.mv==='fundo')&&B.live&&S.state==='play'){const ch=chapaDeAtaque(P);if(ch){startSwing(P,{...ch,pow:sw.pow});continue}}}
    if(sw.t<sw.tc)continue;
    if(!sw.serve&&!sw.whiff&&!sw.passou&&sw.v0!=null&&S.state==='play'&&B.live&&sw.t<sw.tc+.3&&
       contactPoint(pl,sw.an).distanceTo(new THREE.Vector3(B.x,B.y,B.z))>.12){pl.animHold=true;continue} // espera a bola encostar
    pl.animHold=false;
    pl.swing=null;B.hold=false;
    if(sw.serve){if(S.state==='serve'&&server()===pl)serve(pl,sw.pow);continue}
    if(sw.whiff||S.state!=='play'||!B.live)continue;
    const cp=contactPoint(pl,sw.an),y0=B.y;
    let junto=cp.distanceTo(new THREE.Vector3(B.x,B.y,B.z))<(sw.passou?.35:.85); // a bola chegou no corpo (se já tinha passado: só se ainda estiver encostando)
    // chapa "de ataque" (bola baixa, feita às pressas): vale se a bola está na frente do pé, na altura da chapa
    // (a pose acelerada ainda não chegou no quadro do contato, então não dá para medir pelo osso)
    if(sw.lob&&!junto){const o=worldOff(pl,'chapa');junto=Math.hypot(B.x-pl.x-o.x,B.z-pl.z-o.z)<1&&B.y<o.y+.9}
    const recente=S.lastPl&&S.lastPl!==pl&&S.clk-(S.hitT||-9)<.4;            // outro acabou de tocar nela
    if(junto&&!recente&&inBox(pl,B,1.5)&&!blocked(pl)){if(cp.distanceTo(new THREE.Vector3(B.x,B.y,B.z))<.35){const o=ONL.boff;o.x+=B.x-cp.x;o.y+=B.y-cp.y;o.z+=B.z-cp.z;ONL.boffK=Math.min(ONL.boffK||22,22);B.x=cp.x;B.y=cp.y;B.z=cp.z}/* encaixa no corpo, mas o desenho da bola desliza até lá */B.y=Math.max(B.y,R+.02);hit(pl,sw.mv,sw.pow,fits(MOVES[sw.mv],Math.max(y0,cp.y-.3)),sw.lob)}
    else if(sw.v0!=null&&!sw.passou&&!recente&&cp.distanceTo(new THREE.Vector3(B.x,B.y,B.z))<.6){B.y=Math.max(B.y,R+.02);hit(pl,sw.mv,sw.pow,false,sw.lob)} // a bola já tinha sido desviada pelo corpo dele: é toque dele (ruim)
    else if(pl===P){const ch=!sw.lob&&(sw.mv==='pingo'||sw.mv==='fundo')&&B.live&&S.state==='play'?chapaDeAtaque(P):null; // passou da cabeça: ainda dá de chapa?
      if(ch)startSwing(P,{...ch,pow:sw.pow});else popPart('Passou!')}
  }
  you.position.y=(P.rig?2.25:2.3)+Math.sin(performance.now()/250)*.06;you.visible=!vitrine();
  {const o=ONL.boff,k=Math.exp(-dt*(ONL.boffK||22));o.x*=k;if(Math.hypot(o.x,o.y,o.z)<.01)ONL.boffK=22;o.y*=k;o.z*=k;ballM.position.set(B.x+o.x,Math.max(R,B.y+o.y),B.z+o.z)}ballM.rotation.x+=B.vz*dt/R;ballM.rotation.z-=B.vx*dt/R;
  blob.position.set(B.x,.015,B.z);blob.material.opacity=clamp(.35-B.y*.04,.08,.35);
  // onde a bola vai cair: só quando ela vai cair no SEU lado — ataque/saque do adversário ou bola indo para o seu parceiro.
  // Os toques deles entre eles e a sua bola indo para o outro lado não mostram nada (no treino, sempre aparece)
  let pr=B.live?predict(R):null;if(pr&&!TR.on&&pr.z<=0)pr=null;mark.visible=!!pr;if(pr)mark.position.set(pr.x,.02,pr.z);
  if(meuSaque()&&TR.on){const t=alvoSaque(P.charge>0?P.charge:null);mark.visible=true;mark.position.set(clamp(t.x,-HW-1,HW+1),.02,t.z)}
  mark.material.color.setHex(locked?0x2fdf6a:0xff4a26).convertSRGBToLinear();
  // marcadores de mira (amarelo = levantada, coral = ataque): só no modo treino
  setMk.visible=atkMk.visible=locked&&TR.on;
  if(locked&&TR.on){
    const a=aim(),st=setTarget(a),pc=P.charge>0?P.charge:null;
    const at=atkTarget('p',pc!=null?headMv(pc):'shark',pc,a);
    setMk.position.set(st.tx,.03,st.tz);atkMk.position.set(at.tx,.03,at.tz);
  }
  const cs=P.csetOn&&P.cset>0&&S.state==='play'?P.cset:P.cshOn&&P.csh>0&&S.state==='play'?P.csh:0,cv=P.charge>0?P.charge:cs; // a barra só aparece enquanto o botão está apertado
  $('pow').style.display=cv>0?'block':'none';
  if(cv>0)$('powf').style.width=((1-cv)*100)+'%';
  // câmera atrás do seu campo
  if(vitrine()){
    const mob=innerWidth<700,k=Math.min(1,dt*4),dz=S.state==='copa'?3.3:4.1;
    cam.position.x+=(P.x-cam.position.x)*k;cam.position.y+=(1.45-cam.position.y)*k;cam.position.z+=(P.z+dz-cam.position.z)*k;
    cam.lookAt(P.x+(mob?0:(S.state==='menu'||S.state==='over')?1.25:.85),mob?.7:1.05,P.z); // de frente para a quadra: atrás do jogador aparecem a rede, a arquibancada e o telão
  }else{
    // TESTE câmera mais perto (antes: altura 8,4, distância HL+9,8, olhando para (x*.22, .6, -3))
    const cx=P.x*.45,k=Math.min(1,dt*3);cam.position.x+=(cx-cam.position.x)*k;cam.position.y+=(CAM.y-cam.position.y)*k;cam.position.z+=(HL+CAM.d-cam.position.z)*k;
    cam.lookAt(P.x*.28,CAM.ly,CAM.lz);
  }
}
