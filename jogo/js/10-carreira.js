// Carreira: Brasileirão, calendário, tabela, energia, entrosamento e a central
// (parte 10 de 22 do jogo; os arquivos de js/ são carregados em ordem pelo index.html)

// ===== CARREIRA (fase 1): Brasileirão em turno único com os 12 clubes; um jogo a cada 3 dias (jogo → descanso → treino) =====
// CAR fica salvo no navegador; CR guarda o que está acontecendo agora (partida ou treino da carreira em andamento)
const CAR_KEY='futevolei.carreira.v1',RODADAS=11;
const ENERGIA={jogo:-30,treino:-15,descanso:40,folga:10};
let CAR=null;try{const v=JSON.parse(localStorage.getItem(CAR_KEY)||'null');if(v&&v.rod&&v.tab)CAR=v}catch(e){}
const carSalva=()=>{try{localStorage.setItem(CAR_KEY,JSON.stringify(CAR))}catch(e){}};
const carRod=()=>Math.floor((CAR.dia-1)/3);              // rodada atual (0 a 10)
const carTipo=d=>['jogo','descanso','treino'][((d??CAR.dia)-1)%3];
const carMeuJogo=(r=carRod())=>CAR.rod[r]&&CAR.rod[r].find(j=>j.a===CAR.clube||j.b===CAR.clube);
const carAdv=j=>j.a===CAR.clube?j.b:j.a;
// tabela: um sorteio novo a cada temporada (método do círculo: todos se enfrentam uma vez em 11 rodadas)
function carCalendario(){
  let t=CLUBES.map((_,i)=>i);for(let i=t.length-1;i>0;i--){const k=Math.random()*(i+1)|0;[t[i],t[k]]=[t[k],t[i]]}
  const rod=[];for(let r=0;r<RODADAS;r++){const js=[];for(let i=0;i<6;i++)js.push({a:t[i],b:t[11-i],pa:null,pb:null});rod.push(js);t=[t[0],t[11],...t.slice(1,11)]}
  return rod;
}
function carNova(clube,manterParceiro){
  const ent=manterParceiro&&CAR&&CAR.clube===clube?CAR.ent:20,temp=CAR?(CAR.temp||1)+(CAR.fim?1:0):1;
  CAR={clube,temp,dia:1,energia:100,ent,rod:carCalendario(),tab:CLUBES.map(()=>({j:0,v:0,d:0,pp:0,pc:0,pts:0})),fim:false,premio:null,titulos:(CAR&&CAR.titulos)||0};
  carSalva();carCard();
}
function carRegistra(j,pa,pb){
  j.pa=pa;j.pb=pb;const A=CAR.tab[j.a],B=CAR.tab[j.b];
  A.j++;B.j++;A.pp+=pa;A.pc+=pb;B.pp+=pb;B.pc+=pa;
  if(pa>pb){A.v++;B.d++;A.pts+=3}else{B.v++;A.d++;B.pts+=3}
}
// simulação pela força: quanto maior a diferença, mais chance de vencer e mais folgado o placar
const carPVence=(fa,fb)=>1/(1+Math.pow(10,(fb-fa)/12));
function carPlacar(fa,fb){const p=carPVence(fa,fb),aVence=Math.random()<p,perto=1-Math.abs(p-.5)*1.4;
  const perd=Math.max(0,Math.min(WIN-1,Math.round((WIN-1)*perto*(.35+Math.random()*.75))));return aVence?[WIN,perd]:[perd,WIN]}
// a sua dupla: metade o clube, metade você (geral + 25 deixa na mesma escala), e ainda o entrosamento e a energia
const carMinhaForca=()=>CLUBES[CAR.clube].f*.5+(geral(PERFIL.atr)+25)*.5+(CAR.ent-50)*.06+(CAR.energia-60)*.05;
const carForca=t=>t===CAR.clube?carMinhaForca():CLUBES[t].f;
function carSimulaResto(r){for(const j of CAR.rod[r])if(j.pa==null){const [a,b]=carPlacar(carForca(j.a),carForca(j.b));carRegistra(j,a,b)}}
function carClassif(){return CLUBES.map((_,i)=>i).sort((x,y)=>{const a=CAR.tab[x],b=CAR.tab[y];
  return b.pts-a.pts||b.v-a.v||(b.pp-b.pc)-(a.pp-a.pc)||b.pp-a.pp||CLUBES[y].f-CLUBES[x].f})}
const carPos=()=>carClassif().indexOf(CAR.clube)+1;
// energia e entrosamento depois do jogo; e passa para o dia seguinte (ou fecha a temporada)
function carDepoisDoJogo(venceu){
  CAR.energia=clamp(CAR.energia+ENERGIA.jogo,0,100);CAR.ent=clamp(CAR.ent+(venceu?8:5),0,100);
  carSimulaResto(carRod());
  if(carRod()>=RODADAS-1)carFechaTemporada();else CAR.dia++;
  carSalva();carCard();
}
function carFechaTemporada(){
  const pos=carPos();CAR.fim=true;CAR.pos=pos;
  const pr=pos===1?{nome:'Campeão brasileiro',xp:300,moedas:300}:pos<=4?{nome:pos+'º lugar no Brasileirão',xp:150,moedas:120}:{nome:pos+'º lugar no Brasileirão',xp:50,moedas:40};
  if(pos===1)CAR.titulos=(CAR.titulos||0)+1;
  PERFIL.xp+=pr.xp;PERFIL.moedas+=pr.moedas;let subiu=0;
  while(PERFIL.xp>=xpNivel(PERFIL.nivel)){PERFIL.xp-=xpNivel(PERFIL.nivel);PERFIL.nivel++;PERFIL.pontos++;subiu++}
  salvaPerfil();perfilLobby();CAR.premio={...pr,subiu};
}
// ---- partida de verdade: uniformes dos dois clubes, escudo no peito, fôlego pela energia, parceiro pelo entrosamento ----
function carUniformes(adv){
  const me=CLUBES[CAR.clube],ad=adv!=null?CLUBES[adv]:null;
  const L=(base,cam,ber,esc)=>({...base,camisa:cam,bermuda:ber,esc});
  applyLook(P,L(myLook,me.cam,me.ber,ESC_CLUBE(CAR.clube)));applyLook(Q,L(LOOK.Q,me.cam,me.ber,ESC_CLUBE(CAR.clube)));
  if(ad){const [c2,b2]=parecido(me.cam,ad.cam)?ad.alt:[ad.cam,ad.ber];
    applyLook(C1,L(LOOK.C1,c2,b2,ESC_CLUBE(adv)));applyLook(C2,L(LOOK.C2,c2,b2,ESC_CLUBE(adv)));
    $('nps').textContent=me.sig;$('ncs').textContent=ad.sig}
}
function carAtributos(adv){
  const e=CAR.ent;Q.atr={pas:Math.round(40+e*.4),atq:Math.round(50+e*.15),def:Math.round(50+e*.15),fol:50};
  const b=CLUBES[adv].f-25;C1.atr={atq:b+2,def:b,pas:b,fol:b};C2.atr={atq:b,def:b+2,pas:b,fol:b};
  P.stMax=.55+.45*CAR.energia/100;
}
function carLimpa(){delete Q.atr;delete C1.atr;delete C2.atr;delete P.stMax;uniformesNormais()}
function carreiraJogar(){
  const j=carMeuJogo();CR.adv=carAdv(j);CR.jogo=true;carUniformes(CR.adv);carAtributos(CR.adv);
  $('torneio').classList.add('off');start();
}
function carreiraFim(){
  const j=carMeuJogo(),souA=j.a===CAR.clube,venceu=S.ps>S.cs,adv=CR.adv,rodada=carRod()+1;
  carRegistra(j,souA?S.ps:S.cs,souA?S.cs:S.ps);CR.jogo=false;carLimpa();
  const r=recompensa(S.ps,S.cs);carDepoisDoJogo(venceu);
  const msg=(venceu?'Vitória! ':'Derrota. ')+CLUBES[CAR.clube].sig+' '+S.ps+' x '+S.cs+' '+CLUBES[adv].sig+'  ·  +'+r.xp+' XP  ·  +'+r.moedas+' moedas';
  telaFim({tipo:'Brasileirão · Rodada '+rodada+' de '+RODADAS,tit:venceu?'Vitória!':'Derrota',ok:venceu,
    plc:{a:CLUBES[CAR.clube].nome,b:CLUBES[adv].nome,pa:S.ps,pb:S.cs,ia:escImgC(ESC_CLUBE(CAR.clube)),ib:escImgC(ESC_CLUBE(adv))},r,btns:[['Continuar',()=>carreiraCentral(msg),true]]});
}
function carreiraSimular(){
  const j=carMeuJogo(),adv=carAdv(j),[a,b]=carPlacar(carMinhaForca(),CLUBES[adv].f),venceu=a>b;
  carRegistra(j,j.a===CAR.clube?a:b,j.a===CAR.clube?b:a);
  const xp=10+(venceu?20:0),moedas=5+(venceu?15:0);PERFIL.xp+=xp;PERFIL.moedas+=moedas;let subiu=0;
  while(PERFIL.xp>=xpNivel(PERFIL.nivel)){PERFIL.xp-=xpNivel(PERFIL.nivel);PERFIL.nivel++;PERFIL.pontos++;subiu++}salvaPerfil();perfilLobby();
  carDepoisDoJogo(venceu);
  carreiraCentral('Simulado: '+(venceu?'vitória ':'derrota ')+CLUBES[CAR.clube].sig+' '+a+' x '+b+' '+CLUBES[adv].sig+'  ·  +'+xp+' XP  ·  +'+moedas+' moedas');
  if(subiu||PERFIL.pontos)setTimeout(()=>abreNivel(subiu),600);
}
// ---- dias sem jogo ----
function carreiraDescansar(){CAR.energia=clamp(CAR.energia+ENERGIA.descanso,0,100);CAR.dia++;carSalva();carreiraCentral('Dia de descanso: a energia subiu para '+CAR.energia+'.')}
function carreiraFolga(){CAR.energia=clamp(CAR.energia+ENERGIA.folga,0,100);CAR.dia++;carSalva();carreiraCentral('Você pulou o treino: +'+ENERGIA.folga+' de energia, sem evolução.')}
function carreiraTreino(ex){CR.treino=true;carUniformes(null);treinoComeca(ex)}
function carreiraTreinoFim(ok,r,txt,info){
  CR.treino=false;carLimpa();S.state='over';
  CAR.energia=clamp(CAR.energia+ENERGIA.treino,0,100);CAR.ent=clamp(CAR.ent+4,0,100);CAR.dia++;carSalva();carCard();perfilLobby();
  const ex=r.itens.find(i=>/ \+1$/.test(i[0]));
  const msg=(ok?'Treino concluído! ':'Treino não concluído. ')+txt+(ex?'  ·  '+ex[0]:'')+(ok?'  ·  +'+r.xp+' XP':'')+'  ·  entrosamento +4';
  telaFim({tipo:'Carreira · dia de treino',tit:ok?'Treino concluído!':'Treino não concluído',ok,...(info||{}),stats:[...((info&&info.stats)||[]).slice(0,2),['Entrosamento','+4']],r,btns:[['Continuar',()=>carreiraCentral(msg),true]]});
}
// ---- escolha do clube: o boneco veste o uniforme, como na Copa ----
let selClube=0;
function provaClube(k){const c=CLUBES[k];VITR_LOOK={...myLook,camisa:c.cam,bermuda:c.ber,esc:ESC_CLUBE(k)};applyLook(P,VITR_LOOK)}
function carreiraEscolha(){
  $('torneio').classList.remove('car');CR.escolha=true;if(CAR)selClube=CAR.clube;
  S.state='copa';P.x=0;P.z=6*F;P.vx=P.vz=0;editSpin=0;pertoHi();wrap.classList.add('editing');$('torneio').classList.add('lado');
  $('tt').textContent='Seu clube';$('ts').textContent='Brasileirão: 11 rodadas, todos contra todos. Arraste o jogador para girar.';
  $('tcorpo').innerHTML='<div class="tgrid">'+CLUBES.map((c,k)=>`<button class="tsel${k===selClube?' on':''}" data-c="${k}"><img src="${escImgC(ESC_CLUBE(k))}" alt="">${c.nome}</button>`).join('')+'</div>';
  $('tbtns').innerHTML='<button class="pri" data-car="conf">Assinar com o clube</button><button class="sec" data-car="menu">Voltar</button>';
  provaClube(selClube);$('menu').classList.add('off');$('torneio').classList.remove('off');
}
// ---- central da carreira ----
const barra=(v,cor)=>`<span class="cbar"><i style="width:${v}%;background:${cor}"></i></span>`;
const ICO={descanso:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z"/></svg>',
  treino:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg>'};
function carreiraCentral(msg){
  saiVitrine();const t=$('torneio');t.classList.add('car');t.classList.remove('lado');
  const c=CLUBES[CAR.clube],r=carRod(),tipo=carTipo(),j=!CAR.fim&&carMeuJogo(),adv=j?carAdv(j):null,eu=CAR.tab[CAR.clube],jogou=eu.j>0;
  $('tt').textContent='';$('ts').textContent='';
  const enCor=CAR.energia>60?'#2fdf6a':CAR.energia>30?'#ffd23f':'#ff5a5a',folMax=Math.round(55+45*CAR.energia/100);
  const posDe=k=>carClassif().indexOf(k)+1;
  // próximo jogo (aparece nos dias de descanso e treino)
  const pj=!CAR.fim&&tipo!=='jogo'&&carMeuJogo(r+1),pa=pj?carAdv(pj):null,pd=r*3+4;
  const proxJogo=pj?`<div class="cpj"><small>Próximo jogo · dia ${pd}</small><div class="cpjl"><img src="${escImgC(ESC_CLUBE(CAR.clube))}" alt=""><b>${c.sig}</b><em>x</em><b>${CLUBES[pa].sig}</b><img src="${escImgC(ESC_CLUBE(pa))}" alt=""><span>${jogou?'Eles estão em '+posDe(pa)+'º lugar':CLUBES[pa].nome}</span></div></div>`:'';
  // card do dia: o que fazer hoje, com os botões dentro
  let hoje='';
  if(CAR.fim){const p=CAR.premio||{};hoje=`<div class="cdia fim"><small>Fim da temporada ${CAR.temp}</small><b>${CAR.pos===1?'Campeão brasileiro!':CAR.pos+'º lugar'}</b>
    <p>${p.nome?p.nome+' · +'+p.xp+' XP · +'+p.moedas+' moedas':''}</p>
    <div class="cacoes"><button class="pri" data-car="nova">Nova temporada ▸</button><button class="sec" data-car="troca">Trocar de clube</button></div></div>`}
  else if(tipo==='jogo'){hoje=`<div class="cdia"><small>Hoje é dia de jogo · Rodada ${r+1} de ${RODADAS}</small>
    <div class="cvs"><span><img src="${escImgC(ESC_CLUBE(CAR.clube))}" alt="">${c.sig}<small>${jogou?posDe(CAR.clube)+'º lugar':c.nome}</small></span><em>x</em>
      <span><img src="${escImgC(ESC_CLUBE(adv))}" alt="">${CLUBES[adv].sig}<small>${jogou?posDe(adv)+'º lugar':CLUBES[adv].nome}</small></span></div>
    <div class="cacoes"><button class="pri" data-car="jogar">Jogar partida ▸</button><button class="sec" data-car="simular">Simular</button></div></div>`}
  else if(tipo==='descanso')hoje=`<div class="cdia"><small>Hoje é dia de descanso</small><b>Recuperar</b><p>Descansar devolve +${ENERGIA.descanso} de energia para o próximo jogo.</p>${proxJogo}
    <div class="cacoes"><button class="pri" data-car="descansar">Descansar ▸</button></div></div>`;
  else hoje=`<div class="cdia"><small>Hoje é dia de treino</small><b>Escolha o treino</b><p>Concluir dá +1 no atributo. Treinar gasta ${-ENERGIA.treino} de energia e aumenta o entrosamento.</p>
    <div class="cexs">${Object.keys(EXS).map(k=>`<button data-car="tr" data-ex2="${k}"><b>${EXS[k].nome}</b><small>${EXS[k].desc}</small></button>`).join('')}</div>
    ${proxJogo}<div class="cacoes"><button class="sec" data-car="folga">Pular treino (+${ENERGIA.folga} energia)</button></div></div>`;
  // hoje e os próximos 6 dias numa linha do tempo: jogos com o escudo do adversário, descanso e treino só com um ponto
  let prox='';if(!CAR.fim){const fimD=RODADAS*3-2;for(let d=CAR.dia;d<=Math.min(fimD,CAR.dia+6);d++){const tp=carTipo(d),jj=tp==='jogo'&&carMeuJogo(Math.floor((d-1)/3)),ad=jj?carAdv(jj):null;
    prox+=`<div class="tp t-${tp}${d===CAR.dia?' hoje':''}"><div class="tc">${jj?`<img src="${escImgC(ESC_CLUBE(ad))}" alt=""><em>x ${CLUBES[ad].sig}</em>`:''}</div>
      <i class="pt"${jj?` style="background:${corClube(ad)}"`:''}></i><small>${d===CAR.dia?'Hoje':'Dia '+d}</small>${jj?'':`<span>${tp==='descanso'?'Descanso':'Treino'}</span>`}</div>`}}
  const cl=carClassif();
  const tab=`<table class="ctab"><thead><tr><th></th><th>Clube</th><th>Pts</th><th>J</th><th>V</th><th>D</th><th>PP</th><th>PC</th><th>S</th></tr></thead><tbody>`+
    cl.map((k,i)=>{const s=CAR.tab[k];return `<tr class="${k===CAR.clube?'eu':''}${i===0&&jogou?' lider':''}"><td>${i+1}</td><td><img src="${escImgC(ESC_CLUBE(k))}" alt="">${CLUBES[k].nome}</td><td><b>${s.pts}</b></td><td>${s.j}</td><td>${s.v}</td><td>${s.d}</td><td>${s.pp}</td><td>${s.pc}</td><td>${s.pp-s.pc>0?'+':''}${s.pp-s.pc}</td></tr>`}).join('')+'</tbody></table>';
  const num=(n,v,hl)=>`<div class="cnum${hl?' hl':''}"><small>${n}</small><b>${v}</b></div>`;
  $('tcorpo').innerHTML=`<div class="ctopo"><img src="${escImgC(ESC_CLUBE(CAR.clube))}" alt=""><div><h2>${c.nome}</h2><span>Brasileirão · Temporada ${CAR.temp} · Dia ${CAR.dia}${CAR.titulos?' · '+CAR.titulos+(CAR.titulos>1?' títulos':' título'):''}</span></div>
      <div class="cnums">${num('Posição',jogou?carPos()+'º':'—',true)}${num('Pontos',eu.pts)}${num('Rodada',Math.min(r+1,RODADAS)+'/'+RODADAS)}${num('V · D',eu.v+' · '+eu.d)}</div></div>
    ${msg?`<div class="cmsg">${msg}</div>`:''}
    <div class="cgrid"><div class="ccol">${hoje}
      <div class="ccond"><h5>Condição</h5>
        <div class="cl" title="Fôlego máximo na partida: ${folMax}%"><span>Energia</span><i><u style="width:${CAR.energia}%;background:${enCor}"></u></i><b>${CAR.energia}</b></div>
        <div class="cl" title="Entrosamento com ${c.par}: quanto maior, melhores os passes do parceiro"><span>Entrosamento</span><i><u style="width:${CAR.ent}%;background:#4f86ff"></u></i><b>${CAR.ent}</b></div></div></div>
      <div>${tab}</div></div>
    ${prox?`<div class="ctl"><h5>Próximos dias</h5><div class="linha">${prox}</div></div>`:''}`;
  $('tbtns').innerHTML='<button class="sec" data-car="menu">Voltar ao menu</button>';
  $('menu').classList.add('off');t.classList.remove('off');
}
function carCard(){if(typeof lobbyTiles==='function')lobbyTiles()}
$('car').addEventListener('click',()=>{if(CAR)carreiraCentral();else carreiraEscolha()});
$('torneio').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.c!=null){selClube=+b.dataset.c;document.querySelectorAll('.tsel').forEach(x=>x.classList.toggle('on',+x.dataset.c===selClube));return provaClube(selClube)}
  const a=b.dataset.car;if(!a)return;
  if(a==='conf'){const k=selClube;saiVitrine();carNova(k,true);return carreiraCentral('Bem-vindo ao '+CLUBES[k].nome+'! Seu parceiro de dupla é '+CLUBES[k].par+'.')}
  if(a==='menu'){saiVitrine();$('torneio').classList.add('off');$('torneio').classList.remove('car');S.state='menu';noLobby();return}
  if(a==='jogar')return carreiraJogar();
  if(a==='simular')return carreiraSimular();
  if(a==='descansar')return carreiraDescansar();
  if(a==='folga')return carreiraFolga();
  if(a==='tr'){$('torneio').classList.remove('car');return carreiraTreino(b.dataset.ex2)}
  if(a==='nova'){carNova(CAR.clube,true);return carreiraCentral('Temporada '+CAR.temp+' começando. Tabela nova, energia cheia.')}
  if(a==='troca'){return carreiraEscolha()}
});
